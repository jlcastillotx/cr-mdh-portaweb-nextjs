import { cn } from "drupal-canvas";
import { useJsonApiClient } from "drupal-canvas/react";
import { useState } from "react";
import { FaCalendarAlt, FaClock, FaUsers } from "react-icons/fa";
import useSWR from "swr";

const toText = (value) => {
  if (typeof value === "string") return value;
  if (value && typeof value === "object") {
    return value.processed ?? value.value ?? "";
  }
  return "";
};

// Link field -> { url, label }. Handles internal: and entity: URIs.
const toLink = (value) => {
  const first = Array.isArray(value) ? value[0] : value;
  if (!first || typeof first !== "object") return { url: "", label: "" };
  const raw = first.uri?.url ?? first.url ?? first.uri ?? "";
  const url = typeof raw === "string" ? raw.replace(/^internal:/, "") : "";
  return { url, label: typeof first.title === "string" ? first.title : "" };
};

// Media entity -> file entity -> uri.url (relative; proxied by next.config.ts).
const toImage = (media) => {
  const file = media?.field_media_image;
  const raw = file?.uri?.url ?? file?.url ?? "";
  return typeof raw === "string" ? raw : "";
};

const toItem = (row, index) => ({
  id: row.id ?? `${index}`,
  title: toText(row.title),
  url:
    row.path?.alias ||
    (row.drupal_internal__nid ? `/node/${row.drupal_internal__nid}` : ""),
  date: toText(row.field_date),
  schedule: toText(row.field_schedule),
  address: toText(row.field_address),
  isVirtual: Boolean(row.field_is_virtual),
  image: toImage(row.field_image),
  button: toLink(row.field_button_text),
});

const iconProps = {
  size: 18,
  "aria-hidden": true,
  className: "shrink-0 text-brand-orange-light",
};

const CalendarIcon = () => <FaCalendarAlt {...iconProps} />;
const ClockIcon = () => <FaClock {...iconProps} />;
const PeopleIcon = () => <FaUsers {...iconProps} />;

const Eventos = ({
  viewName = "eventos",
  displayId = "block_1",
  virtualLabel = "Charla virtual",
  inPersonLabel = "Charla presencial",
  ariaLabel = "Eventos",
  className,
}) => {
  const client = useJsonApiClient();
  const [active, setActive] = useState(0);

  const { data } = useSWR(
    client && viewName && displayId ? ["view", viewName, displayId] : null,
    ([, view, display]) =>
      client.getView(`${view}--${display}`, {
        queryString: "include=field_image.field_media_image",
      }),
  );

  const rows = Array.isArray(data) ? data : (data?.data ?? []);
  const items = rows.map(toItem).filter((item) => item.title);

  if (items.length === 0) return null;

  const current = Math.min(active, items.length - 1);
  const item = items[current];

  return (
    <section
      aria-roledescription="carousel"
      aria-label={ariaLabel || undefined}
      className={cn(
        "mx-auto flex w-full flex-col overflow-hidden rounded-2xl bg-brand-navy text-white shadow-md",
        className,
      )}
    >
      <div className="flex justify-end bg-linear-to-r from-brand-orange-burnt from-0% to-brand-red-rust to-100% px-4 py-2">
        {items.length > 1 ? (
          <div className="flex gap-2">
            {items.map((slide, index) => (
              <button
                key={slide.id}
                type="button"
                aria-label={`Evento ${index + 1} de ${items.length}`}
                aria-current={index === current ? "true" : undefined}
                className={cn(
                  "size-3 rounded-full border-2 border-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white",
                  index === current && "bg-white",
                )}
                onClick={() => setActive(index)}
              />
            ))}
          </div>
        ) : null}
      </div>

      <article
        aria-roledescription="slide"
        aria-label={`${current + 1} de ${items.length}`}
        className="relative flex flex-1 flex-col items-center justify-center gap-5 bg-linear-to-b from-brand-blue-deep/80 from-[12.76%] to-brand-blue-night/80 to-[129.72%] px-8 text-center"
      >
        {item.image ? (
          <img
            src={item.image}
            alt=""
            className="w-75 mb-10"
          />
        ) : null}
        <div className="relative flex w-full flex-col items-center gap-5">
          <div className="relative w-full rounded-lg border border-brand-orange-light px-5 pt-0 pb-6">
            <span className="absolute top-0 left-1/2 -translate-x-1/2 -translate-y-1/2 whitespace-nowrap rounded-md border border-brand-orange-light bg-brand-navy px-14 py-0.5 text-sm font-bold">
              {item.isVirtual ? virtualLabel : inPersonLabel}
            </span>
            <h3 className="mt-4 text-2xl leading-tight font-bold">
              {item.url ? (
                <a
                  href={item.url}
                  className="focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
                >
                  {item.title}
                </a>
              ) : (
                item.title
              )}
            </h3>
          </div>

          <ul className="flex flex-col items-center gap-2 text-sm">
            {item.date ? (
              <li className="flex items-center gap-2">
                <CalendarIcon />
                {item.date}
              </li>
            ) : null}
            {item.schedule || item.address ? (
              <li className="flex flex-wrap items-center justify-center gap-x-4 gap-y-1">
                {item.schedule ? (
                  <span className="flex items-center gap-2">
                    <ClockIcon />
                    {item.schedule}
                  </span>
                ) : null}
                {item.address ? (
                  <span className="flex items-center gap-2">
                    <PeopleIcon />
                    {item.address}
                  </span>
                ) : null}
              </li>
            ) : null}
          </ul>

          {item.button.label ? (
            <a
              href={item.button.url || undefined}
              className="rounded-lg bg-linear-to-r from-brand-orange-burnt from-0% to-brand-red-rust to-100% px-6 py-3 text-xs font-bold uppercase hover:brightness-110 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
            >
              {item.button.label}
            </a>
          ) : null}
        </div>
      </article>
    </section>
  );
};

export default Eventos;
