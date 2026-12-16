import { notFound } from 'next/navigation';
import { fechaLarga } from '../../lib/drupal.js';
import { pendientes } from '../../lib/editorial.js';
import { Encabezado } from '../_componentes/Marco.js';
import { esEditor, exigirSesion, siSesionVencida } from '../_servidor.js';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Flujo de aprobación' };

export default async function Flujo() {
  if (!esEditor()) notFound();
  const { usuario, acceso } = await exigirSesion();
  let lista = [];
  let error = '';
  try {
    lista = await pendientes(acceso);
  } catch (e) {
    siSesionVencida(e);
    error = e.message;
  }
  const enRevision = lista.filter((n) => n.estado === 'review');
  const borradores = lista.filter((n) => n.estado === 'draft');

  const Tabla = ({ filas, vacio }) =>
    filas.length ? (
      <div className="tabla-envoltura">
        <table className="tabla">
          <thead>
            <tr>
              <th scope="col">Título</th>
              <th scope="col">Tipo</th>
              <th scope="col">Último movimiento</th>
              <th scope="col">Fecha</th>
            </tr>
          </thead>
          <tbody>
            {filas.map((n) => (
              <tr key={n.nid}>
                <td><a href={`/node/${n.nid}`}>{n.titulo}</a></td>
                <td>{n.tipo === 'article' ? 'Noticia' : 'Página'}</td>
                <td>{n.mensaje || '—'}</td>
                <td>{fechaLarga(n.modificado)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    ) : (
      <p className="nota">{vacio}</p>
    );

  return (
    <>
      <Encabezado usuario={usuario} menu={[{ titulo: 'Inicio', url: '/' }, { titulo: 'Flujo de aprobación', url: '/flujo' }]} />
      <main id="contenido" className="contenedor panel">
        <h1>Flujo de aprobación</h1>
        {error ? <p className="alerta" role="alert">No se pudo consultar Drupal: {error}</p> : null}
        <h2>En revisión ({enRevision.length})</h2>
        <Tabla filas={enRevision} vacio="No hay contenido esperando aprobación." />
        <h2>Borradores ({borradores.length})</h2>
        <Tabla filas={borradores} vacio="No hay borradores sin enviar." />
      </main>
    </>
  );
}
