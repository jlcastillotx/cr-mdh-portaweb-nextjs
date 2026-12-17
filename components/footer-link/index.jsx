import { InlineEditableText } from '@/components/inline-editor/InlineEditableText';

const FooterLink = ({ label, link, editorCanvasUuid }) => {
  return (
    <a
      href={link}
      className="text-sm text-white transition hover:underline hover:underline-offset-2 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
    >
      <InlineEditableText
        uuid={editorCanvasUuid}
        field="label"
        label="Footer link label"
        value={label ?? ''}
      >
        {label}
      </InlineEditableText>
    </a>
  );
};

export default FooterLink;
