/**
 * Structural contracts between the plugin and the DSH host.
 *
 * The harness passes context objects whose full declarations live in packages
 * this plugin does not import at runtime. These interfaces model only the
 * fields the plugin reads, so boundary inputs stay unknown until a guard
 * narrows them.
 */
export {};
