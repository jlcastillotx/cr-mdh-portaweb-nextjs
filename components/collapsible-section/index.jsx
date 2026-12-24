'use client';

import { useId, useState } from 'react';
import { cn } from 'drupal-canvas';
import { buttonVariants } from '@/components/button';

const ChevronIcon = ({ isOpen }) => (
  <svg
    aria-hidden="true"
    className={cn(
      'size-4 shrink-0 transition-transform duration-300',
      isOpen ? 'rotate-180' : 'rotate-0',
    )}
    fill="none"
    viewBox="0 0 24 24"
  >
    <path
      d="m6 9 6 6 6-6"
      stroke="currentColor"
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeWidth="2"
    />
  </svg>
);

const alignmentClass = {
  center: 'justify-center',
  right: 'justify-end',
  left: 'justify-start',
};

/**
 * CollapsibleSection — toggle any slot content open/closed with a Button-styled trigger.
 *
 * Props:
 *   label        – visible button text (required)
 *   variant      – any variant accepted by the Button component (default: 'brand_blue')
 *   alignment    – horizontal alignment of the trigger: 'left' | 'center' | 'right' (default: 'center')
 *   defaultOpen  – start expanded (default: false)
 *   content      – React node rendered inside the collapsible panel (slot)
 *   className    – extra classes on the root wrapper
 */
const CollapsibleSection = ({
  label = '',
  defaultOpen = false,
  variant = 'brand_blue',
  alignment = 'center',
  className = '',
  content,
}) => {
  const [isOpen, setIsOpen] = useState(defaultOpen);
  const regionId = useId().replace(/:/g, '');

  return (
    <div className={cn('flex flex-col gap-4', className)}>
      {/* Trigger — reuses buttonVariants so it stays visually in sync with Button */}
      <div className={cn('flex w-full', alignmentClass[alignment])}>
        <button
          aria-controls={regionId}
          aria-expanded={isOpen}
          className={cn(buttonVariants({ variant }))}
          onClick={() => setIsOpen((prev) => !prev)}
          type="button"
        >
          {label}
          <ChevronIcon isOpen={isOpen} />
        </button>
      </div>

      {/* Collapsible panel — grid animation avoids fixed heights */}
      <div
        aria-hidden={!isOpen}
        aria-label={label}
        className={cn(
          'grid w-full transition-[grid-template-rows] duration-300 ease-in-out',
          isOpen ? 'grid-rows-[1fr]' : 'grid-rows-[0fr]',
        )}
        id={regionId}
        // inert keeps hidden content out of the tab/focus order and assistive trees,
        // matching the same pattern used in AccordionItem.
        inert={!isOpen}
        role="region"
      >
        <div className="min-h-0 overflow-hidden">{content}</div>
      </div>
    </div>
  );
};

export default CollapsibleSection;
