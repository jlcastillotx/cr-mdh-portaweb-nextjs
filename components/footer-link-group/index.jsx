import { cn } from 'drupal-canvas';
import { InlineEditableText } from '@/components/inline-editor/InlineEditableText';

const FooterLinkGroup = ({ title, linkColumns = 1, items, editorCanvasUuid }) => {
  return (
    <div className="flex min-w-32 flex-col gap-4">
      <p className="m-0 text-base font-semibold text-white">
        <InlineEditableText
          uuid={editorCanvasUuid}
          field="title"
          label="Footer group title"
          value={title ?? ''}
        >
          {title}
        </InlineEditableText>
      </p>

      <div
        className={cn(
          'grid min-h-8 gap-x-16 gap-y-3 text-sm *:my-0!',
          Number(linkColumns) === 2 && 'grid-cols-2',
        )}
      >
        {items}
      </div>
    </div>
  );
};

export default FooterLinkGroup;
