// Salud del target group: no consulta Drupal para no tumbar el servicio por una dependencia.
export const dynamic = 'force-dynamic';

export function GET() {
  return Response.json({ estado: 'ok' }, { headers: { 'Cache-Control': 'no-store' } });
}
