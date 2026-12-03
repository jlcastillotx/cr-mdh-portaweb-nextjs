import { datosPortada, fechaLarga } from '../../lib/drupal.js';
import { Encabezado, Pie } from './Marco.js';

const enlaceNodo = (t) => (t.nid ? `/node/${t.nid}` : '#');

export default async function Portada({ usuario = null }) {
  const d = await datosPortada();
  const aviso = d.inicio?.cuerpo ? d.inicio.cuerpo.replace(/<[^>]+>/g, '').trim() : '';

  return (
    <>
      <Encabezado menu={d.menu} aviso={aviso} usuario={usuario} />
      <main id="contenido">
        <section className="banner" aria-labelledby="banner-titulo">
          <div className="contenedor">
            <h1 id="banner-titulo">{d.inicio?.titulo && d.inicio.titulo !== 'Inicio' ? d.inicio.titulo : 'Ministerio de Hacienda'}</h1>
            <p>{d.inicio?.resumen || 'Trámites, servicios e información fiscal de Costa Rica.'}</p>
            {usuario && d.inicio?.nid ? (
              <a className="boton boton--claro" href={`/editar/${d.inicio.nid}`}>Editar encabezado y aviso</a>
            ) : null}
          </div>
        </section>

        {d.errores.length ? (
          <div className="contenedor">
            <p className="alerta" role="status">
              Parte del contenido no está disponible en este momento. Intente de nuevo en unos minutos.
            </p>
          </div>
        ) : null}

        <section className="seccion" id="servicios" aria-labelledby="servicios-titulo">
          <div className="contenedor">
            <h2 id="servicios-titulo">Trámites y servicios</h2>
            <ul className="mosaico">
              {d.servicios.map((s) => (
                <li key={s.id}>
                  <a className="tarjeta" href={enlaceNodo(s)}>
                    <span className="tarjeta__titulo">{s.titulo}</span>
                    {s.resumen ? <span className="tarjeta__texto">{s.resumen}</span> : null}
                  </a>
                </li>
              ))}
            </ul>
          </div>
        </section>

        <section className="seccion seccion--clara" id="noticias" aria-labelledby="noticias-titulo">
          <div className="contenedor">
            <h2 id="noticias-titulo">Noticias recientes</h2>
            <ul className="noticias">
              {d.noticias.map((n) => (
                <li key={n.id} className="noticia">
                  <time dateTime={n.fecha}>{fechaLarga(n.fecha)}</time>
                  <a href={enlaceNodo(n)}>{n.titulo}</a>
                </li>
              ))}
            </ul>
          </div>
        </section>

        {d.detalle.length ? (
          <section className="seccion" id="mas-detalle" aria-labelledby="detalle-titulo">
            <div className="contenedor">
              <h2 id="detalle-titulo">Más detalle</h2>
              <ul className="detalle">
                {d.detalle.map((e) => (
                  <li key={e.url + e.titulo}>
                    <a href={e.url}>{e.titulo}</a>
                  </li>
                ))}
              </ul>
            </div>
          </section>
        ) : null}
      </main>
      <Pie />
    </>
  );
}
