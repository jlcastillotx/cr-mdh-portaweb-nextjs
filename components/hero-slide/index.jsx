import { cn } from 'drupal-canvas';

const columnPosition = {
  left: 'justify-start',
  center: 'justify-center',
  right: 'justify-end',
};

const columnText = {
  left: 'items-start text-left',
  center: 'items-center text-center',
  right: 'items-start text-left',
};

const contentWidths = {
  small: 'max-w-xs',
  medium: 'max-w-xl',
  large: 'max-w-3xl',
  xlarge: 'max-w-5xl',
};

const verticalAlign = {
  top: 'items-start pb-24 md:pb-28',
  center: 'items-center',
  bottom: 'items-end',
};

// Pushes the column away from the edge it is aligned to (desktop only).
const offsetLeft = {
  none: '',
  small: 'md:ml-8',
  medium: 'md:ml-16',
  large: 'md:ml-24',
  xlarge: 'md:ml-32',
};

const offsetRight = {
  none: '',
  small: 'md:mr-8',
  medium: 'md:mr-16',
  large: 'md:mr-24',
  xlarge: 'md:mr-32',
};

const scales = {
  75: 0.75,
  90: 0.9,
  100: 1,
  110: 1.1,
  125: 1.25,
};

const HeroSlide = ({
  image,
  contentAlignment = 'left',
  contentWidth = 'medium',
  contentVerticalPosition = 'center',
  contentHorizontalOffset = 'none',
  contentScale = '100',
  content,
}) => {
  const position = columnPosition[contentAlignment] ?? columnPosition.left;
  const text = columnText[contentAlignment] ?? columnText.left;
  const width = contentWidths[contentWidth] ?? contentWidths.medium;
  const vertical = verticalAlign[contentVerticalPosition] ?? verticalAlign.center;
  const offsets = contentAlignment === 'right' ? offsetRight : offsetLeft;
  const offset = contentAlignment === 'center' ? '' : (offsets[contentHorizontalOffset] ?? '');
  const scale = scales[contentScale] ?? 1;

  return (
    <div className="relative min-h-[420px] w-full overflow-hidden md:min-h-[520px]">
      {image?.src ? (
        // Decorative background: the content column carries the meaning.
        <img
          src={image.src}
          alt={image.alt ?? ''}
          className="absolute inset-0 h-full w-full object-cover object-right"
        />
      ) : null}
      <div
        className={cn(
          'relative mx-auto flex h-full min-h-[inherit] w-full max-w-[1360px] px-6 py-12 md:px-16',
          position,
          vertical,
        )}
      >
        {/* min-h keeps the slot droppable in the editor while empty. */}
        <div
          className={cn(
            'flex min-h-16 w-full flex-col gap-4',
            width,
            text,
            offset,
          )}
          style={scale === 1 ? undefined : { zoom: scale }}
        >
          {content}
        </div>
      </div>
    </div>
  );
};

export default HeroSlide;
