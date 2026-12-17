'use client';

import { useLayoutEffect, useRef } from 'react';

interface RichTextEditorProps {
  label: string;
  value: string;
  disabled?: boolean;
  onChange: (value: string) => void;
}

export default function RichTextEditor({
  label,
  value,
  disabled = false,
  onChange,
}: RichTextEditorProps) {
  const editorRef = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    const editor = editorRef.current;
    if (editor && document.activeElement !== editor && editor.innerHTML !== value) {
      editor.innerHTML = value;
    }
  }, [value]);

  function apply(command: string) {
    if (disabled || !editorRef.current) return;
    editorRef.current.focus();
    document.execCommand(command);
    onChange(editorRef.current.innerHTML);
  }

  return (
    <div className="overflow-hidden rounded border">
      <div className="flex gap-1 border-b bg-gray-50 p-1" role="toolbar" aria-label={`${label} formatting`}>
        {[
          ['bold', 'Bold'],
          ['italic', 'Italic'],
          ['underline', 'Underline'],
          ['insertUnorderedList', 'Bulleted list'],
          ['insertOrderedList', 'Numbered list'],
        ].map(([command, title]) => (
          <button
            key={command}
            type="button"
            aria-label={title}
            title={title}
            className="min-w-8 rounded px-2 py-1 text-sm hover:bg-gray-200 disabled:opacity-50"
            disabled={disabled}
            onMouseDown={(event) => event.preventDefault()}
            onClick={() => apply(command)}
          >
            {command === 'bold' ? <strong>B</strong> :
              command === 'italic' ? <em>I</em> :
                command === 'underline' ? <u>U</u> :
                  command === 'insertUnorderedList' ? '• List' : '1. List'}
          </button>
        ))}
      </div>
      <div
        ref={editorRef}
        aria-label={label}
        aria-multiline="true"
        aria-disabled={disabled}
        className="min-h-28 p-3 outline-none focus:ring-2 focus:ring-blue-500"
        contentEditable={!disabled}
        role="textbox"
        suppressContentEditableWarning
        onInput={(event) => onChange(event.currentTarget.innerHTML)}
      />
    </div>
  );
}
