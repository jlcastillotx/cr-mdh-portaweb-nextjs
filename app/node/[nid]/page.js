import { notFound } from 'next/navigation';
import { datosPortada, fechaLarga, nodoPorNid } from '../../../lib/drupal.js';
import { Encabezado, Pie } from '../../_componentes/Marco.js';

export const dynamic = 'force-dynamic';

export default async function Nodo({ params }) {
  const { nid } = await params;
  const [nodo, portada] = await Promise.all([nodoPorNid(nid), datosPortada()]);
  if (!nodo) notFound();

  return (
    <>
      <Encabezado menu={portada.menu} />
      <main id="contenido" className="contenedor articulo">
        <p className="miga">
          <a href="/">Inicio</a> <span aria-hidden="true">›</span> {nodo.tipo === 'article' ? 'Noticias' : 'Servicios'}
        </p>
        <h1>{nodo.titulo}</h1>
        {nodo.tipo === 'article' ? <time dateTime={nodo.fecha}>{fechaLarga(nodo.fecha)}</time> : null}
        {/* HTML ya filtrado por Drupal (formato basic_html). */}
        <div className="articulo__cuerpo" dangerouslySetInnerHTML={{ __html: nodo.cuerpo }} />
      </main>
      <Pie />
    </>
  );
}
