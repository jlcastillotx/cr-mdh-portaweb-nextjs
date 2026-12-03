// Inicio de sesión del portal de editores.
//  - oidc: proveedor OIDC genérico (Entra ID ahora; el Gestor de Identidad después, cambiando solo
//    OIDC_ISSUER, OIDC_CLIENT_ID y el secreto). Código de autorización con PKCE.
//  - desarrollo: SOLO dev, mientras no exista el registro de la aplicación en Entra ID. Pide nombre y correo
//    sin verificar. El IaC impide activarlo en qa y prod.
import * as oidc from 'openid-client';

export function modoAutenticacion() {
  return process.env.EDITOR_AUTH_MODO === 'desarrollo' ? 'desarrollo' : 'oidc';
}

export function oidcConfigurado() {
  return Boolean(process.env.OIDC_ISSUER && process.env.OIDC_CLIENT_ID && process.env.OIDC_CLIENT_SECRET);
}

let configuracion;
async function config() {
  if (!configuracion) {
    configuracion = await oidc.discovery(
      new URL(process.env.OIDC_ISSUER),
      process.env.OIDC_CLIENT_ID,
      process.env.OIDC_CLIENT_SECRET,
    );
  }
  return configuracion;
}

/** Inicio del flujo: URL del proveedor y los valores a guardar hasta el retorno. */
export async function iniciarOidc(redirectUri) {
  const cfg = await config();
  const verificador = oidc.randomPKCECodeVerifier();
  const estado = oidc.randomState();
  const nonce = oidc.randomNonce();
  const url = oidc.buildAuthorizationUrl(cfg, {
    redirect_uri: redirectUri,
    scope: process.env.OIDC_SCOPES || 'openid profile email',
    code_challenge: await oidc.calculatePKCECodeChallenge(verificador),
    code_challenge_method: 'S256',
    state: estado,
    nonce,
  });
  return { url: url.href, pendiente: { verificador, estado, nonce, redirectUri } };
}

/** Retorno del proveedor: valida estado, nonce y PKCE, y devuelve el usuario. */
export async function completarOidc(urlRetorno, pendiente) {
  const cfg = await config();
  const tokens = await oidc.authorizationCodeGrant(cfg, new URL(urlRetorno), {
    pkceCodeVerifier: pendiente.verificador,
    expectedState: pendiente.estado,
    expectedNonce: pendiente.nonce,
  });
  const c = tokens.claims() ?? {};
  const correo = c.email || c.preferred_username || c.upn || '';
  if (!correo) throw new Error('El proveedor no devolvió correo ni nombre de usuario');
  return { nombre: c.name || correo, correo, proveedor: 'oidc' };
}
