'use client';

import { useEffect, useId, useRef, useState } from 'react';
import { cn } from 'drupal-canvas';
import { InlineEditableText } from '@/components/inline-editor/InlineEditableText';

const AccordionCard = ({
  anchorId,
  className,
  content,
  defaultOpen = false,
  headingElement = 'h3',
  title,
  editorCanvasUuid,
}) => {
  const [isOpen, setIsOpen] = useState(defaultOpen);
  const itemRef = useRef(null);
  const safeId = useId().replace(/:/g, '');
  const buttonId = `accordion-card-button-${safeId}`;
  const panelId = `accordion-card-panel-${safeId}`;
  const HeadingElement = headingElement;

  useEffect(() => {
    setIsOpen(defaultOpen);
  }, [defaultOpen]);

  useEffect(() => {
    if (!anchorId) return;
    const checkHash = () => {
      if (window.location.hash === `#${anchorId}`) {
        setIsOpen(true);
        requestAnimationFrame(() => {
          itemRef.current?.scrollIntoView({
            behavior: 'smooth',
            block: 'center',
          });
        });
      }
    };
    checkHash();
    window.addEventListener('hashchange', checkHash);
    return () => window.removeEventListener('hashchange', checkHash);
  }, [anchorId]);

  return (
    <div
      className={cn(
        'my-4 w-full rounded-lg bg-white shadow-[0_2px_12px_rgba(0,0,0,0.08)]',
        className,
      )}
      id={anchorId || undefined}
      ref={itemRef}
    >
      <HeadingElement className="m-0">
        <button
          aria-controls={panelId}
          aria-expanded={isOpen}
          className="flex w-full cursor-pointer items-center justify-between gap-4 rounded-lg px-6 py-5 text-left text-base font-bold text-brand-navy focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-500"
          id={buttonId}
          onClick={() => setIsOpen((prev) => !prev)}
          type="button"
        >
          <span>
            <InlineEditableText
              uuid={editorCanvasUuid}
              field="title"
              label="Accordion title"
              value={title}
            >
              {title}
            </InlineEditableText>
          </span>
          <span
            aria-hidden="true"
            className="w-4 shrink-0 text-center text-xl leading-none font-bold"
          >
            {isOpen ? '\u2212' : '+'}
          </span>
        </button>
      </HeadingElement>

      <div
        aria-hidden={!isOpen}
        aria-labelledby={buttonId}
        className={cn(
          'grid w-full transition-[grid-template-rows] duration-300 ease-in-out',
          isOpen ? 'grid-rows-[1fr]' : 'grid-rows-[0fr]',
        )}
        id={panelId}
        inert={!isOpen}
        role="region"
      >
        <div className="min-h-0 overflow-hidden">
          <div className="px-6 pb-6">{content}</div>
        </div>
      </div>
    </div>
  );
};

export default AccordionCard;
