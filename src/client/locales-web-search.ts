/**
 * Locale dictionaries of the web search providers and their configuration tool.
 *
 * Kept apart from the main dictionaries so both files stay within the
 * source length ceiling; the entry module merges them per language.
 */

/** webSearchEn web search dictionary. */
export const webSearchEn: Record<string, string> = {
  webSearchTavilyEnabled: 'Tavily web search provider',
  webSearchTavilyEnabledDescription:
    'Registers the systemone-tavily web search provider for the agent. Off by default, it makes no request while off. When enabled, searches can incur charges with the vendor and require the API key named by the configured apiKeyEnv. Select it in DSH\'s Web search settings or via web.searchProvider.',
  webSearchExaEnabled: 'Exa web search provider',
  webSearchExaEnabledDescription:
    'Registers the systemone-exa web search provider for the agent. Off by default, it makes no request while off. When enabled, searches can incur charges with the vendor and require the API key named by the configured apiKeyEnv. Select it in DSH\'s Web search settings or via web.searchProvider.',
  toolWebSearchConfig: 'Web search configuration',
  toolWebSearchConfigDescription:
    'Lists and changes the System One web search providers and selects the active one. Built-in switches and selection persist through DSH settings; custom providers are stored in the plugin\'s web search JSON file. Never handles API keys.',
};

/** webSearchPt web search dictionary. */
export const webSearchPt: Record<string, string> = {
  webSearchTavilyEnabled: 'Provedor de busca web Tavily',
  webSearchTavilyEnabledDescription:
    'Registra o provedor de busca web systemone-tavily para o agente. Desligado por padrão, não faz nenhuma requisição enquanto está desligado. Quando ligado, as buscas podem gerar cobranças do fornecedor e exigem a chave de API indicada pela apiKeyEnv configurada. Selecione-o nas configurações de Busca web do DSH ou por web.searchProvider.',
  webSearchExaEnabled: 'Provedor de busca web Exa',
  webSearchExaEnabledDescription:
    'Registra o provedor de busca web systemone-exa para o agente. Desligado por padrão, não faz nenhuma requisição enquanto está desligado. Quando ligado, as buscas podem gerar cobranças do fornecedor e exigem a chave de API indicada pela apiKeyEnv configurada. Selecione-o nas configurações de Busca web do DSH ou por web.searchProvider.',
  toolWebSearchConfig: 'Configuração de busca web',
  toolWebSearchConfigDescription:
    'Lista e altera os provedores de busca web do System One e seleciona o ativo. Os interruptores internos e a seleção persistem pelas configurações do DSH; provedores personalizados ficam no arquivo JSON de busca web do plugin. Nunca manipula chaves de API.',
};

/** webSearchEs web search dictionary. */
export const webSearchEs: Record<string, string> = {
  webSearchTavilyEnabled: 'Proveedor de búsqueda web Tavily',
  webSearchTavilyEnabledDescription:
    'Registra el proveedor de búsqueda web systemone-tavily para el agente. Desactivado por defecto, no hace ninguna solicitud mientras está desactivado. Cuando se activa, las búsquedas pueden generar cargos del proveedor y requieren la clave de API indicada por el apiKeyEnv configurado. Selecciónalo en la configuración de Búsqueda web de DSH o mediante web.searchProvider.',
  webSearchExaEnabled: 'Proveedor de búsqueda web Exa',
  webSearchExaEnabledDescription:
    'Registra el proveedor de búsqueda web systemone-exa para el agente. Desactivado por defecto, no hace ninguna solicitud mientras está desactivado. Cuando se activa, las búsquedas pueden generar cargos del proveedor y requieren la clave de API indicada por el apiKeyEnv configurado. Selecciónalo en la configuración de Búsqueda web de DSH o mediante web.searchProvider.',
  toolWebSearchConfig: 'Configuración de búsqueda web',
  toolWebSearchConfigDescription:
    'Lista y modifica los proveedores de búsqueda web de System One y selecciona el activo. Los interruptores integrados y la selección se guardan en la configuración de DSH; los proveedores personalizados se guardan en el archivo JSON de búsqueda web del plugin. Nunca maneja claves de API.',
};

/** webSearchZh web search dictionary. */
export const webSearchZh: Record<string, string> = {
  webSearchTavilyEnabled: 'Tavily 网页搜索提供程序',
  webSearchTavilyEnabledDescription:
    '为代理注册 systemone-tavily 网页搜索提供程序。默认关闭，关闭期间不会发出任何请求。启用后，搜索可能产生提供方的费用，并且需要使用所配置 apiKeyEnv 指定的 API 密钥。请在 DSH 的网页搜索设置中或通过 web.searchProvider 选择它。',
  webSearchExaEnabled: 'Exa 网页搜索提供程序',
  webSearchExaEnabledDescription:
    '为代理注册 systemone-exa 网页搜索提供程序。默认关闭，关闭期间不会发出任何请求。启用后，搜索可能产生提供方的费用，并且需要使用所配置 apiKeyEnv 指定的 API 密钥。请在 DSH 的网页搜索设置中或通过 web.searchProvider 选择它。',
  toolWebSearchConfig: '网页搜索配置',
  toolWebSearchConfigDescription:
    '列出并修改 System One 网页搜索提供程序，并选择当前生效的提供程序。内置开关和选择通过 DSH 设置持久保存；自定义提供程序保存在插件的网页搜索 JSON 文件中。从不处理 API 密钥。',
};
