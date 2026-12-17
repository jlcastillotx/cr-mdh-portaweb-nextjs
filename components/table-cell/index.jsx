'use client';

import { useEffect, useRef, useState } from 'react';
import { cva } from 'class-variance-authority';
import { cn } from 'drupal-canvas';
import { InlineEditableText } from '@/components/inline-editor/InlineEditableText';

const cellVariants = cva(
  'flex min-w-0 flex-col gap-2 px-6 py-4 text-sm break-words group-data-[variant=header]/row:py-3 group-data-[variant=header]/row:font-semibold group-data-[variant=accent]/row:font-semibold',
  {
    variants: {
      alignment: {
        left: 'items-start text-left',
        center: 'items-center text-center',
        right: 'items-end text-right',
      },
    },
    defaultVariants: { alignment: 'center' },
  },
);

const TableCell = ({
  text = '',
  alignment = 'center',
  className,
  content,
  editorCanvasUuid,
}) => {
  const ref = useRef(null);
  const [role, setRole] = useState('cell');

  // El rol ARIA depende de la fila: columnheader en la fila de encabezado.
  useEffect(() => {
    const row = ref.current?.closest('[role="row"]');
    if (row?.getAttribute('data-variant') === 'header') setRole('columnheader');
  }, []);

  return (
    <div
      className={cn(
        cellVariants({ alignment }),
        // En filas "accent" solo la primera celda va en azul.
        'group-data-[variant=accent]/row:first:text-brand-blue',
        className,
      )}
      ref={ref}
      role={role}
    >
      {(text || editorCanvasUuid) && (
        <InlineEditableText
          uuid={editorCanvasUuid}
          field="text"
          label="Cell text"
          value={text}
        >
          {text}
        </InlineEditableText>
      )}
      {content}
    </div>
  );
};

export default TableCell;
