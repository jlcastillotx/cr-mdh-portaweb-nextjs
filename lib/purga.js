// Purga de la CDN al publicar (decisión: publicación inmediata por purga al aprobar).
// La CDN es la única cache del sitio público: guarda cada página la primera vez que alguien la pide y la
// conserva hasta que se publica un cambio. PURGA_PROVEEDOR: cloudfront (dev) | akamai (qa/prod) | ninguno.
import { CloudFrontClient, CreateInvalidationCommand } from '@aws-sdk/client-cloudfront';

/** Rutas del sitio público afectadas por publicar un nodo: su página y la portada (listados y menús). */
export function rutasAfectadas(nid) {
  return ['/', `/node/${Number(nid)}`];
}

export async function purgar(rutas) {
  const proveedor = process.env.PURGA_PROVEEDOR || 'ninguno';
  if (proveedor === 'cloudfront') {
    const id = process.env.PURGA_CLOUDFRONT_ID;
    if (!id) throw new Error('PURGA_CLOUDFRONT_ID no está definido');
    const cliente = new CloudFrontClient({ region: 'us-east-1' });
    const r = await cliente.send(
      new CreateInvalidationCommand({
        DistributionId: id,
        InvalidationBatch: { CallerReference: `portal-${Date.now()}`, Paths: { Quantity: rutas.length, Items: rutas } },
      }),
    );
    return { proveedor, id: r.Invalidation?.Id, rutas };
  }
  if (proveedor === 'akamai') {
    // Pendiente: Akamai Fast Purge (EdgeGrid) con AKAMAI_PURGE_CREDENTIALS, cuando el otro equipo entregue la
    // propiedad y las credenciales. Hasta entonces se registra la intención para no ocultar el pendiente.
    console.warn(`[purga] Akamai pendiente de integrar; rutas: ${rutas.join(', ')}`);
    return { proveedor, pendiente: true, rutas };
  }
  return { proveedor: 'ninguno', rutas };
}
