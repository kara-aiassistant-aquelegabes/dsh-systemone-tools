/**
 * Structural contracts between the plugin and the DSH host.
 *
 * The harness passes context objects whose full declarations live in packages
 * this plugin does not import at runtime. These interfaces model only the
 * fields the plugin reads, so boundary inputs stay unknown until a guard
 * narrows them.
 */
import type { SystemPromptService } from './prompt-types.js';
export type { SystemPromptService } from './prompt-types.js';
/** Logger surface the host context exposes. */
export interface Logger {
    warn?(message: string): void;
}
/** Text block or other content block carried by a message. */
export interface ContentBlock {
    type?: string;
    text?: string;
    [key: string]: unknown;
}
/** Message the plugin injects into the conversation. */
export interface InjectedMessage {
    id: string;
    role: 'user';
    content: ContentBlock[];
    source: {
        kind: string;
        form: string;
        summary: string;
    };
}
/** Agent steering and session header fields the gates read. */
export interface AgentLike {
    session?: {
        id?: string;
        header?: {
            cwd?: string;
            origin?: string;
            delegationDepth?: number;
            [key: string]: unknown;
        };
        snapshotEvents?: (from: number) => unknown[];
        [key: string]: unknown;
    };
    options?: {
        cwd?: string;
        subagentDepth?: number;
        [key: string]: unknown;
    };
    steer?: (message: InjectedMessage) => void;
    [key: string]: unknown;
}
/** Claimed user message passed into the pre-step hook. */
export interface PreStepMessage {
    id?: string;
    role?: string;
    source?: {
        kind?: string;
        form?: string;
        summary?: string;
    };
    content?: string | ContentBlock[];
}
/** Session event shape read by the evidence builders. */
export interface SessionEvent {
    type?: string;
    turn?: number;
    data?: {
        turn?: number;
        callId?: string;
        name?: string;
        arguments?: unknown;
        message?: {
            toolCallId?: string;
            isError?: boolean;
            content?: unknown;
            [key: string]: unknown;
        };
        error?: {
            code?: string;
            [key: string]: unknown;
        };
        content?: unknown;
        toolCallId?: string;
        [key: string]: unknown;
    };
    [key: string]: unknown;
}
/** Payload of a tool execution hook. */
export interface ToolHookPayload {
    name?: string;
    arguments?: {
        command?: unknown;
        [key: string]: unknown;
    };
    agent?: AgentLike;
    signal?: AbortSignal;
    [key: string]: unknown;
}
/** Result passed to the post-execute hook. */
export interface ToolHookResult {
    content?: unknown;
    isError?: boolean;
    [key: string]: unknown;
}
/** Payload of the turn-stopping hook. */
export interface TurnStoppingPayload {
    agent?: AgentLike;
    turn?: number;
    signal?: AbortSignal;
    [key: string]: unknown;
}
/** Payload of the pre-step hook. */
export interface PreStepPayload {
    agent?: AgentLike;
    messages?: PreStepMessage[];
    turn?: number;
    step?: number;
    signal?: AbortSignal;
    [key: string]: unknown;
}
/** Decision returned by the next pre-step listener and by this plugin. */
export interface PreStepDecision {
    kind?: string;
    messages?: PreStepMessage[];
    [key: string]: unknown;
}
/** Continuation callback passed to hook listeners. */
export interface NextFn {
    (): Promise<unknown>;
}
/** Tool definition registered in the DSH tool registry. */
export interface RegisteredTool {
    name: string;
    description?: string;
    [key: string]: unknown;
}
/** Tool registry service exposed by the host context. */
export interface ToolRegistryService {
    register(definition: unknown): (() => void) | void;
    getAll(agent?: AgentLike): unknown[];
    [key: string]: unknown;
}
/** Invocation policy of one skill summary. */
export interface SkillInvocationPolicy {
    modelInvocable?: boolean;
    userInvocable?: boolean;
    [key: string]: unknown;
}
/** One skill summary returned by the DSH skill registry. */
export interface SkillSummary {
    name: string;
    description: string;
    whenToUse?: string;
    invocation?: SkillInvocationPolicy;
    [key: string]: unknown;
}
/** Runtime skill registration accepted by the DSH skill registry. */
export interface SkillRegistration {
    name: string;
    description: string;
    content: string;
    source?: string;
    provider?: string;
    invocation?: {
        modelInvocable: boolean;
        userInvocable: boolean;
    };
    [key: string]: unknown;
}
/** Skill registry service exposed by the host context. */
export interface SkillRegistryService {
    list(options?: {
        cwd?: string;
        scope?: unknown;
        signal?: AbortSignal;
    }): Promise<SkillSummary[]>;
    register(skill: SkillRegistration): (() => void) | void;
    [key: string]: unknown;
}
/** Read-only route surface exposed by the web server. */
export interface WebServerService {
    register(route: {
        kind: 'prefix';
        path: string;
        handler: (req: unknown, res: unknown) => Promise<void>;
    }): (() => void) | void;
}
/** One path-addressed edit accepted by the settings service. */
export type SettingsPathOp = {
    op: 'set';
    path: readonly string[];
    value: unknown;
} | {
    op: 'unset';
    path: readonly string[];
};
/** Settings service surface the plugin reads. */
export interface SettingsService {
    describe?(options: {
        redactSecrets: boolean;
    }): unknown;
    resolve?(name: string): Promise<{
        value?: string;
    } | undefined>;
    writable?: boolean;
    update?(ns: string, patch: object, expectedRevision?: number): Promise<void>;
    mutate?(ns: string, ops: readonly SettingsPathOp[], expectedRevision?: number): Promise<void>;
    [key: string]: unknown;
}
/** Plugin context: the narrow subset of Cordis this plugin touches. */
export interface PluginContext {
    on(event: 'tools/pre-execute', handler: (exec: ToolHookPayload, next: NextFn) => Promise<unknown>, options?: {
        prepend?: boolean;
    }): void;
    on(event: 'tools/post-execute', handler: (exec: ToolHookPayload, result: ToolHookResult, next: NextFn) => Promise<unknown>, options?: {
        prepend?: boolean;
    }): void;
    on(event: 'agent/turn-stopping', handler: (payload: TurnStoppingPayload) => Promise<void>, options?: {
        prepend?: boolean;
    }): void;
    on(event: 'agent/pre-step', handler: (payload: PreStepPayload, next: () => Promise<PreStepDecision>) => Promise<PreStepDecision>, options?: {
        prepend?: boolean;
    }): void;
    on(event: 'loader/volatile-update', handler: () => void, options?: {
        prepend?: boolean;
    }): void;
    inject?(deps: readonly string[], callback: (scope: PluginContext) => unknown): unknown;
    effect?(callback: () => (() => void) | void, label?: string): unknown;
    get?(name: string): unknown;
    logger?: Logger;
    tools?: ToolRegistryService;
    skills?: SkillRegistryService;
    webServer?: WebServerService;
    web?: import('./clean-fetch/provider.js').WebServiceLike & Partial<import('./web-search/types.js').WebSearchServiceLike>;
    systemPrompt?: SystemPromptService;
    [key: string]: unknown;
}
/** One typed answer returned by the decision model. */
export interface ProviderAnswer {
    type?: string;
    noul?: number;
    score?: number;
    confidence?: number;
    probabilities?: Record<string, number>;
    choice?: string;
    [key: string]: unknown;
}
/** Answers keyed by question name. */
export type AnswerMap = Record<string, ProviderAnswer | undefined>;
/** Typed question sent to the decision endpoint. */
export interface Question {
    type: 'score' | 'noul' | 'choice';
    instructions: string;
    criteria?: string[] | Record<string, string>;
}
/** Question set keyed by question name. */
export type Questions = Record<string, Question>;
/** Provider response normalized across both adapters. */
export interface ProviderResponse {
    model?: string;
    answers: AnswerMap;
    usage?: unknown;
}
/** Outcome of one judge call: answers, or the reason it produced none. */
export interface JudgeOutcome {
    answers?: AnswerMap;
    model?: string;
    failed?: string;
    skipped?: string;
    marker?: string;
}
/** One adapter module under adapters/. */
export interface ProviderAdapter {
    id: string;
    defaultBaseURL: string;
    defaultModel: string;
    knownModels?: string[];
    ask(options: AskOptions): Promise<ProviderResponse>;
    listModels(options: ListModelsOptions): Promise<{
        id: string;
        raw: unknown;
    }[]>;
}
/** Options shared by both provider adapters. */
export interface AskOptions {
    baseURL?: string;
    apiKey: string;
    model: string;
    timeoutMs: number;
    state: string;
    questions: Questions;
    jsonMode?: boolean;
    signal?: AbortSignal;
}
/** Options for listing the provider models. */
export interface ListModelsOptions {
    baseURL?: string;
    apiKey: string;
    timeoutMs?: number;
}
/** Settings sections consumed by the gates and tools. */
export interface GatesConfig {
    enabled: boolean;
    runInSubagents: boolean;
}
export interface ConclusionConfig {
    enabled: boolean;
    runInSubagents: boolean;
    blockBelow: number;
    maxRounds: number;
    stateChars: number;
    includeTools: string[];
    excludeTools: string[];
    onLowConfidence: 'log' | 'allow';
}
export interface BashRiskConfig {
    enabled: boolean;
    runInSubagents: boolean;
    blockAtRisk: number;
    scopeBelow: number;
    inspectPatterns: string[];
    exemptPatterns: string[];
    git: {
        enabled: boolean;
        destructive: string[];
    };
    install: {
        enabled: boolean;
        judged: string[];
    };
    github: {
        enabled: boolean;
        judged: string[];
    };
    onLowConfidence: 'ask' | 'allow' | 'deny';
}
export interface InjectionConfig {
    enabled: boolean;
    runInSubagents: boolean;
    tools: string[];
    blockAbove: number;
    noteAbove: number;
    maxBlocks: number;
    budgetMs: number;
    blockChars: number;
    prefilter: string;
}
export interface FreeConfig {
    enabled: boolean;
    model: string;
    confirmBelow: number;
    maxStateChars: number;
    maxOptions: number;
    maxPerMinute: number;
    onLowConfidence: 'confirm' | 'return';
}
export interface ToolFitConfig {
    enabled: boolean;
    runInSubagents: boolean;
    fitAbove: number;
    maxTools: number;
    maxCatalogChars: number;
    excludeTools: string[];
    maxPerMinute: number;
}
export interface SkillFitConfig {
    enabled: boolean;
    runInSubagents: boolean;
    fitAbove: number;
    maxSkills: number;
    maxCatalogChars: number;
    excludeSkills: string[];
    maxPerMinute: number;
}
export interface ToolsConfig {
    enabled: boolean;
    commandRisk: boolean;
    conclusionCheck: boolean;
    injectionScan: boolean;
    decide: boolean;
    toolFit: boolean;
    skillFit: boolean;
    pluginAudit: boolean;
    webSearchConfig: boolean;
}
/** Effective plugin configuration after schema defaults and volatile unwrapping. */
export interface ConfigShape {
    provider: 'systemone' | 'openai';
    model: string;
    askBelow: number;
    timeoutMs: number;
    baseURL: string;
    apiKeyEnv: string;
    jsonMode: boolean;
    failOpen: boolean;
    privacy: {
        guard: boolean;
        action: 'skip' | 'deny';
        markers: string[];
    };
    log: {
        enabled: boolean;
        dir: string;
    };
    gates: GatesConfig;
    conclusion: ConclusionConfig;
    bashRisk: BashRiskConfig;
    injection: InjectionConfig;
    free: FreeConfig;
    toolFit: ToolFitConfig;
    skillFit: SkillFitConfig;
    cleanFetch: import('./clean-fetch/provider.js').CleanFetchConfig;
    webSearch: import('./web-search/types.js').WebSearchConfig;
    tools: ToolsConfig;
    cache: {
        ttlMs: number;
    };
}
