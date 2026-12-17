'use client';

import { Children, Fragment, isValidElement, useEffect, useState } from 'react';
import { cn } from 'drupal-canvas';

// Slots can arrive as arrays or fragments; flatten them into single nodes.
const flatten = (node) =>
  Children.toArray(node).flatMap((child) =>
    isValidElement(child) && child.type === Fragment
      ? flatten(child.props.children)
      : [child],
  );

// Slot content arrives either as rendered <template> markers or as unrendered
// CanvasMarker elements (props: position, type, id). Normalise both.
const markerOf = (node) => {
  if (!isValidElement(node)) return null;
  if (node.type === 'template') {
    return {
      kind: node.props['data-canvas-marker'],
      type: node.props['data-canvas-type'],
    };
  }
  const { position, type, id } = node.props;
  if (
    typeof node.type === 'function' &&
    (position === 'start' || position === 'end') &&
    typeof type === 'string' &&
    id !== undefined
  ) {
    return { kind: position, type };
  }
  return null;
};

const isEmptyPlaceholder = (node) =>
  isValidElement(node) &&
  ((typeof node.props.className === 'string' &&
    node.props.className.includes('canvas--slot-empty-placeholder')) ||
    node.type?.name === 'CanvasEmptyRegionPlaceholder');

// The Canvas editor wraps slot content in marker <template> elements. Keep
// each component's markers with its own slide so the editor still works, and
// count only real components as slides.
const groupSlides = (node) => {
  const before = [];
  const after = [];
  const placeholders = [];
  const slides = [];
  const loose = [];
  let open = null;

  flatten(node).forEach((child) => {
    const marker = markerOf(child);
    if (marker?.type === 'slot' || marker?.type === 'region') {
      (marker.kind === 'start' ? before : after).push(child);
    } else if (marker?.type === 'component') {
      if (marker.kind === 'start') {
        open = [child];
      } else if (open) {
        open.push(child);
        slides.push(open);
        open = null;
      }
    } else if (open) {
      open.push(child);
    } else if (isEmptyPlaceholder(child)) {
      placeholders.push(child);
    } else if (typeof child === 'string' && child.trim() === '') {
      // Whitespace between components is not a slide.
    } else {
      loose.push([child]);
    }
  });

  // In the editor every real slide is wrapped in component markers. Anything
  // else outside them is editor chrome, so it must not become a blank slide.
  return {
    before,
    after,
    placeholders,
    slides: slides.length > 0 ? slides : loose,
  };
};

const HeroCarousel = ({ slides, autoplaySeconds = 8, ariaLabel }) => {
  const { before, after, placeholders, slides: items } = groupSlides(slides);
  const [active, setActive] = useState(0);
  const [paused, setPaused] = useState(false);
  const count = items.length;
  const current = Math.min(active, Math.max(0, count - 1));

  useEffect(() => {
    if (!autoplaySeconds || count < 2 || paused) return undefined;
    const reduceMotion = window.matchMedia(
      '(prefers-reduced-motion: reduce)',
    ).matches;
    if (reduceMotion) return undefined;
    const timer = setInterval(
      () => setActive((index) => (index + 1) % count),
      autoplaySeconds * 1000,
    );
    return () => clearInterval(timer);
  }, [autoplaySeconds, count, paused]);

  if (count === 0) {
    return (
      <div className="min-h-32 w-full">
        {before}
        {placeholders}
        {after}
      </div>
    );
  }

  return (
    <section
      aria-roledescription="carousel"
      aria-label={ariaLabel || undefined}
      className="relative w-full"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onBlur={() => setPaused(false)}
    >
      {/* All slides share one grid cell, so the tallest one sets the height. */}
      <div className="grid">
        {before}
        {items.map((slide, index) => (
          <div
            key={slide.key ?? index}
            role="group"
            aria-roledescription="slide"
            aria-label={`${index + 1} de ${count}`}
            aria-hidden={index !== current}
            inert={index !== current}
            className={cn(
              'col-start-1 row-start-1 transition-opacity duration-500 motion-reduce:transition-none',
              index === current
                ? 'opacity-100'
                : 'pointer-events-none opacity-0',
            )}
          >
            {slide}
          </div>
        ))}
        {after}
        {count > 1 && (
          <div
            className="z-10 col-start-1 row-start-1 m-4 flex gap-2 md:mx-8"
            style={{ alignSelf: 'start', justifySelf: 'end' }}
          >
            {items.map((slide, index) => (
              <button
                key={slide.key ?? index}
                type="button"
                aria-label={`Ir a la diapositiva ${index + 1}`}
                aria-current={index === current}
                onClick={() => setActive(index)}
                className={cn(
                  'h-4 w-4 rounded-full border-2 border-white shadow focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-500',
                  index === current ? 'bg-white' : 'bg-transparent',
                )}
              />
            ))}
          </div>
        )}
      </div>
    </section>
  );
};

export default HeroCarousel;
