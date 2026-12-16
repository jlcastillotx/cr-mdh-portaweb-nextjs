import { notFound } from 'next/navigation';
import { verNodo } from '../../../lib/editorial.js';
import { accionGuardar } from '../../_acciones.js';
import { Encabezado } from '../../_componentes/Marco.js';
import { esEditor, exigirSesion, siSesionVencida } from '../../_servidor.js';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Editar contenido' };

export default async function Editar({ params, searchParams }) {
  if (!esEditor()) notFound();
  const { usuario, acceso } = await exigirSesion();
  const { nid } = await params;
  const { error } = await searchParams;
  let nodo;
  try {
    nodo = await verNodo(nid, acceso);
  } catch (e) {
    siSesionVencida(e);
    if (e.estado === 404) notFound();
    throw e;
  }

  return (
    <>
      <Encabezado usuario={usuario} menu={[{ titulo: 'Inicio', url: '/' }, { titulo: 'Volver a la página', url: `/node/${nodo.nid}` }]} />
      <main id="contenido" className="contenedor panel">
        <h1>Editar: {nodo.titulo}</h1>
        <p className="panel__intro">
          Se guarda como <strong>borrador</strong>. El sitio público no cambia hasta que el contenido se apruebe y
          publique en el flujo.
        </p>
        {error ? <p className="alerta" role="alert">{error}</p> : null}
        <form action={accionGuardar} className="formulario formulario--ancho">
          <input type="hidden" name="nid" value={nodo.nid} />
          <label>
            Título
            <input name="titulo" required maxLength={255} defaultValue={nodo.titulo} />
          </label>
          <label>
            Resumen
            <textarea name="resumen" rows={3} maxLength={600} defaultValue={nodo.resumen} />
          </label>
          <label>
            Contenido (HTML básico: párrafos, enlaces, listas, negritas)
            <textarea name="cuerpo" rows={14} defaultValue={nodo.cuerpo} />
          </label>
          <label>
            Comentario para el revisor (opcional)
            <input name="comentario" maxLength={300} />
          </label>
          <span className="flujo__botones">
            <button className="boton" type="submit">Guardar borrador</button>
            <a className="boton boton--secundario" href={`/node/${nodo.nid}`}>Cancelar</a>
          </span>
        </form>
      </main>
    </>
  );
}
