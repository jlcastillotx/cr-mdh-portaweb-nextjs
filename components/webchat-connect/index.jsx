import { useEffect } from 'react';

const SEGURO = /^[A-Za-z0-9+/=_.-]+$/;

// Webchat de Amazon Connect. Canvas no tiene acceso a process.env ni a next/script,
// por eso la configuración llega como props y el script se inyecta en el cliente.
const HEX = /^#[0-9a-fA-F]{6}$/;

const WebchatConnect = ({ scriptUrl = '', widgetId = '', snippetId = '', backgroundColor = '#123456' }) => {
  useEffect(() => {
    if (!scriptUrl || !widgetId || !snippetId) return;
    // No cargar el widget dentro del editor de Canvas (iframe de preview).
    if (window.self !== window.top) return;
    let url;
    try {
      url = new URL(scriptUrl);
    } catch {
      return;
    }
    if (url.protocol !== 'https:' || !SEGURO.test(widgetId) || !SEGURO.test(snippetId)) return;
    if (document.getElementById(widgetId)) return;

    window.amazon_connect =
      window.amazon_connect ||
      function () {
        (window.amazon_connect.ac = window.amazon_connect.ac || []).push(arguments);
      };
    const s = document.createElement('script');
    s.src = url.href;
    s.async = true;
    s.id = widgetId;
    document.head.appendChild(s);
    const color = { color: '#ffffff', backgroundColor: HEX.test(backgroundColor) ? backgroundColor : '#123456' };
    window.amazon_connect('styles', { iconType: 'CHAT', openChat: color, closeChat: color });
    window.amazon_connect('snippetId', snippetId);
    window.amazon_connect('supportedMessagingContentTypes', [
      'text/plain',
      'text/markdown',
      'application/vnd.amazonaws.connect.message.interactive',
      'application/vnd.amazonaws.connect.message.interactive.response',
    ]);
  }, [scriptUrl, widgetId, snippetId, backgroundColor]);

  return null;
};

export default WebchatConnect;
