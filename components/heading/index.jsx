import { cva } from 'class-variance-authority';
import { cn } from 'drupal-canvas';
import { InlineEditableText } from '@/components/inline-editor/InlineEditableText';

const containerVariants = cva('dark flex w-full flex-col', {
  variants: {
    layout: {
      left_aligned: 'items-start text-left',
      center_aligned: 'items-center text-center',
      right_aligned: 'items-end text-right',
    },
  },
});

const preHeadingVariants = cva('mb-4 text-lg font-bold', {
  variants: {
    textColor: {
      dark: 'text-primary-dark',
      light: 'text-primary-light',
      black:  'text-brand-black',
      navy: 'text-brand-navy',
      blue: 'text-brand-blue',
      blueSoft: 'text-brand-blue-soft',
      white: 'text-brand-white',
      gold: 'text-brand-gold',
      goldSoft: 'text-brand-gold-soft',
      gray: 'text-brand-gray',
      orange: 'text-brand-orange',
      orangeSoft: 'text-brand-orange-soft',
    },
    headingSize: {
      extra_large: 'text-lg',
      large: 'text-base',
      medium: 'text-sm',
      small: 'text-xs',
    },
    textShadow: {
      light: 'text-shadow-sm',
      medium: 'text-shadow-md',
      heavy: 'text-shadow-lg',
    },
  },
});

const headingVariants = cva('leading-[normal] font-bold text-balance', {
  variants: {
    textColor: {
      dark: 'text-primary-dark',
      light: 'text-primary-light',
      black:  'text-brand-black',
      navy: 'text-brand-navy',
      blue: 'text-brand-blue',
      blueSoft: 'text-brand-blue-soft',
      white: 'text-brand-white',
      gold: 'text-brand-gold',
      goldSoft: 'text-brand-gold-soft',
      gray: 'text-brand-gray',
      orange: 'text-brand-orange',
      orangeSoft: 'text-brand-orange-soft',
    },
    headingSize: {
      extra_large: 'text-6xl',
      large: 'text-4xl',
      medium: 'text-2xl',
      small: 'text-lg',
    },
    textShadow: {
      light: 'text-shadow-sm',
      medium: 'text-shadow-md',
      heavy: 'text-shadow-lg',
    },
  },
});

const Heading = ({
  className,
  heading,
  headingElement = 'h2',
  headingSize = 'extra_large',
  layout = 'left_aligned',
  preHeading,
  textColor = 'dark',
  textShadow,
  editorCanvasUuid,
}) => {
  const Heading = headingElement;
  return preHeading || heading || editorCanvasUuid ? (
    <div className={cn(containerVariants({ layout }), className)}>
      {(preHeading || editorCanvasUuid) && (
        <div
          className={preHeadingVariants({ textColor, headingSize, textShadow })}
        >
          <InlineEditableText
            uuid={editorCanvasUuid}
            field="preHeading"
            label="Pre Heading"
            value={preHeading ?? ''}
          >
            {preHeading}
          </InlineEditableText>
        </div>
      )}
      {(heading || editorCanvasUuid) && (
        <Heading
          className={headingVariants({ textColor, headingSize, textShadow })}
        >
          <InlineEditableText
            uuid={editorCanvasUuid}
            field="heading"
            label="Heading"
            value={heading ?? ''}
          >
            {heading}
          </InlineEditableText>
        </Heading>
      )}
    </div>
  ) : null;
};

export default Heading;
