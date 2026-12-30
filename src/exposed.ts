/**
 * Registration of the eight model-callable tools.
 *
 * Keeps the registered set synchronized with the visibility switches: the
 * master `tools.enabled` and the per-tool booleans under `tools`, applied on
 * `loader/volatile-update` without duplicating definitions.
 */
import { buildToolDefinitions } from './tool-definitions.js';
import { resetWindows } from './rate-limit.js';
import type { JudgeFn } from './judge.js';
import type { WebSearchToolHandle } from './tool-support.js';
import type { AgentLike, ConfigShape, PluginContext, SkillRegistryService } from './types.js';

/** Dependencies passed by the plugin entry to the tool registry. */
export interface RegisterToolsDependencies {
  configOf: () => ConfigShape;
  judge: JudgeFn;
  record: (entry: Record<string, unknown>) => void;
  listTools: (agent?: AgentLike) => unknown[];
  skillsOf: () => SkillRegistryService | undefined;
  serviceOf?: (name: string) => unknown;
  webSearch?: WebSearchToolHandle;
  keyReady?: (envName: string) => Promise<boolean>;
}

/**
 * Register the tools on `ctx.tools` and return the sync and dispose handles.
 *
 * @param ctx - context that may carry the `tools` service.
 * @param gates - config reader, judge, recorder and visible-tool lister.
 * @returns handles that reconcile tool registration and release it.
 */
export function registerTools(
  ctx: PluginContext,
  gates: RegisterToolsDependencies,
): { sync: () => void; dispose: () => void } {
  if (ctx.tools === undefined) {
    return { sync() {}, dispose() {} };
  }

  const definitions = buildToolDefinitions(gates);
  const disposers = new Map<string, () => void>();

  /** Register or remove tools so the registry matches the visibility switches. */
  function sync(): void {
    const config = gates.configOf();
    const master = config?.tools?.enabled !== false;
    for (const [key, definition] of Object.entries(definitions)) {
      const wanted = master && config?.tools?.[key as keyof ConfigShape['tools']] !== false;
      const active = disposers.has(key);
      if (wanted && !active) {
        const dispose = ctx.tools?.register(definition);
        disposers.set(key, typeof dispose === 'function' ? dispose : () => {});
      } else if (!wanted && active) {
        const dispose = disposers.get(key);
        disposers.delete(key);
        try {
          dispose?.();
        } catch {
          // The scope may already be unwinding.
        }
      }
    }
  }

  /** Remove every registered tool. */
  function dispose(): void {
    for (const destroy of disposers.values()) {
      try {
        destroy();
      } catch {
        // The scope may already be unwinding.
      }
    }
    disposers.clear();
  }

  return { sync, dispose };
}

export { resetWindows };
