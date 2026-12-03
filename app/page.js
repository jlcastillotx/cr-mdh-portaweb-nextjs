// Una sola imagen para los tres servicios; APP_ROLE (del IaC) decide qué sitio se sirve.
//  - public: portada ciudadana (sin sesión; la CDN la guarda hasta que se publique un cambio).
//  - editor: la misma portada navegable, con sesión y opciones de edición.
//  - private: zona privada (pendiente de confirmar con el cliente).
import Portada from './_componentes/Portada.js';
import { Encabezado, Pie } from './_componentes/Marco.js';
import { exigirUsuario } from './_servidor.js';

// Siempre en tiempo de petición: Next.js no guarda nada; la única cache es la CDN.
export const dynamic = 'force-dynamic';

function ZonaPrivada() {
  return (
    <>
      <Encabezado etiqueta="Zona privada" menu={[{ titulo: 'Inicio', url: '/' }]} />
      <main id="contenido" className="contenedor panel">
        <h1>Zona privada</h1>
        <p className="panel__intro">
          Espacio para personas usuarias autenticadas (alcance pendiente de confirmar con el cliente).
        </p>
      </main>
      <Pie />
    </>
  );
}

export default async function Inicio() {
  switch (process.env.APP_ROLE) {
    case 'editor':
      return <Portada usuario={await exigirUsuario()} />;
    case 'private':
      return <ZonaPrivada />;
    default:
      return <Portada />;
  }
}
