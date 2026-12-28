/**
 * Browser entry of the System One Decision Tools.
 *
 * Registers the four locale dictionaries and the row configuration page in
 * `plugins.row.config`, keyed `<package>#<row id>`. The bundled registration
 * wraps this module in the lazy-CJS contract `window.__ModuleLoader__.load`.
 *
 * @module @kara/dsh-systemone-tools/client
 */
import { dictionaries } from './locales';
import { InjectionActivity } from './activity';
import { RowConfigPage } from './page';
import { PluginAudit, parsePluginAuditPayload } from './plugin-audit';
import {
  FIELDS,
  MODEL_ERROR_BY_CODE,
  SECTIONS,
  TABS,
  buildModelOptions,
  modelErrorText,
} from './schema';
import type { ClientContext } from './types';

/** Locale namespace owned by this client half. */
const NS = 'systemone-tools';

/** Bundle and row this page configures; the page keys the slot by this pair. */
const ROW_KEY = '@kara/dsh-systemone-tools#systemone-tools';

/** Cordis injection list of the client half. */
export const inject = ['slots', 'locale'];

/**
 * Register the dictionaries and the row configuration slot.
 *
 * @param ctx - client context carrying slots and locale services.
 */
export function apply(ctx: ClientContext): void {
  ctx.effect(
    () => ctx.locale.register(NS, dictionaries),
    'systemone-tools: dictionaries',
  );
  ctx.slots.inject('plugins.row.config', () =>
    ctx.slots.register(
      {
        name: 'plugins.row.config',
        key: ROW_KEY,
        locale: NS,
      },
      RowConfigPage,
    ),
  );
}

/** Pure helpers exported for tests. */
export const helpers = {
  TABS,
  FIELDS,
  SECTIONS,
  buildModelOptions,
  modelErrorText,
  MODEL_ERROR_BY_CODE,
  InjectionActivity,
  PluginAudit,
  parsePluginAuditPayload,
};
