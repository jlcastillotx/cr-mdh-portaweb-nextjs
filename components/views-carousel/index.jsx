import { useJsonApiClient } from 'drupal-canvas/react';
import { useEffect, useState } from 'react';
import useSWR from 'swr';

const arrowClass =
  'absolute top-1/2 z-10 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded bg-white text-gray-900 shadow-md hover:bg-primary-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-500';

const Chevron = ({ direction }) => (
  <svg
    width="16"
    height="16"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="3"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
  >
    <path d={direction === 'left' ? 'M15 5l-7 7 7 7' : 'M9 5l7 7-7 7'} />
  </svg>
);

// Reads a plain string from a deserialized JSON:API field value.
const toText = (value) => {
  if (typeof value === 'string') return value;
  if (value && typeof value === 'object') {
    return value.processed ?? value.value ?? value.alias ?? value.title ?? '';
  }
  return '';
};

const toUrl = (value) => {
  if (typeof value === 'string') return value;
  if (!value || typeof value !== 'object') return '';
  const first = Array.isArray(value) ? value[0] : value;
  if (!first) return '';
  const raw =
    first.alias ??
    first.uri?.url ??
    first.url ??
    first.uri ??
    first.href ??
    first.src ??
    '';
  if (typeof raw !== 'string') return '';
  // Convert Drupal internal URIs like internal:/page or entity:node/1.
  return raw.replace(/^internal:/, '');
};

const toItem = (row, { titleField, linkField, imageField }, index) => ({
  id: row.id ?? `${index}`,
  title: toText(row[titleField]),
  // Nodes without a path alias still resolve through /node/{nid}.
  url:
    toUrl(row[linkField]) ||
    (row.drupal_internal__nid ? `/node/${row.drupal_internal__nid}` : ''),
  image: imageField ? toUrl(row[imageField]) : '',
});

// Number of items shown per breakpoint; mobile and tablet show fewer.
const useVisibleCount = (desktop) => {
  const [count, setCount] = useState(desktop);

  useEffect(() => {
    const update = () => {
      const width = window.innerWidth;
      if (width < 640) setCount(Math.min(2, desktop));
      else if (width < 1024) setCount(Math.min(3, desktop));
      else setCount(desktop);
    };
    update();
    window.addEventListener('resize', update);
    return () => window.removeEventListener('resize', update);
  }, [desktop]);

  return count;
};

const ViewsCarousel = ({
  viewName,
  displayId = 'block_1',
  titleField = 'title',
  linkField = 'path',
  imageField,
  visibleItems = 6,
  ariaLabel,
}) => {
  const client = useJsonApiClient();
  const [start, setStart] = useState(0);
  const visible = useVisibleCount(visibleItems);

  const { data } = useSWR(
    client && viewName && displayId ? ['view', viewName, displayId] : null,
    ([, view, display]) => client.getView(`${view}--${display}`),
  );

  const rows = Array.isArray(data) ? data : (data?.data ?? []);
  const items = rows
    .map((row, index) =>
      toItem(row, { titleField, linkField, imageField }, index),
    )
    .filter((item) => item.title);

  const maxStart = Math.max(0, items.length - visible);
  const current = Math.min(start, maxStart);
  const canPrev = current > 0;
  const canNext = current < maxStart;

  if (items.length === 0) return null;

  return (
    <section
      aria-roledescription="carousel"
      aria-label={ariaLabel || undefined}
      className="relative mx-auto w-full max-w-7xl px-6"
    >
      {canPrev && (
        <button
          type="button"
          aria-label="Anterior"
          className={`${arrowClass} left-0`}
          onClick={() => setStart(current - 1)}
        >
          <Chevron direction="left" />
        </button>
      )}
      <div className="overflow-hidden rounded-xl bg-white shadow-md">
        <ul
          className="flex transition-transform duration-300 ease-out motion-reduce:transition-none"
          style={{ transform: `translateX(-${(current * 100) / visible}%)` }}
        >
          {items.map((item) => (
            <li
              key={item.id}
              className="flex-none border-r border-gray-100 last:border-r-0"
              style={{ flexBasis: `${100 / visible}%` }}
            >
              <a
                href={item.url || undefined}
                className="flex h-full min-h-28 flex-col items-center justify-center gap-3 px-3 py-5 text-center text-sm font-medium text-gray-900 hover:bg-primary-100 focus-visible:bg-primary-100 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-primary-500"
              >
                {item.image ? (
                  // Decorative: the visible title already names the link.
                  <img
                    src={item.image}
                    alt=""
                    className="h-10 w-10 object-contain"
                  />
                ) : null}
                <span>{item.title}</span>
              </a>
            </li>
          ))}
        </ul>
      </div>
      {canNext && (
        <button
          type="button"
          aria-label="Siguiente"
          className={`${arrowClass} right-0`}
          onClick={() => setStart(current + 1)}
        >
          <Chevron direction="right" />
        </button>
      )}
    </section>
  );
};

export default ViewsCarousel;
