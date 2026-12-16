import { notFound } from 'next/navigation';
import { datosPortada, fechaLarga, nodoPorNid } from '../../../lib/drupal.js';
import { verNodo } from '../../../lib/editorial.js';
import { Encabezado, Pie } from '../../_componentes/Marco.js';
import BarraFlujo from '../../_componentes/BarraFlujo.js';
import { esEditor, exigirSesion, siSesionVencida } from '../../_servidor.js';

export const dynamic = 'force-dynamic';

export default async function Nodo({ params, searchParams }) {
  const { nid } = await params;
  const editor = esEditor();
  const { usuario = null, acceso } = editor ? await exigirSesion() : {};
  const p = editor ? await searchParams : {};

  // Público: versión publicada (JSON:API). Editor: última revisión (puede ser un borrador) desde la API editorial.
  let nodo;
  let flujo = null;
  if (editor) {
    try {
      flujo = await verNodo(nid, acceso);
    } catch (e) {
      siSesionVencida(e);
      if (e.estado === 404) notFound();
      throw e;
    }
    nodo = { ...flujo, cuerpo: flujo.cuerpo, fecha: flujo.modificado };
  } else {
    nodo = await nodoPorNid(nid);
  }
  if (!nodo) notFound();
  const portada = await datosPortada();

  return (
    <>
      <Encabezado menu={portada.menu} usuario={usuario} />
      <main id="contenido" className="contenedor articulo">
        <p className="miga">
          <a href="/">Inicio</a> <span aria-hidden="true">›</span> {nodo.tipo === 'article' ? 'Noticias' : 'Servicios'}
        </p>
        {flujo ? <BarraFlujo nodo={flujo} aviso={p?.aviso} error={p?.error} /> : null}
        <h1>{nodo.titulo}</h1>
        {nodo.tipo === 'article' ? <time dateTime={nodo.fecha}>{fechaLarga(nodo.fecha)}</time> : null}
        {/* HTML ya filtrado por Drupal (formato basic_html). */}
        <div className="articulo__cuerpo" dangerouslySetInnerHTML={{ __html: nodo.cuerpo }} />
      </main>
      <Pie />
    </>
  );
}
