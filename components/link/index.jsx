import { cn } from 'drupal-canvas';
import { InlineEditableText } from '@/components/inline-editor/InlineEditableText';

const Link = ({
  className,
  editorCanvasUuid,
  link = '#',
  openInNewTab = false,
  text = '',
}) => {
  return (
    <a
      className={cn(
        'my-3 block w-fit text-sm font-semibold text-brand-blue transition-colors hover:text-brand-navy hover:underline hover:underline-offset-2 focus-visible:rounded-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-500',
        className,
      )}
      href={link}
      {...(openInNewTab && { target: '_blank', rel: 'noopener noreferrer' })}
    >
      <InlineEditableText
        uuid={editorCanvasUuid}
        field="text"
        label="Link text"
        value={text}
      >
        {text}
      </InlineEditableText>
    </a>
  );
};

export default Link;
