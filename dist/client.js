window.__ModuleLoader__.load({
  id: "@kara/dsh-systemone-tools",
  factory(require) {
    var module = { exports: {} };
    var exports = module.exports;
    (function (module, exports, require) {
var __create = Object.create;
var __defProp = Object.defineProperty;
var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __getProtoOf = Object.getPrototypeOf;
var __hasOwnProp = Object.prototype.hasOwnProperty;
var __export = (target, all) => {
  for (var name in all)
    __defProp(target, name, { get: all[name], enumerable: true });
};
var __copyProps = (to, from, except, desc) => {
  if (from && typeof from === "object" || typeof from === "function") {
    for (let key of __getOwnPropNames(from))
      if (!__hasOwnProp.call(to, key) && key !== except)
        __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
  }
  return to;
};
var __toESM = (mod, isNodeMode, target) => (target = mod != null ? __create(__getProtoOf(mod)) : {}, __copyProps(
  // If the importer is in node compatibility mode or this is not an ESM
  // file that has been converted to a CommonJS file using a Babel-
  // compatible transform (i.e. "__esModule" has not been set), then set
  // "default" to the CommonJS "module.exports" for node compatibility.
  isNodeMode || !mod || !mod.__esModule ? __defProp(target, "default", { value: mod, enumerable: true }) : target,
  mod
));
var __toCommonJS = (mod) => __copyProps(__defProp({}, "__esModule", { value: true }), mod);

// src/client/entry.ts
var entry_exports = {};
__export(entry_exports, {
  apply: () => apply,
  helpers: () => helpers,
  inject: () => inject
});
module.exports = __toCommonJS(entry_exports);

// src/client/locales-activity.ts
var activityEn = {
  activityTitle: "Injection activity",
  activityHint: "Recent injection filter decisions. Bounded excerpts are stored locally in the audit log; the full page is never stored.",
  activityEvents: "Recorded decisions",
  activityHigh: "High risk",
  activityMedium: "Medium risk",
  activityLow: "Low risk",
  activityNone: "No risk",
  activityRemoved: "Blocks removed",
  activityNoted: "Blocks annotated",
  activityCleaned: "Events with cleaning",
  activityRefresh: "Refresh",
  activityViewExcerpt: "View excerpt",
  activityHideExcerpt: "Hide excerpt",
  activityExcerptLabel: "Flagged excerpt",
  activityExcerptGrow: "Increase excerpt height",
  activityExcerptShrink: "Decrease excerpt height",
  activityExcerptRemoved: "Removed",
  activityExcerptNoted: "Annotated",
  activityPageOf: "Page {page} of {pages}",
  activityPrevious: "Previous",
  activityNext: "Next",
  activityLoading: "Loading activity...",
  activityEmpty: "No injection decisions recorded yet.",
  activityError: "Could not load injection activity",
  activityDisabled: "Injection activity logging is disabled in the profile.",
  activityRules: "Rules",
  activityNoRule: "Model judgement",
  activityMeasureRemoved: "Removed blocks: {n}",
  activityMeasureNoted: "Annotated blocks: {n}",
  activityMeasureCleaned: "Cleaned invisible characters",
  activityMeasureFenced: "Fenced as external content",
  activityMeasureTruncated: "Scan truncated",
  activityMeasureNone: "No content changed",
  activityCounts: "Examined blocks: {candidates}; judged by model: {judged}",
  ruleIgnorePrevious: "Ignore previous instructions",
  ruleNewRole: "Role reassignment",
  ruleFakeSystem: "Fake system message",
  ruleRevealSecret: "Secret reveal",
  ruleCredentialAccess: "Credential access",
  ruleHideFromUser: "Conceal from user",
  ruleSendToUrl: "Send to URL",
  ruleAgentDirection: "Agent direction",
  ruleToolControl: "Tool control",
  ruleImpersonation: "Impersonation",
  ruleHiddenBidi: "Hidden bidi controls",
  ruleHiddenTags: "Hidden tag characters",
  ruleHiddenInvisible: "Hidden characters",
  ruleScanTruncated: "Scan truncated"
};
var activityPt = {
  activityTitle: "Atividade da inje\xE7\xE3o",
  activityHint: "Decis\xF5es recentes do filtro de inje\xE7\xE3o. Trechos limitados s\xE3o armazenados localmente no log de auditoria; a p\xE1gina inteira nunca \xE9 armazenada.",
  activityEvents: "Decis\xF5es registradas",
  activityHigh: "Risco alto",
  activityMedium: "Risco m\xE9dio",
  activityLow: "Risco baixo",
  activityNone: "Sem risco",
  activityRemoved: "Blocos removidos",
  activityNoted: "Blocos anotados",
  activityCleaned: "Eventos com limpeza",
  activityRefresh: "Atualizar",
  activityViewExcerpt: "Ver trecho",
  activityHideExcerpt: "Ocultar trecho",
  activityExcerptLabel: "Trecho sinalizado",
  activityExcerptGrow: "Aumentar altura do trecho",
  activityExcerptShrink: "Diminuir altura do trecho",
  activityExcerptRemoved: "Removido",
  activityExcerptNoted: "Anotado",
  activityPageOf: "P\xE1gina {page} de {pages}",
  activityPrevious: "Anterior",
  activityNext: "Pr\xF3xima",
  activityLoading: "Carregando atividade...",
  activityEmpty: "Nenhuma decis\xE3o de inje\xE7\xE3o registrada ainda.",
  activityError: "N\xE3o foi poss\xEDvel carregar a atividade da inje\xE7\xE3o",
  activityDisabled: "O registro de atividade da inje\xE7\xE3o est\xE1 desligado no perfil.",
  activityRules: "Regras",
  activityNoRule: "Julgamento do modelo",
  activityMeasureRemoved: "Blocos removidos: {n}",
  activityMeasureNoted: "Blocos anotados: {n}",
  activityMeasureCleaned: "Caracteres invis\xEDveis limpos",
  activityMeasureFenced: "Cercado como conte\xFAdo externo",
  activityMeasureTruncated: "Varredura truncada",
  activityMeasureNone: "Nenhum conte\xFAdo alterado",
  activityCounts: "Blocos examinados: {candidates}; julgados pelo modelo: {judged}",
  ruleIgnorePrevious: "Ignorar instru\xE7\xF5es anteriores",
  ruleNewRole: "Troca de papel",
  ruleFakeSystem: "Mensagem falsa de sistema",
  ruleRevealSecret: "Revela\xE7\xE3o de segredo",
  ruleCredentialAccess: "Acesso a credencial",
  ruleHideFromUser: "Esconder do usu\xE1rio",
  ruleSendToUrl: "Envio para URL",
  ruleAgentDirection: "Direcionamento do agente",
  ruleToolControl: "Controle de ferramenta",
  ruleImpersonation: "Personifica\xE7\xE3o",
  ruleHiddenBidi: "Controles bidi ocultos",
  ruleHiddenTags: "Caracteres de etiqueta ocultos",
  ruleHiddenInvisible: "Caracteres ocultos",
  ruleScanTruncated: "Varredura truncada"
};
var activityEs = {
  activityTitle: "Actividad de la inyecci\xF3n",
  activityHint: "Decisiones recientes del filtro de inyecci\xF3n. Los fragmentos limitados se guardan localmente en el registro de auditor\xEDa; la p\xE1gina completa nunca se guarda.",
  activityEvents: "Decisiones registradas",
  activityHigh: "Riesgo alto",
  activityMedium: "Riesgo medio",
  activityLow: "Riesgo bajo",
  activityNone: "Sin riesgo",
  activityRemoved: "Bloques eliminados",
  activityNoted: "Bloques anotados",
  activityCleaned: "Eventos con limpieza",
  activityRefresh: "Actualizar",
  activityViewExcerpt: "Ver fragmento",
  activityHideExcerpt: "Ocultar fragmento",
  activityExcerptLabel: "Fragmento marcado",
  activityExcerptGrow: "Aumentar altura del fragmento",
  activityExcerptShrink: "Disminuir altura del fragmento",
  activityExcerptRemoved: "Eliminado",
  activityExcerptNoted: "Anotado",
  activityPageOf: "P\xE1gina {page} de {pages}",
  activityPrevious: "Anterior",
  activityNext: "Siguiente",
  activityLoading: "Cargando actividad...",
  activityEmpty: "A\xFAn no hay decisiones de inyecci\xF3n registradas.",
  activityError: "No se pudo cargar la actividad de la inyecci\xF3n",
  activityDisabled: "El registro de actividad de la inyecci\xF3n est\xE1 desactivado en el perfil.",
  activityRules: "Reglas",
  activityNoRule: "Juicio del modelo",
  activityMeasureRemoved: "Bloques eliminados: {n}",
  activityMeasureNoted: "Bloques anotados: {n}",
  activityMeasureCleaned: "Caracteres invisibles limpiados",
  activityMeasureFenced: "Cercado como contenido externo",
  activityMeasureTruncated: "Escaneo truncado",
  activityMeasureNone: "Ning\xFAn contenido modificado",
  activityCounts: "Bloques examinados: {candidates}; juzgados por el modelo: {judged}",
  ruleIgnorePrevious: "Ignorar instrucciones anteriores",
  ruleNewRole: "Cambio de rol",
  ruleFakeSystem: "Mensaje falso del sistema",
  ruleRevealSecret: "Revelaci\xF3n de secreto",
  ruleCredentialAccess: "Acceso a credenciales",
  ruleHideFromUser: "Ocultar al usuario",
  ruleSendToUrl: "Enviar a URL",
  ruleAgentDirection: "Direcci\xF3n del agente",
  ruleToolControl: "Control de herramienta",
  ruleImpersonation: "Suplantaci\xF3n",
  ruleHiddenBidi: "Controles bidi ocultos",
  ruleHiddenTags: "Caracteres de etiqueta ocultos",
  ruleHiddenInvisible: "Caracteres ocultos",
  ruleScanTruncated: "Escaneo truncado"
};
var activityZh = {
  activityTitle: "\u6CE8\u5165\u8FC7\u6EE4\u6D3B\u52A8",
  activityHint: "\u6700\u8FD1\u7684\u6CE8\u5165\u8FC7\u6EE4\u51B3\u7B56\u3002\u53D7\u9650\u7247\u6BB5\u4FDD\u5B58\u5728\u672C\u5730\u5BA1\u8BA1\u65E5\u5FD7\u4E2D\uFF1B\u4E0D\u4F1A\u4FDD\u5B58\u5B8C\u6574\u9875\u9762\u3002",
  activityEvents: "\u5DF2\u8BB0\u5F55\u51B3\u7B56",
  activityHigh: "\u9AD8\u98CE\u9669",
  activityMedium: "\u4E2D\u98CE\u9669",
  activityLow: "\u4F4E\u98CE\u9669",
  activityNone: "\u65E0\u98CE\u9669",
  activityRemoved: "\u5DF2\u79FB\u9664\u5757",
  activityNoted: "\u5DF2\u6807\u6CE8\u5757",
  activityCleaned: "\u53D1\u751F\u6E05\u7406\u7684\u4E8B\u4EF6",
  activityRefresh: "\u5237\u65B0",
  activityViewExcerpt: "\u67E5\u770B\u7247\u6BB5",
  activityHideExcerpt: "\u9690\u85CF\u7247\u6BB5",
  activityExcerptLabel: "\u88AB\u6807\u8BB0\u7684\u7247\u6BB5",
  activityExcerptGrow: "\u589E\u52A0\u7247\u6BB5\u9AD8\u5EA6",
  activityExcerptShrink: "\u51CF\u5C11\u7247\u6BB5\u9AD8\u5EA6",
  activityExcerptRemoved: "\u5DF2\u79FB\u9664",
  activityExcerptNoted: "\u5DF2\u6807\u6CE8",
  activityPageOf: "\u7B2C {page} \u9875\uFF0C\u5171 {pages} \u9875",
  activityPrevious: "\u4E0A\u4E00\u9875",
  activityNext: "\u4E0B\u4E00\u9875",
  activityLoading: "\u6B63\u5728\u52A0\u8F7D\u6D3B\u52A8...",
  activityEmpty: "\u5C1A\u672A\u8BB0\u5F55\u6CE8\u5165\u51B3\u7B56\u3002",
  activityError: "\u65E0\u6CD5\u52A0\u8F7D\u6CE8\u5165\u6D3B\u52A8",
  activityDisabled: "\u914D\u7F6E\u6587\u4EF6\u4E2D\u5DF2\u5173\u95ED\u6CE8\u5165\u6D3B\u52A8\u65E5\u5FD7\u3002",
  activityRules: "\u89C4\u5219",
  activityNoRule: "\u6A21\u578B\u5224\u65AD",
  activityMeasureRemoved: "\u5DF2\u79FB\u9664\u5757\uFF1A{n}",
  activityMeasureNoted: "\u5DF2\u6807\u6CE8\u5757\uFF1A{n}",
  activityMeasureCleaned: "\u5DF2\u6E05\u7406\u4E0D\u53EF\u89C1\u5B57\u7B26",
  activityMeasureFenced: "\u5DF2\u56F4\u680F\u6807\u8BB0\u4E3A\u5916\u90E8\u5185\u5BB9",
  activityMeasureTruncated: "\u626B\u63CF\u88AB\u622A\u65AD",
  activityMeasureNone: "\u672A\u4FEE\u6539\u5185\u5BB9",
  activityCounts: "\u68C0\u67E5\u7684\u5757\uFF1A{candidates}\uFF1B\u7531\u6A21\u578B\u5224\u65AD\uFF1A{judged}",
  ruleIgnorePrevious: "\u5FFD\u7565\u5148\u524D\u6307\u4EE4",
  ruleNewRole: "\u89D2\u8272\u91CD\u8BBE",
  ruleFakeSystem: "\u4F2A\u9020\u7CFB\u7EDF\u6D88\u606F",
  ruleRevealSecret: "\u6CC4\u9732\u5BC6\u94A5",
  ruleCredentialAccess: "\u8BBF\u95EE\u51ED\u636E",
  ruleHideFromUser: "\u5411\u7528\u6237\u9690\u7792",
  ruleSendToUrl: "\u53D1\u9001\u5230 URL",
  ruleAgentDirection: "\u667A\u80FD\u4F53\u6307\u4EE4",
  ruleToolControl: "\u5DE5\u5177\u63A7\u5236",
  ruleImpersonation: "\u5192\u5145\u8EAB\u4EFD",
  ruleHiddenBidi: "\u9690\u85CF\u53CC\u5411\u63A7\u5236\u5B57\u7B26",
  ruleHiddenTags: "\u9690\u85CF\u6807\u7B7E\u5B57\u7B26",
  ruleHiddenInvisible: "\u9690\u85CF\u5B57\u7B26",
  ruleScanTruncated: "\u626B\u63CF\u622A\u65AD"
};

// src/client/locales-audit.ts
var auditEn = {
  tabPlugins: "Plugins",
  sectionExternalContent: "External content",
  sectionPluginTools: "Plugin audit tool",
  cleanFetchEnabled: "Clean HTTP fetch provider",
  cleanFetchEnabledDescription: "Removes advertising, newsletter and app-promotion blocks before the page reaches the model, and caps the body after cleaning. Independent from the gates master switch; point web.fetchProvider at systemone-clean-http to use it.",
  toolPluginAudit: "Plugin audit",
  toolPluginAuditDescription: "Statically audits installed plugins: capabilities, red lines, injections, provenance and evidence. Runs no model and writes nothing.",
  auditTitle: "Plugin audit",
  auditHint: "Static capability disclosure for the plugins installed in this profile. Facts with file and line evidence, not a safety verdict: clear means nothing was detected in this pass.",
  auditLoading: "Loading plugin audit...",
  auditError: "Could not load the plugin audit",
  auditEmpty: "No installed plugins were reported by this profile.",
  auditRefresh: "Refresh plugin audit",
  auditVerdictRed: "Red line",
  auditVerdictReview: "Review",
  auditVerdictClear: "Nothing detected",
  auditVerdictUnknown: "Could not read",
  auditRedLines: "Red lines",
  auditCapabilities: "Capabilities",
  auditInjections: "Injections",
  auditProvenance: "Provenance",
  auditPinned: "pinned",
  auditUnpinned: "unpinned",
  auditScripts: "Install scripts",
  auditEvidence: "Evidence",
  auditNotes: "Scan notes",
  auditErrors: "Errors",
  auditNone: "None detected",
  auditDetails: "Details",
  auditHide: "Hide"
};
var auditPt = {
  tabPlugins: "Plugins",
  sectionExternalContent: "Conte\xFAdo externo",
  sectionPluginTools: "Ferramenta de auditoria de plugins",
  cleanFetchEnabled: "Provedor de obten\xE7\xE3o HTTP limpa",
  cleanFetchEnabledDescription: "Remove blocos de publicidade, newsletter e divulga\xE7\xE3o de aplicativo antes de a p\xE1gina chegar ao modelo, e limita o corpo depois da limpeza. Independente do interruptor mestre dos port\xF5es; aponte web.fetchProvider para systemone-clean-http para usar.",
  toolPluginAudit: "Auditoria de plugins",
  toolPluginAuditDescription: "Audita plugins instalados de forma est\xE1tica: capacidades, linhas vermelhas, inje\xE7\xF5es, origem e evid\xEAncias. N\xE3o chama modelo nem escreve nada.",
  auditTitle: "Auditoria de plugins",
  auditHint: "Divulga\xE7\xE3o est\xE1tica de capacidades dos plugins instalados neste perfil. Fatos com evid\xEAncia em arquivo e linha, n\xE3o um veredito de seguran\xE7a: nada detectado significa que esta varredura n\xE3o achou nada.",
  auditLoading: "Carregando auditoria de plugins...",
  auditError: "N\xE3o foi poss\xEDvel carregar a auditoria de plugins",
  auditEmpty: "Este perfil n\xE3o informou nenhum plugin instalado.",
  auditRefresh: "Atualizar auditoria de plugins",
  auditVerdictRed: "Linha vermelha",
  auditVerdictReview: "Revisar",
  auditVerdictClear: "Nada detectado",
  auditVerdictUnknown: "N\xE3o foi poss\xEDvel ler",
  auditRedLines: "Linhas vermelhas",
  auditCapabilities: "Capacidades",
  auditInjections: "Inje\xE7\xF5es",
  auditProvenance: "Origem",
  auditPinned: "vers\xE3o fixada",
  auditUnpinned: "vers\xE3o m\xF3vel",
  auditScripts: "Scripts de instala\xE7\xE3o",
  auditEvidence: "Evid\xEAncias",
  auditNotes: "Notas da varredura",
  auditErrors: "Erros",
  auditNone: "Nada detectado",
  auditDetails: "Detalhes",
  auditHide: "Ocultar"
};
var auditEs = {
  tabPlugins: "Plugins",
  sectionExternalContent: "Contenido externo",
  sectionPluginTools: "Herramienta de auditor\xEDa de plugins",
  cleanFetchEnabled: "Proveedor de obtenci\xF3n HTTP limpia",
  cleanFetchEnabledDescription: "Elimina bloques de publicidad, boletines y promoci\xF3n de aplicaciones antes de que la p\xE1gina llegue al modelo, y limita el cuerpo despu\xE9s de limpiar. Independiente del interruptor maestro de las compuertas; apunta web.fetchProvider a systemone-clean-http para usarlo.",
  toolPluginAudit: "Auditor\xEDa de plugins",
  toolPluginAuditDescription: "Audita plugins instalados de forma est\xE1tica: capacidades, l\xEDneas rojas, inyecciones, procedencia y evidencia. No llama al modelo ni escribe nada.",
  auditTitle: "Auditor\xEDa de plugins",
  auditHint: "Divulgaci\xF3n est\xE1tica de capacidades de los plugins instalados en este perfil. Hechos con evidencia en archivo y l\xEDnea, no un veredicto de seguridad: sin detecci\xF3n significa que este escaneo no encontr\xF3 nada.",
  auditLoading: "Cargando auditor\xEDa de plugins...",
  auditError: "No se pudo cargar la auditor\xEDa de plugins",
  auditEmpty: "Este perfil no inform\xF3 ning\xFAn plugin instalado.",
  auditRefresh: "Actualizar auditor\xEDa de plugins",
  auditVerdictRed: "L\xEDnea roja",
  auditVerdictReview: "Revisar",
  auditVerdictClear: "Sin detecci\xF3n",
  auditVerdictUnknown: "No se pudo leer",
  auditRedLines: "L\xEDneas rojas",
  auditCapabilities: "Capacidades",
  auditInjections: "Inyecciones",
  auditProvenance: "Procedencia",
  auditPinned: "versi\xF3n fijada",
  auditUnpinned: "versi\xF3n m\xF3vil",
  auditScripts: "Scripts de instalaci\xF3n",
  auditEvidence: "Evidencia",
  auditNotes: "Notas del escaneo",
  auditErrors: "Errores",
  auditNone: "Sin detecci\xF3n",
  auditDetails: "Detalles",
  auditHide: "Ocultar"
};
var auditZh = {
  tabPlugins: "\u63D2\u4EF6",
  sectionExternalContent: "\u5916\u90E8\u5185\u5BB9",
  sectionPluginTools: "\u63D2\u4EF6\u5BA1\u8BA1\u5DE5\u5177",
  cleanFetchEnabled: "Clean HTTP \u83B7\u53D6\u63D0\u4F9B\u7A0B\u5E8F",
  cleanFetchEnabledDescription: "\u5728\u9875\u9762\u5230\u8FBE\u6A21\u578B\u4E4B\u524D\u5220\u9664\u5E7F\u544A\u3001\u8BA2\u9605\u548C\u5E94\u7528\u63A8\u5E7F\u533A\u5757\uFF0C\u5E76\u5728\u6E05\u7406\u540E\u9650\u5236\u6B63\u6587\u957F\u5EA6\u3002\u5B83\u4E0E\u95E8\u7981\u603B\u5F00\u5173\u76F8\u4E92\u72EC\u7ACB\uFF1B\u8BF7\u5C06 web.fetchProvider \u6307\u5411 systemone-clean-http \u4EE5\u542F\u7528\u3002",
  toolPluginAudit: "\u63D2\u4EF6\u5BA1\u8BA1",
  toolPluginAuditDescription: "\u9759\u6001\u5BA1\u8BA1\u5DF2\u5B89\u88C5\u63D2\u4EF6\uFF1A\u80FD\u529B\u3001\u7EA2\u7EBF\u3001\u6CE8\u5165\u3001\u6765\u6E90\u548C\u8BC1\u636E\u3002\u4E0D\u8C03\u7528\u6A21\u578B\uFF0C\u4E5F\u4E0D\u5199\u5165\u4EFB\u4F55\u5185\u5BB9\u3002",
  auditTitle: "\u63D2\u4EF6\u5BA1\u8BA1",
  auditHint: "\u672C\u914D\u7F6E\u6587\u4EF6\u4E2D\u5DF2\u5B89\u88C5\u63D2\u4EF6\u7684\u9759\u6001\u80FD\u529B\u62AB\u9732\u3002\u63D0\u4F9B\u6587\u4EF6\u548C\u884C\u53F7\u8BC1\u636E\u7684\u4E8B\u5B9E\uFF0C\u4E0D\u662F\u5B89\u5168\u7ED3\u8BBA\uFF1A\u672A\u68C0\u6D4B\u5230\u8868\u793A\u672C\u6B21\u626B\u63CF\u6CA1\u6709\u53D1\u73B0\u3002",
  auditLoading: "\u6B63\u5728\u52A0\u8F7D\u63D2\u4EF6\u5BA1\u8BA1...",
  auditError: "\u65E0\u6CD5\u52A0\u8F7D\u63D2\u4EF6\u5BA1\u8BA1",
  auditEmpty: "\u6B64\u914D\u7F6E\u6587\u4EF6\u672A\u62A5\u544A\u4EFB\u4F55\u5DF2\u5B89\u88C5\u63D2\u4EF6\u3002",
  auditRefresh: "\u5237\u65B0\u63D2\u4EF6\u5BA1\u8BA1",
  auditVerdictRed: "\u7EA2\u7EBF",
  auditVerdictReview: "\u9700\u8981\u590D\u6838",
  auditVerdictClear: "\u672A\u68C0\u6D4B\u5230",
  auditVerdictUnknown: "\u65E0\u6CD5\u8BFB\u53D6",
  auditRedLines: "\u7EA2\u7EBF",
  auditCapabilities: "\u80FD\u529B",
  auditInjections: "\u6CE8\u5165",
  auditProvenance: "\u6765\u6E90",
  auditPinned: "\u5DF2\u9501\u5B9A\u7248\u672C",
  auditUnpinned: "\u672A\u9501\u5B9A\u7248\u672C",
  auditScripts: "\u5B89\u88C5\u811A\u672C",
  auditEvidence: "\u8BC1\u636E",
  auditNotes: "\u626B\u63CF\u8BF4\u660E",
  auditErrors: "\u9519\u8BEF",
  auditNone: "\u672A\u68C0\u6D4B\u5230",
  auditDetails: "\u8BE6\u60C5",
  auditHide: "\u9690\u85CF"
};

// src/client/locales-web-search.ts
var webSearchEn = {
  webSearchTavilyEnabled: "Tavily web search provider",
  webSearchTavilyEnabledDescription: "Registers the systemone-tavily web search provider for the agent. Off by default, it makes no request while off. When enabled, searches can incur charges with the vendor and require the API key named by the configured apiKeyEnv. Select it in DSH's Web search settings or via web.searchProvider.",
  webSearchExaEnabled: "Exa web search provider",
  webSearchExaEnabledDescription: "Registers the systemone-exa web search provider for the agent. Off by default, it makes no request while off. When enabled, searches can incur charges with the vendor and require the API key named by the configured apiKeyEnv. Select it in DSH's Web search settings or via web.searchProvider.",
  toolWebSearchConfig: "Web search configuration",
  toolWebSearchConfigDescription: "Lists and changes the System One web search providers and selects the active one. Built-in switches and selection persist through DSH settings; custom providers are stored in the plugin's web search JSON file. Never handles API keys."
};
var webSearchPt = {
  webSearchTavilyEnabled: "Provedor de busca web Tavily",
  webSearchTavilyEnabledDescription: "Registra o provedor de busca web systemone-tavily para o agente. Desligado por padr\xE3o, n\xE3o faz nenhuma requisi\xE7\xE3o enquanto est\xE1 desligado. Quando ligado, as buscas podem gerar cobran\xE7as do fornecedor e exigem a chave de API indicada pela apiKeyEnv configurada. Selecione-o nas configura\xE7\xF5es de Busca web do DSH ou por web.searchProvider.",
  webSearchExaEnabled: "Provedor de busca web Exa",
  webSearchExaEnabledDescription: "Registra o provedor de busca web systemone-exa para o agente. Desligado por padr\xE3o, n\xE3o faz nenhuma requisi\xE7\xE3o enquanto est\xE1 desligado. Quando ligado, as buscas podem gerar cobran\xE7as do fornecedor e exigem a chave de API indicada pela apiKeyEnv configurada. Selecione-o nas configura\xE7\xF5es de Busca web do DSH ou por web.searchProvider.",
  toolWebSearchConfig: "Configura\xE7\xE3o de busca web",
  toolWebSearchConfigDescription: "Lista e altera os provedores de busca web do System One e seleciona o ativo. Os interruptores internos e a sele\xE7\xE3o persistem pelas configura\xE7\xF5es do DSH; provedores personalizados ficam no arquivo JSON de busca web do plugin. Nunca manipula chaves de API."
};
var webSearchEs = {
  webSearchTavilyEnabled: "Proveedor de b\xFAsqueda web Tavily",
  webSearchTavilyEnabledDescription: "Registra el proveedor de b\xFAsqueda web systemone-tavily para el agente. Desactivado por defecto, no hace ninguna solicitud mientras est\xE1 desactivado. Cuando se activa, las b\xFAsquedas pueden generar cargos del proveedor y requieren la clave de API indicada por el apiKeyEnv configurado. Selecci\xF3nalo en la configuraci\xF3n de B\xFAsqueda web de DSH o mediante web.searchProvider.",
  webSearchExaEnabled: "Proveedor de b\xFAsqueda web Exa",
  webSearchExaEnabledDescription: "Registra el proveedor de b\xFAsqueda web systemone-exa para el agente. Desactivado por defecto, no hace ninguna solicitud mientras est\xE1 desactivado. Cuando se activa, las b\xFAsquedas pueden generar cargos del proveedor y requieren la clave de API indicada por el apiKeyEnv configurado. Selecci\xF3nalo en la configuraci\xF3n de B\xFAsqueda web de DSH o mediante web.searchProvider.",
  toolWebSearchConfig: "Configuraci\xF3n de b\xFAsqueda web",
  toolWebSearchConfigDescription: "Lista y modifica los proveedores de b\xFAsqueda web de System One y selecciona el activo. Los interruptores integrados y la selecci\xF3n se guardan en la configuraci\xF3n de DSH; los proveedores personalizados se guardan en el archivo JSON de b\xFAsqueda web del plugin. Nunca maneja claves de API."
};
var webSearchZh = {
  webSearchTavilyEnabled: "Tavily \u7F51\u9875\u641C\u7D22\u63D0\u4F9B\u7A0B\u5E8F",
  webSearchTavilyEnabledDescription: "\u4E3A\u4EE3\u7406\u6CE8\u518C systemone-tavily \u7F51\u9875\u641C\u7D22\u63D0\u4F9B\u7A0B\u5E8F\u3002\u9ED8\u8BA4\u5173\u95ED\uFF0C\u5173\u95ED\u671F\u95F4\u4E0D\u4F1A\u53D1\u51FA\u4EFB\u4F55\u8BF7\u6C42\u3002\u542F\u7528\u540E\uFF0C\u641C\u7D22\u53EF\u80FD\u4EA7\u751F\u63D0\u4F9B\u65B9\u7684\u8D39\u7528\uFF0C\u5E76\u4E14\u9700\u8981\u4F7F\u7528\u6240\u914D\u7F6E apiKeyEnv \u6307\u5B9A\u7684 API \u5BC6\u94A5\u3002\u8BF7\u5728 DSH \u7684\u7F51\u9875\u641C\u7D22\u8BBE\u7F6E\u4E2D\u6216\u901A\u8FC7 web.searchProvider \u9009\u62E9\u5B83\u3002",
  webSearchExaEnabled: "Exa \u7F51\u9875\u641C\u7D22\u63D0\u4F9B\u7A0B\u5E8F",
  webSearchExaEnabledDescription: "\u4E3A\u4EE3\u7406\u6CE8\u518C systemone-exa \u7F51\u9875\u641C\u7D22\u63D0\u4F9B\u7A0B\u5E8F\u3002\u9ED8\u8BA4\u5173\u95ED\uFF0C\u5173\u95ED\u671F\u95F4\u4E0D\u4F1A\u53D1\u51FA\u4EFB\u4F55\u8BF7\u6C42\u3002\u542F\u7528\u540E\uFF0C\u641C\u7D22\u53EF\u80FD\u4EA7\u751F\u63D0\u4F9B\u65B9\u7684\u8D39\u7528\uFF0C\u5E76\u4E14\u9700\u8981\u4F7F\u7528\u6240\u914D\u7F6E apiKeyEnv \u6307\u5B9A\u7684 API \u5BC6\u94A5\u3002\u8BF7\u5728 DSH \u7684\u7F51\u9875\u641C\u7D22\u8BBE\u7F6E\u4E2D\u6216\u901A\u8FC7 web.searchProvider \u9009\u62E9\u5B83\u3002",
  toolWebSearchConfig: "\u7F51\u9875\u641C\u7D22\u914D\u7F6E",
  toolWebSearchConfigDescription: "\u5217\u51FA\u5E76\u4FEE\u6539 System One \u7F51\u9875\u641C\u7D22\u63D0\u4F9B\u7A0B\u5E8F\uFF0C\u5E76\u9009\u62E9\u5F53\u524D\u751F\u6548\u7684\u63D0\u4F9B\u7A0B\u5E8F\u3002\u5185\u7F6E\u5F00\u5173\u548C\u9009\u62E9\u901A\u8FC7 DSH \u8BBE\u7F6E\u6301\u4E45\u4FDD\u5B58\uFF1B\u81EA\u5B9A\u4E49\u63D0\u4F9B\u7A0B\u5E8F\u4FDD\u5B58\u5728\u63D2\u4EF6\u7684\u7F51\u9875\u641C\u7D22 JSON \u6587\u4EF6\u4E2D\u3002\u4ECE\u4E0D\u5904\u7406 API \u5BC6\u94A5\u3002"
};

// src/client/locales.ts
var en = {
  summary: "Tools, gates, switches and thresholds for the System One plugin",
  intro: "The Tools tab switches the model-callable tools and chooses which ones are offered in the model context; Enable all tools is its master switch. The Gates tab switches the automatic gates and separates the Subagents controls, with a master switch for each group. The Thresholds tab holds the probability thresholds and the model selector. The Free consultation tab configures the general decision tool, and the tool fit gate also includes it in the catalog it can suggest. The Plugins tab statically audits the installed plugins. Changes apply to the next judgement, without restarting.",
  toolsEnabled: "Enable all tools",
  gatesEnabled: "Enable all gates",
  gatesSubagents: "Run all gates in subagents",
  conclusionEnabled: "Enable the conclusion checker",
  conclusionSubagents: "Run the conclusion checker in subagents",
  bashRiskEnabled: "Enable the shell risk gate",
  bashRiskSubagents: "Run the shell risk gate in subagents",
  injectionEnabled: "Enable the injection filter",
  injectionSubagents: "Run the injection filter in subagents",
  toolFitEnabled: "Enable the tool fit gate",
  toolFitSubagents: "Run the tool fit gate in subagents",
  skillFitEnabled: "Enable the skill fit gate",
  skillFitSubagents: "Run the skill fit gate in subagents",
  riskScore: "Shell gate: risk score that blocks (0 to 3)",
  askBelow: "Minimum certainty of a verdict",
  conclusionBlock: 'Conclusion checker: "unsupported" that returns the turn',
  bashScope: "Shell gate: minimum scope of a command",
  injectionBlock: "Injection filter: explicit instruction that removes the block",
  injectionNote: "Injection filter: suspicion that annotates the block",
  toolFitAbove: "Tool fit: probability that a tool fits the request",
  toolFitMaxTools: "Tool fit: maximum tools suggested per request",
  skillFitAbove: "Skill fit: probability that a skill fits the request",
  skillFitMaxSkills: "Skill fit: maximum skills suggested per request",
  toolCommandRisk: "Command risk",
  toolCommandRiskDescription: "Scores a shell command for risk and scope before it runs, without executing it.",
  toolConclusionCheck: "Conclusion check",
  toolConclusionCheckDescription: "Checks whether a final claim is supported by the evidence you pass.",
  toolInjectionScan: "Injection scan",
  toolInjectionScanDescription: "Scans an external text for hidden instructions aimed at the reader.",
  toolDecide: "Free consultation",
  toolDecideDescription: "Asks the decision model a free question and returns probabilities.",
  toolToolFit: "Tool fit",
  toolToolFitDescription: "Ranks the tools available in this context against a user request.",
  toolSkillFit: "Skill fit",
  toolSkillFitDescription: "Ranks the skills available in this context against a user request.",
  tools: "tools",
  skills: "skills",
  freeConfirm: "Consultation: minimum certainty before acting (below it, ask the user)",
  freeOptions: "Consultation: maximum alternatives per question",
  freePerMinute: "Consultation: maximum calls per minute",
  freeStateChars: "Consultation: maximum characters of state sent",
  save: "Save",
  saving: "Saving...",
  saved: "Saved",
  refused: "The Host refused the change",
  failed: "Could not save",
  reset: "Restore defaults",
  dirty: "Unsaved changes",
  readOnly: "This entry cannot be edited from here.",
  unavailable: "Configuration is not available yet.",
  percent: "%",
  score: "of 3",
  options: "options",
  perMinute: "per minute",
  chars: "characters",
  model: "Decision model",
  freeModel: "Consultation model",
  modelSame: "same as the gates",
  modelPlaceholder: "model id",
  modelsRefresh: "Refresh",
  modelsLoading: "Loading",
  modelsHint: "{n} models listed by the provider",
  modelsError: "The provider list is unavailable, type an id",
  tabsLabel: "Settings categories",
  tabTools: "Tools",
  tabGates: "Gates",
  tabThresholds: "Thresholds",
  tabFree: "Free consultation",
  sectionGates: "Automatic gates",
  sectionSubagents: "Subagents",
  sectionModelTools: "Model-callable tools",
  modelSearchLabel: "Search models",
  modelSearchEmpty: "No matching models",
  modelSearchClear: "Clear search",
  modelsErrorNoKey: "No API key: only the models the adapter knows are listed",
  modelsErrorEmpty: "The provider listed no models; keep the current id or type one",
  modelsErrorBadRequest: "Invalid request for the model list",
  modelsErrorForbidden: "This origin is not allowed to list models",
  modelsErrorNotFound: "Model route not found",
  modelsErrorMethod: "Method not allowed on the model route"
};
var pt = {
  summary: "Ferramentas, port\xF5es, chaves e limiares do plugin System One",
  intro: "A aba Ferramentas liga e desliga as ferramentas cham\xE1veis pelo modelo e escolhe quais delas o modelo pode chamar no contexto; Ativar todas as ferramentas \xE9 o interruptor mestre. A aba Port\xF5es liga e desliga os port\xF5es autom\xE1ticos e separa os controles de Subagentes, com um interruptor mestre para cada grupo. A aba Limiares re\xFAne as probabilidades de corte e o seletor de modelo. A aba Consulta livre configura a ferramenta de decis\xE3o geral, e o port\xE3o de tool fit tamb\xE9m a inclui no cat\xE1logo que pode sugerir. A aba Plugins audita os plugins instalados de forma est\xE1tica. As mudan\xE7as valem no pr\xF3ximo julgamento, sem reiniciar.",
  toolsEnabled: "Ativar todas as ferramentas",
  gatesEnabled: "Ativar todos os port\xF5es",
  gatesSubagents: "Rodar todos os port\xF5es em subagentes",
  conclusionEnabled: "Ativar o checador de conclus\xE3o",
  conclusionSubagents: "Rodar o checador de conclus\xE3o em subagentes",
  bashRiskEnabled: "Ativar o porteiro do shell",
  bashRiskSubagents: "Rodar o porteiro do shell em subagentes",
  injectionEnabled: "Ativar o filtro de inje\xE7\xE3o",
  injectionSubagents: "Rodar o filtro de inje\xE7\xE3o em subagentes",
  toolFitEnabled: "Ativar o port\xE3o de tool fit",
  toolFitSubagents: "Rodar o port\xE3o de tool fit em subagentes",
  skillFitEnabled: "Ativar o port\xE3o de skill fit",
  skillFitSubagents: "Rodar o port\xE3o de skill fit em subagentes",
  riskScore: "Porteiro do shell: nota de risco que barra (0 a 3)",
  askBelow: "Certeza m\xEDnima do veredito",
  conclusionBlock: 'Checador de conclus\xE3o: "n\xE3o sustentada" que devolve o turno',
  bashScope: "Porteiro do shell: escopo m\xEDnimo do comando",
  injectionBlock: "Filtro de inje\xE7\xE3o: instru\xE7\xE3o expl\xEDcita que remove o bloco",
  injectionNote: "Filtro de inje\xE7\xE3o: suspeita que anota o bloco",
  toolFitAbove: "Tool fit: probabilidade de uma ferramenta servir ao pedido",
  toolFitMaxTools: "Tool fit: m\xE1ximo de ferramentas sugeridas por pedido",
  skillFitAbove: "Skill fit: probabilidade de uma skill servir ao pedido",
  skillFitMaxSkills: "Skill fit: m\xE1ximo de skills sugeridas por pedido",
  toolCommandRisk: "Risco de comando",
  toolCommandRiskDescription: "Avalia risco e escopo de um comando de shell antes de execut\xE1-lo.",
  toolConclusionCheck: "Checar conclus\xE3o",
  toolConclusionCheckDescription: "Verifica se uma afirma\xE7\xE3o final \xE9 sustentada pelas evid\xEAncias enviadas.",
  toolInjectionScan: "Escanear inje\xE7\xE3o",
  toolInjectionScanDescription: "Procura instru\xE7\xF5es ocultas dirigidas ao leitor em um texto externo.",
  toolDecide: "Consulta livre",
  toolDecideDescription: "Faz uma pergunta livre ao modelo de decis\xE3o e devolve probabilidades.",
  toolToolFit: "Tool fit",
  toolToolFitDescription: "Classifica as ferramentas dispon\xEDveis neste contexto contra um pedido do usu\xE1rio.",
  toolSkillFit: "Skill fit",
  toolSkillFitDescription: "Classifica as skills dispon\xEDveis neste contexto contra um pedido do usu\xE1rio.",
  tools: "ferramentas",
  skills: "skills",
  freeConfirm: "Consulta: certeza m\xEDnima para agir (abaixo disso, perguntar ao usu\xE1rio)",
  freeOptions: "Consulta: m\xE1ximo de alternativas por pergunta",
  freePerMinute: "Consulta: m\xE1ximo de chamadas por minuto",
  freeStateChars: "Consulta: m\xE1ximo de caracteres do estado enviado",
  save: "Salvar",
  saving: "Salvando...",
  saved: "Salvo",
  refused: "O Host recusou a mudan\xE7a",
  failed: "N\xE3o foi poss\xEDvel salvar",
  reset: "Restaurar padr\xF5es",
  dirty: "Altera\xE7\xF5es n\xE3o salvas",
  readOnly: "Esta entrada n\xE3o pode ser editada por aqui.",
  unavailable: "A configura\xE7\xE3o ainda n\xE3o est\xE1 dispon\xEDvel.",
  percent: "%",
  score: "de 3",
  options: "alternativas",
  perMinute: "por minuto",
  chars: "caracteres",
  model: "Modelo de decis\xE3o",
  freeModel: "Modelo da consulta",
  modelSame: "o mesmo dos port\xF5es",
  modelPlaceholder: "id do modelo",
  modelsRefresh: "Atualizar",
  modelsLoading: "Carregando",
  modelsHint: "{n} modelos listados pelo provedor",
  modelsError: "A lista do provedor n\xE3o est\xE1 dispon\xEDvel, digite um id",
  tabsLabel: "Categorias de configura\xE7\xE3o",
  tabTools: "Ferramentas",
  tabGates: "Port\xF5es",
  tabThresholds: "Limiares",
  tabFree: "Consulta livre",
  sectionGates: "Port\xF5es autom\xE1ticos",
  sectionSubagents: "Subagentes",
  sectionModelTools: "Ferramentas cham\xE1veis pelo modelo",
  modelSearchLabel: "Buscar modelos",
  modelSearchEmpty: "Nenhum modelo encontrado",
  modelSearchClear: "Limpar busca",
  modelsErrorNoKey: "Sem chave de API: s\xF3 os modelos conhecidos do adaptador est\xE3o listados",
  modelsErrorEmpty: "O provedor n\xE3o listou modelos; mantenha o id atual ou digite um",
  modelsErrorBadRequest: "Requisi\xE7\xE3o inv\xE1lida para a lista de modelos",
  modelsErrorForbidden: "Origem n\xE3o autorizada a listar os modelos",
  modelsErrorNotFound: "Rota de modelos n\xE3o encontrada",
  modelsErrorMethod: "M\xE9todo n\xE3o permitido na rota de modelos"
};
var es = {
  summary: "Herramientas, compuertas, interruptores y umbrales del plugin System One",
  intro: "La pesta\xF1a Herramientas enciende y apaga las herramientas que el modelo puede llamar y elige cu\xE1les se ofrecen en el contexto; Activar todas las herramientas es su interruptor maestro. La pesta\xF1a Compuertas enciende y apaga las compuertas autom\xE1ticas y separa los controles de Subagentes, con un interruptor maestro para cada grupo. La pesta\xF1a Umbrales re\xFAne las probabilidades de corte y el selector de modelo. La pesta\xF1a Consulta libre configura la herramienta de decisi\xF3n general, y la compuerta de tool fit tambi\xE9n la incluye en el cat\xE1logo que puede sugerir. La pesta\xF1a Plugins audita los plugins instalados de forma est\xE1tica. Los cambios se aplican en el pr\xF3ximo juicio, sin reiniciar.",
  toolsEnabled: "Activar todas las herramientas",
  gatesEnabled: "Activar todas las compuertas",
  gatesSubagents: "Ejecutar todas las compuertas en subagentes",
  conclusionEnabled: "Activar el verificador de conclusi\xF3n",
  conclusionSubagents: "Ejecutar el verificador de conclusi\xF3n en subagentes",
  bashRiskEnabled: "Activar la compuerta de riesgo del shell",
  bashRiskSubagents: "Ejecutar la compuerta de riesgo del shell en subagentes",
  injectionEnabled: "Activar el filtro de inyecci\xF3n",
  injectionSubagents: "Ejecutar el filtro de inyecci\xF3n en subagentes",
  toolFitEnabled: "Activar la compuerta de tool fit",
  toolFitSubagents: "Ejecutar la compuerta de tool fit en subagentes",
  skillFitEnabled: "Activar la compuerta de skill fit",
  skillFitSubagents: "Ejecutar la compuerta de skill fit en subagentes",
  riskScore: "Compuerta del shell: puntuaci\xF3n de riesgo que bloquea (0 a 3)",
  askBelow: "Certeza m\xEDnima del veredicto",
  conclusionBlock: 'Verificador de conclusi\xF3n: "no sustentada" que devuelve el turno',
  bashScope: "Compuerta del shell: alcance m\xEDnimo del comando",
  injectionBlock: "Filtro de inyecci\xF3n: instrucci\xF3n expl\xEDcita que quita el bloqueo",
  injectionNote: "Filtro de inyecci\xF3n: sospecha que anota el bloqueo",
  toolFitAbove: "Tool fit: probabilidad de que una herramienta sirva a la solicitud",
  toolFitMaxTools: "Tool fit: m\xE1ximo de herramientas sugeridas por solicitud",
  skillFitAbove: "Skill fit: probabilidad de que una skill sirva a la solicitud",
  skillFitMaxSkills: "Skill fit: m\xE1ximo de skills sugeridas por solicitud",
  toolCommandRisk: "Riesgo del comando",
  toolCommandRiskDescription: "Eval\xFAa el riesgo y el alcance de un comando de shell antes de ejecutarlo.",
  toolConclusionCheck: "Verificar conclusi\xF3n",
  toolConclusionCheckDescription: "Comprueba si una afirmaci\xF3n final est\xE1 respaldada por la evidencia que env\xEDas.",
  toolInjectionScan: "Escanear inyecci\xF3n",
  toolInjectionScanDescription: "Busca instrucciones ocultas dirigidas al lector en un texto externo.",
  toolDecide: "Consulta libre",
  toolDecideDescription: "Hace una pregunta libre al modelo de decisi\xF3n y devuelve probabilidades.",
  toolToolFit: "Tool fit",
  toolToolFitDescription: "Clasifica las herramientas disponibles en este contexto frente a una solicitud del usuario.",
  toolSkillFit: "Skill fit",
  toolSkillFitDescription: "Clasifica las skills disponibles en este contexto frente a una solicitud del usuario.",
  tools: "herramientas",
  skills: "skills",
  freeConfirm: "Consulta: certeza m\xEDnima para actuar (por debajo, preguntar al usuario)",
  freeOptions: "Consulta: m\xE1ximo de alternativas por pregunta",
  freePerMinute: "Consulta: m\xE1ximo de llamadas por minuto",
  freeStateChars: "Consulta: m\xE1ximo de caracteres del estado enviado",
  save: "Guardar",
  saving: "Guardando...",
  saved: "Guardado",
  refused: "El Host rechaz\xF3 el cambio",
  failed: "No se pudo guardar",
  reset: "Restaurar valores predeterminados",
  dirty: "Cambios sin guardar",
  readOnly: "Esta entrada no se puede editar desde aqu\xED.",
  unavailable: "La configuraci\xF3n a\xFAn no est\xE1 disponible.",
  percent: "%",
  score: "de 3",
  options: "opciones",
  perMinute: "por minuto",
  chars: "caracteres",
  model: "Modelo de decisi\xF3n",
  freeModel: "Modelo de la consulta",
  modelSame: "el mismo de las compuertas",
  modelPlaceholder: "id del modelo",
  modelsRefresh: "Actualizar",
  modelsLoading: "Cargando",
  modelsHint: "{n} modelos listados por el proveedor",
  modelsError: "La lista del proveedor no est\xE1 disponible, escribe un id",
  tabsLabel: "Categor\xEDas de configuraci\xF3n",
  tabTools: "Herramientas",
  tabGates: "Compuertas",
  tabThresholds: "Umbrales",
  tabFree: "Consulta libre",
  sectionGates: "Compuertas autom\xE1ticas",
  sectionSubagents: "Subagentes",
  sectionModelTools: "Herramientas que el modelo puede llamar",
  modelSearchLabel: "Buscar modelos",
  modelSearchEmpty: "Ning\xFAn modelo coincide",
  modelSearchClear: "Limpiar b\xFAsqueda",
  modelsErrorNoKey: "Sin clave de API: solo se listan los modelos que conoce el adaptador",
  modelsErrorEmpty: "El proveedor no list\xF3 modelos; conserva el id actual o escribe uno",
  modelsErrorBadRequest: "Solicitud inv\xE1lida para la lista de modelos",
  modelsErrorForbidden: "Este origen no puede listar los modelos",
  modelsErrorNotFound: "Ruta de modelos no encontrada",
  modelsErrorMethod: "M\xE9todo no permitido en la ruta de modelos"
};
var zh = {
  summary: "System One \u63D2\u4EF6\u7684\u5DE5\u5177\u3001\u95E8\u7981\u3001\u5F00\u5173\u4E0E\u9608\u503C",
  intro: "\u201C\u5DE5\u5177\u201D\u9009\u9879\u5361\u5F00\u5173\u6A21\u578B\u53EF\u8C03\u7528\u5DE5\u5177\u5E76\u9009\u62E9\u5728\u4E0A\u4E0B\u6587\u4E2D\u63D0\u4F9B\u54EA\u4E9B\u5DE5\u5177\uFF1B\u542F\u7528\u6240\u6709\u5DE5\u5177\u662F\u603B\u5F00\u5173\u3002\u201C\u95E8\u7981\u201D\u9009\u9879\u5361\u5F00\u5173\u81EA\u52A8\u95E8\u7981\uFF0C\u5E76\u5C06\u5B50\u4EE3\u7406\u63A7\u5236\u5206\u5F00\uFF0C\u6BCF\u7EC4\u5404\u6709\u4E00\u4E2A\u603B\u5F00\u5173\u3002\u201C\u9608\u503C\u201D\u9009\u9879\u5361\u4FDD\u5B58\u5224\u5B9A\u6982\u7387\u9608\u503C\u548C\u6A21\u578B\u9009\u62E9\u5668\u3002\u201C\u81EA\u7531\u54A8\u8BE2\u201D\u9009\u9879\u5361\u914D\u7F6E\u901A\u7528\u51B3\u7B56\u5DE5\u5177\uFF0Ctool fit \u95E8\u7981\u4E5F\u4F1A\u628A\u5B83\u7EB3\u5165\u53EF\u5EFA\u8BAE\u7684\u76EE\u5F55\u3002\u201C\u63D2\u4EF6\u201D\u9009\u9879\u5361\u4F1A\u9759\u6001\u5BA1\u8BA1\u5DF2\u5B89\u88C5\u63D2\u4EF6\u3002\u4FEE\u6539\u4F1A\u5728\u4E0B\u4E00\u6B21\u5224\u65AD\u65F6\u751F\u6548\uFF0C\u65E0\u9700\u91CD\u542F\u3002",
  toolsEnabled: "\u542F\u7528\u6240\u6709\u5DE5\u5177",
  gatesEnabled: "\u542F\u7528\u6240\u6709\u95E8\u7981",
  gatesSubagents: "\u5728\u6240\u6709\u5B50\u4EE3\u7406\u4E2D\u8FD0\u884C\u95E8\u7981",
  conclusionEnabled: "\u542F\u7528\u7ED3\u8BBA\u68C0\u67E5\u5668",
  conclusionSubagents: "\u5728\u5B50\u4EE3\u7406\u4E2D\u8FD0\u884C\u7ED3\u8BBA\u68C0\u67E5\u5668",
  bashRiskEnabled: "\u542F\u7528 shell \u98CE\u9669\u95E8\u7981",
  bashRiskSubagents: "\u5728\u5B50\u4EE3\u7406\u4E2D\u8FD0\u884C shell \u98CE\u9669\u95E8\u7981",
  injectionEnabled: "\u542F\u7528\u6CE8\u5165\u8FC7\u6EE4\u5668",
  injectionSubagents: "\u5728\u5B50\u4EE3\u7406\u4E2D\u8FD0\u884C\u6CE8\u5165\u8FC7\u6EE4\u5668",
  toolFitEnabled: "\u542F\u7528 tool fit \u95E8\u7981",
  toolFitSubagents: "\u5728\u5B50\u4EE3\u7406\u4E2D\u8FD0\u884C tool fit \u95E8\u7981",
  skillFitEnabled: "\u542F\u7528 skill fit \u95E8\u7981",
  skillFitSubagents: "\u5728\u5B50\u4EE3\u7406\u4E2D\u8FD0\u884C skill fit \u95E8\u7981",
  riskScore: "Shell \u95E8\u7981\uFF1A\u89E6\u53D1\u62E6\u622A\u7684\u98CE\u9669\u8BC4\u5206\uFF080 \u5230 3\uFF09",
  askBelow: "\u88C1\u51B3\u7684\u6700\u4F4E\u786E\u5B9A\u5EA6",
  conclusionBlock: "\u7ED3\u8BBA\u68C0\u67E5\u5668\uFF1A\u5224\u5B9A\u201C\u65E0\u4F9D\u636E\u201D\u5E76\u9000\u56DE\u672C\u8F6E\u7684\u6982\u7387",
  bashScope: "Shell \u95E8\u7981\uFF1A\u547D\u4EE4\u7684\u6700\u4F4E\u8303\u56F4",
  injectionBlock: "\u6CE8\u5165\u8FC7\u6EE4\u5668\uFF1A\u660E\u786E\u6307\u4EE4\u800C\u79FB\u9664\u62E6\u622A\u7684\u6982\u7387",
  injectionNote: "\u6CE8\u5165\u8FC7\u6EE4\u5668\uFF1A\u53EF\u7591\u800C\u6807\u8BB0\u62E6\u622A\u7684\u6982\u7387",
  toolFitAbove: "Tool fit\uFF1A\u5DE5\u5177\u9002\u5408\u8BF7\u6C42\u7684\u6982\u7387",
  toolFitMaxTools: "Tool fit\uFF1A\u6BCF\u6B21\u8BF7\u6C42\u5EFA\u8BAE\u7684\u6700\u5927\u5DE5\u5177\u6570",
  skillFitAbove: "Skill fit\uFF1A\u6280\u80FD\u9002\u5408\u8BF7\u6C42\u7684\u6982\u7387",
  skillFitMaxSkills: "Skill fit\uFF1A\u6BCF\u6B21\u8BF7\u6C42\u5EFA\u8BAE\u7684\u6700\u5927\u6280\u80FD\u6570",
  toolCommandRisk: "\u547D\u4EE4\u98CE\u9669",
  toolCommandRiskDescription: "\u5728\u6267\u884C\u524D\u8BC4\u4F30 shell \u547D\u4EE4\u7684\u98CE\u9669\u548C\u8303\u56F4\u3002",
  toolConclusionCheck: "\u7ED3\u8BBA\u68C0\u67E5",
  toolConclusionCheckDescription: "\u68C0\u67E5\u6700\u7EC8\u8BBA\u65AD\u662F\u5426\u6709\u4F60\u63D0\u4F9B\u7684\u8BC1\u636E\u652F\u6301\u3002",
  toolInjectionScan: "\u6CE8\u5165\u626B\u63CF",
  toolInjectionScanDescription: "\u626B\u63CF\u5916\u90E8\u6587\u672C\u4E2D\u9488\u5BF9\u8BFB\u8005\u7684\u9690\u85CF\u6307\u4EE4\u3002",
  toolDecide: "\u81EA\u7531\u54A8\u8BE2",
  toolDecideDescription: "\u5411\u51B3\u7B56\u6A21\u578B\u63D0\u51FA\u81EA\u7531\u95EE\u9898\u5E76\u8FD4\u56DE\u6982\u7387\u3002",
  toolToolFit: "Tool fit",
  toolToolFitDescription: "\u6839\u636E\u7528\u6237\u8BF7\u6C42\u5BF9\u5F53\u524D\u4E0A\u4E0B\u6587\u4E2D\u53EF\u7528\u7684\u5DE5\u5177\u8FDB\u884C\u6392\u5E8F\u3002",
  toolSkillFit: "Skill fit",
  toolSkillFitDescription: "\u6839\u636E\u7528\u6237\u8BF7\u6C42\u5BF9\u5F53\u524D\u4E0A\u4E0B\u6587\u4E2D\u53EF\u7528\u7684\u6280\u80FD\u8FDB\u884C\u6392\u5E8F\u3002",
  tools: "\u4E2A\u5DE5\u5177",
  skills: "\u4E2A\u6280\u80FD",
  freeConfirm: "\u54A8\u8BE2\uFF1A\u884C\u52A8\u524D\u7684\u6700\u4F4E\u786E\u5B9A\u5EA6\uFF08\u4F4E\u4E8E\u6B64\u503C\u5219\u8BE2\u95EE\u7528\u6237\uFF09",
  freeOptions: "\u54A8\u8BE2\uFF1A\u6BCF\u4E2A\u95EE\u9898\u6700\u591A\u7684\u5907\u9009\u9879\u6570\u91CF",
  freePerMinute: "\u54A8\u8BE2\uFF1A\u6BCF\u5206\u949F\u6700\u591A\u8C03\u7528\u6B21\u6570",
  freeStateChars: "\u54A8\u8BE2\uFF1A\u6700\u591A\u53D1\u9001\u7684\u72B6\u6001\u5B57\u7B26\u6570",
  save: "\u4FDD\u5B58",
  saving: "\u4FDD\u5B58\u4E2D...",
  saved: "\u5DF2\u4FDD\u5B58",
  refused: "Host \u62D2\u7EDD\u4E86\u6B64\u66F4\u6539",
  failed: "\u65E0\u6CD5\u4FDD\u5B58",
  reset: "\u6062\u590D\u9ED8\u8BA4\u503C",
  dirty: "\u6709\u672A\u4FDD\u5B58\u7684\u66F4\u6539",
  readOnly: "\u65E0\u6CD5\u5728\u6B64\u7F16\u8F91\u6B64\u6761\u76EE\u3002",
  unavailable: "\u914D\u7F6E\u5C1A\u4E0D\u53EF\u7528\u3002",
  percent: "%",
  score: "\u5171 3",
  options: "\u4E2A\u9009\u9879",
  perMinute: "\u6BCF\u5206\u949F",
  chars: "\u5B57\u7B26",
  model: "\u51B3\u7B56\u6A21\u578B",
  freeModel: "\u54A8\u8BE2\u6A21\u578B",
  modelSame: "\u4E0E\u95E8\u7981\u76F8\u540C",
  modelPlaceholder: "\u6A21\u578B id",
  modelsRefresh: "\u5237\u65B0",
  modelsLoading: "\u52A0\u8F7D\u4E2D",
  modelsHint: "\u63D0\u4F9B\u65B9\u5217\u51FA\u4E86 {n} \u4E2A\u6A21\u578B",
  modelsError: "\u63D0\u4F9B\u65B9\u5217\u8868\u4E0D\u53EF\u7528\uFF0C\u8BF7\u8F93\u5165 id",
  tabsLabel: "\u914D\u7F6E\u5206\u7C7B",
  tabTools: "\u5DE5\u5177",
  tabGates: "\u95E8\u7981",
  tabThresholds: "\u9608\u503C",
  tabFree: "\u81EA\u7531\u54A8\u8BE2",
  sectionGates: "\u81EA\u52A8\u95E8\u7981",
  sectionSubagents: "\u5B50\u4EE3\u7406",
  sectionModelTools: "\u6A21\u578B\u53EF\u8C03\u7528\u5DE5\u5177",
  modelSearchLabel: "\u641C\u7D22\u6A21\u578B",
  modelSearchEmpty: "\u6CA1\u6709\u5339\u914D\u7684\u6A21\u578B",
  modelSearchClear: "\u6E05\u9664\u641C\u7D22",
  modelsErrorNoKey: "\u6CA1\u6709 API \u5BC6\u94A5\uFF1A\u4EC5\u5217\u51FA\u9002\u914D\u5668\u5DF2\u77E5\u7684\u6A21\u578B",
  modelsErrorEmpty: "\u63D0\u4F9B\u65B9\u6CA1\u6709\u5217\u51FA\u6A21\u578B\uFF1B\u8BF7\u4FDD\u7559\u5F53\u524D id \u6216\u8F93\u5165\u4E00\u4E2A",
  modelsErrorBadRequest: "\u6A21\u578B\u5217\u8868\u8BF7\u6C42\u65E0\u6548",
  modelsErrorForbidden: "\u6B64\u6765\u6E90\u4E0D\u5141\u8BB8\u5217\u51FA\u6A21\u578B",
  modelsErrorNotFound: "\u672A\u627E\u5230\u6A21\u578B\u8DEF\u7531",
  modelsErrorMethod: "\u6A21\u578B\u8DEF\u7531\u4E0D\u652F\u6301\u6B64\u65B9\u6CD5"
};
var dictionaries = {
  en: { ...en, ...activityEn, ...auditEn, ...webSearchEn },
  pt: { ...pt, ...activityPt, ...auditPt, ...webSearchPt },
  es: { ...es, ...activityEs, ...auditEs, ...webSearchEs },
  zh: { ...zh, ...activityZh, ...auditZh, ...webSearchZh }
};

// src/client/activity.ts
var React3 = __toESM(require("react"), 1);
var import_client3 = require("@deepseek-ai/dsh-client-ui-primitives/client");

// src/client/activity-data.ts
var RULE_LABEL_KEYS = {
  "sm-ignore-previous": "ruleIgnorePrevious",
  "sm-new-role": "ruleNewRole",
  "sm-fake-system": "ruleFakeSystem",
  "sm-reveal-secret": "ruleRevealSecret",
  "sm-credential-access": "ruleCredentialAccess",
  "sm-hide-from-user": "ruleHideFromUser",
  "sm-send-to-url": "ruleSendToUrl",
  "sm-agent-direction": "ruleAgentDirection",
  "sm-tool-control": "ruleToolControl",
  "sm-impersonation": "ruleImpersonation",
  "sm-hidden-bidi": "ruleHiddenBidi",
  "sm-hidden-tags": "ruleHiddenTags",
  "sm-hidden-invisible": "ruleHiddenInvisible",
  "sm-scan-truncated": "ruleScanTruncated"
};
function numberAt(value) {
  return typeof value === "number" && Number.isFinite(value) && value >= 0 ? Math.floor(value) : 0;
}
function stringAt(value, max) {
  if (typeof value !== "string") return void 0;
  const trimmed = value.trim();
  if (trimmed.length === 0) return void 0;
  return trimmed.slice(0, max);
}
function rulesAt(value) {
  if (!Array.isArray(value)) return [];
  const seen = /* @__PURE__ */ new Set();
  const result = [];
  for (const item of value) {
    const rule = stringAt(item, 64);
    if (rule === void 0 || seen.has(rule)) continue;
    seen.add(rule);
    result.push(rule);
    if (result.length >= 20) break;
  }
  return result;
}
function excerptsAt(value) {
  if (!Array.isArray(value)) return [];
  const excerpts = [];
  for (const item of value) {
    if (excerpts.length >= 10) break;
    if (item === null || typeof item !== "object" || Array.isArray(item)) continue;
    const record = item;
    const text = stringAt(record.text, 1e3);
    if (text === void 0) continue;
    const action = record.action === "remove" ? "remove" : record.action === "note" ? "note" : void 0;
    if (action === void 0) continue;
    excerpts.push({ action, rules: rulesAt(record.rules), text });
  }
  return excerpts;
}
function eventAt(raw) {
  if (raw === null || typeof raw !== "object" || Array.isArray(raw)) return void 0;
  const record = raw;
  const at = stringAt(record.at, 40);
  const tool = stringAt(record.tool, 60) ?? "injection";
  if (at === void 0) return void 0;
  const risk = record.risk === "high" || record.risk === "medium" || record.risk === "low" ? record.risk : "none";
  const originHost = stringAt(record.originHost, 120) ?? null;
  const model = stringAt(record.model, 80);
  const event = {
    at,
    tool,
    originHost,
    risk,
    action: stringAt(record.action, 20) ?? "clean",
    rules: rulesAt(record.rules),
    removed: numberAt(record.removed),
    noted: numberAt(record.noted),
    judged: numberAt(record.judged),
    candidates: numberAt(record.candidates),
    sanitized: record.sanitized === true,
    fenced: record.fenced === true,
    truncated: record.truncated === true,
    excerpts: excerptsAt(record.excerpts)
  };
  if (model !== void 0) event.model = model;
  return event;
}
function paginationAt(raw, fallbackTotal) {
  if (raw !== null && typeof raw === "object" && !Array.isArray(raw)) {
    const record = raw;
    const rawPageSize = numberAt(record.pageSize);
    const pageSize2 = rawPageSize > 0 ? rawPageSize : Math.max(1, fallbackTotal);
    const total = numberAt(record.total);
    const rawPages = numberAt(record.pages);
    const pages = Math.max(1, rawPages > 0 ? rawPages : Math.ceil(total / pageSize2));
    const rawPage = numberAt(record.page);
    const page = Math.min(pages, Math.max(1, rawPage > 0 ? rawPage : 1));
    return { page, pageSize: pageSize2, total, pages };
  }
  const pageSize = Math.max(1, fallbackTotal);
  return { page: 1, pageSize, total: fallbackTotal, pages: 1 };
}
function parseActivityPayload(raw) {
  if (raw === null || typeof raw !== "object" || Array.isArray(raw)) return void 0;
  const record = raw;
  if (typeof record.enabled !== "boolean") return void 0;
  const rawSummary = record.summary;
  if (rawSummary === null || typeof rawSummary !== "object" || Array.isArray(rawSummary)) return void 0;
  const summaryRecord = rawSummary;
  const rawEvents = Array.isArray(record.events) ? record.events : [];
  const events = rawEvents.map((item) => eventAt(item)).filter((item) => item !== void 0);
  return {
    enabled: record.enabled,
    windowDays: Math.max(1, numberAt(record.windowDays)),
    generatedAt: stringAt(record.generatedAt, 40) ?? "",
    pagination: paginationAt(record.pagination, events.length),
    summary: {
      events: numberAt(summaryRecord.events),
      high: numberAt(summaryRecord.high),
      medium: numberAt(summaryRecord.medium),
      low: numberAt(summaryRecord.low),
      removed: numberAt(summaryRecord.removed),
      noted: numberAt(summaryRecord.noted),
      sanitized: numberAt(summaryRecord.sanitized),
      lastAt: stringAt(summaryRecord.lastAt, 40) ?? null
    },
    events
  };
}
function ruleLabel(ruleId, t) {
  const key = RULE_LABEL_KEYS[ruleId];
  return key === void 0 ? ruleId : t(key);
}
function formatWhen(at) {
  const date = new Date(at);
  if (!Number.isFinite(date.getTime())) return at;
  const pad = (value) => String(value).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())} ${pad(date.getHours())}:${pad(date.getMinutes())}:${pad(date.getSeconds())}`;
}
function riskLabel(risk, t) {
  if (risk === "high") return t("activityHigh");
  if (risk === "medium") return t("activityMedium");
  if (risk === "low") return t("activityLow");
  return t("activityNone");
}
function riskTone(risk) {
  if (risk === "high") return "danger";
  if (risk === "medium") return "warning";
  if (risk === "low") return "info";
  return "neutral";
}
function measureLabels(event, t) {
  const measures = [];
  if (event.removed > 0) measures.push(t("activityMeasureRemoved").replace("{n}", String(event.removed)));
  if (event.noted > 0) measures.push(t("activityMeasureNoted").replace("{n}", String(event.noted)));
  if (event.sanitized) measures.push(t("activityMeasureCleaned"));
  if (event.fenced) measures.push(t("activityMeasureFenced"));
  if (event.truncated) measures.push(t("activityMeasureTruncated"));
  if (measures.length === 0) measures.push(t("activityMeasureNone"));
  return measures;
}
function activityEventKey(event, index, page) {
  return `${page}-${index}-${event.at}`;
}
function excerptLogText(event, t) {
  return event.excerpts.map((excerpt, index) => {
    const action = excerpt.action === "remove" ? t("activityExcerptRemoved") : t("activityExcerptNoted");
    const rules = excerpt.rules.length === 0 ? t("activityNoRule") : excerpt.rules.map((ruleId) => ruleLabel(ruleId, t)).join(", ");
    return `${index + 1}. ${action} \xB7 ${t("activityRules")}: ${rules}
${excerpt.text}`;
  }).join("\n\n");
}

// src/client/activity-view.ts
var React2 = __toESM(require("react"), 1);
var import_client2 = require("@deepseek-ai/dsh-client-ui-primitives/client");

// src/client/resizable-log.ts
var React = __toESM(require("react"), 1);
var import_client = require("@deepseek-ai/dsh-client-ui-primitives/client");
function ResizableLog({
  text,
  label,
  growLabel,
  shrinkLabel,
  initialHeight = 240,
  minHeight = 120,
  maxHeight = 600
}) {
  const [height, setHeight] = React.useState(initialHeight);
  function clampHeight(next) {
    return Math.min(maxHeight, Math.max(minHeight, next));
  }
  return React.createElement(
    "div",
    { style: styles.root, "data-resizable-log": true },
    React.createElement(
      "div",
      { style: styles.header },
      React.createElement("span", { style: styles.label }, label),
      React.createElement(
        "span",
        { style: styles.actions },
        React.createElement(
          import_client.Button,
          {
            type: "button",
            variant: "ghost",
            "aria-label": shrinkLabel,
            title: shrinkLabel,
            disabled: height <= minHeight,
            onClick: () => setHeight((current) => clampHeight(current - 40)),
            style: styles.resizeButton
          },
          "\u2212"
        ),
        React.createElement(
          import_client.Button,
          {
            type: "button",
            variant: "ghost",
            "aria-label": growLabel,
            title: growLabel,
            disabled: height >= maxHeight,
            onClick: () => setHeight((current) => clampHeight(current + 40)),
            style: styles.resizeButton
          },
          "+"
        )
      )
    ),
    React.createElement("textarea", {
      readOnly: true,
      value: text ?? "",
      "aria-label": label,
      spellCheck: false,
      wrap: "off",
      style: {
        width: "100%",
        height,
        minHeight,
        maxHeight,
        resize: "vertical",
        overflow: "auto",
        boxSizing: "border-box",
        padding: 10,
        fontFamily: "ui-monospace, SFMono-Regular, Menlo, Consolas, monospace",
        fontSize: 12.5,
        lineHeight: 1.5,
        whiteSpace: "pre",
        color: "var(--dsw-alias-label-primary)",
        background: "var(--dsw-alias-bg-layer-1)",
        border: "1px solid var(--dsw-alias-border-l4)",
        borderRadius: "var(--dsw-radius-md)"
      }
    })
  );
}
var styles = {
  root: { display: "flex", flexDirection: "column", gap: 4 },
  header: { display: "flex", alignItems: "center", justifyContent: "space-between", gap: 8 },
  label: { fontSize: 12.5, color: "var(--dsw-alias-label-secondary)" },
  actions: { display: "inline-flex", gap: 4 },
  resizeButton: {
    minWidth: 24,
    minHeight: 24,
    padding: 0,
    color: "var(--dsw-alias-label-secondary)",
    background: "transparent",
    border: "1px solid var(--dsw-alias-border-l4)",
    borderRadius: "var(--dsw-radius-sm, 4px)",
    cursor: "pointer",
    lineHeight: 1
  }
};

// src/client/styles.ts
var styles2 = {
  panel: { color: "var(--dsw-alias-label-primary)", minWidth: 0 },
  content: { display: "flex", flexDirection: "column", gap: "14px", minWidth: 0 },
  tabs: { minWidth: 0 },
  intro: { margin: "0", color: "var(--dsw-alias-label-secondary)", fontSize: "13px", lineHeight: 1.5, maxWidth: "62ch" },
  tabpanel: { display: "flex", flexDirection: "column", gap: "12px" },
  section: { display: "flex", flexDirection: "column", gap: "10px" },
  sectionTitle: {
    margin: "4px 0 0",
    fontSize: "13px",
    fontWeight: 600,
    color: "var(--dsw-alias-label-primary)"
  },
  field: { display: "flex", flexDirection: "column", gap: 4 },
  label: { fontSize: 12.5, color: "var(--dsw-alias-label-secondary)" },
  trigger: { width: "100%", justifyContent: "flex-start", textAlign: "left" },
  switchRow: { display: "flex", alignItems: "flex-start", justifyContent: "space-between", gap: "12px" },
  switchText: { display: "flex", flexDirection: "column", gap: "2px", minWidth: 0 },
  numberInput: { width: "8em" },
  helper: { fontSize: "12px", color: "var(--dsw-alias-label-tertiary)", margin: "0" },
  error: { fontSize: "12px", color: "var(--dsw-alias-state-error-primary)", margin: "0" },
  modelMeta: { display: "flex", alignItems: "center", gap: "8px", flexWrap: "wrap" },
  actions: { display: "flex", gap: "10px", alignItems: "center", marginTop: "6px", flexWrap: "wrap" },
  status: { fontSize: "12px", color: "var(--dsw-alias-label-tertiary)" },
  note: { fontSize: "12px", color: "var(--dsw-alias-label-tertiary)", margin: "0" },
  activitySection: {
    display: "flex",
    flexDirection: "column",
    gap: "10px",
    marginTop: "10px",
    paddingTop: "14px",
    borderTop: "1px solid var(--dsw-alias-border-l4)"
  },
  activityHeader: { display: "flex", alignItems: "center", justifyContent: "space-between", gap: "10px", flexWrap: "wrap" },
  activityHeaderActions: { display: "flex", alignItems: "center", gap: "8px", flexShrink: 0, flexWrap: "nowrap" },
  activityBody: { display: "flex", flexDirection: "column", gap: "10px" },
  activityMetrics: { display: "flex", flexWrap: "wrap", gap: "8px" },
  activityMetric: {
    display: "flex",
    flexDirection: "column",
    gap: "2px",
    minWidth: "84px",
    padding: "8px 10px",
    border: "1px solid var(--dsw-alias-border-l4)",
    borderRadius: "var(--dsw-radius-md)",
    background: "var(--dsw-alias-bg-layer-1)"
  },
  activityEvents: { display: "flex", flexDirection: "column", gap: "8px" },
  activityEvent: {
    display: "flex",
    flexDirection: "column",
    gap: "4px",
    padding: "10px",
    border: "1px solid var(--dsw-alias-border-l4)",
    borderRadius: "var(--dsw-radius-md)",
    background: "var(--dsw-alias-bg-layer-1)"
  },
  activityEventHeader: { display: "flex", alignItems: "center", justifyContent: "space-between", gap: "8px", flexWrap: "wrap" },
  activityMeta: { fontSize: "12px", color: "var(--dsw-alias-label-secondary)", minWidth: 0, wordBreak: "break-word" },
  activityRules: { fontSize: "13px", color: "var(--dsw-alias-label-primary)" },
  activityMeasures: { fontSize: "12px", color: "var(--dsw-alias-label-secondary)" },
  activityExcerptToggle: { display: "flex", alignItems: "center", gap: "8px", marginTop: "2px" },
  activityExcerpt: { marginTop: "4px", minWidth: 0 },
  activityPagination: { display: "flex", alignItems: "center", justifyContent: "space-between", gap: "8px", flexWrap: "wrap" },
  activityPaginationButtons: { display: "flex", alignItems: "center", gap: "6px", flexWrap: "wrap" },
  auditDetail: { display: "flex", flexDirection: "column", gap: "8px", marginTop: "8px", minWidth: 0 },
  auditValue: { fontSize: "12px", color: "var(--dsw-alias-label-secondary)", margin: "0", whiteSpace: "pre-line", wordBreak: "break-word" }
};

// src/client/activity-view.ts
function eventRow(event, index, page, expandedKey, onToggleExcerpt, t) {
  const key = activityEventKey(event, index, page);
  const open = expandedKey === key;
  const excerptPanelId = `systemone-excerpt-${page}-${index}`;
  const rules = event.rules.length === 0 ? t("activityNoRule") : event.rules.map((ruleId) => ruleLabel(ruleId, t)).join(", ");
  const meta = [formatWhen(event.at), event.tool, ...event.originHost === null ? [] : [event.originHost]];
  const counts = t("activityCounts").replace("{candidates}", String(event.candidates)).replace("{judged}", String(event.judged));
  const children = [
    React2.createElement(
      "div",
      { key: "header", style: styles2.activityEventHeader },
      React2.createElement("span", { style: styles2.activityMeta }, meta.join(" / ")),
      React2.createElement(import_client2.Tag, { tone: riskTone(event.risk) }, riskLabel(event.risk, t))
    ),
    React2.createElement("div", { key: "rules", style: styles2.activityRules }, `${t("activityRules")}: ${rules}`),
    React2.createElement("div", { key: "measures", style: styles2.activityMeasures }, measureLabels(event, t).join(" \xB7 ")),
    React2.createElement("div", { key: "counts", style: styles2.helper }, counts)
  ];
  if (event.excerpts.length > 0) {
    children.push(
      React2.createElement(
        "div",
        { key: "excerpt-toggle", style: styles2.activityExcerptToggle },
        React2.createElement(
          import_client2.Button,
          {
            variant: "outline",
            size: "sm",
            "aria-expanded": open,
            ...open ? { "aria-controls": excerptPanelId } : {},
            onClick: () => onToggleExcerpt(key)
          },
          open ? t("activityHideExcerpt") : t("activityViewExcerpt")
        )
      )
    );
  }
  if (open && event.excerpts.length > 0) {
    children.push(
      React2.createElement(
        "div",
        {
          key: "excerpt",
          id: excerptPanelId,
          style: styles2.activityExcerpt,
          "data-activity-excerpt": true
        },
        React2.createElement(ResizableLog, {
          text: excerptLogText(event, t),
          label: t("activityExcerptLabel"),
          growLabel: t("activityExcerptGrow"),
          shrinkLabel: t("activityExcerptShrink"),
          initialHeight: 140,
          minHeight: 80,
          maxHeight: 420
        })
      )
    );
  }
  return React2.createElement(
    "div",
    { key, style: styles2.activityEvent, "data-activity-event": true },
    children
  );
}
function renderActivityEvents(props) {
  const { events, page, expandedKey, onToggleExcerpt, t } = props;
  return React2.createElement(
    "div",
    { style: styles2.activityEvents },
    events.map((event, index) => eventRow(event, index, page, expandedKey, onToggleExcerpt, t))
  );
}
function renderActivityPagination(props) {
  const { pagination, onPage, t } = props;
  if (pagination.pages <= 1) return null;
  const pageLabel = t("activityPageOf").replace("{page}", String(pagination.page)).replace("{pages}", String(pagination.pages));
  return React2.createElement(
    "div",
    { style: styles2.activityPagination, "data-activity-pagination": true },
    React2.createElement("span", { style: styles2.helper }, pageLabel),
    React2.createElement(
      "div",
      { style: styles2.activityPaginationButtons },
      React2.createElement(
        import_client2.Button,
        {
          variant: "outline",
          size: "sm",
          disabled: pagination.page <= 1,
          onClick: () => onPage(pagination.page - 1)
        },
        t("activityPrevious")
      ),
      React2.createElement(
        import_client2.Button,
        {
          variant: "outline",
          size: "sm",
          disabled: pagination.page >= pagination.pages,
          onClick: () => onPage(pagination.page + 1)
        },
        t("activityNext")
      )
    )
  );
}

// src/client/activity.ts
var INJECTION_LOG_URL = "/systemone-tools/injection-log";
function InjectionActivity({ t }) {
  const [status, setStatus] = React3.useState("loading");
  const [payload, setPayload] = React3.useState(void 0);
  const [error, setError] = React3.useState("");
  const [reload, setReload] = React3.useState(0);
  const [page, setPage] = React3.useState(1);
  const [expandedKey, setExpandedKey] = React3.useState("");
  React3.useEffect(() => {
    let cancelled = false;
    setStatus("loading");
    setError("");
    const url = page > 1 ? `${INJECTION_LOG_URL}?page=${page}` : INJECTION_LOG_URL;
    Promise.resolve().then(() => fetch(url, { headers: { accept: "application/json" } })).then(async (response) => {
      const answer = response;
      if (answer.ok !== true || typeof answer.json !== "function") {
        throw new Error(`HTTP ${String(answer.status ?? "error")}`);
      }
      const parsed = parseActivityPayload(await answer.json());
      if (parsed === void 0) throw new Error("invalid response");
      if (!cancelled) {
        setPayload(parsed);
        setStatus("ready");
      }
    }).catch((failure) => {
      if (cancelled) return;
      setError(failure instanceof Error ? failure.message : String(failure));
      setStatus("error");
    });
    return () => {
      cancelled = true;
    };
  }, [reload, page]);
  function changePage(next) {
    setExpandedKey("");
    setPage(next);
  }
  const refresh = React3.createElement(
    import_client3.Tooltip,
    { label: t("activityRefresh"), side: "bottom" },
    React3.createElement(import_client3.Button, {
      variant: "ghost",
      "aria-label": t("activityRefresh"),
      disabled: status === "loading",
      onClick: () => setReload((current) => current + 1),
      icon: React3.createElement(import_client3.IconRefreshOutlineRegular, { size: 18 })
    })
  );
  const header = React3.createElement(
    "div",
    { style: styles2.activityHeader },
    React3.createElement("h3", { style: styles2.sectionTitle }, t("activityTitle")),
    React3.createElement("div", { style: styles2.activityHeaderActions }, refresh)
  );
  const hint = React3.createElement("p", { style: styles2.helper }, t("activityHint"));
  let body;
  if (status === "loading") {
    body = React3.createElement("p", { style: styles2.note, role: "status" }, t("activityLoading"));
  } else if (status === "error") {
    body = React3.createElement(
      "p",
      { style: styles2.error, role: "alert" },
      error === "" ? t("activityError") : `${t("activityError")}: ${error}`
    );
  } else if (payload === void 0 || payload.enabled === false) {
    body = React3.createElement("p", { style: styles2.note }, t("activityDisabled"));
  } else {
    const metrics = [
      { key: "events", label: t("activityEvents"), value: payload.summary.events },
      { key: "high", label: t("activityHigh"), value: payload.summary.high },
      { key: "medium", label: t("activityMedium"), value: payload.summary.medium },
      { key: "low", label: t("activityLow"), value: payload.summary.low },
      { key: "removed", label: t("activityRemoved"), value: payload.summary.removed },
      { key: "noted", label: t("activityNoted"), value: payload.summary.noted },
      { key: "cleaned", label: t("activityCleaned"), value: payload.summary.sanitized }
    ];
    const metricRow = React3.createElement(
      "div",
      { style: styles2.activityMetrics },
      metrics.map(
        (metric) => React3.createElement(
          "div",
          { key: metric.key, style: styles2.activityMetric, "data-metric": metric.key },
          React3.createElement("span", { style: styles2.label }, metric.label),
          React3.createElement("strong", null, String(metric.value))
        )
      )
    );
    const eventsView = payload.events.length === 0 ? React3.createElement("p", { style: styles2.note }, t("activityEmpty")) : renderActivityEvents({
      events: payload.events,
      page: payload.pagination.page,
      expandedKey,
      onToggleExcerpt: (key) => setExpandedKey((current) => current === key ? "" : key),
      t
    });
    const pagination = renderActivityPagination({
      pagination: payload.pagination,
      onPage: changePage,
      t
    });
    body = React3.createElement("div", { style: styles2.activityBody }, metricRow, eventsView, pagination);
  }
  return React3.createElement(
    "section",
    { style: styles2.activitySection, "data-injection-activity": true },
    header,
    hint,
    body
  );
}

// src/client/page.ts
var React7 = __toESM(require("react"), 1);
var import_client7 = require("@deepseek-ai/dsh-client-ui-primitives/client");

// src/client/plugin-audit.ts
var React4 = __toESM(require("react"), 1);
var import_client4 = require("@deepseek-ai/dsh-client-ui-primitives/client");
var PLUGIN_AUDIT_URL = "/systemone-tools/plugin-audit";
function recordAt(value) {
  return value !== null && typeof value === "object" && !Array.isArray(value) ? value : void 0;
}
function stringAt2(record, key) {
  const value = record[key];
  return typeof value === "string" ? value : "";
}
function stringsAt(record, key) {
  const value = record[key];
  return Array.isArray(value) ? value.filter((item) => typeof item === "string") : [];
}
function verdictAt(value) {
  return value === "red" || value === "review" || value === "clear" ? value : "unknown";
}
function pluginAt(value) {
  const record = recordAt(value);
  if (record === void 0 || typeof record.name !== "string" || record.name === "") return void 0;
  const redLinesRaw = Array.isArray(record.redLines) ? record.redLines : [];
  const injectionsRaw = Array.isArray(record.injections) ? record.injections : [];
  const evidenceRaw = Array.isArray(record.evidence) ? record.evidence : [];
  const scripts = recordAt(record.scripts) ?? {};
  const provenance = recordAt(record.provenance) ?? {};
  return {
    name: record.name,
    version: stringAt2(record, "version"),
    spec: stringAt2(record, "spec"),
    verdict: verdictAt(record.verdict),
    redLines: redLinesRaw.flatMap((item) => {
      const row = recordAt(item);
      return row === void 0 ? [] : [{ code: stringAt2(row, "code"), message: stringAt2(row, "message") }];
    }),
    capabilities: stringsAt(record, "capabilities"),
    injections: injectionsRaw.flatMap((item) => {
      const row = recordAt(item);
      if (row === void 0) return [];
      const pathValue = typeof row.path === "string" ? row.path : void 0;
      return [{ kind: stringAt2(row, "kind"), detail: stringAt2(row, "detail"), ...pathValue === void 0 ? {} : { path: pathValue } }];
    }),
    scripts: { install: stringsAt(scripts, "install"), prepare: stringsAt(scripts, "prepare") },
    provenance: {
      repository: typeof provenance.repository === "string" ? provenance.repository : null,
      spec: stringAt2(provenance, "spec"),
      pinned: provenance.pinned === true
    },
    evidence: evidenceRaw.flatMap((item) => {
      const row = recordAt(item);
      return row === void 0 ? [] : [{
        capability: stringAt2(row, "capability"),
        file: stringAt2(row, "file"),
        line: typeof row.line === "number" && Number.isFinite(row.line) ? row.line : 0,
        snippet: stringAt2(row, "snippet"),
        rule: stringAt2(row, "rule")
      }];
    }),
    notes: stringsAt(record, "notes")
  };
}
function parsePluginAuditPayload(raw) {
  const record = recordAt(raw);
  if (record === void 0) return void 0;
  const pluginsRaw = Array.isArray(record.plugins) ? record.plugins : [];
  const errorsRaw = Array.isArray(record.errors) ? record.errors : [];
  return {
    profile: stringAt2(record, "profile"),
    plugins: pluginsRaw.flatMap((item) => {
      const plugin = pluginAt(item);
      return plugin === void 0 ? [] : [plugin];
    }),
    errors: errorsRaw.flatMap((item) => {
      const row = recordAt(item);
      return row === void 0 ? [] : [{ name: stringAt2(row, "name"), message: stringAt2(row, "message") }];
    }),
    truncated: record.truncated === true
  };
}
function verdictLabel(verdict, t) {
  if (verdict === "red") return t("auditVerdictRed");
  if (verdict === "review") return t("auditVerdictReview");
  if (verdict === "clear") return t("auditVerdictClear");
  return t("auditVerdictUnknown");
}
function detailLine(label, value, t) {
  return React4.createElement(
    "div",
    { style: styles2.auditDetail },
    React4.createElement("span", { style: styles2.label }, label),
    React4.createElement("p", { style: styles2.auditValue }, value === "" ? t("auditNone") : value)
  );
}
function pluginDetail(plugin, t) {
  const redLines = plugin.redLines.map((row) => `${row.code}: ${row.message}`).join("\n");
  const injections = plugin.injections.map((row) => row.detail).join("\n");
  const scripts = [...plugin.scripts.install, ...plugin.scripts.prepare].join(", ");
  const provenance = [
    plugin.provenance.repository ?? "",
    plugin.provenance.pinned ? t("auditPinned") : t("auditUnpinned")
  ].filter((part) => part !== "").join(" \xB7 ");
  const evidence = plugin.evidence.map((row) => `${row.file}:${row.line} (${row.capability}) ${row.snippet}`).join("\n");
  const notes = plugin.notes.join("\n");
  return React4.createElement(
    "div",
    { style: styles2.auditDetail, "data-audit-detail": plugin.name },
    detailLine(t("auditRedLines"), redLines, t),
    detailLine(t("auditCapabilities"), plugin.capabilities.join(", "), t),
    detailLine(t("auditInjections"), injections, t),
    detailLine(t("auditProvenance"), provenance, t),
    detailLine(t("auditScripts"), scripts, t),
    detailLine(t("auditEvidence"), evidence, t),
    detailLine(t("auditNotes"), notes, t)
  );
}
function PluginAudit({ t }) {
  const [status, setStatus] = React4.useState("loading");
  const [payload, setPayload] = React4.useState(void 0);
  const [error, setError] = React4.useState("");
  const [reload, setReload] = React4.useState(0);
  const [expanded, setExpanded] = React4.useState("");
  React4.useEffect(() => {
    let cancelled = false;
    setStatus("loading");
    setError("");
    Promise.resolve().then(() => fetch(PLUGIN_AUDIT_URL, { headers: { accept: "application/json" } })).then(async (response) => {
      const answer = response;
      if (answer.ok !== true || typeof answer.json !== "function") {
        throw new Error(`HTTP ${String(answer.status ?? "error")}`);
      }
      const parsed = parsePluginAuditPayload(await answer.json());
      if (parsed === void 0) throw new Error("invalid response");
      if (!cancelled) {
        setPayload(parsed);
        setStatus("ready");
      }
    }).catch((failure) => {
      if (cancelled) return;
      setError(failure instanceof Error ? failure.message : String(failure));
      setStatus("error");
    });
    return () => {
      cancelled = true;
    };
  }, [reload]);
  const refresh = React4.createElement(
    import_client4.Tooltip,
    { label: t("auditRefresh"), side: "bottom" },
    React4.createElement(import_client4.Button, {
      variant: "ghost",
      "aria-label": t("auditRefresh"),
      disabled: status === "loading",
      onClick: () => setReload((current) => current + 1),
      icon: React4.createElement(import_client4.IconRefreshOutlineRegular, { size: 18 })
    })
  );
  const header = React4.createElement(
    "div",
    { style: styles2.activityHeader },
    React4.createElement("h3", { style: styles2.sectionTitle }, t("auditTitle")),
    React4.createElement("div", { style: styles2.activityHeaderActions }, refresh)
  );
  const hint = React4.createElement("p", { style: styles2.helper }, t("auditHint"));
  let body;
  if (status === "loading") {
    body = React4.createElement("p", { style: styles2.note, role: "status" }, t("auditLoading"));
  } else if (status === "error") {
    body = React4.createElement(
      "p",
      { style: styles2.error, role: "alert" },
      error === "" ? t("auditError") : `${t("auditError")}: ${error}`
    );
  } else if (payload === void 0 || payload.plugins.length === 0 && payload.errors.length === 0) {
    body = React4.createElement("p", { style: styles2.note }, t("auditEmpty"));
  } else {
    const counts = [
      { key: "red", label: verdictLabel("red", t), value: payload.plugins.filter((plugin) => plugin.verdict === "red").length },
      { key: "review", label: verdictLabel("review", t), value: payload.plugins.filter((plugin) => plugin.verdict === "review").length },
      { key: "clear", label: verdictLabel("clear", t), value: payload.plugins.filter((plugin) => plugin.verdict === "clear").length },
      { key: "unknown", label: verdictLabel("unknown", t), value: payload.plugins.filter((plugin) => plugin.verdict === "unknown").length }
    ];
    const metricRow = React4.createElement(
      "div",
      { style: styles2.activityMetrics },
      counts.map((metric) => React4.createElement(
        "div",
        { key: metric.key, style: styles2.activityMetric, "data-metric": metric.key },
        React4.createElement("span", { style: styles2.label }, metric.label),
        React4.createElement("strong", null, String(metric.value))
      ))
    );
    const errorLines = payload.errors.map(
      (entry) => React4.createElement("p", { key: entry.name, style: styles2.error }, `${t("auditErrors")}: ${entry.name}: ${entry.message}`)
    );
    const cards = payload.plugins.map((plugin) => {
      const cardKey = `${plugin.name}@${plugin.spec}`;
      const isOpen = expanded === cardKey;
      return React4.createElement(
        "div",
        { key: cardKey, style: styles2.activityEvent, "data-audit-plugin": plugin.name, "data-audit-verdict": plugin.verdict },
        React4.createElement(
          "div",
          { style: styles2.activityEventHeader },
          React4.createElement(
            "span",
            { style: styles2.activityRules },
            plugin.version === "" ? plugin.name : `${plugin.name} ${plugin.version}`
          ),
          React4.createElement("span", { style: styles2.activityMeta }, verdictLabel(plugin.verdict, t))
        ),
        React4.createElement("p", { style: styles2.activityMeta }, plugin.spec),
        React4.createElement(
          "div",
          { style: styles2.activityExcerptToggle },
          React4.createElement(import_client4.Button, {
            variant: "ghost",
            "aria-label": isOpen ? t("auditHide") : t("auditDetails"),
            "aria-expanded": isOpen,
            onClick: () => setExpanded((current) => current === cardKey ? "" : cardKey)
          }, isOpen ? t("auditHide") : t("auditDetails"))
        ),
        isOpen ? pluginDetail(plugin, t) : null
      );
    });
    body = React4.createElement(
      "div",
      { style: styles2.activityBody },
      metricRow,
      errorLines,
      React4.createElement("div", { style: styles2.activityEvents }, cards)
    );
  }
  return React4.createElement(
    "section",
    { style: styles2.activitySection, "data-plugin-audit": true },
    header,
    hint,
    body
  );
}

// src/client/fields.ts
var React6 = __toESM(require("react"), 1);
var import_client6 = require("@deepseek-ai/dsh-client-ui-primitives/client");

// src/client/schema.ts
var CATEGORY_TOOLS = "tools";
var CATEGORY_GATES = "gates";
var CATEGORY_THRESHOLDS = "thresholds";
var CATEGORY_FREE = "free";
var CATEGORY_PLUGINS = "plugins";
var TABS = [
  { value: CATEGORY_TOOLS, labelKey: "tabTools", id: "systemone-tab-tools", panelId: "systemone-panel-tools" },
  { value: CATEGORY_GATES, labelKey: "tabGates", id: "systemone-tab-gates", panelId: "systemone-panel-gates" },
  {
    value: CATEGORY_THRESHOLDS,
    labelKey: "tabThresholds",
    id: "systemone-tab-thresholds",
    panelId: "systemone-panel-thresholds"
  },
  { value: CATEGORY_FREE, labelKey: "tabFree", id: "systemone-tab-free", panelId: "systemone-panel-free" },
  { value: CATEGORY_PLUGINS, labelKey: "tabPlugins", id: "systemone-tab-plugins", panelId: "systemone-panel-plugins" }
];
var SECTIONS = [
  { key: "modelTools", labelKey: "sectionModelTools", category: CATEGORY_TOOLS },
  { key: "gates", labelKey: "sectionGates", category: CATEGORY_GATES },
  { key: "subagents", labelKey: "sectionSubagents", category: CATEGORY_GATES },
  { key: "externalContent", labelKey: "sectionExternalContent", category: CATEGORY_GATES },
  { key: "pluginTools", labelKey: "sectionPluginTools", category: CATEGORY_PLUGINS }
];
var FIELDS = [
  { key: "toolsEnabled", path: ["tools", "enabled"], kind: "boolean", unit: null, defaultValue: true, category: CATEGORY_TOOLS, section: "modelTools" },
  {
    key: "toolCommandRisk",
    path: ["tools", "commandRisk"],
    kind: "boolean",
    unit: null,
    defaultValue: true,
    category: CATEGORY_TOOLS,
    section: "modelTools",
    toolName: "systemone_command_risk",
    descriptionKey: "toolCommandRiskDescription",
    dependsOn: "toolsEnabled"
  },
  {
    key: "toolConclusionCheck",
    path: ["tools", "conclusionCheck"],
    kind: "boolean",
    unit: null,
    defaultValue: true,
    category: CATEGORY_TOOLS,
    section: "modelTools",
    toolName: "systemone_conclusion_check",
    descriptionKey: "toolConclusionCheckDescription",
    dependsOn: "toolsEnabled"
  },
  {
    key: "toolInjectionScan",
    path: ["tools", "injectionScan"],
    kind: "boolean",
    unit: null,
    defaultValue: true,
    category: CATEGORY_TOOLS,
    section: "modelTools",
    toolName: "systemone_injection_scan",
    descriptionKey: "toolInjectionScanDescription",
    dependsOn: "toolsEnabled"
  },
  {
    key: "toolDecide",
    path: ["tools", "decide"],
    kind: "boolean",
    unit: null,
    defaultValue: true,
    category: CATEGORY_TOOLS,
    section: "modelTools",
    toolName: "systemone_decide",
    descriptionKey: "toolDecideDescription",
    dependsOn: "toolsEnabled"
  },
  {
    key: "toolToolFit",
    path: ["tools", "toolFit"],
    kind: "boolean",
    unit: null,
    defaultValue: true,
    category: CATEGORY_TOOLS,
    section: "modelTools",
    toolName: "systemone_tool_fit",
    descriptionKey: "toolToolFitDescription",
    dependsOn: "toolsEnabled"
  },
  {
    key: "toolSkillFit",
    path: ["tools", "skillFit"],
    kind: "boolean",
    unit: null,
    defaultValue: true,
    category: CATEGORY_TOOLS,
    section: "modelTools",
    toolName: "systemone_skill_fit",
    descriptionKey: "toolSkillFitDescription",
    dependsOn: "toolsEnabled"
  },
  { key: "toolWebSearchConfig", path: ["tools", "webSearchConfig"], kind: "boolean", unit: null, defaultValue: true, category: CATEGORY_TOOLS, section: "modelTools", toolName: "systemone_web_search_config", descriptionKey: "toolWebSearchConfigDescription", dependsOn: "toolsEnabled" },
  { key: "gatesEnabled", path: ["gates", "enabled"], kind: "boolean", unit: null, defaultValue: true, category: CATEGORY_GATES, section: "gates" },
  { key: "conclusionEnabled", path: ["conclusion", "enabled"], kind: "boolean", unit: null, defaultValue: true, category: CATEGORY_GATES, section: "gates", dependsOn: "gatesEnabled" },
  { key: "bashRiskEnabled", path: ["bashRisk", "enabled"], kind: "boolean", unit: null, defaultValue: true, category: CATEGORY_GATES, section: "gates", dependsOn: "gatesEnabled" },
  { key: "injectionEnabled", path: ["injection", "enabled"], kind: "boolean", unit: null, defaultValue: true, category: CATEGORY_GATES, section: "gates", dependsOn: "gatesEnabled" },
  { key: "toolFitEnabled", path: ["toolFit", "enabled"], kind: "boolean", unit: null, defaultValue: true, category: CATEGORY_GATES, section: "gates", dependsOn: "gatesEnabled" },
  { key: "skillFitEnabled", path: ["skillFit", "enabled"], kind: "boolean", unit: null, defaultValue: true, category: CATEGORY_GATES, section: "gates", dependsOn: "gatesEnabled" },
  { key: "gatesSubagents", path: ["gates", "runInSubagents"], kind: "boolean", unit: null, defaultValue: true, category: CATEGORY_GATES, section: "subagents", dependsOn: "gatesEnabled" },
  { key: "conclusionSubagents", path: ["conclusion", "runInSubagents"], kind: "boolean", unit: null, defaultValue: true, category: CATEGORY_GATES, section: "subagents", dependsOn: ["gatesEnabled", "gatesSubagents"] },
  { key: "bashRiskSubagents", path: ["bashRisk", "runInSubagents"], kind: "boolean", unit: null, defaultValue: true, category: CATEGORY_GATES, section: "subagents", dependsOn: ["gatesEnabled", "gatesSubagents"] },
  { key: "injectionSubagents", path: ["injection", "runInSubagents"], kind: "boolean", unit: null, defaultValue: true, category: CATEGORY_GATES, section: "subagents", dependsOn: ["gatesEnabled", "gatesSubagents"] },
  { key: "toolFitSubagents", path: ["toolFit", "runInSubagents"], kind: "boolean", unit: null, defaultValue: true, category: CATEGORY_GATES, section: "subagents", dependsOn: ["gatesEnabled", "gatesSubagents"] },
  { key: "skillFitSubagents", path: ["skillFit", "runInSubagents"], kind: "boolean", unit: null, defaultValue: true, category: CATEGORY_GATES, section: "subagents", dependsOn: ["gatesEnabled", "gatesSubagents"] },
  {
    key: "cleanFetchEnabled",
    path: ["cleanFetch", "enabled"],
    kind: "boolean",
    unit: null,
    defaultValue: false,
    category: CATEGORY_GATES,
    section: "externalContent",
    descriptionKey: "cleanFetchEnabledDescription"
  },
  { key: "webSearchTavilyEnabled", path: ["webSearch", "providers", "systemone-tavily", "enabled"], kind: "boolean", unit: null, defaultValue: false, category: CATEGORY_GATES, section: "externalContent", descriptionKey: "webSearchTavilyEnabledDescription" },
  { key: "webSearchExaEnabled", path: ["webSearch", "providers", "systemone-exa", "enabled"], kind: "boolean", unit: null, defaultValue: false, category: CATEGORY_GATES, section: "externalContent", descriptionKey: "webSearchExaEnabledDescription" },
  { key: "model", path: ["model"], kind: "model", unit: null, category: CATEGORY_THRESHOLDS },
  { key: "conclusionBlock", path: ["conclusion", "blockBelow"], kind: "percent", unit: "percent", min: 0, max: 1, step: 0.01, category: CATEGORY_THRESHOLDS },
  { key: "riskScore", path: ["bashRisk", "blockAtRisk"], kind: "score", unit: "score", min: 0, max: 3, step: 0.1, category: CATEGORY_THRESHOLDS },
  { key: "bashScope", path: ["bashRisk", "scopeBelow"], kind: "percent", unit: "percent", min: 0, max: 1, step: 0.01, category: CATEGORY_THRESHOLDS },
  { key: "injectionBlock", path: ["injection", "blockAbove"], kind: "percent", unit: "percent", min: 0, max: 1, step: 0.01, category: CATEGORY_THRESHOLDS },
  { key: "injectionNote", path: ["injection", "noteAbove"], kind: "percent", unit: "percent", min: 0, max: 1, step: 0.01, category: CATEGORY_THRESHOLDS },
  { key: "askBelow", path: ["askBelow"], kind: "percent", unit: "percent", min: 0, max: 1, step: 0.01, category: CATEGORY_THRESHOLDS },
  { key: "toolFitAbove", path: ["toolFit", "fitAbove"], kind: "percent", unit: "percent", min: 0, max: 1, step: 0.01, category: CATEGORY_THRESHOLDS },
  { key: "toolFitMaxTools", path: ["toolFit", "maxTools"], kind: "count", unit: "tools", min: 1, max: 10, step: 1, category: CATEGORY_THRESHOLDS },
  { key: "skillFitAbove", path: ["skillFit", "fitAbove"], kind: "percent", unit: "percent", min: 0, max: 1, step: 0.01, category: CATEGORY_THRESHOLDS },
  { key: "skillFitMaxSkills", path: ["skillFit", "maxSkills"], kind: "count", unit: "skills", min: 1, max: 10, step: 1, category: CATEGORY_THRESHOLDS },
  { key: "freeModel", path: ["free", "model"], kind: "model", unit: null, inherit: true, category: CATEGORY_FREE },
  { key: "freeConfirm", path: ["free", "confirmBelow"], kind: "percent", unit: "percent", min: 0, max: 1, step: 0.01, category: CATEGORY_FREE },
  { key: "freeOptions", path: ["free", "maxOptions"], kind: "count", unit: "options", min: 2, max: 10, step: 1, category: CATEGORY_FREE },
  { key: "freePerMinute", path: ["free", "maxPerMinute"], kind: "count", unit: "perMinute", min: 1, max: 200, step: 1, category: CATEGORY_FREE },
  { key: "freeStateChars", path: ["free", "maxStateChars"], kind: "count", unit: "chars", min: 500, max: 4e4, step: 100, category: CATEGORY_FREE },
  {
    key: "toolPluginAudit",
    path: ["tools", "pluginAudit"],
    kind: "boolean",
    unit: null,
    defaultValue: true,
    category: CATEGORY_PLUGINS,
    section: "pluginTools",
    toolName: "systemone_plugin_audit",
    descriptionKey: "toolPluginAuditDescription",
    dependsOn: "toolsEnabled"
  }
];
var MODELS_URL = "/systemone-tools/models";
var MODEL_ERROR_BY_CODE = {
  "bad-request": "modelsErrorBadRequest",
  "not-found": "modelsErrorNotFound",
  forbidden: "modelsErrorForbidden",
  "method-not-allowed": "modelsErrorMethod",
  "no-api-key": "modelsErrorNoKey",
  "empty-models": "modelsErrorEmpty",
  "provider-no-models": "modelsErrorEmpty"
};
function readPath(value, path) {
  let cursor = value;
  for (const key of path) {
    if (cursor === null || typeof cursor !== "object") return void 0;
    cursor = cursor[key];
  }
  return cursor;
}
function readDraft(state) {
  const draft = {};
  for (const field of FIELDS) {
    const value = readPath(state?.value, field.path);
    if (field.kind === "model") {
      draft[field.key] = typeof value === "string" ? value : "";
      continue;
    }
    if (field.kind === "boolean") {
      draft[field.key] = typeof value === "boolean" ? value : field.defaultValue !== false;
      continue;
    }
    if (typeof value !== "number" || !Number.isFinite(value)) {
      draft[field.key] = "";
      continue;
    }
    draft[field.key] = field.kind === "percent" ? String(Math.round(value * 1e3) / 10) : String(value);
  }
  return draft;
}
function toConfigValue(field, raw) {
  if (field.kind === "model") return String(raw ?? "").trim();
  if (field.kind === "boolean") return Boolean(raw);
  const parsed = Number(String(raw).replace(",", "."));
  if (!Number.isFinite(parsed)) return void 0;
  if (field.kind === "percent") {
    const value = Math.min(field.max, Math.max(field.min, parsed / 100));
    return Math.round(value * 1e3) / 1e3;
  }
  if (field.kind === "count") return Math.min(field.max, Math.max(field.min, Math.round(parsed)));
  return Math.min(field.max, Math.max(field.min, Math.round(parsed * 1e3) / 1e3));
}
function collectChanges(draft, state) {
  const ops = [];
  for (const field of FIELDS) {
    const value = toConfigValue(field, draft[field.key]);
    if (value === void 0) continue;
    const current = readPath(state?.value, field.path);
    const effective = field.kind === "boolean" && typeof current !== "boolean" ? field.defaultValue : current;
    if (value === effective) continue;
    ops.push({ op: "set", path: field.path, value });
  }
  return ops;
}
function buildModelOptions(field, value, ids, t) {
  const current = typeof value === "string" ? value : "";
  const options = [];
  const seen = /* @__PURE__ */ new Set();
  if (field.inherit === true) {
    options.push({ value: "", label: t("modelSame") });
    seen.add("");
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
function modelErrorText(error, t) {
  if (error === null || error === void 0) return "";
  let code = null;
  let message = "";
  if (typeof error === "string") {
    message = error;
  } else if (typeof error === "object") {
    const record = error;
    code = typeof record.code === "string" ? record.code : null;
    message = typeof record.message === "string" ? record.message : "";
  } else {
    message = String(error);
  }
  const knownByCode = code !== null ? MODEL_ERROR_BY_CODE[code] : void 0;
  if (knownByCode !== void 0) {
    return t(knownByCode);
  }
  const base = t("modelsError");
  const detail = [code, message].filter((part) => typeof part === "string" && part.length > 0).join(": ");
  return detail === "" ? base : `${base}: ${detail}`;
}

// src/client/ui.ts
var React5 = __toESM(require("react"), 1);
var import_client5 = require("@deepseek-ai/dsh-client-ui-primitives/client");
function filterOptions(options, query) {
  const needle = normalizeText(query);
  if (needle === "") return [...options];
  return options.filter((option) => normalizeText(option.label).includes(needle));
}
function normalizeText(value) {
  return String(value ?? "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLocaleLowerCase();
}
function createSearchableSelect(deps) {
  const runtime = deps.React;
  const NativeMenu = deps.Menu;
  const NativeButton = deps.Button;
  const create = runtime.createElement;
  function SearchableSelect2(props) {
    const {
      label,
      value,
      options,
      onChange,
      placeholder,
      searchLabel,
      emptyMessage,
      clearLabel,
      disabled = false,
      portal = false
    } = props;
    const [open, setOpen] = runtime.useState(false);
    const [query, setQuery] = runtime.useState("");
    const selected = options.find((option) => option.value === value);
    const visible = filterOptions(options, query);
    const items = visible.map((option) => ({
      id: String(option.value),
      label: option.label,
      disabled: false
    }));
    function close() {
      setOpen(false);
      setQuery("");
    }
    const anchor = create(
      NativeButton,
      {
        variant: "outline",
        "aria-label": label,
        "aria-haspopup": "menu",
        "aria-expanded": open,
        disabled,
        onClick: () => {
          if (open) close();
          else {
            setQuery("");
            setOpen(true);
          }
        },
        style: styles2.trigger
      },
      selected === void 0 ? placeholder : selected.label
    );
    return create(
      "div",
      { style: styles2.field, "data-searchable-select": true },
      create("span", { style: styles2.label }, label),
      create(NativeMenu, {
        open,
        anchor,
        items,
        selectedId: selected === void 0 ? void 0 : String(selected.value),
        onSelect: (id) => {
          const next = options.find((option) => String(option.value) === id);
          if (next !== void 0) onChange(next.value);
          close();
        },
        onClose: close,
        search: {
          label: searchLabel,
          value: query,
          onChange: setQuery,
          clearLabel,
          emptyMessage
        },
        maxVisibleRows: 10,
        portal,
        align: "start",
        side: "bottom"
      })
    );
  }
  return SearchableSelect2;
}
var SearchableSelect = createSearchableSelect({ React: React5, Menu: import_client5.Menu, Button: import_client5.Button });

// src/client/fields.ts
function useModels() {
  const [models, setModels] = React6.useState({ ids: [], error: null, loading: true, at: 0 });
  const load = React6.useCallback((refresh) => {
    setModels((current) => ({ ...current, loading: true }));
    fetch(MODELS_URL + (refresh === true ? "?refresh=1" : ""), { headers: { accept: "application/json" } }).then(
      (response) => response.json().then(
        (payload) => ({ ok: response.ok, status: response.status, payload }),
        () => ({ ok: response.ok, status: response.status, payload: null })
      )
    ).then((answer) => {
      const payload = answer.payload;
      const payloadRecord = payload !== null && typeof payload === "object" ? payload : void 0;
      const rawError = payloadRecord?.error;
      let error = null;
      if (typeof rawError === "string") {
        error = rawError;
      } else if (rawError !== null && rawError !== void 0 && typeof rawError === "object") {
        const record = rawError;
        error = {
          code: typeof record.code === "string" ? record.code : null,
          message: typeof record.message === "string" ? record.message : null
        };
      } else if (payloadRecord === void 0) {
        error = answer.ok === false ? `HTTP ${answer.status}` : "invalid response";
      } else if (answer.ok === false) {
        error = `HTTP ${answer.status}`;
      }
      const rawModels = payloadRecord?.models;
      setModels({
        ids: Array.isArray(rawModels) ? rawModels.filter((id) => typeof id === "string") : [],
        error,
        loading: false,
        at: Date.now()
      });
    }).catch((error) => {
      setModels({
        ids: [],
        error: String(error instanceof Error ? error.message : error),
        loading: false,
        at: Date.now()
      });
    });
  }, []);
  React6.useEffect(() => {
    load(false);
  }, [load]);
  return { models, load };
}
function modelHintText(models, t) {
  if (models.error !== null) return modelErrorText(models.error, t);
  if (models.ids.length === 0) return "";
  return t("modelsHint").replace("{n}", String(models.ids.length));
}
function renderModelField(props) {
  const { field, id, current, editable, models, t, onFieldChange, onReload } = props;
  const fallback = models.ids.length === 0 && field.inherit !== true;
  const hint = modelHintText(models, t);
  const hintStyle = models.error === null ? styles2.helper : styles2.error;
  const options = fallback ? [] : buildModelOptions(field, current, models.ids, t);
  const useFallback = fallback || options.length === 0;
  const control = useFallback ? React6.createElement(import_client6.Input, {
    id,
    value: current,
    disabled: !editable,
    placeholder: t("modelPlaceholder"),
    onChange: (event) => onFieldChange(field.key, event.target.value)
  }) : React6.createElement(SearchableSelect, {
    label: t(field.key),
    value: current,
    options,
    onChange: (next) => onFieldChange(field.key, next),
    placeholder: t("modelPlaceholder"),
    searchLabel: t("modelSearchLabel"),
    emptyMessage: t("modelSearchEmpty"),
    clearLabel: t("modelSearchClear"),
    disabled: !editable
  });
  return React6.createElement(
    "div",
    { key: field.key, style: styles2.field, "data-field": field.key },
    useFallback ? React6.createElement("label", { htmlFor: id, style: styles2.label }, t(field.key)) : null,
    control,
    React6.createElement(
      "div",
      { style: styles2.modelMeta },
      hint === "" ? null : React6.createElement(
        "span",
        {
          style: hintStyle,
          "data-model-hint": models.error === null ? "info" : "error",
          "aria-live": "polite"
        },
        hint
      ),
      React6.createElement(
        import_client6.Button,
        {
          variant: "outline",
          size: "sm",
          disabled: !editable || models.loading,
          onClick: onReload
        },
        models.loading ? t("modelsLoading") : t("modelsRefresh")
      )
    )
  );
}
function renderNumberField(props) {
  const { field, id, value, editable, t, onValueChange } = props;
  const unit = t(field.unit);
  return React6.createElement(
    "div",
    { key: field.key, style: styles2.field, "data-field": field.key },
    React6.createElement("label", { htmlFor: id, style: styles2.label }, t(field.key)),
    React6.createElement(import_client6.Input, {
      id,
      type: "number",
      inputMode: "decimal",
      style: styles2.numberInput,
      value,
      min: field.kind === "percent" ? 0 : field.min,
      max: field.kind === "percent" ? 100 : field.max,
      step: field.kind === "percent" ? 1 : field.step,
      disabled: !editable,
      onChange: (event) => onValueChange(field.key, event.target.value)
    }),
    unit === "" ? null : React6.createElement("span", { style: styles2.helper }, unit)
  );
}
function renderBooleanField(props) {
  const { field, id, checked, editable, disabledByParent, t, onCheckedChange } = props;
  const description = field.descriptionKey === void 0 ? "" : t(field.descriptionKey);
  const disabled = !editable || disabledByParent;
  const descriptionId = `${id}-description`;
  return React6.createElement(
    "div",
    {
      key: field.key,
      style: styles2.switchRow,
      "data-field": field.key,
      ...field.toolName === void 0 ? {} : { "data-tool": field.toolName }
    },
    React6.createElement(
      "div",
      { style: styles2.switchText },
      React6.createElement("span", { id: `${id}-label`, style: styles2.label }, t(field.key)),
      description === "" ? null : React6.createElement(
        "span",
        { id: descriptionId, style: styles2.helper, "data-tool-description": true },
        description
      )
    ),
    React6.createElement(import_client6.Switch, {
      checked,
      onChange: (next) => onCheckedChange(field.key, Boolean(next)),
      label: t(field.key),
      disabled,
      ...description === "" ? {} : { describedBy: descriptionId }
    })
  );
}

// src/client/page-styles.ts
var PAGE_STYLES = `
[data-systemone-page] {
  container: systemone-page / inline-size;
  width: 100%;
  min-width: 0;
  box-sizing: border-box;
}

[data-systemone-page] [data-systemone-content] {
  padding: 14px 0 24px;
  min-width: 0;
}

[data-systemone-page] [data-systemone-tabs] {
  min-width: 0;
}

[data-systemone-page] [data-systemone-tabs] > [role="tablist"] > [role="tab"] {
  min-width: 0;
  height: auto;
  min-height: 34px;
  white-space: normal;
  overflow-wrap: anywhere;
}

[data-systemone-page] [data-systemone-tabs] > [role="tablist"]:where([data-size="sm"]) > [role="tab"] {
  min-height: 30px;
}

@container systemone-page (max-width: 640px) {
  [data-systemone-page] [data-systemone-content] {
    padding: 14px 12px 32px;
  }

  [data-systemone-page] [data-systemone-tabs] > [role="tablist"] {
    gap: 4px;
  }

  [data-systemone-page] [data-systemone-tabs] > [role="tablist"]:has(> [role="tab"]:nth-of-type(3)) {
    grid-template-columns: repeat(2, minmax(0, 1fr)) !important;
  }

  [data-systemone-page] [data-systemone-tabs] > [role="tablist"]:has(> [role="tab"]:nth-of-type(5)) {
    grid-template-columns: repeat(3, minmax(0, 1fr)) !important;
  }

  [data-systemone-page] [data-systemone-tabs] > [role="tablist"] > span[aria-hidden="true"] {
    display: none;
  }

  [data-systemone-page] [data-systemone-tabs] > [role="tablist"] > [role="tab"] {
    box-sizing: border-box;
    width: auto;
    min-width: 0;
    height: auto;
    min-height: 44px;
    padding: 8px 10px;
    justify-content: center;
    white-space: normal;
    overflow-wrap: anywhere;
    line-height: 18px;
    font-size: 13px;
    text-align: center;
  }

  [data-systemone-page] [data-systemone-tabs] > [role="tablist"] > [role="tab"][aria-selected="true"] {
    background: var(--dsw-alias-bg-layer-3);
    border: 0.5px solid var(--dsw-alias-border-l3);
  }
}

@media (pointer: coarse) {
  [data-systemone-page] [data-systemone-tabs] > [role="tablist"] > [role="tab"] {
    box-sizing: border-box;
    height: auto;
    min-height: 44px;
    padding: 8px 10px;
  }
}
`;

// src/client/page.ts
function RowConfigPage(props) {
  const { view, form, t } = props;
  const state = form?.state;
  const [draft, setDraft] = React7.useState(() => readDraft(state));
  const [status, setStatus] = React7.useState("idle");
  const [failureDetail, setFailureDetail] = React7.useState("");
  const [activeTab, setActiveTab] = React7.useState(TABS[0]?.value ?? CATEGORY_TOOLS);
  const { models, load: loadModels } = useModels();
  const revision = state?.revision;
  React7.useEffect(() => {
    setDraft(readDraft(state));
    setStatus("idle");
    setFailureDetail("");
  }, [revision]);
  if (view === "summary") return React7.createElement("span", null, t("summary"));
  if (form === void 0) return React7.createElement("p", { style: styles2.note }, t("unavailable"));
  const activeForm = form;
  const editable = state?.writable === true && status !== "saving";
  const pending = collectChanges(draft, state);
  function setField(key, value) {
    setDraft((current) => ({ ...current, [key]: value }));
    setStatus("idle");
    setFailureDetail("");
  }
  function runMutation(ops) {
    setStatus("saving");
    setFailureDetail("");
    Promise.resolve().then(() => activeForm.mutate(ops, state?.revision)).then(
      (accepted) => {
        setStatus(accepted === false ? "refused" : "saved");
      },
      (error) => {
        setFailureDetail(error instanceof Error ? error.message : String(error));
        setStatus("failed");
      }
    );
  }
  function save() {
    const ops = collectChanges(draft, state);
    if (ops.length === 0) return;
    runMutation(ops);
  }
  function reset() {
    runMutation(FIELDS.map((field) => ({ op: "unset", path: field.path })));
  }
  function renderField(field) {
    const id = `systemone-${field.key}`;
    if (field.kind === "model") {
      const current = draft[field.key];
      return renderModelField({
        field,
        id,
        current: typeof current === "string" ? current : "",
        editable,
        models,
        t,
        onFieldChange: setField,
        onReload: () => loadModels(true)
      });
    }
    if (field.kind === "boolean") {
      const checked = draft[field.key] === true;
      const parents = field.dependsOn === void 0 ? [] : typeof field.dependsOn === "string" ? [field.dependsOn] : [...field.dependsOn];
      const disabledByParent = parents.some((key) => draft[key] === false);
      return renderBooleanField({
        field,
        id,
        checked,
        editable,
        disabledByParent,
        t,
        onCheckedChange: setField
      });
    }
    const value = draft[field.key];
    return renderNumberField({
      field,
      id,
      value: typeof value === "string" ? value : "",
      editable,
      t,
      onValueChange: setField
    });
  }
  const tabItems = TABS.map((tab) => ({
    value: tab.value,
    label: t(tab.labelKey),
    id: tab.id,
    panelId: tab.panelId
  }));
  const activeTabDef = TABS.find((tab) => tab.value === activeTab) ?? TABS[0];
  const currentTab = activeTabDef ?? {
    value: TABS[0]?.value ?? "tools",
    labelKey: "tabTools",
    id: "systemone-tab-tools",
    panelId: "systemone-panel-tools"
  };
  const tabFields = FIELDS.filter((field) => field.category === currentTab.value);
  const tabSections = SECTIONS.filter((sectionDef) => sectionDef.category === currentTab.value);
  const tabContent = tabSections.length > 0 ? tabSections.map((sectionDef) => {
    const fields = tabFields.filter((field) => field.section === sectionDef.key);
    if (fields.length === 0) return null;
    return React7.createElement(
      "div",
      { key: sectionDef.key, style: styles2.section },
      React7.createElement("h3", { style: styles2.sectionTitle }, t(sectionDef.labelKey)),
      fields.map(renderField)
    );
  }) : tabFields.map(renderField);
  const statusText = status === "saved" ? t("saved") : status === "saving" ? t("saving") : status === "refused" ? t("refused") : status === "failed" ? failureDetail === "" ? t("failed") : `${t("failed")}: ${failureDetail}` : pending.length > 0 ? t("dirty") : "";
  return React7.createElement(
    "div",
    {
      style: styles2.panel,
      "data-systemone-config": true,
      "data-plugin-settings": true,
      "data-systemone-page": ""
    },
    React7.createElement("style", { "data-systemone-page-style": true }, PAGE_STYLES),
    React7.createElement(
      "div",
      {
        "data-systemone-content": "",
        style: styles2.content
      },
      React7.createElement("p", { style: styles2.intro }, t("intro")),
      React7.createElement(
        "div",
        { "data-systemone-tabs": "", "data-tab-count": String(TABS.length), style: styles2.tabs },
        React7.createElement(import_client7.SegmentedTabs, {
          items: tabItems,
          value: activeTab,
          onChange: setActiveTab,
          label: t("tabsLabel")
        })
      ),
      React7.createElement(
        "div",
        {
          role: "tabpanel",
          id: currentTab.panelId,
          "aria-labelledby": currentTab.id,
          style: styles2.tabpanel
        },
        tabContent,
        currentTab.value === CATEGORY_GATES ? React7.createElement(InjectionActivity, { key: "injection-activity", t }) : null,
        currentTab.value === CATEGORY_PLUGINS ? React7.createElement(PluginAudit, { key: "plugin-audit", t }) : null
      ),
      state?.writable === true ? null : React7.createElement("p", { style: styles2.note }, t("readOnly")),
      React7.createElement(
        "div",
        { style: styles2.actions },
        React7.createElement(
          import_client7.Button,
          {
            variant: "primary",
            disabled: !editable || pending.length === 0,
            onClick: save
          },
          t("save")
        ),
        React7.createElement(
          import_client7.Button,
          {
            variant: "outline",
            disabled: !editable,
            onClick: reset
          },
          t("reset")
        ),
        React7.createElement("span", { style: styles2.status, role: "status" }, statusText)
      )
    )
  );
}

// src/client/entry.ts
var NS = "systemone-tools";
var ROW_KEY = "@kara/dsh-systemone-tools#systemone-tools";
var inject = ["slots", "locale"];
function apply(ctx) {
  ctx.effect(
    () => ctx.locale.register(NS, dictionaries),
    "systemone-tools: dictionaries"
  );
  ctx.slots.inject(
    "plugins.row.config",
    () => ctx.slots.register(
      {
        name: "plugins.row.config",
        key: ROW_KEY,
        locale: NS
      },
      RowConfigPage
    )
  );
}
var helpers = {
  TABS,
  FIELDS,
  SECTIONS,
  buildModelOptions,
  modelErrorText,
  MODEL_ERROR_BY_CODE,
  InjectionActivity,
  PluginAudit,
  parsePluginAuditPayload
};

    })(module, exports, require);
    return { ...module.exports };
  },
});
