import { cva } from 'class-variance-authority';
import { FormattedText } from 'drupal-canvas';
import { InlineEditableText } from '@/components/inline-editor/InlineEditableText';

const blockquoteVariants = cva('my-8 flex w-full flex-col leading-[normal]', {
  variants: {
    textColor: {
      dark: '',
      light: 'text-white',
    },
  },
});

const nameVariants = cva(
  'flex items-end self-stretch pt-5 leading-6 font-bold whitespace-pre-wrap',
  {
    variants: {
      textColor: {
        dark: '',
        light: 'text-white',
      },
    },
  },
);

const titleVariants = cva('text-sm leading-5 whitespace-pre-wrap', {
  variants: {
    textColor: {
      dark: 'text-gray-500',
      light: 'text-gray-200',
    },
  },
});

const Blockquote = ({ text, textColor, name, title, editorCanvasUuid }) => {
  return (
    <div className={blockquoteVariants({ textColor })}>
      <div className="flex flex-grow justify-center gap-6">
        <div className="w-1 bg-gray-200" />
        <div className="flex-grow font-medium">
          <div className="flex items-start self-stretch text-xl leading-8">
            <InlineEditableText
              uuid={editorCanvasUuid}
              field="text"
              html
              label="Text"
              value={text}
            >
              <FormattedText>{text}</FormattedText>
            </InlineEditableText>
          </div>
          {(name || editorCanvasUuid) && (
            <div className={nameVariants({ textColor })}>
              <InlineEditableText
                uuid={editorCanvasUuid}
                field="name"
                label="Name"
                value={name ?? ''}
              >
                {name}
              </InlineEditableText>
            </div>
          )}
          {(title || editorCanvasUuid) && (
            <div className={titleVariants({ textColor })}>
              <InlineEditableText
                uuid={editorCanvasUuid}
                field="title"
                label="Title"
                value={title ?? ''}
              >
                {title}
              </InlineEditableText>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default Blockquote;
