// Estado de la página en el flujo editorial y acciones permitidas (las que Drupal informa para su estado).
import { accionTransicion } from '../_acciones.js';
import { fechaLarga } from '../../lib/drupal.js';

const AVISOS = {
  guardado: 'Borrador guardado. La versión publicada no cambia hasta que se apruebe.',
  submit_review: 'Enviado a revisión.',
  reject: 'Devuelto a borrador.',
  publicado: 'Publicado. Se purgó la CDN: el sitio público mostrará el cambio en la próxima visita.',
  'publicado-sin-purga': 'Publicado, pero no se pudo purgar la CDN: el sitio público puede mostrar la versión anterior.',
};

export default function BarraFlujo({ nodo, aviso, error }) {
  return (
    <section className="flujo" aria-labelledby="flujo-titulo">
      <div className="flujo__cabecera">
        <h2 id="flujo-titulo" className="flujo__titulo">
          Estado: <span className={`estado estado--${nodo.estado}`}>{nodo.estado_etiqueta || nodo.estado}</span>
        </h2>
        <a className="boton" href={`/editar/${nodo.nid}`}>Editar contenido</a>
      </div>
      {nodo.hay_cambios_sin_publicar ? (
        <p className="nota">Hay cambios sin publicar: abajo se muestra el borrador; el sitio público conserva la versión aprobada.</p>
      ) : null}
      {aviso && AVISOS[aviso] ? <p className="exito" role="status">{AVISOS[aviso]}</p> : null}
      {error ? <p className="alerta" role="alert">{error}</p> : null}

      {nodo.transiciones?.filter((t) => t.id !== 'create_new_draft').length ? (
        <form action={accionTransicion} className="flujo__acciones">
          <input type="hidden" name="nid" value={nodo.nid} />
          <label className="flujo__comentario">
            Comentario (opcional)
            <input name="comentario" maxLength={300} />
          </label>
          <span className="flujo__botones">
            {nodo.transiciones
              .filter((t) => t.id !== 'create_new_draft')
              .map((t) => (
                <button key={t.id} className={`boton ${t.a === 'published' ? '' : 'boton--secundario'}`} type="submit" name="transicion" value={t.id}>
                  {t.etiqueta}
                </button>
              ))}
          </span>
        </form>
      ) : null}

      {nodo.historial?.length ? (
        <details className="flujo__historial">
          <summary>Historial de revisiones</summary>
          <ol>
            {nodo.historial.map((h) => (
              <li key={h.vid}>
                <time dateTime={h.fecha}>{fechaLarga(h.fecha)}</time> · <strong>{h.estado_etiqueta || '—'}</strong>
                {h.mensaje ? ` · ${h.mensaje}` : ''}
              </li>
            ))}
          </ol>
        </details>
      ) : null}
    </section>
  );
}
