// Una sola imagen para los dos servicios; APP_ROLE (del IaC) decide qué sitio se sirve.
//  - public: portada ciudadana (sin sesión; la CDN la guarda hasta que se publique un cambio).
//  - editor: la misma portada navegable, con sesión y opciones de edición.
import Portada from './_componentes/Portada.js';
import { exigirUsuario } from './_servidor.js';

// Siempre en tiempo de petición: Next.js no guarda nada; la única cache es la CDN.
export const dynamic = 'force-dynamic';

export default async function Inicio() {
  if (process.env.APP_ROLE === 'editor') {
    return <Portada usuario={await exigirUsuario()} />;
  }
  return <Portada />;
}
