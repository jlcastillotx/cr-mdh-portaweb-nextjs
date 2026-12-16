// Escritura en Drupal para el portal de editores: API del módulo portal_editorial (Drupal). Solo el servicio editor
// usa su DRUPAL_BASE_URL (:8081), el único listener que admite escritura. Credencial según EDITOR_AUTH_MODO:
//  - drupal: el token OAuth del propio editor (Bearer). Drupal toma al editor del token; el campo `editor` del
//    cuerpo se ignora.
//  - oidc y desarrollo: la cuenta de servicio (autenticación básica con DRUPAL_WRITE_TOKEN). Cada revisión registra
//    el correo del editor autenticado.
// `acceso` es { token } (de exigirSesion() en app/_servidor.js); en los modos sin token se puede omitir.
import { baseDrupal } from './drupal.js';
import { modoAutenticacion } from './identidad.js';

const TIEMPO_MAXIMO_MS = 10000;

/** Error de sesión vencida o rechazada por Drupal (401): quien lo recibe debe volver a pedir el inicio de sesión. */
function errorSesionVencida(detalle = '') {
  const error = new Error(`La sesión venció; inicie sesión de nuevo${detalle ? ` (${detalle})` : ''}`);
  error.estado = 401;
  error.sesionVencida = true;
  return error;
}

export function autorizacion(acceso, modo = modoAutenticacion()) {
  if (modo === 'drupal') {
    if (!acceso?.token) throw errorSesionVencida('sin token del editor');
    return `Bearer ${acceso.token}`;
  }
  const usuario = process.env.DRUPAL_EDITOR_USER || 'portal.editor';
  const clave = process.env.DRUPAL_WRITE_TOKEN || '';
  if (!clave) throw new Error('DRUPAL_WRITE_TOKEN no está definido');
  return `Basic ${Buffer.from(`${usuario}:${clave}`).toString('base64')}`;
}

async function llamar(ruta, { metodo = 'GET', cuerpo, acceso } = {}) {
  const res = await fetch(`${baseDrupal()}${ruta}${ruta.includes('?') ? '&' : '?'}_format=json`, {
    method: metodo,
    cache: 'no-store',
    headers: { Authorization: autorizacion(acceso), Accept: 'application/json', 'Content-Type': 'application/json' },
    body: cuerpo ? JSON.stringify(cuerpo) : undefined,
    signal: AbortSignal.timeout(TIEMPO_MAXIMO_MS),
  });
  const datos = await res.json().catch(() => ({}));
  // Con el token del editor, 401 es token vencido o revocado. Con la cuenta de servicio es un error de configuración
  // y se informa como cualquier otro.
  if (res.status === 401 && modoAutenticacion() === 'drupal') throw errorSesionVencida();
  if (!res.ok) {
    const error = new Error(datos.error || datos.message || `Drupal respondió ${res.status}`);
    error.estado = res.status;
    throw error;
  }
  return datos;
}

/** Usuario dueño del token (modo drupal): { uid, nombre, correo, roles }. 403 = sin rol de editor en Drupal. */
export const quienSoy = (acceso) => llamar('/api/editorial/yo', { acceso });

export const verNodo = (nid, acceso) => llamar(`/api/editorial/nodo/${Number(nid)}`, { acceso });
export const pendientes = (acceso) => llamar('/api/editorial/pendientes', { acceso }).then((d) => d.pendientes ?? []);

export function guardarBorrador(nid, { titulo, resumen, cuerpo, comentario }, editor, acceso) {
  return llamar(`/api/editorial/nodo/${Number(nid)}`, {
    metodo: 'POST',
    cuerpo: { titulo, resumen, cuerpo, comentario, editor: editor.correo },
    acceso,
  });
}

export function aplicarTransicion(nid, transicion, comentario, editor, acceso) {
  return llamar(`/api/editorial/nodo/${Number(nid)}/transicion`, {
    metodo: 'POST',
    cuerpo: { transicion, comentario, editor: editor.correo },
    acceso,
  });
}
