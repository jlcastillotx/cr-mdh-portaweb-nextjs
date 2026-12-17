import { cva } from 'class-variance-authority';
import { cn } from 'drupal-canvas';

const containerVariants = cva('mx-auto w-full px-6', {
  variants: {
    width: {
      narrow: 'max-w-3xl',
      normal: 'max-w-5xl',
      wide: 'max-w-[1270px]',
      full: 'max-w-none',
    },
    verticalPadding: {
      none: 'py-0',
      small: 'py-4',
      medium: 'py-8',
      large: 'py-16',
    },
  },
  defaultVariants: {
    width: 'wide',
    verticalPadding: 'none',
  },
});

const Container = ({ width, verticalPadding, content, className }) => {
  return (
    <div
      className={cn(containerVariants({ width, verticalPadding }), className)}
    >
      {content}
    </div>
  );
};

export default Container;
