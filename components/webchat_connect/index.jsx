'use client';

import { useEffect } from 'react';

// Webchat de Amazon Connect. Canvas no tiene acceso a process.env ni a next/script,
// por eso la configuración llega como props y el script se inyecta en el cliente.
const SEGURO = /^[A-Za-z0-9+/=_.-]+$/;
const HEX = /^#[0-9a-fA-F]{6}$/;

const WebchatConnect = ({
  scriptUrl = '',
  widgetId = '',
  snippetId = '',
  backgroundColor = '#123456',
}) => {
  useEffect(() => {
    // Los valores pegados en Canvas suelen traer espacios o saltos de línea.
    const src = String(scriptUrl || '').trim();
    const id = String(widgetId || '').trim();
    const snippet = String(snippetId || '')
      .replace(/<[^>]*>/g, '') // Formatted text llega como HTML (<p>...</p>).
      .replace(/&nbsp;/g, '')
      .replace(/\s+/g, '');
    const bg = String(backgroundColor || '').trim();

    if (!src || !id || !snippet) {
      console.warn('[webchat_connect] Faltan scriptUrl, widgetId o snippetId.');
      return;
    }
    // No cargar el widget dentro del editor de Canvas (iframe de preview).
    if (window.self !== window.top) return;
    let url;
    try {
      url = new URL(src);
    } catch {
      console.warn('[webchat_connect] scriptUrl no es una URL válida.');
      return;
    }
    if (url.protocol !== 'https:' || !SEGURO.test(id) || !SEGURO.test(snippet)) {
      console.warn('[webchat_connect] scriptUrl debe ser https y los ids solo pueden tener caracteres seguros.');
      return;
    }
    if (document.getElementById(id)) return;

    window.amazon_connect =
      window.amazon_connect ||
      function () {
        (window.amazon_connect.ac = window.amazon_connect.ac || []).push(arguments);
      };
    const s = document.createElement('script');
    s.src = url.href;
    s.async = true;
    s.id = id;
    document.head.appendChild(s);
    const color = { color: '#ffffff', backgroundColor: HEX.test(bg) ? bg : '#123456' };
    window.amazon_connect('styles', { iconType: 'CHAT', openChat: color, closeChat: color });
    window.amazon_connect('snippetId', snippet);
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
