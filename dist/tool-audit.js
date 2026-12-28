/**
 * Model-callable static plugin audit.
 *
 * The tool reuses the deterministic scanner behind the settings page tab:
 * it reads plugin packages and reports capabilities, red lines, injections,
 * provenance and evidence. It calls no model, writes nothing and makes no
 * network request, so it stays available while the decision gates are off.
 */
import path from 'node:path';
import { defineTool } from '@deepseek-ai/dsh-tools';
import { auditPluginDir, auditProfileDir } from './plugin-audit/scan.js';
import { resolveActiveProfile } from './plugin-audit/profile.js';
import { jsonSafe, renderJson } from './tool-support.js';
/**
 * Drop evidence rows from one report for a summary answer.
 *
 * @param report - the full audit report.
 * @returns the report without its evidence rows.
 */
function summarize(report) {
    const { evidence: _evidence, ...rest } = report;
    return { ...rest };
}
/**
 * Build the plugin audit tool definition.
 *
 * @param deps - config reader and host service accessor.
 * @returns the `systemone_plugin_audit` definition, keyed by its switch name.
 */
export function buildAuditToolDefinition(deps) {
    const { configOf } = deps;
    const serviceOf = deps.serviceOf ?? (() => undefined);
    return {
        pluginAudit: defineTool({
            name: 'systemone_plugin_audit',
            description: 'Statically audits installed DSH plugins without executing them: capabilities, red lines (install scripts, core-bundle tampering, credential reads with network reach, plaintext HTTP and literal IP destinations), prompt and skill injections, provenance and file:line evidence. With no argument it audits the active profile; pass plugin to audit one installed plugin, or directory (absolute path) to audit an unpacked package. A clear verdict means nothing was detected in this static pass, never that a plugin is safe. It calls no model and writes nothing.',
            parameters: {
                plugin: { type: 'string', description: 'Name of one installed plugin in the active profile to audit alone.' },
                directory: { type: 'string', description: 'Absolute path of an unpacked package directory to audit instead of the profile.' },
                details: { type: 'boolean', description: 'Include per-finding evidence rows. Defaults to true; false returns the summary without evidence.' },
            },
            output: { schema: { type: 'json' }, render: renderJson },
            async execute(args) {
                const config = configOf();
                if (config.tools?.pluginAudit === false) {
                    return jsonSafe({ action: 'unavailable', reason: 'plugin audit tool off', plugins: [], errors: [] });
                }
                const details = args.details !== false;
                const directory = typeof args.directory === 'string' && args.directory.trim() !== '' ? args.directory.trim() : undefined;
                if (directory !== undefined) {
                    if (!path.isAbsolute(directory)) {
                        return jsonSafe({
                            action: 'unavailable',
                            reason: `directory must be an absolute path: ${directory}`,
                            plugins: [],
                            errors: [{ name: path.basename(directory), spec: 'directory', message: 'directory must be an absolute path' }],
                        });
                    }
                    try {
                        const report = auditPluginDir(directory, 'directory');
                        return jsonSafe({
                            profile: '',
                            dir: directory,
                            plugins: [details ? report : summarize(report)],
                            errors: [],
                            truncated: false,
                        });
                    }
                    catch (error) {
                        return jsonSafe({
                            profile: '',
                            dir: directory,
                            plugins: [],
                            errors: [{ name: path.basename(directory), spec: 'directory', message: error instanceof Error ? error.message : String(error) }],
                            truncated: false,
                        });
                    }
                }
                const active = resolveActiveProfile(serviceOf);
                const audit = auditProfileDir(active.dir);
                let plugins = audit.plugins;
                const errors = [...audit.errors];
                const wanted = typeof args.plugin === 'string' && args.plugin.trim() !== '' ? args.plugin.trim() : undefined;
                if (wanted !== undefined) {
                    const found = audit.plugins.find((report) => report.name === wanted);
                    if (found === undefined) {
                        errors.push({ name: wanted, spec: '', message: `plugin not found in profile ${active.name}` });
                        plugins = [];
                    }
                    else {
                        plugins = [found];
                    }
                }
                if (!details) {
                    plugins = plugins.map((report) => summarize(report));
                }
                return jsonSafe({
                    profile: active.name,
                    dir: active.dir,
                    plugins,
                    errors,
                    truncated: audit.truncated,
                });
            },
        }),
    };
}
