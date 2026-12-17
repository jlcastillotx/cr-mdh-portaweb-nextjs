import Link from 'next/link.js';
import WebchatConnect from './WebchatConnect.js';
// Encabezado y pie comunes del sitio público (estructura de la portada de hacienda.go.cr).

export const CONTACTO = [
  'República de Costa Rica',
  'San José, Avenida 2da',
  '(+506) 2539-4777',
  'comunicacionmh@hacienda.go.cr',
  'Lunes a Viernes, 8:00 a.m. - 4:00 p.m.',
];

const MENU_RESPALDO = [
  { titulo: 'Inicio', url: '/' },
  { titulo: 'Trámites y servicios', url: '/#servicios' },
  { titulo: 'Noticias', url: '/#noticias' },
  { titulo: 'Contacto', url: '/#contacto' },
];

/** Barra del portal de editores: quién está en sesión y accesos del flujo. */
export function BarraEditor({ usuario }) {
  if (!usuario) return null;
  return (
    <div className="barra-editor" role="region" aria-label="Modo edición">
      <div className="contenedor barra-editor__fila">
        <span><strong>Modo edición</strong> · navegue el sitio y use «Editar» en cada página</span>
        <span className="barra-editor__acciones">
          <Link href="/flujo">Flujo de aprobación</Link>
          <span aria-hidden="true">·</span>
          <span>{usuario.nombre} ({usuario.correo})</span>
          <Link href="/auth/salir">Salir</Link>
        </span>
      </div>
    </div>
  );
}

export function Encabezado({ menu, aviso, etiqueta, usuario }) {
  const enlaces = menu?.length ? menu : MENU_RESPALDO;
  return (
    <>
      <a className="saltar" href="#contenido">Saltar al contenido</a>
      <BarraEditor usuario={usuario} />
      {aviso ? <div className="aviso" role="note">{aviso}</div> : null}
      <header className="encabezado">
        <div className="contenedor encabezado__fila">
          <Link href="/" className="marca" aria-label="Ministerio de Hacienda, inicio">
            <span className="marca__escudo" aria-hidden="true">MH</span>
            <span>
              <span className="marca__nombre">Ministerio de Hacienda</span>
              <span className="marca__pais">República de Costa Rica</span>
            </span>
          </Link>
          {etiqueta ? <span className="etiqueta">{etiqueta}</span> : null}
        </div>
        <nav className="navegacion" aria-label="Menú principal">
          <ul className="contenedor navegacion__lista">
            {enlaces.map((e) => (
              <li key={`${e.titulo}-${e.url}`}>
                <a href={e.url}>{e.titulo}</a>
              </li>
            ))}
          </ul>
        </nav>
      </header>
    </>
  );
}

export function Pie() {
  return (
    <>
    <WebchatConnect />
    <footer className="pie" id="contacto">
      <div className="contenedor">
        <p className="pie__contacto">
          {CONTACTO.map((dato, i) => (
            <span key={dato}>
              {i > 0 ? <span aria-hidden="true"> | </span> : null}
              {dato}
            </span>
          ))}
        </p>
        <p className="pie__nota">Sitio en desarrollo · Contenido administrado en Drupal</p>
      </div>
    </footer>
    </>
  );
}
