import type { KeyResolver, NormalizedSearchProviderConfig, ResolvedWebSearchConfig, SearchFetchFn, SearchLoggerLike, WebSearchConfig, WebSearchProviderEntryConfig, WebSearchServiceLike, WebSearchStatus } from './types.js';
/** Whether a value is a valid provider configuration id. */
export declare function isValidProviderId(value: unknown): boolean;
/** Whether a value is a valid API key environment variable name. */
export declare function isValidApiKeyEnvName(value: unknown): boolean;
/** Options of one provider registry instance. */
export interface WebSearchRegistryOptions {
    readonly web: WebSearchServiceLike;
    readonly getConfig: () => {
        readonly webSearch?: WebSearchConfig;
    } | undefined;
    readonly resolveKey: KeyResolver;
    readonly fetchFn?: SearchFetchFn;
    readonly logger?: SearchLoggerLike;
    readonly getOverlayPath?: () => string;
}
/** Normalize one provider entry with defaults applied, throwing clear validation errors. */
export declare function normalizeProviderEntry(id: string, raw: unknown, defaults?: Record<string, WebSearchProviderEntryConfig>): NormalizedSearchProviderConfig;
/** Resolve the raw configuration section into entries and errors, falling back to built-ins when undefined. */
export declare function resolveWebSearchConfig(raw: WebSearchConfig | undefined): ResolvedWebSearchConfig;
/** Registry that keeps live search providers in sync with the configuration section. */
export declare class WebSearchRegistry {
    /** Web service the providers register into. */
    private readonly web;
    /** Reader of the effective configuration (raw or live override). */
    private readonly getConfig;
    /** Credential resolver handed to every created provider. */
    private readonly resolveKey;
    /** Fetch implementation handed to every created provider. */
    private readonly fetchFn;
    /** Optional logger that receives registration warnings. */
    private readonly logger;
    /** Resolver of the overlay file path read on every reconciliation. */
    private readonly getOverlayPath;
    /** Live registrations by provider id. */
    private readonly registrations;
    /** Registration failures of the last synchronization. */
    private registrationErrors;
    /** Create one registry bound to a web service and a live configuration reader. */
    constructor(options: WebSearchRegistryOptions);
    /**
     * Reconcile registrations with the normalized current configuration.
     *
     * Unchanged same-id same-adapter registrations are kept, removed or
     * retargeted ones are disposed, and new entries are registered. Duplicate or
     * failed registrations are logged as warnings and recorded in `errors`.
     *
     * @returns the resulting registration status.
     */
    sync(): WebSearchStatus;
    /**
     * Report registered ids, enabled ids and current configuration or registration errors.
     *
     * @returns the current status without changing registrations.
     */
    status(): WebSearchStatus;
    /** Dispose every live registration and clear the recorded registration errors. */
    dispose(): void;
    /**
     * Build the status snapshot for one resolved configuration.
     *
     * @param resolved - normalized configuration snapshot.
     * @param registrationErrors - registration failures to include.
     * @returns the status snapshot.
     */
    private buildStatus;
    /**
     * Dispose one registration without letting a failing disposer escape.
     *
     * @param registration - registration to dispose.
     */
    private disposeRegistration;
    /**
     * Read the raw configuration entry of one provider id.
     *
     * @param id - provider id.
     * @returns the raw entry, or undefined when absent or malformed.
     */
    private rawEntryOf;
    /**
     * Read the effective configuration after merging the overlay file.
     *
     * @returns merged configuration, raw overlay entries and overlay read errors.
     */
    private effective;
    /**
     * Read the raw web search section from the live configuration.
     *
     * @returns the raw section, or undefined when the reader yields none.
     */
    private configSection;
    /**
     * Send one warning line to the logger when present.
     *
     * @param message - warning text.
     */
    private warn;
}
