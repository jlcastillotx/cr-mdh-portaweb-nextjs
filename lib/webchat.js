// Webchat de Amazon Connect (cuenta de Connect del cliente): el widget habla directo con la instancia de Connect,
// cuyo flujo de contacto de QnA usa la base de conocimiento de esa cuenta. Aquí solo se arma el fragmento oficial
// del widget a partir de las variables de entorno que entrega el IaC (vacías = sin webchat).

const SEGURO = /^[A-Za-z0-9+/=_.-]+$/;

export function configuracionWebchat(env = process.env) {
  const scriptUrl = env.CONNECT_WIDGET_SCRIPT_URL || '';
  const widgetId = env.CONNECT_WIDGET_ID || '';
  const snippetId = env.CONNECT_SNIPPET_ID || '';
  if (!scriptUrl || !widgetId || !snippetId) return null;
  let url;
  try {
    url = new URL(scriptUrl);
  } catch {
    return null;
  }
  if (url.protocol !== 'https:' || !SEGURO.test(widgetId) || !SEGURO.test(snippetId)) return null;
  return { scriptUrl: url.href, widgetId, snippetId };
}

// JSON seguro para incrustar dentro de <script>.
const literal = (v) => JSON.stringify(v).replace(/</g, '\\u003c');

/** Fragmento del widget de Amazon Connect con los colores del portal. */
export function fragmentoWebchat({ scriptUrl, widgetId, snippetId }) {
  return [
    '(function(w,d,x,id){var s=d.createElement("script");s.src=' + literal(scriptUrl) + ';s.async=1;s.id=id;',
    'd.getElementsByTagName("head")[0].appendChild(s);',
    'w[x]=w[x]||function(){(w[x].ac=w[x].ac||[]).push(arguments)};})(window,document,"amazon_connect",' + literal(widgetId) + ');',
    'amazon_connect("styles",{iconType:"CHAT",openChat:{color:"#ffffff",backgroundColor:"#0b2e59"},closeChat:{color:"#ffffff",backgroundColor:"#0b2e59"}});',
    'amazon_connect("snippetId",' + literal(snippetId) + ');',
    'amazon_connect("supportedMessagingContentTypes",["text/plain","text/markdown"]);',
  ].join('');
}
