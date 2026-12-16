import { notFound } from 'next/navigation';
import { Encabezado } from '../_componentes/Marco.js';
import { esEditor, destinoSeguro } from '../_servidor.js';
import { modoAutenticacion, oidcConfigurado } from '../../lib/identidad.js';
import { drupalOauthConfigurado } from '../../lib/oauthDrupal.js';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Iniciar sesión' };

function BotonInstitucional({ volver }) {
  return (
    <a className="boton" href={`/auth/inicio?volver=${encodeURIComponent(volver)}`}>
      Iniciar sesión con la cuenta institucional
    </a>
  );
}

export default async function Login({ searchParams }) {
  if (!esEditor()) notFound();
  const p = await searchParams;
  const volver = destinoSeguro(p?.volver);
  const modo = modoAutenticacion();
  const error = p?.error;

  return (
    <>
      <Encabezado etiqueta="Portal editorial" menu={[]} />
      <main id="contenido" className="contenedor panel login">
        <h1>Iniciar sesión</h1>
        <p className="panel__intro">Portal de editores del Ministerio de Hacienda.</p>
        {error ? <p className="alerta" role="alert">No se pudo iniciar sesión: {String(error)}</p> : null}

        {modo === 'drupal' ? (
          drupalOauthConfigurado() ? (
            <>
              <BotonInstitucional volver={volver} />
              {error ? (
                <p className="nota">
                  ¿Entró con otra cuenta? <a href="/portal/salir">Cierre la sesión institucional</a> e intente de nuevo.
                </p>
              ) : null}
            </>
          ) : (
            <p className="alerta" role="status">
              El inicio de sesión (Drupal con Entra ID) todavía no está configurado: faltan DRUPAL_OAUTH_CLIENT_ID,
              DRUPAL_OAUTH_CLIENT_SECRET o DRUPAL_BASE_URL.
            </p>
          )
        ) : modo === 'oidc' ? (
          oidcConfigurado() ? (
            <BotonInstitucional volver={volver} />
          ) : (
            <p className="alerta" role="status">
              El inicio de sesión (Entra ID) todavía no está configurado: faltan OIDC_ISSUER, OIDC_CLIENT_ID y el
              secreto del cliente.
            </p>
          )
        ) : (
          <form className="formulario" method="post" action="/auth/inicio">
            <p className="alerta" role="note">
              Modo de desarrollo: identificación sin verificar, mientras se integra Entra ID. No existe en qa ni prod.
            </p>
            <input type="hidden" name="volver" value={volver} />
            <label>
              Nombre
              <input name="nombre" required maxLength={80} autoComplete="name" />
            </label>
            <label>
              Correo institucional
              <input name="correo" type="email" required maxLength={120} autoComplete="email" />
            </label>
            <button className="boton" type="submit">Entrar</button>
          </form>
        )}
      </main>
    </>
  );
}
