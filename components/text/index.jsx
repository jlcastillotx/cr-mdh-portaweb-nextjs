import { cva } from 'class-variance-authority';
import { cn, FormattedText } from 'drupal-canvas';
import { InlineEditableText } from '@/components/inline-editor/InlineEditableText';

const textVariants = cva('formatted-text my-8', {
  variants: {
    textColor: {
      dark: 'text-primary-dark',
      light: 'text-primary-light',
      black: 'text-brand-black',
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
    textSize: {
      extra_small: 'text-xs',
      small: 'text-sm',
      normal: 'text-base/6',
      large: 'text-lg/8',
      extra_large: 'text-xl/8',
    },
    textShadow: {
      light: 'text-shadow-sm',
      medium: 'text-shadow-md',
      heavy: 'text-shadow-lg',
    },
  },
});

const Text = ({
  text,
  textSize,
  textColor,
  textShadow,
  className,
  editorCanvasUuid,
}) => {
  return (
    <div
      className={cn(
        textVariants({ textColor, textSize, textShadow }),
        className,
      )}
    >
      <InlineEditableText
        uuid={editorCanvasUuid}
        field="text"
        html
        label="Text"
        value={text ?? ''}
      >
        <FormattedText>{text}</FormattedText>
      </InlineEditableText>
    </div>
  );
};

export default Text;
