import { cva } from 'class-variance-authority';
import { cn } from 'drupal-canvas';

// Columns collapse on small screens: 2 columns from `md`, 3 and 4 step up
// through 2 columns at `md` and reach their full count at `lg`.
const columnsVariants = cva('grid w-full grid-cols-1', {
  variants: {
    columns: {
      1: '',
      2: 'md:grid-cols-2',
      3: 'md:grid-cols-2 lg:grid-cols-3',
      4: 'md:grid-cols-2 lg:grid-cols-4',
    },
    gap: {
      none: 'gap-0',
      small: 'gap-2',
      medium: 'gap-8',
      large: 'gap-10',
      extra_large: 'gap-18',
    },
    verticalAlignment: {
      stretch: 'items-stretch',
      start: 'items-start',
      center: 'items-center',
      end: 'items-end',
    },
  },
  defaultVariants: {
    columns: 3,
    gap: 'medium',
    verticalAlignment: 'stretch',
  },
});

const Columns = ({ columns, gap, verticalAlignment, content, className }) => {
  return (
    <div
      className={cn(
        columnsVariants({ columns, gap, verticalAlignment }),
        className,
      )}
    >
      {content}
    </div>
  );
};

export default Columns;
