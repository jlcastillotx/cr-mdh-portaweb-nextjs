import { contenidoReciente, fechaLarga } from '../../lib/drupal.js';
import { Encabezado } from './Marco.js';

const ACCIONES = [
  { titulo: 'Nueva noticia', texto: 'Redactar una noticia y enviarla a revisión.' },
  { titulo: 'Nueva página', texto: 'Crear una página de trámite o servicio.' },
  { titulo: 'Revisar y aprobar', texto: 'Contenido pendiente de aprobación (publicación inmediata con purga de la CDN).' },
];

export default async function PanelEditor() {
  let contenido = [];
  let error = '';
  try {
    contenido = await contenidoReciente();
  } catch (e) {
    error = String(e?.message ?? e);
  }

  return (
    <>
      <Encabezado
        etiqueta="Portal editorial"
        menu={[
          { titulo: 'Panel', url: '/' },
          { titulo: 'Contenido', url: '/#contenido-reciente' },
        ]}
      />
      <main id="contenido" className="contenedor panel">
        <h1>Panel editorial</h1>
        <p className="panel__intro">
          Base del editor del portal. Los editores trabajan aquí, nunca en la interfaz de Drupal. El inicio de sesión
          con Entra ID (MFA) y las acciones de escritura se habilitan en la siguiente fase.
        </p>

        <ul className="acciones">
          {ACCIONES.map((a) => (
            <li key={a.titulo}>
              <button type="button" className="accion" disabled aria-describedby="pendiente-auth">
                <span className="tarjeta__titulo">{a.titulo}</span>
                <span className="tarjeta__texto">{a.texto}</span>
              </button>
            </li>
          ))}
        </ul>
        <p id="pendiente-auth" className="nota">Acciones deshabilitadas hasta integrar el inicio de sesión (Entra ID).</p>

        <h2 id="contenido-reciente">Contenido reciente</h2>
        {error ? (
          <p className="alerta" role="status">No se pudo consultar Drupal: {error}</p>
        ) : (
          <div className="tabla-envoltura">
            <table className="tabla">
              <thead>
                <tr>
                  <th scope="col">Título</th>
                  <th scope="col">Tipo</th>
                  <th scope="col">Estado</th>
                  <th scope="col">Última modificación</th>
                </tr>
              </thead>
              <tbody>
                {contenido.map((c) => (
                  <tr key={c.id}>
                    <td>{c.titulo}</td>
                    <td>{c.tipo === 'article' ? 'Noticia' : 'Página'}</td>
                    <td>{c.publicado ? 'Publicado' : 'Borrador'}</td>
                    <td>{fechaLarga(c.modificado)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </main>
    </>
  );
}
