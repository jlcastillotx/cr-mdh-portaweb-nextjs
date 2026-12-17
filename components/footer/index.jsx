import { InlineEditableText } from '@/components/inline-editor/InlineEditableText';

const Footer = ({ text, columns, legalLinks, editorCanvasUuid }) => {
  return (
    <footer className="rounded-t-[50%_3rem] bg-brand-navy text-white">
      <div className="mx-auto max-w-screen-xl px-6 pt-20 pb-8 lg:px-24">
        <div className="flex min-h-24 flex-col gap-10 sm:flex-row sm:flex-wrap lg:flex-nowrap lg:justify-between">
          {columns}
        </div>

        <div className="mt-10 flex flex-col gap-4 border-t border-white/20 pt-4 text-xs sm:flex-row sm:items-center sm:justify-between">
          <p className="m-0">
            <InlineEditableText
              uuid={editorCanvasUuid}
              field="text"
              label="Footer text"
              value={text ?? ''}
            >
              {text}
            </InlineEditableText>
          </p>

          <div className="flex min-h-4 min-w-32 flex-wrap gap-6 *:text-xs!">
            {legalLinks}
          </div>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
