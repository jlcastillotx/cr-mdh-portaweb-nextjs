// Escritura en Drupal para el portal de editores: API del módulo portal_editorial (Drupal), con la cuenta de
// servicio (autenticación básica). Solo el servicio editor recibe DRUPAL_WRITE_TOKEN y su DRUPAL_BASE_URL (:8081)
// es el único listener que admite escritura. Cada revisión registra el correo del editor autenticado.
import { baseDrupal } from './drupal.js';

const TIEMPO_MAXIMO_MS = 10000;

function autorizacion() {
  const usuario = process.env.DRUPAL_EDITOR_USER || 'portal.editor';
  const clave = process.env.DRUPAL_WRITE_TOKEN || '';
  if (!clave) throw new Error('DRUPAL_WRITE_TOKEN no está definido');
  return `Basic ${Buffer.from(`${usuario}:${clave}`).toString('base64')}`;
}

async function llamar(ruta, { metodo = 'GET', cuerpo } = {}) {
  const res = await fetch(`${baseDrupal()}${ruta}${ruta.includes('?') ? '&' : '?'}_format=json`, {
    method: metodo,
    cache: 'no-store',
    headers: { Authorization: autorizacion(), Accept: 'application/json', 'Content-Type': 'application/json' },
    body: cuerpo ? JSON.stringify(cuerpo) : undefined,
    signal: AbortSignal.timeout(TIEMPO_MAXIMO_MS),
  });
  const datos = await res.json().catch(() => ({}));
  if (!res.ok) {
    const error = new Error(datos.error || `Drupal respondió ${res.status}`);
    error.estado = res.status;
    throw error;
  }
  return datos;
}

export const verNodo = (nid) => llamar(`/api/editorial/nodo/${Number(nid)}`);
export const pendientes = () => llamar('/api/editorial/pendientes').then((d) => d.pendientes ?? []);

export function guardarBorrador(nid, { titulo, resumen, cuerpo, comentario }, editor) {
  return llamar(`/api/editorial/nodo/${Number(nid)}`, {
    metodo: 'POST',
    cuerpo: { titulo, resumen, cuerpo, comentario, editor: editor.correo },
  });
}

export function aplicarTransicion(nid, transicion, comentario, editor) {
  return llamar(`/api/editorial/nodo/${Number(nid)}/transicion`, {
    metodo: 'POST',
    cuerpo: { transicion, comentario, editor: editor.correo },
  });
}
