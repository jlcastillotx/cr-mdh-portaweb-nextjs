'use client';

import manifest from '@/.canvas/components.manifest.json';
import { componentElementFromName } from '@drupal-canvas/headless';
import type { Page } from '@drupal-canvas/headless-next';
import CanvasComponentTree from '@drupal-canvas/headless-next/CanvasComponentTree';
import { useDraggable } from '@dnd-kit/core';
import { useState } from 'react';
import { getExampleProps, type ManifestComponent } from './component-defaults';

function PaletteItem({
  component,
  onPreview,
}: {
  component: ManifestComponent;
  onPreview: () => void;
}) {
  const { attributes, listeners, setNodeRef, isDragging } =
    useDraggable({
      id: `palette:${component.machineName}`,
      data: {
        type: 'palette-component',
        machineName: component.machineName,
        componentName: component.name,
      },
    });

  return (
    <li
      ref={setNodeRef}
      style={{ opacity: isDragging ? 0.4 : 1 }}
      className="flex items-center justify-between p-4 hover:bg-gray-200"
    >
      <button
        type="button"
        className="cursor-grab px-2 py-1 active:cursor-grabbing"
        aria-label={`Drag ${component.name} to the canvas`}
        {...attributes}
        {...listeners}
      >
        ⠿
      </button>
      <span className="flex-1">{component.name}</span>
      <button
        type="button"
        aria-label={`Preview ${component.name}`}
        className="p-2 hover:bg-gray-300"
        onClick={onPreview}
      >
        ...
      </button>
    </li>
  );
}

const EditorSidebar = ({ page }: { page: Page }) => {
  const [previewComponent, setPreviewComponent] =
    useState<ManifestComponent | null>(null);

  return (
    <div className="flex flex-col h-full p-6">
      <h2 className="font-semibold">Components</h2>
      <ul>
        {manifest.components.map((component) => (
          <PaletteItem
            key={component.machineName}
            component={component}
            onPreview={() => setPreviewComponent(component)}
          />
        ))}
      </ul>
      {previewComponent && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-6"
          role="dialog"
          aria-modal="true"
          aria-labelledby="component-preview-title"
        >
          <div className="max-h-[85vh] w-full max-w-4xl overflow-auto rounded bg-white p-6">
            <div className="mb-4 flex items-center justify-between">
              <h2 id="component-preview-title" className="font-semibold">
                {previewComponent.name} preview
              </h2>
              <button
                type="button"
                aria-label="Close preview"
                className="p-2 hover:bg-gray-200"
                onClick={() => setPreviewComponent(null)}
              >
                Close
              </button>
            </div>
            <CanvasComponentTree
              tree={{
                element: componentElementFromName(previewComponent.machineName),
                props: getExampleProps(previewComponent),
              }}
              context={page.context}
            />
          </div>
        </div>
      )}
    </div>
  );
};

export default EditorSidebar;