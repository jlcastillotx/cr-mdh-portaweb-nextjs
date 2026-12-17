'use client';

import {
  componentElementFromName,
  type CanvasComponentTreeElement,
  type JsonValue,
} from '@drupal-canvas/headless';
import manifest from '@/.canvas/components.manifest.json';
import RichTextEditor from './RichTextEditor';

const EditorFormOptions = ({
  component,
  onPropChange,
  disabled = false,
  textOnly = false,
}: {
  component: CanvasComponentTreeElement | null;
  onPropChange: (name: string, value: JsonValue) => void;
  disabled?: boolean;
  textOnly?: boolean;
}) => {
  const definition = manifest.components.find(
    (item) =>
      component &&
      componentElementFromName(item.machineName) === component.element,
  );

  if (!component || !definition) return null;

  const props = Object.entries(definition.props).filter(
    ([, schema]) =>
      !textOnly || (schema.type === 'string' && !schema.enum),
  );
  if (textOnly && props.length === 0) return null;

  return (
    <div className="flex flex-col gap-4 border-b p-4">
      <h2 className="font-semibold">{definition.name} text</h2>
      {props.map(([name, schema]) => {
        const currentValue = component.props?.[name];
        const value =
          currentValue !== undefined
            ? currentValue ?? ''
            : schema.examples?.[0] ?? '';

        return (
          <label key={name} className="flex flex-col gap-1 text-sm">
            <span>{schema.title ?? name}</span>
            {schema.contentMediaType === 'text/html' ? (
              <RichTextEditor
                label={schema.title ?? name}
                value={String(value)}
                disabled={disabled}
                onChange={(nextValue) => onPropChange(name, nextValue)}
              />
            ) : schema.enum ? (
              <select
                className="rounded border p-2"
                value={String(value)}
                disabled={disabled}
                onChange={(event) => onPropChange(name, event.target.value)}
              >
                {schema.enum.map((option: string) => (
                  <option key={option} value={option}>
                    {schema['meta:enum']?.[option] ?? option}
                  </option>
                ))}
              </select>
            ) : typeof value === 'boolean' || schema.type === 'boolean' ? (
              <input
                type="checkbox"
                checked={Boolean(value)}
                disabled={disabled}
                onChange={(event) => onPropChange(name, event.target.checked)}
              />
            ) : typeof value === 'object' && value !== null ? (
              <textarea
                className="rounded border p-2 font-mono"
                rows={4}
                value={JSON.stringify(value, null, 2)}
                readOnly
                aria-label={`${schema.title ?? name} value`}
              />
            ) : (
              <input
                className="rounded border p-2"
                type={schema.type === 'number' || schema.type === 'integer' ? 'number' : 'text'}
                value={String(value)}
                disabled={disabled}
                onChange={(event) =>
                  onPropChange(
                    name,
                    schema.type === 'number' || schema.type === 'integer'
                      ? Number(event.target.value)
                      : event.target.value,
                  )
                }
              />
            )}
          </label>
        );
      })}
    </div>
  );
};

export default EditorFormOptions;
