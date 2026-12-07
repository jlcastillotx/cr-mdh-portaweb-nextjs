// Purga de la CDN al publicar (decisión: publicación inmediata por purga al aprobar).
// La CDN es la única cache del sitio público: guarda cada página la primera vez que alguien la pide y la
// conserva hasta que se publica un cambio. PURGA_PROVEEDOR: cloudfront | akamai | "akamai,cloudfront" (las dos
// CDN conviven, p. ej. CloudFront para pruebas internas mientras se configura Akamai) | ninguno.
import { CloudFrontClient, CreateInvalidationCommand } from '@aws-sdk/client-cloudfront';

const VALIDOS = ['cloudfront', 'akamai'];

/** Rutas del sitio público afectadas por publicar un nodo: su página y la portada (listados y menús). */
export function rutasAfectadas(nid) {
  return ['/', `/node/${Number(nid)}`];
}

/** CDN a purgar según PURGA_PROVEEDOR (lista separada por comas; vacía o "ninguno" = ninguna). */
export function proveedoresPurga(valor = process.env.PURGA_PROVEEDOR) {
  return [...new Set(String(valor || '').split(',').map((p) => p.trim().toLowerCase()))].filter((p) => VALIDOS.includes(p));
}

async function purgarCloudFront(rutas) {
  const id = process.env.PURGA_CLOUDFRONT_ID;
  if (!id) throw new Error('PURGA_CLOUDFRONT_ID no está definido');
  const cliente = new CloudFrontClient({ region: 'us-east-1' });
  const r = await cliente.send(
    new CreateInvalidationCommand({
      DistributionId: id,
      InvalidationBatch: { CallerReference: `portal-${Date.now()}`, Paths: { Quantity: rutas.length, Items: rutas } },
    }),
  );
  return { proveedor: 'cloudfront', id: r.Invalidation?.Id, rutas };
}

async function purgarAkamai(rutas) {
  // Pendiente: Akamai Fast Purge (EdgeGrid) con AKAMAI_PURGE_CREDENTIALS, cuando el otro equipo entregue la
  // propiedad y las credenciales. Hasta entonces se registra la intención para no ocultar el pendiente.
  console.warn(`[purga] Akamai pendiente de integrar; rutas: ${rutas.join(', ')}`);
  return { proveedor: 'akamai', pendiente: true, rutas };
}

const PURGADORES = { cloudfront: purgarCloudFront, akamai: purgarAkamai };

/**
 * Purga las rutas en todas las CDN configuradas. Intenta todas aunque una falle; si alguna falla, lanza un error
 * con el detalle (quien publica ve "publicado sin purga" y el log dice en qué CDN).
 */
export async function purgar(rutas, proveedores = proveedoresPurga()) {
  if (proveedores.length === 0) return { proveedores: [], rutas };
  const resultados = await Promise.allSettled(proveedores.map((p) => PURGADORES[p](rutas)));
  const fallos = resultados
    .map((r, i) => (r.status === 'rejected' ? `${proveedores[i]}: ${r.reason?.message || r.reason}` : null))
    .filter(Boolean);
  if (fallos.length) throw new Error(`Purga incompleta (${fallos.join('; ')})`);
  return { proveedores: resultados.map((r) => r.value), rutas };
}
