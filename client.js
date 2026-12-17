/**
 * Configuration page for the System One Decision Tools, rendered on the Plugins page.
 *
 * The page registers into `plugins.row.config` under `<package>#<row id>`, the
 * key the Plugins page derives from the bundle and its row, so the row gets a
 * Configure control and this form opens on its own page. The page owner passes
 * `form`, whose `state` is the settings snapshot `{ value, writable, revision }`
 * for the namespace named after the row id (`systemone-tools`).
 *
 * Only `.volatile()` fields reach this form, which is why the editable numbers
 * are declared volatile in the Host Config and unwrapped by `lib/plain.js`.
 *
 * The page uses native primitives from
 * `@deepseek-ai/dsh-client-ui-primitives/client`: SegmentedTabs for the two
 * categories, Menu behind the adapted searchable select, Input for the numeric
 * fields and Button for every action.
 *
 * @module @kara/dsh-systemone-tools/client
 */
window.__ModuleLoader__.load({
  id: '@kara/dsh-systemone-tools',
  factory(require) {
    const React = require('react');
    const { SegmentedTabs, Menu, Input, Button, Switch } = require('@deepseek-ai/dsh-client-ui-primitives/client');
    const h = React.createElement;

    /** Locale namespace owned by this client half. */
    const NS = 'systemone-tools';

    /** Bundle and row this page configures; the page keys the slot by this pair. */
    const ROW_KEY = '@kara/dsh-systemone-tools#systemone-tools';

    const en = {
      summary: 'Tools, switches and thresholds for the gates and the free consultation',
      title: 'Thresholds',
      intro:
        'The Tools tab switches the automatic gates and chooses which model-callable tools are offered in the model context. The Thresholds tab holds the probability thresholds and the model selector. The Free consultation tab configures the general decision tool, and the tool fit gate also includes it in the catalog it can suggest. Changes apply to the next judgement, without restarting.',
      toolsEnabled: 'Offer model-callable tools',
      conclusionEnabled: 'Enable the conclusion checker',
      conclusionSubagents: 'Run the conclusion checker in subagents',
      bashRiskEnabled: 'Enable the shell risk gate',
      bashRiskSubagents: 'Run the shell risk gate in subagents',
      injectionEnabled: 'Enable the injection filter',
      injectionSubagents: 'Run the injection filter in subagents',
      toolFitEnabled: 'Enable the tool fit gate',
      toolFitSubagents: 'Run the tool fit gate in subagents',
      riskScore: 'Shell gate: risk score that blocks (0 to 3)',
      askBelow: 'Minimum certainty of a verdict',
      conclusionBlock: 'Conclusion checker: "unsupported" that returns the turn',
      bashScope: 'Shell gate: minimum scope of a command',
      injectionBlock: 'Injection filter: explicit instruction that removes the block',
      injectionNote: 'Injection filter: suspicion that annotates the block',
      toolFitAbove: 'Tool fit: probability that a tool fits the request',
      toolFitMaxTools: 'Tool fit: maximum tools suggested per request',
      toolCommandRisk: 'Command risk',
      toolCommandRiskDescription:
        'Scores a shell command for risk and scope before it runs, without executing it.',
      toolConclusionCheck: 'Conclusion check',
      toolConclusionCheckDescription:
        'Checks whether a final claim is supported by the evidence you pass.',
      toolInjectionScan: 'Injection scan',
      toolInjectionScanDescription:
        'Scans an external text for hidden instructions aimed at the reader.',
      toolDecide: 'Free consultation',
      toolDecideDescription:
        'Asks the decision model a free question and returns probabilities.',
      toolToolFit: 'Tool fit',
      toolToolFitDescription:
        'Ranks the tools available in this context against a user request.',
      tools: 'tools',
      freeConfirm: 'Consultation: minimum certainty before acting (below it, ask the user)',
      freeOptions: 'Consultation: maximum alternatives per question',
      freePerMinute: 'Consultation: maximum calls per minute',
      freeStateChars: 'Consultation: maximum characters of state sent',
      save: 'Save',
      saving: 'Saving...',
      saved: 'Saved',
      refused: 'The Host refused the change',
      failed: 'Could not save',
      reset: 'Restore defaults',
      dirty: 'Unsaved changes',
      readOnly: 'This entry cannot be edited from here.',
      unavailable: 'Configuration is not available yet.',
      percent: '%',
      score: 'of 3',
      options: 'options',
      perMinute: 'per minute',
      chars: 'characters',
      model: 'Decision model',
      freeModel: 'Consultation model',
      modelSame: 'same as the gates',
      modelPlaceholder: 'model id',
      modelsRefresh: 'Refresh',
      modelsLoading: 'Loading',
      modelsHint: '{n} models listed by the provider',
      modelsError: 'The provider list is unavailable, type an id',
      tabsLabel: 'Settings categories',
      tabTools: 'Tools',
      tabThresholds: 'Thresholds',
      tabFree: 'Free consultation',
      sectionGates: 'Automatic gates',
      sectionModelTools: 'Model-callable tools',
      modelSearchLabel: 'Search models',
      modelSearchEmpty: 'No matching models',
      modelSearchClear: 'Clear search',
      modelsErrorNoKey: 'No API key: only the models the adapter knows are listed',
      modelsErrorEmpty: 'The provider listed no models; keep the current id or type one',
      modelsErrorBadRequest: 'Invalid request for the model list',
      modelsErrorForbidden: 'This origin is not allowed to list models',
      modelsErrorNotFound: 'Model route not found',
      modelsErrorMethod: 'Method not allowed on the model route',
    };

    const pt = {
      summary: 'Ferramentas, chaves e limiares dos portões e da consulta livre',
      title: 'Limiares',
      intro:
        'A aba Ferramentas liga e desliga os portões automáticos e escolhe quais ferramentas o modelo pode chamar no contexto. A aba Limiares reúne as probabilidades de corte e o seletor de modelo. A aba Consulta livre configura a ferramenta de decisão geral, e o portão de tool fit também a inclui no catálogo que pode sugerir. As mudanças valem no próximo julgamento, sem reiniciar.',
      toolsEnabled: 'Oferecer ferramentas chamáveis pelo modelo',
      conclusionEnabled: 'Ativar o checador de conclusão',
      conclusionSubagents: 'Rodar o checador de conclusão em subagentes',
      bashRiskEnabled: 'Ativar o porteiro do shell',
      bashRiskSubagents: 'Rodar o porteiro do shell em subagentes',
      injectionEnabled: 'Ativar o filtro de injeção',
      injectionSubagents: 'Rodar o filtro de injeção em subagentes',
      toolFitEnabled: 'Ativar o portão de tool fit',
      toolFitSubagents: 'Rodar o portão de tool fit em subagentes',
      riskScore: 'Porteiro do shell: nota de risco que barra (0 a 3)',
      askBelow: 'Certeza mínima do veredito',
      conclusionBlock: 'Checador de conclusão: "não sustentada" que devolve o turno',
      bashScope: 'Porteiro do shell: escopo mínimo do comando',
      injectionBlock: 'Filtro de injeção: instrução explícita que remove o bloco',
      injectionNote: 'Filtro de injeção: suspeita que anota o bloco',
      toolFitAbove: 'Tool fit: probabilidade de uma ferramenta servir ao pedido',
      toolFitMaxTools: 'Tool fit: máximo de ferramentas sugeridas por pedido',
      toolCommandRisk: 'Risco de comando',
      toolCommandRiskDescription:
        'Avalia risco e escopo de um comando de shell antes de executá-lo.',
      toolConclusionCheck: 'Checar conclusão',
      toolConclusionCheckDescription:
        'Verifica se uma afirmação final é sustentada pelas evidências enviadas.',
      toolInjectionScan: 'Escanear injeção',
      toolInjectionScanDescription:
        'Procura instruções ocultas dirigidas ao leitor em um texto externo.',
      toolDecide: 'Consulta livre',
      toolDecideDescription:
        'Faz uma pergunta livre ao modelo de decisão e devolve probabilidades.',
      toolToolFit: 'Tool fit',
      toolToolFitDescription:
        'Classifica as ferramentas disponíveis neste contexto contra um pedido do usuário.',
      tools: 'ferramentas',
      freeConfirm: 'Consulta: certeza mínima para agir (abaixo disso, perguntar ao usuário)',
      freeOptions: 'Consulta: máximo de alternativas por pergunta',
      freePerMinute: 'Consulta: máximo de chamadas por minuto',
      freeStateChars: 'Consulta: máximo de caracteres do estado enviado',
      save: 'Salvar',
      saving: 'Salvando...',
      saved: 'Salvo',
      refused: 'O Host recusou a mudança',
      failed: 'Não foi possível salvar',
      reset: 'Restaurar padrões',
      dirty: 'Alterações não salvas',
      readOnly: 'Esta entrada não pode ser editada por aqui.',
      unavailable: 'A configuração ainda não está disponível.',
      percent: '%',
      score: 'de 3',
      options: 'alternativas',
      perMinute: 'por minuto',
      chars: 'caracteres',
      model: 'Modelo de decisão',
      freeModel: 'Modelo da consulta',
      modelSame: 'o mesmo dos portões',
      modelPlaceholder: 'id do modelo',
      modelsRefresh: 'Atualizar',
      modelsLoading: 'Carregando',
      modelsHint: '{n} modelos listados pelo provedor',
      modelsError: 'A lista do provedor não está disponível, digite um id',
      tabsLabel: 'Categorias de configuração',
      tabTools: 'Ferramentas',
      tabThresholds: 'Limiares',
      tabFree: 'Consulta livre',
      sectionGates: 'Portões automáticos',
      sectionModelTools: 'Ferramentas chamáveis pelo modelo',
      modelSearchLabel: 'Buscar modelos',
      modelSearchEmpty: 'Nenhum modelo encontrado',
      modelSearchClear: 'Limpar busca',
      modelsErrorNoKey: 'Sem chave de API: só os modelos conhecidos do adaptador estão listados',
      modelsErrorEmpty: 'O provedor não listou modelos; mantenha o id atual ou digite um',
      modelsErrorBadRequest: 'Requisição inválida para a lista de modelos',
      modelsErrorForbidden: 'Origem não autorizada a listar os modelos',
      modelsErrorNotFound: 'Rota de modelos não encontrada',
      modelsErrorMethod: 'Método não permitido na rota de modelos',
    };

    const es = {
      summary: 'Herramientas, interruptores y umbrales de las compuertas y de la consulta libre',
      title: 'Umbrales',
      intro:
        'La pestaña Herramientas enciende y apaga las compuertas automáticas y elige qué herramientas puede llamar el modelo en el contexto. La pestaña Umbrales reúne las probabilidades de corte y el selector de modelo. La pestaña Consulta libre configura la herramienta de decisión general, y la compuerta de tool fit también la incluye en el catálogo que puede sugerir. Los cambios se aplican en el próximo juicio, sin reiniciar.',
      toolsEnabled: 'Ofrecer herramientas que el modelo puede llamar',
      conclusionEnabled: 'Activar el verificador de conclusión',
      conclusionSubagents: 'Ejecutar el verificador de conclusión en subagentes',
      bashRiskEnabled: 'Activar la compuerta de riesgo del shell',
      bashRiskSubagents: 'Ejecutar la compuerta de riesgo del shell en subagentes',
      injectionEnabled: 'Activar el filtro de inyección',
      injectionSubagents: 'Ejecutar el filtro de inyección en subagentes',
      toolFitEnabled: 'Activar la compuerta de tool fit',
      toolFitSubagents: 'Ejecutar la compuerta de tool fit en subagentes',
      riskScore: 'Compuerta del shell: puntuación de riesgo que bloquea (0 a 3)',
      askBelow: 'Certeza mínima del veredicto',
      conclusionBlock: 'Verificador de conclusión: "no sustentada" que devuelve el turno',
      bashScope: 'Compuerta del shell: alcance mínimo del comando',
      injectionBlock: 'Filtro de inyección: instrucción explícita que quita el bloqueo',
      injectionNote: 'Filtro de inyección: sospecha que anota el bloqueo',
      toolFitAbove: 'Tool fit: probabilidad de que una herramienta sirva a la solicitud',
      toolFitMaxTools: 'Tool fit: máximo de herramientas sugeridas por solicitud',
      toolCommandRisk: 'Riesgo del comando',
      toolCommandRiskDescription:
        'Evalúa el riesgo y el alcance de un comando de shell antes de ejecutarlo.',
      toolConclusionCheck: 'Verificar conclusión',
      toolConclusionCheckDescription:
        'Comprueba si una afirmación final está respaldada por la evidencia que envías.',
      toolInjectionScan: 'Escanear inyección',
      toolInjectionScanDescription:
        'Busca instrucciones ocultas dirigidas al lector en un texto externo.',
      toolDecide: 'Consulta libre',
      toolDecideDescription:
        'Hace una pregunta libre al modelo de decisión y devuelve probabilidades.',
      toolToolFit: 'Tool fit',
      toolToolFitDescription:
        'Clasifica las herramientas disponibles en este contexto frente a una solicitud del usuario.',
      tools: 'herramientas',
      freeConfirm: 'Consulta: certeza mínima para actuar (por debajo, preguntar al usuario)',
      freeOptions: 'Consulta: máximo de alternativas por pregunta',
      freePerMinute: 'Consulta: máximo de llamadas por minuto',
      freeStateChars: 'Consulta: máximo de caracteres del estado enviado',
      save: 'Guardar',
      saving: 'Guardando...',
      saved: 'Guardado',
      refused: 'El Host rechazó el cambio',
      failed: 'No se pudo guardar',
      reset: 'Restaurar valores predeterminados',
      dirty: 'Cambios sin guardar',
      readOnly: 'Esta entrada no se puede editar desde aquí.',
      unavailable: 'La configuración aún no está disponible.',
      percent: '%',
      score: 'de 3',
      options: 'opciones',
      perMinute: 'por minuto',
      chars: 'caracteres',
      model: 'Modelo de decisión',
      freeModel: 'Modelo de la consulta',
      modelSame: 'el mismo de las compuertas',
      modelPlaceholder: 'id del modelo',
      modelsRefresh: 'Actualizar',
      modelsLoading: 'Cargando',
      modelsHint: '{n} modelos listados por el proveedor',
      modelsError: 'La lista del proveedor no está disponible, escribe un id',
      tabsLabel: 'Categorías de configuración',
      tabTools: 'Herramientas',
      tabThresholds: 'Umbrales',
      tabFree: 'Consulta libre',
      sectionGates: 'Compuertas automáticas',
      sectionModelTools: 'Herramientas que el modelo puede llamar',
      modelSearchLabel: 'Buscar modelos',
      modelSearchEmpty: 'Ningún modelo coincide',
      modelSearchClear: 'Limpiar búsqueda',
      modelsErrorNoKey: 'Sin clave de API: solo se listan los modelos que conoce el adaptador',
      modelsErrorEmpty: 'El proveedor no listó modelos; conserva el id actual o escribe uno',
      modelsErrorBadRequest: 'Solicitud inválida para la lista de modelos',
      modelsErrorForbidden: 'Este origen no puede listar los modelos',
      modelsErrorNotFound: 'Ruta de modelos no encontrada',
      modelsErrorMethod: 'Método no permitido en la ruta de modelos',
    };

    const zh = {
      summary: '门禁和自由咨询的工具、开关与阈值',
      title: '阈值',
      intro:
        '“工具”选项卡开关自动门禁，并选择模型上下文中提供哪些可调用工具。“阈值”选项卡保存判定概率阈值和模型选择器。“自由咨询”选项卡配置通用决策工具，tool fit 门禁也会把它纳入可建议的目录。修改会在下一次判断时生效，无需重启。',
      toolsEnabled: '提供模型可调用工具',
      conclusionEnabled: '启用结论检查器',
      conclusionSubagents: '在子代理中运行结论检查器',
      bashRiskEnabled: '启用 shell 风险门禁',
      bashRiskSubagents: '在子代理中运行 shell 风险门禁',
      injectionEnabled: '启用注入过滤器',
      injectionSubagents: '在子代理中运行注入过滤器',
      toolFitEnabled: '启用 tool fit 门禁',
      toolFitSubagents: '在子代理中运行 tool fit 门禁',
      riskScore: 'Shell 门禁：触发拦截的风险评分（0 到 3）',
      askBelow: '裁决的最低确定度',
      conclusionBlock: '结论检查器：判定“无依据”并退回本轮的概率',
      bashScope: 'Shell 门禁：命令的最低范围',
      injectionBlock: '注入过滤器：明确指令而移除拦截的概率',
      injectionNote: '注入过滤器：可疑而标记拦截的概率',
      toolFitAbove: 'Tool fit：工具适合请求的概率',
      toolFitMaxTools: 'Tool fit：每次请求建议的最大工具数',
      toolCommandRisk: '命令风险',
      toolCommandRiskDescription: '在执行前评估 shell 命令的风险和范围。',
      toolConclusionCheck: '结论检查',
      toolConclusionCheckDescription: '检查最终论断是否有你提供的证据支持。',
      toolInjectionScan: '注入扫描',
      toolInjectionScanDescription: '扫描外部文本中针对读者的隐藏指令。',
      toolDecide: '自由咨询',
      toolDecideDescription: '向决策模型提出自由问题并返回概率。',
      toolToolFit: 'Tool fit',
      toolToolFitDescription: '根据用户请求对当前上下文中可用的工具进行排序。',
      tools: '个工具',
      freeConfirm: '咨询：行动前的最低确定度（低于此值则询问用户）',
      freeOptions: '咨询：每个问题最多的备选项数量',
      freePerMinute: '咨询：每分钟最多调用次数',
      freeStateChars: '咨询：最多发送的状态字符数',
      save: '保存',
      saving: '保存中...',
      saved: '已保存',
      refused: 'Host 拒绝了此更改',
      failed: '无法保存',
      reset: '恢复默认值',
      dirty: '有未保存的更改',
      readOnly: '无法在此编辑此条目。',
      unavailable: '配置尚不可用。',
      percent: '%',
      score: '共 3',
      options: '个选项',
      perMinute: '每分钟',
      chars: '字符',
      model: '决策模型',
      freeModel: '咨询模型',
      modelSame: '与门禁相同',
      modelPlaceholder: '模型 id',
      modelsRefresh: '刷新',
      modelsLoading: '加载中',
      modelsHint: '提供方列出了 {n} 个模型',
      modelsError: '提供方列表不可用，请输入 id',
      tabsLabel: '配置分类',
      tabTools: '工具',
      tabThresholds: '阈值',
      tabFree: '自由咨询',
      sectionGates: '自动门禁',
      sectionModelTools: '模型可调用工具',
      modelSearchLabel: '搜索模型',
      modelSearchEmpty: '没有匹配的模型',
      modelSearchClear: '清除搜索',
      modelsErrorNoKey: '没有 API 密钥：仅列出适配器已知的模型',
      modelsErrorEmpty: '提供方没有列出模型；请保留当前 id 或输入一个',
      modelsErrorBadRequest: '模型列表请求无效',
      modelsErrorForbidden: '此来源不允许列出模型',
      modelsErrorNotFound: '未找到模型路由',
      modelsErrorMethod: '模型路由不支持此方法',
    };

    /** Categories shown as native SegmentedTabs; each field belongs to one. */
    const CATEGORY_TOOLS = 'tools';
    const CATEGORY_THRESHOLDS = 'thresholds';
    const CATEGORY_FREE = 'free';

    const TABS = [
      { value: CATEGORY_TOOLS, labelKey: 'tabTools', id: 'systemone-tab-tools', panelId: 'systemone-panel-tools' },
      {
        value: CATEGORY_THRESHOLDS,
        labelKey: 'tabThresholds',
        id: 'systemone-tab-thresholds',
        panelId: 'systemone-panel-thresholds',
      },
      { value: CATEGORY_FREE, labelKey: 'tabFree', id: 'systemone-tab-free', panelId: 'systemone-panel-free' },
    ];

    /** Labeled subsections inside the switches tab, in display order. */
    const SECTIONS = [
      { key: 'gates', labelKey: 'sectionGates' },
      { key: 'modelTools', labelKey: 'sectionModelTools' },
    ];

    /**
     * The editable fields, in display order.
     *
     * `kind` decides the conversion and the input attributes: `percent` shows
     * 0-100 for a 0-1 value and divides on the way back, `score` shows the raw
     * 0-3 risk grade, `count` is a whole number of calls, options or
     * characters, `model` is a provider id picked from a list, and `boolean`
     * drives a native Switch with a default applied when the snapshot omits
     * the field. `unit` names the dictionary entry printed below the numeric
     * input.
     *
     * The two model fields are strings, and the list behind them comes from the
     * plugin's own route so the selector works for any provider the adapter
     * registry knows: the form never learns a provider name.
     */
    const FIELDS = [
      { key: 'conclusionEnabled', path: ['conclusion', 'enabled'], kind: 'boolean', unit: null, defaultValue: true, category: CATEGORY_TOOLS, section: 'gates' },
      { key: 'conclusionSubagents', path: ['conclusion', 'runInSubagents'], kind: 'boolean', unit: null, defaultValue: true, category: CATEGORY_TOOLS, section: 'gates' },
      { key: 'bashRiskEnabled', path: ['bashRisk', 'enabled'], kind: 'boolean', unit: null, defaultValue: true, category: CATEGORY_TOOLS, section: 'gates' },
      { key: 'bashRiskSubagents', path: ['bashRisk', 'runInSubagents'], kind: 'boolean', unit: null, defaultValue: true, category: CATEGORY_TOOLS, section: 'gates' },
      { key: 'injectionEnabled', path: ['injection', 'enabled'], kind: 'boolean', unit: null, defaultValue: true, category: CATEGORY_TOOLS, section: 'gates' },
      { key: 'injectionSubagents', path: ['injection', 'runInSubagents'], kind: 'boolean', unit: null, defaultValue: true, category: CATEGORY_TOOLS, section: 'gates' },
      { key: 'toolFitEnabled', path: ['toolFit', 'enabled'], kind: 'boolean', unit: null, defaultValue: true, category: CATEGORY_TOOLS, section: 'gates' },
      { key: 'toolFitSubagents', path: ['toolFit', 'runInSubagents'], kind: 'boolean', unit: null, defaultValue: true, category: CATEGORY_TOOLS, section: 'gates' },
      { key: 'toolsEnabled', path: ['tools', 'enabled'], kind: 'boolean', unit: null, defaultValue: true, category: CATEGORY_TOOLS, section: 'modelTools' },
      {
        key: 'toolCommandRisk',
        path: ['tools', 'commandRisk'],
        kind: 'boolean',
        unit: null,
        defaultValue: true,
        category: CATEGORY_TOOLS,
        section: 'modelTools',
        toolName: 'systemone_command_risk',
        descriptionKey: 'toolCommandRiskDescription',
        dependsOn: 'toolsEnabled',
      },
      {
        key: 'toolConclusionCheck',
        path: ['tools', 'conclusionCheck'],
        kind: 'boolean',
        unit: null,
        defaultValue: true,
        category: CATEGORY_TOOLS,
        section: 'modelTools',
        toolName: 'systemone_conclusion_check',
        descriptionKey: 'toolConclusionCheckDescription',
        dependsOn: 'toolsEnabled',
      },
      {
        key: 'toolInjectionScan',
        path: ['tools', 'injectionScan'],
        kind: 'boolean',
        unit: null,
        defaultValue: true,
        category: CATEGORY_TOOLS,
        section: 'modelTools',
        toolName: 'systemone_injection_scan',
        descriptionKey: 'toolInjectionScanDescription',
        dependsOn: 'toolsEnabled',
      },
      {
        key: 'toolDecide',
        path: ['tools', 'decide'],
        kind: 'boolean',
        unit: null,
        defaultValue: true,
        category: CATEGORY_TOOLS,
        section: 'modelTools',
        toolName: 'systemone_decide',
        descriptionKey: 'toolDecideDescription',
        dependsOn: 'toolsEnabled',
      },
      {
        key: 'toolToolFit',
        path: ['tools', 'toolFit'],
        kind: 'boolean',
        unit: null,
        defaultValue: true,
        category: CATEGORY_TOOLS,
        section: 'modelTools',
        toolName: 'systemone_tool_fit',
        descriptionKey: 'toolToolFitDescription',
        dependsOn: 'toolsEnabled',
      },
      { key: 'model', path: ['model'], kind: 'model', unit: null, category: CATEGORY_THRESHOLDS },
      { key: 'conclusionBlock', path: ['conclusion', 'blockBelow'], kind: 'percent', unit: 'percent', min: 0, max: 1, step: 0.01, category: CATEGORY_THRESHOLDS },
      { key: 'riskScore', path: ['bashRisk', 'blockAtRisk'], kind: 'score', unit: 'score', min: 0, max: 3, step: 0.1, category: CATEGORY_THRESHOLDS },
      { key: 'bashScope', path: ['bashRisk', 'scopeBelow'], kind: 'percent', unit: 'percent', min: 0, max: 1, step: 0.01, category: CATEGORY_THRESHOLDS },
      { key: 'injectionBlock', path: ['injection', 'blockAbove'], kind: 'percent', unit: 'percent', min: 0, max: 1, step: 0.01, category: CATEGORY_THRESHOLDS },
      { key: 'injectionNote', path: ['injection', 'noteAbove'], kind: 'percent', unit: 'percent', min: 0, max: 1, step: 0.01, category: CATEGORY_THRESHOLDS },
      { key: 'askBelow', path: ['askBelow'], kind: 'percent', unit: 'percent', min: 0, max: 1, step: 0.01, category: CATEGORY_THRESHOLDS },
      { key: 'toolFitAbove', path: ['toolFit', 'fitAbove'], kind: 'percent', unit: 'percent', min: 0, max: 1, step: 0.01, category: CATEGORY_THRESHOLDS },
      { key: 'toolFitMaxTools', path: ['toolFit', 'maxTools'], kind: 'count', unit: 'tools', min: 1, max: 10, step: 1, category: CATEGORY_THRESHOLDS },
      { key: 'freeModel', path: ['free', 'model'], kind: 'model', unit: null, inherit: true, category: CATEGORY_FREE },
      { key: 'freeConfirm', path: ['free', 'confirmBelow'], kind: 'percent', unit: 'percent', min: 0, max: 1, step: 0.01, category: CATEGORY_FREE },
      { key: 'freeOptions', path: ['free', 'maxOptions'], kind: 'count', unit: 'options', min: 2, max: 10, step: 1, category: CATEGORY_FREE },
      { key: 'freePerMinute', path: ['free', 'maxPerMinute'], kind: 'count', unit: 'perMinute', min: 1, max: 200, step: 1, category: CATEGORY_FREE },
      { key: 'freeStateChars', path: ['free', 'maxStateChars'], kind: 'count', unit: 'chars', min: 500, max: 40000, step: 100, category: CATEGORY_FREE },
    ];

    /** Where the model list comes from; the prefix is the plugin's own route. */
    const MODELS_URL = '/systemone-tools/models';

    /**
     * Known route errors, mapped from both the error message the model route
     * returns and the error codes used by the route's HTTP fence.
     */
    const MODEL_ERROR_BY_MESSAGE = {
      'no API key: only the ids the adapter knows are listed': 'modelsErrorNoKey',
      'the provider listed no models; keep the current id or type one': 'modelsErrorEmpty',
      'invalid URL': 'modelsErrorBadRequest',
      'unknown route': 'modelsErrorNotFound',
      'untrusted origin': 'modelsErrorForbidden',
      'use GET': 'modelsErrorMethod',
    };

    const MODEL_ERROR_BY_CODE = {
      'bad-request': 'modelsErrorBadRequest',
      'not-found': 'modelsErrorNotFound',
      'forbidden': 'modelsErrorForbidden',
      'method-not-allowed': 'modelsErrorMethod',
      'no-api-key': 'modelsErrorNoKey',
      'empty-models': 'modelsErrorEmpty',
      'provider-no-models': 'modelsErrorEmpty',
    };

    /** Read a nested value without trusting intermediate objects. */
    function at(value, path) {
      let cursor = value;
      for (const key of path) {
        if (cursor === null || typeof cursor !== 'object') return undefined;
        cursor = cursor[key];
      }
      return cursor;
    }

    /** Snapshot to input strings; empty when the field has no value yet. */
    function readDraft(state) {
      const draft = {};
      for (const field of FIELDS) {
        const value = at(state?.value, field.path);
        if (field.kind === 'model') {
          draft[field.key] = typeof value === 'string' ? value : '';
          continue;
        }
        if (field.kind === 'boolean') {
          draft[field.key] = typeof value === 'boolean' ? value : field.defaultValue !== false;
          continue;
        }
        if (typeof value !== 'number' || !Number.isFinite(value)) {
          draft[field.key] = '';
          continue;
        }
        draft[field.key] = field.kind === 'percent' ? String(Math.round(value * 1000) / 10) : String(value);
      }
      return draft;
    }

    /** Input string back to the config value, clamped to the declared range. */
    function toValue(field, raw) {
      if (field.kind === 'model') return String(raw ?? '').trim();
      if (field.kind === 'boolean') return Boolean(raw);
      const parsed = Number(String(raw).replace(',', '.'));
      if (!Number.isFinite(parsed)) return undefined;
      if (field.kind === 'percent') {
        const value = Math.min(field.max, Math.max(field.min, parsed / 100));
        return Math.round(value * 1000) / 1000;
      }
      if (field.kind === 'count') return Math.min(field.max, Math.max(field.min, Math.round(parsed)));
      return Math.min(field.max, Math.max(field.min, Math.round(parsed * 1000) / 1000));
    }

    /** Operations for every field whose input differs from the current value. */
    function changes(draft, state) {
      const ops = [];
      for (const field of FIELDS) {
        const value = toValue(field, draft[field.key]);
        if (value === undefined) continue;
        const current = at(state?.value, field.path);
        const effective =
          field.kind === 'boolean' && typeof current !== 'boolean' ? field.defaultValue : current;
        if (value === effective) continue;
        ops.push({ op: 'set', path: field.path, value });
      }
      return ops;
    }

    /**
     * Model options for one selector.
     *
     * The provider list comes first after the inherit option, unless the
     * current value is missing from it: then the current value is preserved at
     * the top so a config is never hidden by a stale list. `freeModel` carries
     * the empty inherit option, labelled with `modelSame`.
     */
    function buildModelOptions(field, value, ids, t) {
      const current = typeof value === 'string' ? value : '';
      const options = [];
      const seen = new Set();
      if (field.inherit === true) {
        options.push({ value: '', label: t('modelSame') });
        seen.add('');
      }
      if (current.length > 0 && !seen.has(current)) {
        options.push({ value: current, label: current });
        seen.add(current);
      }
      for (const id of ids) {
        if (!seen.has(id)) {
          options.push({ value: id, label: id });
          seen.add(id);
        }
      }
      return options;
    }

    /**
     * Localized text for a model-list error.
     *
     * Known route messages and codes get their own dictionary entry. Anything
     * else keeps the localized generic message and appends the technical detail
     * as a suffix, so a provider failure still stays diagnosable.
     */
    function modelErrorText(error, t) {
      if (error === null || error === undefined) return '';
      let code = null;
      let message = '';
      if (typeof error === 'string') {
        message = error;
      } else if (typeof error === 'object') {
        code = typeof error.code === 'string' ? error.code : null;
        message = typeof error.message === 'string' ? error.message : '';
      } else {
        message = String(error);
      }
      const knownByMessage = message !== '' ? MODEL_ERROR_BY_MESSAGE[message] : undefined;
      const knownByCode = code !== null ? MODEL_ERROR_BY_CODE[code] : undefined;
      const key = knownByMessage ?? knownByCode ?? null;
      if (key !== null) {
        if (code !== null && knownByCode === undefined && message !== '') {
          return `${t(key)}: ${message}`;
        }
        return t(key);
      }
      const base = t('modelsError');
      const detail = [code, message].filter(function (part) {
        return typeof part === 'string' && part.length > 0;
      }).join(': ');
      return detail === '' ? base : `${base}: ${detail}`;
    }

    /**
     * Searchable single-select field, adapted from the plugin standards asset.
     *
     * It stays a plain factory so the lazy-CJS client carries no separate
     * import. The trigger is the native Button, the dropdown is the native
     * Menu, and every visible string comes from the caller's locale dictionary.
     */
    function createSearchableSelect({ React: runtime, Menu: NativeMenu, Button: NativeButton }) {
      const create = runtime.createElement;

      function filterOptions(options, query) {
        const needle = normalizeText(query);
        if (needle === '') return options;
        return options.filter(function (option) {
          return normalizeText(option.label).includes(needle);
        });
      }

      function normalizeText(value) {
        return String(value ?? '')
          .normalize('NFD')
          .replace(/[\u0300-\u036f]/g, '')
          .toLocaleLowerCase();
      }

      function SearchableSelect({
        label,
        value,
        options,
        onChange,
        placeholder,
        searchLabel,
        emptyMessage,
        clearLabel,
        disabled = false,
        portal = false,
      }) {
        const [open, setOpen] = runtime.useState(false);
        const [query, setQuery] = runtime.useState('');
        const selected = options.find(function (option) {
          return option.value === value;
        });
        const visible = filterOptions(options, query);
        const items = visible.map(function (option) {
          return {
            id: String(option.value),
            label: option.label,
            disabled: option.disabled === true,
          };
        });

        function close() {
          setOpen(false);
          setQuery('');
        }

        const anchor = create(
          NativeButton,
          {
            variant: 'outline',
            'aria-label': label,
            'aria-haspopup': 'menu',
            'aria-expanded': open,
            disabled,
            onClick: function () {
              if (open) close();
              else {
                setQuery('');
                setOpen(true);
              }
            },
            style: triggerStyle,
          },
          selected === undefined ? placeholder : selected.label,
        );

        return create(
          'div',
          { style: fieldStyle, 'data-searchable-select': true },
          create('span', { style: labelStyle }, label),
          create(NativeMenu, {
            open,
            anchor,
            items,
            selectedId: selected === undefined ? undefined : String(selected.value),
            onSelect: function (id) {
              const next = options.find(function (option) {
                return String(option.value) === id;
              });
              if (next !== undefined) onChange(next.value);
              close();
            },
            onClose: close,
            search: {
              label: searchLabel,
              value: query,
              onChange: setQuery,
              clearLabel,
              emptyMessage,
            },
            maxVisibleRows: 10,
            portal,
            align: 'start',
            side: 'bottom',
          }),
        );
      }

      return SearchableSelect;
    }

    const fieldStyle = { display: 'flex', flexDirection: 'column', gap: 4 };
    const labelStyle = { fontSize: 12.5, color: 'var(--dsw-alias-label-secondary)' };
    const triggerStyle = { width: '100%', justifyContent: 'flex-start', textAlign: 'left' };

    const SearchableSelect = createSearchableSelect({ React, Menu, Button });

    const styles = {
      panel: { display: 'flex', flexDirection: 'column', gap: '14px', marginTop: '14px', color: 'var(--dsw-alias-label-primary)' },
      intro: { margin: '0', color: 'var(--dsw-alias-label-secondary)', fontSize: '13px', lineHeight: 1.5, maxWidth: '62ch' },
      tabpanel: { display: 'flex', flexDirection: 'column', gap: '12px' },
      section: { display: 'flex', flexDirection: 'column', gap: '10px' },
      sectionTitle: {
        margin: '4px 0 0',
        fontSize: '13px',
        fontWeight: 600,
        color: 'var(--dsw-alias-label-primary)',
      },
      field: fieldStyle,
      switchRow: { display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: '12px' },
      switchText: { display: 'flex', flexDirection: 'column', gap: '2px', minWidth: 0 },
      label: labelStyle,
      numberInput: { width: '8em' },
      helper: { fontSize: '12px', color: 'var(--dsw-alias-label-tertiary)', margin: '0' },
      error: { fontSize: '12px', color: 'var(--dsw-alias-state-error-primary)', margin: '0' },
      modelMeta: { display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' },
      actions: { display: 'flex', gap: '10px', alignItems: 'center', marginTop: '6px', flexWrap: 'wrap' },
      status: { fontSize: '12px', color: 'var(--dsw-alias-label-tertiary)' },
      note: { fontSize: '12px', color: 'var(--dsw-alias-label-tertiary)', margin: '0' },
    };

    /**
     * Model list for the selector.
     *
     * The host owns the key, so the browser asks the plugin's route for the ids
     * the configured provider serves. When that answer is unusable (no key, no
     * network, a provider that lists nothing) the field degrades to a native
     * text input instead of hiding the option.
     */
    function useModels() {
      const [models, setModels] = React.useState({ ids: [], error: null, loading: true, at: 0 });

      const load = React.useCallback(function (refresh) {
        setModels(function (current) {
          return { ...current, loading: true };
        });
        fetch(MODELS_URL + (refresh === true ? '?refresh=1' : ''), { headers: { accept: 'application/json' } })
          .then(function (response) {
            return response.json().then(
              function (payload) {
                return { ok: response.ok, status: response.status, payload };
              },
              function () {
                return { ok: response.ok, status: response.status, payload: null };
              },
            );
          })
          .then(function (answer) {
            const payload = answer.payload;
            const rawError = payload !== null && typeof payload === 'object' ? payload.error : undefined;
            let error = null;
            if (typeof rawError === 'string') {
              error = rawError;
            } else if (rawError !== null && typeof rawError === 'object') {
              error = {
                code: typeof rawError.code === 'string' ? rawError.code : null,
                message: typeof rawError.message === 'string' ? rawError.message : null,
              };
            } else if (answer.ok === false) {
              error = `HTTP ${answer.status}`;
            }
            setModels({
              ids: Array.isArray(payload?.models)
                ? payload.models.filter(function (id) {
                    return typeof id === 'string';
                  })
                : [],
              error,
              loading: false,
              at: Date.now(),
            });
          })
          .catch(function (error) {
            setModels({ ids: [], error: String(error?.message ?? error), loading: false, at: Date.now() });
          });
      }, []);

      React.useEffect(
        function () {
          load(false);
        },
        [load],
      );

      return { models, load };
    }

    /** Text below the model selector: count while healthy, localized error otherwise. */
    function modelHintText(models, t) {
      if (models.error !== null) return modelErrorText(models.error, t);
      if (models.ids.length === 0) return '';
      return t('modelsHint').replace('{n}', String(models.ids.length));
    }

    function RowConfigPage(props) {
      const { view, form, t } = props;
      const state = form?.state;
      const [draft, setDraft] = React.useState(function () {
        return readDraft(state);
      });
      const [status, setStatus] = React.useState('idle');
      const [activeTab, setActiveTab] = React.useState(TABS[0].value);
      const { models, load: loadModels } = useModels();

      const revision = state?.revision;
      React.useEffect(
        function () {
          setDraft(readDraft(state));
          setStatus('idle');
        },
        [revision],
      );

      if (view === 'summary') return h('span', null, t('summary'));
      if (form === undefined) return h('p', { style: styles.note }, t('unavailable'));

      const editable = state?.writable === true && status !== 'saving';
      const pending = changes(draft, state);

      function setField(key, value) {
        setDraft(function (current) {
          const next = { ...current };
          next[key] = value;
          return next;
        });
        setStatus('idle');
      }

      function inputChange(key) {
        return function (event) {
          setField(key, event.target.value);
        };
      }

      function save() {
        const ops = changes(draft, state);
        if (ops.length === 0) return;
        setStatus('saving');
        Promise.resolve(form.mutate(ops, state.revision)).then(
          function (accepted) {
            setStatus(accepted === false ? 'refused' : 'saved');
          },
          function () {
            setStatus('failed');
          },
        );
      }

      function reset() {
        setStatus('saving');
        const ops = FIELDS.map(function (field) {
          return { op: 'unset', path: field.path };
        });
        Promise.resolve(form.mutate(ops, state.revision)).then(
          function (accepted) {
            setStatus(accepted === false ? 'refused' : 'saved');
          },
          function () {
            setStatus('failed');
          },
        );
      }

      function renderModelField(field, id, current) {
        const fallback = models.ids.length === 0 && field.inherit !== true;
        const hint = modelHintText(models, t);
        const hintStyle = models.error === null ? styles.helper : styles.error;
        const options = fallback ? [] : buildModelOptions(field, current, models.ids, t);
        const useFallback = fallback || options.length === 0;

        const control = useFallback
          ? h(Input, {
              id,
              value: current,
              disabled: !editable,
              placeholder: t('modelPlaceholder'),
              onChange: inputChange(field.key),
            })
          : h(SearchableSelect, {
              label: t(field.key),
              value: current,
              options,
              onChange: function (next) {
                setField(field.key, next);
              },
              placeholder: t('modelPlaceholder'),
              searchLabel: t('modelSearchLabel'),
              emptyMessage: t('modelSearchEmpty'),
              clearLabel: t('modelSearchClear'),
              disabled: !editable,
            });

        return h(
          'div',
          { key: field.key, style: styles.field, 'data-field': field.key },
          useFallback ? h('label', { htmlFor: id, style: styles.label }, t(field.key)) : null,
          control,
          h(
            'div',
            { style: styles.modelMeta },
            hint === ''
              ? null
              : h(
                  'span',
                  {
                    style: hintStyle,
                    'data-model-hint': models.error === null ? 'info' : 'error',
                    'aria-live': 'polite',
                  },
                  hint,
                ),
            h(
              Button,
              {
                variant: 'outline',
                size: 'sm',
                disabled: !editable || models.loading,
                onClick: function () {
                  loadModels(true);
                },
              },
              models.loading ? t('modelsLoading') : t('modelsRefresh'),
            ),
          ),
        );
      }

      function renderNumberField(field, id) {
        const unit = field.unit === null ? '' : t(field.unit);
        return h(
          'div',
          { key: field.key, style: styles.field, 'data-field': field.key },
          h('label', { htmlFor: id, style: styles.label }, t(field.key)),
          h(Input, {
            id,
            type: 'number',
            inputMode: 'decimal',
            style: styles.numberInput,
            value: draft[field.key] ?? '',
            min: field.kind === 'percent' ? 0 : field.min,
            max: field.kind === 'percent' ? 100 : field.max,
            step: field.kind === 'percent' ? 1 : field.step,
            disabled: !editable,
            onChange: inputChange(field.key),
          }),
          unit === '' ? null : h('span', { style: styles.helper }, unit),
        );
      }

      function renderBooleanField(field, id) {
        const description = field.descriptionKey === undefined ? '' : t(field.descriptionKey);
        const disabled =
          !editable || (field.dependsOn !== undefined && draft[field.dependsOn] === false);
        return h(
          'div',
          {
            key: field.key,
            style: styles.switchRow,
            'data-field': field.key,
            ...(field.toolName === undefined ? {} : { 'data-tool': field.toolName }),
          },
          h(
            'div',
            { style: styles.switchText },
            h('span', { id: id + '-label', style: styles.label }, t(field.key)),
            description === ''
              ? null
              : h(
                  'span',
                  { style: styles.helper, 'data-tool-description': true },
                  description,
                ),
          ),
          h(Switch, {
            id,
            checked: draft[field.key] === true,
            onChange: function (next) {
              setField(field.key, Boolean(next));
            },
            label: t(field.key),
            disabled,
          }),
        );
      }

      function renderField(field) {
        const id = 'systemone-' + field.key;
        if (field.kind === 'model') {
          return renderModelField(field, id, draft[field.key] ?? '');
        }
        if (field.kind === 'boolean') {
          return renderBooleanField(field, id);
        }
        return renderNumberField(field, id);
      }

      const tabItems = TABS.map(function (tab) {
        return {
          value: tab.value,
          label: t(tab.labelKey),
          id: tab.id,
          panelId: tab.panelId,
        };
      });
      const activeTabDef =
        TABS.find(function (tab) {
          return tab.value === activeTab;
        }) ?? TABS[0];
      const tabFields = FIELDS.filter(function (field) {
        return field.category === activeTabDef.value;
      });
      const tabContent =
        activeTabDef.value === CATEGORY_TOOLS
          ? SECTIONS.map(function (sectionDef) {
              const fields = tabFields.filter(function (field) {
                return field.section === sectionDef.key;
              });
              if (fields.length === 0) return null;
              return h(
                'div',
                { key: sectionDef.key, style: styles.section },
                h('h3', { style: styles.sectionTitle }, t(sectionDef.labelKey)),
                fields.map(renderField),
              );
            })
          : tabFields.map(renderField);

      const statusText =
        status === 'saved'
          ? t('saved')
          : status === 'saving'
            ? t('saving')
            : status === 'refused'
              ? t('refused')
              : status === 'failed'
                ? t('failed')
                : pending.length > 0
                  ? t('dirty')
                  : '';

      return h(
        'div',
        { style: styles.panel, 'data-systemone-config': true },
        h('p', { style: styles.intro }, t('intro')),
        h(SegmentedTabs, {
          items: tabItems,
          value: activeTab,
          onChange: setActiveTab,
          label: t('tabsLabel'),
        }),
        h(
          'div',
          {
            role: 'tabpanel',
            id: activeTabDef.panelId,
            'aria-labelledby': activeTabDef.id,
            style: styles.tabpanel,
          },
          tabContent,
        ),
        state?.writable === true
          ? null
          : h('p', { style: styles.note }, t('readOnly')),
        h(
          'div',
          { style: styles.actions },
          h(
            Button,
            {
              variant: 'primary',
              disabled: !editable || pending.length === 0,
              onClick: save,
            },
            t('save'),
          ),
          h(
            Button,
            {
              variant: 'outline',
              disabled: !editable,
              onClick: reset,
            },
            t('reset'),
          ),
          h('span', { style: styles.status, role: 'status' }, statusText),
        ),
      );
    }

    /** Mount the page while the Plugins slot exists. */
    function apply(ctx) {
      ctx.effect(
        function () {
          return ctx.locale.register(NS, { en, pt, es, zh });
        },
        'systemone-tools: dictionaries',
      );
      ctx.slots.inject('plugins.row.config', function () {
        return ctx.slots.register(
          {
            name: 'plugins.row.config',
            key: ROW_KEY,
            locale: NS,
          },
          RowConfigPage,
        );
      });
    }

    return {
      inject: ['slots', 'locale'],
      apply,
      helpers: {
        TABS,
        FIELDS,
        buildModelOptions,
        modelErrorText,
        MODEL_ERROR_BY_MESSAGE,
        MODEL_ERROR_BY_CODE,
      },
    };
  },
});
