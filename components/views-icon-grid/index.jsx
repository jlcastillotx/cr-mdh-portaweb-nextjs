import { useJsonApiClient } from 'drupal-canvas/react';
import useSWR from 'swr';

const toText = (value) => {
  if (typeof value === 'string') return value;
  if (value && typeof value === 'object') {
    return value.processed ?? value.value ?? value.title ?? '';
  }
  return '';
};

const toLink = (value) => {
  if (typeof value === 'string') return value;
  const first = Array.isArray(value) ? value[0] : value;
  if (!first || typeof first !== 'object') return '';
  const raw = first.alias ?? first.uri?.url ?? first.url ?? first.uri ?? '';
  return typeof raw === 'string' ? raw.replace(/^internal:/, '') : '';
};

// Media entity -> file entity -> uri.url. The URL stays relative: next.config.ts
// rewrites /sites/default/files to Drupal, keeping it same-origin.
const toIconUrl = (media, mediaFileField) => {
  const file = media?.[mediaFileField];
  const raw = file?.uri?.url ?? file?.url ?? '';
  if (typeof raw !== 'string' || !raw) return '';
  return raw;
};

const ViewsIconGrid = ({
  heading,
  viewName,
  displayId = 'block_1',
  titleField = 'title',
  linkField = 'path',
  iconField = 'field_icon_image',
  mediaFileField = 'field_media_image',
}) => {
  const client = useJsonApiClient();

  const { data } = useSWR(
    client && viewName && displayId
      ? ['view', viewName, displayId, iconField, mediaFileField]
      : null,
    ([, view, display, icon, file]) =>
      client.getView(`${view}--${display}`, {
        queryString: `include=${icon}.${file}`,
      }),
  );

  const rows = Array.isArray(data) ? data : (data?.data ?? []);
  const items = rows
    .map((row, index) => ({
      id: row.id ?? `${index}`,
      title: toText(row[titleField]),
      // Nodes without a path alias still resolve through /node/{nid}.
      url:
        toLink(row[linkField]) ||
        (row.drupal_internal__nid ? `/node/${row.drupal_internal__nid}` : ''),
      icon: toIconUrl(row[iconField], mediaFileField),
    }))
    .filter((item) => item.title);

  if (items.length === 0) return null;

  return (
    <section className="mx-auto w-full max-w-5xl px-6 py-10">
      {heading ? (
        <h2 className="mb-12 text-center text-3xl font-bold text-gray-900">
          {heading}
        </h2>
      ) : null}
      <ul className="grid grid-cols-1 gap-y-6 sm:grid-cols-3">
        {items.map((item) => (
          <li key={item.id}>
            <a
              href={item.url || undefined}
              className="group flex h-full min-h-32 flex-col items-center justify-center gap-3 rounded-lg px-4 py-6 text-center text-base font-bold text-gray-900 hover:bg-primary-600 hover:text-white focus-visible:bg-primary-600 focus-visible:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-500"
            >
              {item.icon ? (
                // Decorative: the visible title already names the link.
                // The SVG is used as a mask so its color follows CSS, not the file.
                <span
                  aria-hidden="true"
                  className="block h-12 w-12 bg-primary-700 group-hover:bg-white group-focus-visible:bg-white"
                  style={{
                    maskImage: `url("${item.icon}")`,
                    WebkitMaskImage: `url("${item.icon}")`,
                    maskRepeat: 'no-repeat',
                    WebkitMaskRepeat: 'no-repeat',
                    maskPosition: 'center',
                    WebkitMaskPosition: 'center',
                    maskSize: 'contain',
                    WebkitMaskSize: 'contain',
                  }}
                />
              ) : null}
              <span>{item.title}</span>
            </a>
          </li>
        ))}
      </ul>
    </section>
  );
};

export default ViewsIconGrid;
