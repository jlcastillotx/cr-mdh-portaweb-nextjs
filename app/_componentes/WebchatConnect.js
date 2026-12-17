import Script from 'next/script';
import { configuracionWebchat, fragmentoWebchat } from '../../lib/webchat.js';

/** Webchat de Amazon Connect (QnA). Solo en el sitio público y solo si el IaC entregó su configuración. */
export default function WebchatConnect() {
  if (process.env.APP_ROLE === 'editor') return null;
  const config = configuracionWebchat();
  if (!config) return null;
  return (
    <Script id="amazon-connect-webchat" strategy="afterInteractive">
      {fragmentoWebchat(config)}
    </Script>
  );
}
