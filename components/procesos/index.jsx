import { cn } from "drupal-canvas";
import { useJsonApiClient } from "drupal-canvas/react";
import { useEffect, useState } from "react";
import useSWR from "swr";

// Reads a plain string from a deserialized JSON:API field value.
const toText = (value) => {
  if (typeof value === "string") return value;
  if (value && typeof value === "object") {
    return value.processed ?? value.value ?? "";
  }
  return "";
};

// Maps a deserialized link field ({ uri, title }) to a URL and label.
const toLink = (value) => {
  const first = Array.isArray(value) ? value[0] : value;
  if (!first || typeof first !== "object") return { url: "", label: "" };
  const raw = first.uri?.url ?? first.url ?? first.uri ?? "";
  const url = typeof raw === "string" ? raw.replace(/^internal:/, "") : "";
  return { url, label: typeof first.title === "string" ? first.title : "" };
};

const toItem = (row, { iconField, buttonField }, index) => {
  const link = toLink(row[buttonField]);
  return {
    id: row.id ?? `${index}`,
    title: toText(row.title),
    // row[iconField] is the media entity; its file is at field_media_image.
    icon: row[iconField]?.field_media_image?.uri?.url ?? "",
    buttonUrl: link.url,
    buttonLabel: link.label,
  };
};

const Procesos = ({
  logo,
  viewName = "procesos",
  displayId = "block_1",
  iconField = "field_icon_image",
  buttonField = "field_button_text",
  introText = "Invita a participar en el proceso de",
  defaultButtonLabel = "Más información AQUÍ",
  autoplaySeconds = 8,
  ariaLabel,
  className,
}) => {
  const client = useJsonApiClient();
  const [active, setActive] = useState(0);
  const [paused, setPaused] = useState(false);

  const { data } = useSWR(
    client && viewName && displayId ? ["view", viewName, displayId] : null,
    ([, view, display]) =>
      client.getView(`${view}--${display}`, {
        queryString: `include=${iconField}.field_media_image`,
      }),
  );

  const rows = Array.isArray(data) ? data : (data?.data ?? []);
  const items = rows
    .map((row, index) => toItem(row, { iconField, buttonField }, index))
    .filter((item) => item.title);
  const count = items.length;
  const current = Math.min(active, Math.max(0, count - 1));

  useEffect(() => {
    if (!autoplaySeconds || count < 2 || paused) return undefined;
    const reduceMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;
    if (reduceMotion) return undefined;
    const timer = setInterval(
      () => setActive((index) => (index + 1) % count),
      autoplaySeconds * 1000,
    );
    return () => clearInterval(timer);
  }, [autoplaySeconds, count, paused]);

  if (count === 0) return null;

  return (
    <section
      aria-roledescription="carousel"
      aria-label={ariaLabel || undefined}
      className={cn(
        "mx-auto w-full max-w-3xl overflow-hidden rounded-3xl bg-gray-100 shadow-md",
        className,
      )}
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onBlur={() => setPaused(false)}
    >
      <div className="flex h-8 items-center justify-end gap-2 bg-gradient-to-r from-brand-blue to-brand-navy px-4">
        {count > 1 &&
          items.map((item, index) => (
            <button
              key={item.id}
              type="button"
              aria-label={`Ir al proceso ${index + 1}`}
              aria-current={index === current}
              onClick={() => setActive(index)}
              className={cn(
                "size-3 rounded-full border-2 border-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white",
                index === current ? "bg-white" : "bg-transparent",
              )}
            />
          ))}
      </div>

      {/* All slides share one grid cell, so the tallest one sets the height. */}
      <div className="grid">
        {items.map((item, index) => (
          <div
            key={item.id}
            role="group"
            aria-roledescription="slide"
            aria-label={`${index + 1} de ${count}`}
            aria-hidden={index !== current}
            inert={index !== current}
            className={cn(
              "col-start-1 row-start-1 flex flex-col items-center px-6 pb-10 transition-opacity duration-500 motion-reduce:transition-none",
              index === current
                ? "opacity-100"
                : "pointer-events-none opacity-0",
            )}
          >
            <div className="flex min-h-14 items-center [&_img]:my-0">
              {logo}
            </div>

            <div className="mt-6 flex w-full max-w-md flex-col items-center relative">
              {item.icon ? (
                <img src={item.icon} alt="" className="size-21 object-contain absolute -top-13" />
              ) : null}
              <div
                className={cn(
                  "flex w-full flex-col items-center rounded-lg z-1 bg-gradient-to-r from-brand-blue to-brand-navy px-8 pb-8 text-center text-white",
                  item.icon ? "pt-12" : "pt-8",
                )}
              >
                {introText ? (
                  <p className="border-b border-white/30 pb-3 text-lg">
                    {introText}
                  </p>
                ) : null}
                <h2 className="mt-4 text-2xl leading-tight font-bold uppercase">
                  {item.title}
                </h2>
              </div>
            </div>

            {item.buttonUrl ? (
              <a
                href={item.buttonUrl}
                className="mt-8 rounded-lg bg-gradient-to-r from-brand-orange to-brand-orange-soft px-8 py-2 text-sm font-medium text-white hover:brightness-95 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-500"
              >
                {item.buttonLabel || defaultButtonLabel}
                <span className="sr-only">: {item.title}</span>
              </a>
            ) : null}
          </div>
        ))}
      </div>

      <div className="h-6 bg-gradient-to-r from-brand-gold to-brand-orange" />
    </section>
  );
};

export default Procesos;
