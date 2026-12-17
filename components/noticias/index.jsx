import { cn } from "drupal-canvas";
import { useJsonApiClient } from "drupal-canvas/react";
import { useState } from "react";
import useSWR from "swr";

const PAGE_SIZE = 3;
const MONTHS = [
  "Enero",
  "Febrero",
  "Marzo",
  "Abril",
  "Mayo",
  "Junio",
  "Julio",
  "Agosto",
  "Setiembre",
  "Octubre",
  "Noviembre",
  "Diciembre",
];

// Formats an ISO date as "Setiembre 27, 2026" using the Costa Rica calendar day.
const formatDate = (iso) => {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "";
  const parts = Object.fromEntries(
    new Intl.DateTimeFormat("en-US", {
      timeZone: "America/Costa_Rica",
      year: "numeric",
      month: "numeric",
      day: "numeric",
    })
      .formatToParts(date)
      .map((part) => [part.type, part.value]),
  );
  return `${MONTHS[Number(parts.month) - 1]} ${parts.day}, ${parts.year}`;
};

// Maps a deserialized node row (fetched with include=field_image.field_media_image).
const toItem = (row, index) => {
  const file = row.field_image?.field_media_image;
  const image = file?.uri?.url ?? file?.url ?? "";
  return {
    id: row.id ?? `${index}`,
    title: typeof row.title === "string" ? row.title : "",
    // Nodes without a path alias still resolve through /node/{nid}.
    url:
      row.path?.alias ||
      (row.drupal_internal__nid ? `/node/${row.drupal_internal__nid}` : ""),
    date: formatDate(row.created),
    image: typeof image === "string" ? image : "",
    imageAlt: row.field_image?.name ?? "",
  };
};

const useNewsView = (client, viewName, displayId) => {
  const { data } = useSWR(
    client && viewName && displayId ? ["view", viewName, displayId] : null,
    ([, view, display]) =>
      client.getView(`${view}--${display}`, {
        queryString: "include=field_image.field_media_image",
      }),
  );
  const rows = Array.isArray(data) ? data : (data?.data ?? []);
  return rows.map(toItem).filter((item) => item.title);
};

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
    <path d={direction === "left" ? "M15 5l-7 7 7 7" : "M9 5l7 7-7 7"} />
  </svg>
);

const CalendarIcon = () => (
  <svg
    width="20"
    height="20"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.5"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
    className="shrink-0 text-brand-navy"
  >
    <rect x="3" y="5" width="18" height="16" rx="2" />
    <path d="M3 10h18M8 3v4M16 3v4" />
  </svg>
);

const arrowClass =
  "flex size-6 items-center justify-center rounded text-white hover:bg-white/20 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white disabled:cursor-default disabled:opacity-40 disabled:hover:bg-transparent";

const Noticias = ({
  heading = "Noticias",
  viewName = "noticias",
  listDisplayId = "block_1",
  cardsDisplayId = "attachment_1",
  cardLinkLabel = "Ver más",
  className,
}) => {
  const client = useJsonApiClient();
  const [page, setPage] = useState(0);
  const listItems = useNewsView(client, viewName, listDisplayId);
  const cardItems = useNewsView(client, viewName, cardsDisplayId);

  if (listItems.length === 0 && cardItems.length === 0) return null;

  const lastPage = Math.max(0, Math.ceil(listItems.length / PAGE_SIZE) - 1);
  const current = Math.min(page, lastPage);
  const visibleList = listItems.slice(
    current * PAGE_SIZE,
    (current + 1) * PAGE_SIZE,
  );

  return (
    <div
      className={cn(
        "relative w-full overflow-hidden bg-linear-to-b from-brand-gray from-[8.1%] to-brand-white to-[80.51%] py-10",
        className,
      )}
    >
    <div
      aria-hidden="true"
      className="absolute inset-x-0 top-0 h-12 rounded-b-[50%_100%] bg-brand-white"
    />
    <section className="relative mx-auto grid w-full max-w-7xl grid-cols-1 gap-6 px-6 pt-16 pb-8 lg:grid-cols-[minmax(280px,1fr)_minmax(0,2fr)]">
      <div className="overflow-hidden rounded-xl bg-gray-200">
        <div className="flex items-center justify-between bg-brand-navy px-6 py-5 text-white">
          <h2 className="text-2xl font-bold">{heading}</h2>
          <div className="flex gap-3">
            <button
              type="button"
              aria-label="Anterior"
              className={arrowClass}
              disabled={current === 0}
              onClick={() => setPage(current - 1)}
            >
              <Chevron direction="left" />
            </button>
            <button
              type="button"
              aria-label="Siguiente"
              className={arrowClass}
              disabled={current >= lastPage}
              onClick={() => setPage(current + 1)}
            >
              <Chevron direction="right" />
            </button>
          </div>
        </div>
        <ul className="px-6 pb-4">
          {visibleList.map((item) => (
            <li
              key={item.id}
              className="border-b border-gray-300 last:border-b-0"
            >
              <a
                href={item.url || undefined}
                className="flex items-center gap-4 py-5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-500"
              >
                {item.image ? (
                  <img
                    src={item.image}
                    alt={item.imageAlt}
                    className="h-14 w-[72px] shrink-0 rounded-lg object-cover"
                  />
                ) : (
                  <span
                    aria-hidden="true"
                    className="h-14 w-[72px] shrink-0 rounded-lg border border-white bg-gray-100"
                  />
                )}
                <span className="flex flex-col gap-1">
                  <span className="text-sm leading-tight font-bold text-black">
                    {item.title}
                  </span>
                  <span className="text-xs text-brand-pink">{item.date}</span>
                </span>
              </a>
            </li>
          ))}
        </ul>
      </div>

      {cardItems.length > 0 ? (
        <ul className="grid grid-cols-1 gap-6 sm:grid-cols-2">
          {cardItems.map((item) => (
            <li
              key={item.id}
              className="flex flex-col overflow-hidden rounded-xl bg-gray-200"
            >
              {item.image ? (
                <img
                  src={item.image}
                  alt={item.imageAlt}
                  className="h-48 w-full object-cover"
                />
              ) : (
                <span
                  aria-hidden="true"
                  className="block h-48 w-full bg-gray-100"
                />
              )}
              <h3 className="px-6 pt-5 text-xl leading-snug font-bold text-black">
                {item.title}
              </h3>
              <div className="mt-auto flex items-center justify-between gap-3 px-6 pt-6 pb-5">
                <span className="flex items-center gap-2 text-sm text-black">
                  <CalendarIcon />
                  {item.date}
                </span>
                <a
                  href={item.url || undefined}
                  className="rounded-full bg-brand-navy px-7 py-2 text-sm text-white hover:bg-primary-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-500"
                >
                  {cardLinkLabel}
                  <span className="sr-only">: {item.title}</span>
                </a>
              </div>
            </li>
          ))}
        </ul>
      ) : null}
    </section>
    </div>
  );
};

export default Noticias;
