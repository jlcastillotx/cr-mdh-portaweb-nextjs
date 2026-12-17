'use client';

import {
  createContext,
  useContext,
  useLayoutEffect,
  useRef,
  useState,
  type FormEvent,
  type KeyboardEvent,
  type MouseEvent,
  type ReactNode,
} from 'react';

interface InlineEditingContextValue {
  activeField: string | null;
  enabled: boolean;
  onChange: (uuid: string, field: string, value: string) => void;
  onSelect?: (uuid: string) => void;
  setActiveField: (field: string | null) => void;
}

const InlineEditingContext = createContext<InlineEditingContextValue | null>(
  null,
);

export function InlineEditingProvider({
  children,
  enabled,
  onChange,
  onSelect,
}: {
  children: ReactNode;
  enabled: boolean;
  onChange: (uuid: string, field: string, value: string) => void;
  onSelect?: (uuid: string) => void;
}) {
  const [activeField, setActiveField] = useState<string | null>(null);

  return (
    <InlineEditingContext.Provider
      value={{
        activeField,
        enabled,
        onChange,
        onSelect,
        setActiveField,
      }}
    >
      {children}
    </InlineEditingContext.Provider>
  );
}

export function InlineEditableText({
  children,
  field,
  html = false,
  label,
  className = '',
  uuid,
  value,
}: {
  children: ReactNode;
  field: string;
  html?: boolean;
  label: string;
  className?: string;
  uuid?: string;
  value: string;
}) {
  const editor = useContext(InlineEditingContext);
  const editorRef = useRef<HTMLElement>(null);
  const wasActive = useRef(false);
  const key = uuid ? `${uuid}:${field}` : null;
  const active = Boolean(
    editor?.enabled && key && editor.activeField === key,
  );

  useLayoutEffect(() => {
    const element = editorRef.current;
    if (!element) {
      wasActive.current = false;
      return;
    }

    if (active && !wasActive.current) {
      if (html) element.innerHTML = value;
      else element.textContent = value;
      element.focus();
      const selection = window.getSelection();
      const range = document.createRange();
      range.selectNodeContents(element);
      range.collapse(false);
      selection?.removeAllRanges();
      selection?.addRange(range);
    } else if (!active) {
      if (html && element.innerHTML !== value) element.innerHTML = value;
      if (!html && element.textContent !== value) element.textContent = value;
    }

    wasActive.current = active;
  }, [active, html, value]);

  if (!editor?.enabled || !uuid || !key) return children;

  const activate = (event: MouseEvent<HTMLElement> | KeyboardEvent<HTMLElement>) => {
    event.preventDefault();
    event.stopPropagation();
    editor.onSelect?.(uuid);
    editor.setActiveField(key);
  };

  const onInput = (event: FormEvent<HTMLElement>) => {
    editor.onChange(
      uuid,
      field,
      html
        ? event.currentTarget.innerHTML
        : event.currentTarget.textContent ?? '',
    );
  };

  if (!active) {
    const Tag = html ? 'div' : 'span';
    return (
      <Tag
        aria-label={`Edit ${label}`}
        className={`${className} inline-block min-w-8 min-h-6 cursor-text hover:outline hover:outline-2 hover:outline-blue-400`}
        onClick={activate}
        onKeyDown={(event) => {
          if (event.key === 'Enter' || event.key === ' ') activate(event);
        }}
        role="button"
        tabIndex={0}
        title={`Click to edit ${label}`}
      >
        {children}
      </Tag>
    );
  }

  const ContainerTag = html ? 'div' : 'span';
  const EditorTag = html ? 'div' : 'span';
  const toolbarItems = [
    { command: 'bold', title: 'Bold', icon: <strong>B</strong> },
    { command: 'italic', title: 'Italic', icon: <em>I</em> },
    { command: 'underline', title: 'Underline', icon: <u>U</u> },
    { command: 'insertUnorderedList', title: 'Bulleted list', icon: '•' },
    { command: 'insertOrderedList', title: 'Numbered list', icon: '1.' },
  ];

  return (
    <ContainerTag
      className={`${className} relative inline-block max-w-full align-baseline`}
    >
      <EditorTag
        ref={(element) => {
          editorRef.current = element;
        }}
        aria-label={label}
        aria-multiline={html}
        className={`min-w-8 cursor-text outline outline-2 outline-blue-500 focus:outline-blue-700 ${
          html ? 'min-h-12 p-2' : ''
        }`}
        contentEditable
        onClick={(event) => event.stopPropagation()}
        onInput={onInput}
        onKeyDown={(event) => event.stopPropagation()}
        role="textbox"
        suppressContentEditableWarning
      />
      {html && (
        <div
          aria-label={`${label} formatting`}
          className="absolute -top-10 left-0 z-30 flex gap-1 rounded border bg-white p-1 text-sm shadow"
          onMouseDown={(event) => event.preventDefault()}
          role="toolbar"
        >
          {toolbarItems.map(({ command, title, icon }) => (
            <button
              key={command}
              aria-label={title}
              className="min-w-8 rounded px-2 py-1 hover:bg-gray-100"
              onClick={() => {
                editorRef.current?.focus();
                document.execCommand(command);
                if (editorRef.current) {
                  editor.onChange(
                    uuid,
                    field,
                    editorRef.current.innerHTML,
                  );
                }
              }}
              onMouseDown={(event) => event.preventDefault()}
              type="button"
            >
              {icon}
            </button>
          ))}
        </div>
      )}
    </ContainerTag>
  );
}
