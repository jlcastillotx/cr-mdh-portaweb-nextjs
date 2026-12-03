// Una sola imagen para los tres servicios; APP_ROLE (del IaC) decide qué sitio se sirve.
import Portada from './_componentes/Portada.js';
import PanelEditor from './_componentes/PanelEditor.js';
import { Encabezado, Pie } from './_componentes/Marco.js';

// Siempre en tiempo de petición: el contenido viene de Drupal y la cache es la CDN.
export const dynamic = 'force-dynamic';

function ZonaPrivada() {
  return (
    <>
      <Encabezado etiqueta="Zona privada" menu={[{ titulo: 'Inicio', url: '/' }]} />
      <main id="contenido" className="contenedor panel">
        <h1>Zona privada</h1>
        <p className="panel__intro">
          Espacio para personas usuarias autenticadas. El inicio de sesión con el Gestor de Identidades (OIDC) se
          habilita en la siguiente fase.
        </p>
      </main>
      <Pie />
    </>
  );
}

export default async function Inicio() {
  switch (process.env.APP_ROLE) {
    case 'editor':
      return <PanelEditor />;
    case 'private':
      return <ZonaPrivada />;
    default:
      return <Portada />;
  }
}
