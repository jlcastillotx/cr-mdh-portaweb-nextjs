// Cliente mínimo de JSON:API de Drupal. Sin cache (fetch no-store): la única capa de cache es la CDN.
// DRUPAL_BASE_URL lo define el IaC según el rol: :8080 (público, solo GET), :8081 (editor), :8082 (privado).

const TIEMPO_MAXIMO_MS = 5000;

export function baseDrupal() {
  return (process.env.DRUPAL_BASE_URL || '').replace(/\/+$/, '');
}

/** Arma la ruta de JSON:API con sus parámetros codificados. */
export function rutaJsonApi(ruta, parametros = {}) {
  const qs = new URLSearchParams(parametros).toString();
  return qs ? `${ruta}?${qs}` : ruta;
}

export async function jsonapi(ruta, parametros = {}) {
  const base = baseDrupal();
  if (!base) throw new Error('DRUPAL_BASE_URL no está definido');
  const res = await fetch(`${base}${rutaJsonApi(ruta, parametros)}`, {
    cache: 'no-store',
    headers: { Accept: 'application/vnd.api+json' },
    signal: AbortSignal.timeout(TIEMPO_MAXIMO_MS),
  });
  if (!res.ok) throw new Error(`Drupal respondió ${res.status} en ${ruta}`);
  return res.json();
}

/** Nodo de JSON:API -> tarjeta para la vista. */
export function aTarjeta(item) {
  const a = item?.attributes ?? {};
  return {
    id: item?.id,
    nid: a.drupal_internal__nid,
    tipo: (item?.type ?? '').replace('node--', ''),
    titulo: a.title ?? '',
    resumen: a.body?.summary || '',
    cuerpo: a.body?.processed || '',
    fecha: a.created ?? null,
    modificado: a.changed ?? null,
    publicado: a.status ?? true,
  };
}

/** Enlace de jsonapi_menu_items -> { titulo, url }, ordenado por peso y solo el primer nivel. */
export function aMenu(respuesta) {
  return (respuesta?.data ?? [])
    .map((i) => i.attributes ?? {})
    .filter((a) => a.enabled !== false && !a.parent)
    .sort((x, y) => (x.weight ?? 0) - (y.weight ?? 0))
    .map((a) => ({ titulo: a.title, url: a.url || '/', descripcion: a.description || '' }));
}

const CAMPOS_NODO = 'title,body,created,changed,status,drupal_internal__nid';

/** Todo lo que necesita la portada. Cada bloque falla por separado: la página se muestra igual. */
export async function datosPortada() {
  const [inicio, servicios, noticias, menu, detalle] = await Promise.allSettled([
    jsonapi('/jsonapi/node/page', { 'filter[title]': 'Inicio', 'fields[node--page]': CAMPOS_NODO }),
    jsonapi('/jsonapi/node/page', {
      'filter[promote]': '1',
      sort: 'drupal_internal__nid',
      'page[limit]': '12',
      'fields[node--page]': CAMPOS_NODO,
    }),
    jsonapi('/jsonapi/node/article', { sort: '-created', 'page[limit]': '5', 'fields[node--article]': CAMPOS_NODO }),
    jsonapi('/jsonapi/menu_items/main'),
    jsonapi('/jsonapi/menu_items/footer'),
  ]);
  const ok = (r) => r.status === 'fulfilled';
  return {
    inicio: ok(inicio) && inicio.value.data?.[0] ? aTarjeta(inicio.value.data[0]) : null,
    servicios: ok(servicios) ? servicios.value.data.map(aTarjeta) : [],
    noticias: ok(noticias) ? noticias.value.data.map(aTarjeta) : [],
    menu: ok(menu) ? aMenu(menu.value) : [],
    detalle: ok(detalle) ? aMenu(detalle.value) : [],
    errores: [inicio, servicios, noticias, menu, detalle].filter((r) => !ok(r)).map((r) => String(r.reason?.message ?? r.reason)),
  };
}

/** Un nodo por su nid (páginas y noticias). */
export async function nodoPorNid(nid) {
  if (!/^\d+$/.test(String(nid))) return null;
  for (const tipo of ['page', 'article']) {
    const r = await jsonapi(`/jsonapi/node/${tipo}`, { 'filter[drupal_internal__nid]': String(nid), [`fields[node--${tipo}]`]: CAMPOS_NODO });
    if (r.data?.[0]) return aTarjeta(r.data[0]);
  }
  return null;
}

/** Contenido más reciente para el panel editorial. */
export async function contenidoReciente() {
  const [paginas, noticias] = await Promise.all([
    jsonapi('/jsonapi/node/page', { sort: '-changed', 'page[limit]': '10', 'fields[node--page]': CAMPOS_NODO }),
    jsonapi('/jsonapi/node/article', { sort: '-changed', 'page[limit]': '10', 'fields[node--article]': CAMPOS_NODO }),
  ]);
  return [...paginas.data, ...noticias.data]
    .map(aTarjeta)
    .sort((a, b) => String(b.modificado).localeCompare(String(a.modificado)))
    .slice(0, 15);
}

export function fechaLarga(iso) {
  if (!iso) return '';
  return new Intl.DateTimeFormat('es-CR', { dateStyle: 'long', timeZone: 'America/Costa_Rica' }).format(new Date(iso));
}
