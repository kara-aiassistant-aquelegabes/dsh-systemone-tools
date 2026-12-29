/**
 * Locale dictionaries of the plugin audit panel and its switches.
 *
 * Kept apart from the main dictionaries so both files stay within the
 * source length ceiling; the entry module merges them per language.
 */

/** auditEn audit dictionary. */
export const auditEn: Record<string, string> = {
  tabPlugins: 'Plugins',
  sectionExternalContent: 'External content',
  sectionPluginTools: 'Plugin audit tool',
  cleanFetchEnabled: 'Clean HTTP fetch provider',
  cleanFetchEnabledDescription:
    'Removes advertising, newsletter and app-promotion blocks before the page reaches the model, and caps the body after cleaning. Independent from the gates master switch; point web.fetchProvider at systemone-clean-http to use it.',
  webSearchExaEnabled: 'Exa web search provider',
  webSearchExaEnabledDescription:
    'Registers the Exa search provider as systemone-exa. Can incur Exa charges and needs the configured EXA_API_KEY. Independent from the gates master switch; point web.searchProvider at systemone-exa to use it.',
  toolPluginAudit: 'Plugin audit',
  toolPluginAuditDescription:
    'Statically audits installed plugins: capabilities, red lines, injections, provenance and evidence. Runs no model and writes nothing.',
  auditTitle: 'Plugin audit',
  auditHint:
    'Static capability disclosure for the plugins installed in this profile. Facts with file and line evidence, not a safety verdict: clear means nothing was detected in this pass.',
  auditLoading: 'Loading plugin audit...',
  auditError: 'Could not load the plugin audit',
  auditEmpty: 'No installed plugins were reported by this profile.',
  auditRefresh: 'Refresh plugin audit',
  auditVerdictRed: 'Red line',
  auditVerdictReview: 'Review',
  auditVerdictClear: 'Nothing detected',
  auditVerdictUnknown: 'Could not read',
  auditRedLines: 'Red lines',
  auditCapabilities: 'Capabilities',
  auditInjections: 'Injections',
  auditProvenance: 'Provenance',
  auditPinned: 'pinned',
  auditUnpinned: 'unpinned',
  auditScripts: 'Install scripts',
  auditEvidence: 'Evidence',
  auditNotes: 'Scan notes',
  auditErrors: 'Errors',
  auditNone: 'None detected',
  auditDetails: 'Details',
  auditHide: 'Hide',
};

/** auditPt audit dictionary. */
export const auditPt: Record<string, string> = {
  tabPlugins: 'Plugins',
  sectionExternalContent: 'Conteúdo externo',
  sectionPluginTools: 'Ferramenta de auditoria de plugins',
  cleanFetchEnabled: 'Provedor de obtenção HTTP limpa',
  cleanFetchEnabledDescription:
    'Remove blocos de publicidade, newsletter e divulgação de aplicativo antes de a página chegar ao modelo, e limita o corpo depois da limpeza. Independente do interruptor mestre dos portões; aponte web.fetchProvider para systemone-clean-http para usar.',
  webSearchExaEnabled: 'Provedor de busca web Exa',
  webSearchExaEnabledDescription:
    'Registra o provedor de busca Exa como systemone-exa. Pode gerar cobranças da Exa e precisa da chave EXA_API_KEY configurada. Independente do interruptor mestre dos portões; aponte web.searchProvider para systemone-exa para usar.',
  toolPluginAudit: 'Auditoria de plugins',
  toolPluginAuditDescription:
    'Audita plugins instalados de forma estática: capacidades, linhas vermelhas, injeções, origem e evidências. Não chama modelo nem escreve nada.',
  auditTitle: 'Auditoria de plugins',
  auditHint:
    'Divulgação estática de capacidades dos plugins instalados neste perfil. Fatos com evidência em arquivo e linha, não um veredito de segurança: nada detectado significa que esta varredura não achou nada.',
  auditLoading: 'Carregando auditoria de plugins...',
  auditError: 'Não foi possível carregar a auditoria de plugins',
  auditEmpty: 'Este perfil não informou nenhum plugin instalado.',
  auditRefresh: 'Atualizar auditoria de plugins',
  auditVerdictRed: 'Linha vermelha',
  auditVerdictReview: 'Revisar',
  auditVerdictClear: 'Nada detectado',
  auditVerdictUnknown: 'Não foi possível ler',
  auditRedLines: 'Linhas vermelhas',
  auditCapabilities: 'Capacidades',
  auditInjections: 'Injeções',
  auditProvenance: 'Origem',
  auditPinned: 'versão fixada',
  auditUnpinned: 'versão móvel',
  auditScripts: 'Scripts de instalação',
  auditEvidence: 'Evidências',
  auditNotes: 'Notas da varredura',
  auditErrors: 'Erros',
  auditNone: 'Nada detectado',
  auditDetails: 'Detalhes',
  auditHide: 'Ocultar',
};

/** auditEs audit dictionary. */
export const auditEs: Record<string, string> = {
  tabPlugins: 'Plugins',
  sectionExternalContent: 'Contenido externo',
  sectionPluginTools: 'Herramienta de auditoría de plugins',
  cleanFetchEnabled: 'Proveedor de obtención HTTP limpia',
  cleanFetchEnabledDescription:
    'Elimina bloques de publicidad, boletines y promoción de aplicaciones antes de que la página llegue al modelo, y limita el cuerpo después de limpiar. Independiente del interruptor maestro de las compuertas; apunta web.fetchProvider a systemone-clean-http para usarlo.',
  webSearchExaEnabled: 'Proveedor de búsqueda web Exa',
  webSearchExaEnabledDescription:
    'Registra el proveedor de búsqueda Exa como systemone-exa. Puede generar cargos de Exa y necesita la clave EXA_API_KEY configurada. Independiente del interruptor maestro de las compuertas; apunta web.searchProvider a systemone-exa para usarlo.',
  toolPluginAudit: 'Auditoría de plugins',
  toolPluginAuditDescription:
    'Audita plugins instalados de forma estática: capacidades, líneas rojas, inyecciones, procedencia y evidencia. No llama al modelo ni escribe nada.',
  auditTitle: 'Auditoría de plugins',
  auditHint:
    'Divulgación estática de capacidades de los plugins instalados en este perfil. Hechos con evidencia en archivo y línea, no un veredicto de seguridad: sin detección significa que este escaneo no encontró nada.',
  auditLoading: 'Cargando auditoría de plugins...',
  auditError: 'No se pudo cargar la auditoría de plugins',
  auditEmpty: 'Este perfil no informó ningún plugin instalado.',
  auditRefresh: 'Actualizar auditoría de plugins',
  auditVerdictRed: 'Línea roja',
  auditVerdictReview: 'Revisar',
  auditVerdictClear: 'Sin detección',
  auditVerdictUnknown: 'No se pudo leer',
  auditRedLines: 'Líneas rojas',
  auditCapabilities: 'Capacidades',
  auditInjections: 'Inyecciones',
  auditProvenance: 'Procedencia',
  auditPinned: 'versión fijada',
  auditUnpinned: 'versión móvil',
  auditScripts: 'Scripts de instalación',
  auditEvidence: 'Evidencia',
  auditNotes: 'Notas del escaneo',
  auditErrors: 'Errores',
  auditNone: 'Sin detección',
  auditDetails: 'Detalles',
  auditHide: 'Ocultar',
};

/** auditZh audit dictionary. */
export const auditZh: Record<string, string> = {
  tabPlugins: '插件',
  sectionExternalContent: '外部内容',
  sectionPluginTools: '插件审计工具',
  cleanFetchEnabled: 'Clean HTTP 获取提供程序',
  cleanFetchEnabledDescription:
    '在页面到达模型之前删除广告、订阅和应用推广区块，并在清理后限制正文长度。它与门禁总开关相互独立；请将 web.fetchProvider 指向 systemone-clean-http 以启用。',
  webSearchExaEnabled: 'Exa 网络搜索提供程序',
  webSearchExaEnabledDescription:
    '将 Exa 搜索提供程序注册为 systemone-exa。可能会产生 Exa 费用，并需要已配置的 EXA_API_KEY。它与门禁总开关相互独立；请将 web.searchProvider 指向 systemone-exa 以启用。',
  toolPluginAudit: '插件审计',
  toolPluginAuditDescription:
    '静态审计已安装插件：能力、红线、注入、来源和证据。不调用模型，也不写入任何内容。',
  auditTitle: '插件审计',
  auditHint:
    '本配置文件中已安装插件的静态能力披露。提供文件和行号证据的事实，不是安全结论：未检测到表示本次扫描没有发现。',
  auditLoading: '正在加载插件审计...',
  auditError: '无法加载插件审计',
  auditEmpty: '此配置文件未报告任何已安装插件。',
  auditRefresh: '刷新插件审计',
  auditVerdictRed: '红线',
  auditVerdictReview: '需要复核',
  auditVerdictClear: '未检测到',
  auditVerdictUnknown: '无法读取',
  auditRedLines: '红线',
  auditCapabilities: '能力',
  auditInjections: '注入',
  auditProvenance: '来源',
  auditPinned: '已锁定版本',
  auditUnpinned: '未锁定版本',
  auditScripts: '安装脚本',
  auditEvidence: '证据',
  auditNotes: '扫描说明',
  auditErrors: '错误',
  auditNone: '未检测到',
  auditDetails: '详情',
  auditHide: '隐藏',
};
