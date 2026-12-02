// Placeholder del frontend Next.js. Misma imagen para los tres servicios (público, editor y privado);
// el rol llega en APP_ROLE. Sirve para validar pipeline, ALB, grupos de seguridad y conexión con Drupal.
// Se reemplaza por la aplicación Next.js real (que debe conservar GET /api/health -> 200).
'use strict';

const http = require('node:http');

const PORT = Number(process.env.PORT || 3000);
const ROLE = process.env.APP_ROLE || 'desconocido';
const DRUPAL = process.env.DRUPAL_BASE_URL || '';

async function checkDrupal() {
  if (!DRUPAL) return { configurado: false };
  try {
    const res = await fetch(`${DRUPAL}/health`, { cache: 'no-store', signal: AbortSignal.timeout(3000) });
    return { configurado: true, estado: res.status };
  } catch (err) {
    return { configurado: true, error: err.name };
  }
}

function send(res, status, body) {
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
    'X-Content-Type-Options': 'nosniff',
  });
  res.end(JSON.stringify(body));
}

const server = http.createServer(async (req, res) => {
  const path = new URL(req.url, 'http://localhost').pathname;

  if (path === '/api/health') return send(res, 200, { estado: 'ok' });

  if (path === '/' && req.method === 'GET') {
    return send(res, 200, {
      servicio: 'nextjs-placeholder',
      rol: ROLE,
      drupal: await checkDrupal(),
      hora: new Date().toISOString(),
    });
  }

  return send(res, 404, { error: 'no encontrado' });
});

if (require.main === module) {
  server.listen(PORT, () => console.log(`nextjs-placeholder (${ROLE}) escuchando en ${PORT}`));
  for (const sig of ['SIGTERM', 'SIGINT']) process.on(sig, () => server.close(() => process.exit(0)));
}

module.exports = { server };
