import { test } from 'node:test';
import assert from 'node:assert/strict';
import { aMenu, aTarjeta, rutaJsonApi } from '../lib/drupal.js';
import { GET } from '../app/api/health/route.js';

test('GET /api/health responde 200 sin cache', async () => {
  const res = GET();
  assert.equal(res.status, 200);
  assert.equal(res.headers.get('cache-control'), 'no-store');
  assert.deepEqual(await res.json(), { estado: 'ok' });
});

test('rutaJsonApi codifica los filtros de JSON:API', () => {
  assert.equal(
    rutaJsonApi('/jsonapi/node/page', { 'filter[title]': 'Inicio' }),
    '/jsonapi/node/page?filter%5Btitle%5D=Inicio',
  );
  assert.equal(rutaJsonApi('/jsonapi/menu_items/main'), '/jsonapi/menu_items/main');
});

test('aTarjeta convierte un nodo de JSON:API', () => {
  const t = aTarjeta({
    id: 'uuid-1',
    type: 'node--article',
    attributes: {
      title: 'Noticia',
      drupal_internal__nid: 7,
      created: '2026-11-30T16:00:00+00:00',
      body: { summary: 'Resumen', processed: '<p>Hola</p>' },
    },
  });
  assert.equal(t.tipo, 'article');
  assert.equal(t.nid, 7);
  assert.equal(t.resumen, 'Resumen');
  assert.equal(t.cuerpo, '<p>Hola</p>');
});

test('aMenu ordena por peso, omite deshabilitados y subniveles', () => {
  const menu = aMenu({
    data: [
      { attributes: { title: 'B', url: '/b', weight: 2 } },
      { attributes: { title: 'A', url: '/a', weight: 1 } },
      { attributes: { title: 'Oculto', url: '/x', weight: 0, enabled: false } },
      { attributes: { title: 'Hijo', url: '/h', weight: 0, parent: 'menu_link_content:1' } },
    ],
  });
  assert.deepEqual(menu.map((m) => m.titulo), ['A', 'B']);
});

import { configuracionWebchat, fragmentoWebchat } from '../lib/webchat.js';

test('webchat de Connect: sin variables o con valores inseguros no se muestra', () => {
  assert.equal(configuracionWebchat({}), null);
  assert.equal(configuracionWebchat({ CONNECT_WIDGET_SCRIPT_URL: 'http://x.my.connect.aws/a.js', CONNECT_WIDGET_ID: 'a', CONNECT_SNIPPET_ID: 'b' }), null);
  assert.equal(configuracionWebchat({ CONNECT_WIDGET_SCRIPT_URL: 'https://x.my.connect.aws/a.js', CONNECT_WIDGET_ID: 'a"><script>', CONNECT_SNIPPET_ID: 'b' }), null);
});

test('webchat de Connect: arma el fragmento oficial con los ids', () => {
  const c = configuracionWebchat({ CONNECT_WIDGET_SCRIPT_URL: 'https://x.my.connect.aws/connectwidget/static/amazon-connect-chat-interface-client.js', CONNECT_WIDGET_ID: 'abc-123', CONNECT_SNIPPET_ID: 'QVFJREFIaG=' });
  const f = fragmentoWebchat(c);
  assert.match(f, /amazon_connect\("snippetId","QVFJREFIaG="\)/);
  assert.match(f, /"amazon_connect","abc-123"\)/);
  assert.ok(!f.includes('</script'));
});
