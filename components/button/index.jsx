import { cva } from 'class-variance-authority';
import { cn } from 'drupal-canvas';
import { InlineEditableText } from '@/components/inline-editor/InlineEditableText';

const baseStyles = {
  disable: 'disabled:pointer-events-none disabled:opacity-50',
  focus:
    'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:no-underline focus-visible:outline-primary-500 focus-visible:rounded-lg focus-visible:border-transparent',
  svg: '[&_svg]:pointer-events-none [&_svg]:size-4 [&_svg]:shrink-0',
};

export const buttonVariants = cva(
  cn(
    'inline-flex cursor-pointer items-center justify-center gap-2 rounded-lg px-4 py-3 text-sm font-medium whitespace-nowrap transition-colors',
    baseStyles.disable,
    baseStyles.focus,
    baseStyles.svg,
  ),
  {
    variants: {
      variant: {
        solid:
          'border border-transparent bg-primary-600 text-white hover:bg-primary-700 focus:bg-primary-700 active:bg-primary-800',
        outline_dark:
          'border border-primary-600 text-primary-600 hover:border-primary-800 hover:bg-primary-100 hover:text-primary-800 focus:border-primary-800 focus:bg-primary-100 focus:text-primary-800 active:border-primary-900 active:bg-primary-200 active:text-primary-900',
        outline_light:
          'border border-white text-white hover:border-gray-300 hover:bg-gray-800 focus:border-gray-300 focus:bg-gray-800 active:border-gray-400 active:bg-gray-700',
        ghost:
          'border border-transparent text-primary-600 hover:bg-primary-100 hover:text-primary-800 focus:bg-primary-100 focus:text-primary-800 active:bg-primary-200 active:text-primary-900',
        ghost_neutral:
          'border border-transparent text-gray-600 hover:bg-gray-200 hover:text-gray-800 focus:bg-gray-200 focus:text-gray-800 active:bg-gray-300 active:text-gray-900',
        ghost_light:
          'border border-transparent text-white hover:border-gray-300 hover:bg-gray-800 focus:border-gray-300 focus:bg-gray-800 active:border-gray-400 active:bg-gray-700',
        link: 'p-0 text-primary-600 hover:text-primary-800 hover:underline hover:underline-offset-2 focus:text-primary-800 active:text-primary-900',
        link_underline:
          'p-0 text-gray-900 underline underline-offset-3 hover:text-primary-600 focus:text-primary-600 active:text-primary-800',
        link_dark:
          'p-0 text-gray-900 hover:text-primary-600 hover:underline hover:underline-offset-3 focus:text-primary-600 active:text-primary-800',
        link_light:
          'p-0 text-white hover:text-primary-200 hover:underline hover:underline-offset-3 focus:text-primary-200 active:text-primary-300',
        brand_blue:
          'rounded-full border border-transparent bg-brand-blue px-6 text-white hover:bg-brand-navy focus:bg-brand-navy active:bg-brand-black',
        brand_navy:
          'rounded-full border border-transparent bg-brand-navy px-6 text-white hover:bg-brand-blue focus:bg-brand-blue active:bg-brand-black',
        brand_soft:
          'rounded-full border border-transparent bg-brand-blue-soft px-6 text-brand-navy hover:bg-brand-blue hover:text-white focus:bg-brand-blue focus:text-white',
        brand_gradient:
          'rounded-full border border-transparent bg-linear-to-r from-brand-orange to-brand-orange-soft px-6 text-white hover:brightness-95 focus:brightness-95 active:brightness-90',
        brand_gold:
          'rounded-full border border-transparent bg-linear-to-r from-brand-gold to-brand-gold-soft px-6 text-brand-navy hover:brightness-95 focus:brightness-95',
        brand_cta:
          'rounded-lg border border-transparent bg-brand-orange px-6 text-center font-bold whitespace-normal text-white uppercase hover:brightness-95 focus:brightness-95 active:brightness-90',
        nav_link_dark:
          'rounded-none border-s-0 border-transparent hover:border-primary-600 hover:text-primary-600 focus:border-primary-600 focus:text-primary-600 active:border-primary-800 active:text-primary-800 md:px-1 md:py-3',
      },
    },
    defaultVariants: {
      variant: 'solid',
    },
  },
);

const Button = ({
  text = '',
  children = '',
  className = '',
  link = '#',
  variant,
  alignment = 'left',
  editorCanvasUuid,
  ...props
}) => {
  const button = (
    <a
      className={cn(buttonVariants({ variant }), className)}
      href={link}
      {...props}
    >
      <InlineEditableText
        uuid={editorCanvasUuid}
        field="text"
        label="Button text"
        value={text}
      >
        {text}
      </InlineEditableText>
      {children}
    </a>
  );

  // Sin wrapper en 'left' para no alterar el layout de usos existentes (p. ej. dentro de card).
  if (alignment === 'left') return button;
  return (
    <div
      className={cn(
        'flex w-full',
        alignment === 'center' ? 'justify-center' : 'justify-end',
      )}
    >
      {button}
    </div>
  );
};

export default Button;
