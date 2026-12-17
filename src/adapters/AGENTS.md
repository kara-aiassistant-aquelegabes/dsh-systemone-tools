# adapters

<!-- agents-index:begin -->
## Index

### `openai.ts`

| Function | Lines | Parameters | Description |
| --- | --- | --- | --- |
| `asRecord` | 52-56 | `value: unknown` | Narrow a JSON value to an object record. |
| `clamp01` | 59-61 | `value: number` | Clamp one numeric value into a 0..1 range. |
| `describeQuestions` | 69-80 | `questions: Questions` | Render the typed questions as prompt text. |
| `contentText` | 83-94 | `content: unknown` | Message content may be a string or an array of text parts. |
| `unfence` | 97-101 | `text: unknown` | Strip a fenced block, which chat models add even when told not to. |
| `unitNumber` | 104-108 | `value: unknown` | Read one numeric field normalized to 0..1. |
| `normalizeAnswer` | 111-144 | `spec: Question, answerValue: unknown` | Normalize one raw provider answer against its question spec. |
| `normalize` | 154-163 | `questions: Questions, answers: unknown` | Turn a chat model's answer into the typed shape, dropping what it got wrong so the calling gate can fall back honestly. |
| `ask` | 171-234 | `options: { baseURL?: string; apiKey: string; model: string; timeoutMs: number; state: string; questions: Questions; jsonMode?: boolean; signal?: AbortSignal; }` | Ask one state the typed questions through chat completions. |
| `listModels` | 242-264 | `options: ListModelsOptions` | List the models the chat API exposes. |

### `systemone.ts`

| Function | Lines | Parameters | Description |
| --- | --- | --- | --- |
| `digest` | 40-42 | `value: string` | Short digest of the request body, used only as the single-flight key. |
| `asRecord` | 45-49 | `value: unknown` | Narrow a JSON value to an object record before reading fields. |
| `modelListFrom` | 52-59 | `payload: unknown` | Read a JSON array response with `data` or `models` wrappers. |
| `ask` | 67-117 | `options: { baseURL?: string; apiKey: string; model: string; timeoutMs: number; state: string; questions: object; signal?: AbortSignal; }` | Ask one state a set of typed questions. |
| `listModels` | 127-144 | `options: ListModelsOptions` | Models the endpoint lists. |
| `resetInFlight` | 147-149 | none | Clear the single-flight table (tests only). |
<!-- agents-index:end -->
