'use server';
// Acciones del portal de editores. Cada una exige sesión; quien actúa queda en la revisión de Drupal.
import { redirect } from 'next/navigation';
import { exigirSesion, RUTA_SESION_VENCIDA } from './_servidor.js';
import { aplicarTransicion, guardarBorrador } from '../lib/editorial.js';
import { purgar, rutasAfectadas } from '../lib/purga.js';

const limitar = (v, n) => String(v ?? '').slice(0, n);

export async function accionGuardar(formData) {
  const { usuario, acceso } = await exigirSesion();
  const nid = Number(formData.get('nid'));
  let destino = `/node/${nid}?aviso=guardado`;
  try {
    await guardarBorrador(
      nid,
      {
        titulo: limitar(formData.get('titulo'), 255),
        resumen: limitar(formData.get('resumen'), 600),
        cuerpo: limitar(formData.get('cuerpo'), 200000),
        comentario: limitar(formData.get('comentario'), 300),
      },
      usuario,
      acceso,
    );
  } catch (e) {
    destino = e.sesionVencida ? RUTA_SESION_VENCIDA : `/editar/${nid}?error=${encodeURIComponent(e.message)}`;
  }
  redirect(destino);
}

export async function accionTransicion(formData) {
  const { usuario, acceso } = await exigirSesion();
  const nid = Number(formData.get('nid'));
  const transicion = limitar(formData.get('transicion'), 64);
  let destino = `/node/${nid}?aviso=${encodeURIComponent(transicion)}`;
  try {
    const r = await aplicarTransicion(nid, transicion, limitar(formData.get('comentario'), 300), usuario, acceso);
    if (r.publicado_ahora) {
      try {
        await purgar(rutasAfectadas(nid));
        destino = `/node/${nid}?aviso=publicado`;
      } catch (e) {
        console.error('[purga]', e);
        destino = `/node/${nid}?aviso=publicado-sin-purga`;
      }
    }
  } catch (e) {
    destino = e.sesionVencida ? RUTA_SESION_VENCIDA : `/node/${nid}?error=${encodeURIComponent(e.message)}`;
  }
  redirect(destino);
}
