import { describe, expect, it } from 'vitest';
import {
  collapseDrupalComponentInputs,
  getStaticInputText,
  isDrupalCanvasComponent,
  updateDrupalComponentInput,
} from './component-inputs';

describe('Drupal Canvas component inputs', () => {
  it('updates static rich-text values while preserving the Drupal text format', () => {
    const components = [
      {
        uuid: 'component-1',
        inputs: {
          text: {
            sourceType: 'static:field_item:string',
            value: { value: '<p>Before</p>', format: 'basic_html' },
          },
        },
      },
    ];

    expect(
      updateDrupalComponentInput(
        components,
        'component-1',
        'text',
        '<p><strong>After</strong></p>',
      ),
    ).toEqual([
      {
        uuid: 'component-1',
        inputs: {
          text: { value: '<p><strong>After</strong></p>', format: 'basic_html' },
        },
      },
    ]);
  });

  it('collapses every static source before saving and preserves dynamic sources', () => {
    const components = [
      {
        uuid: 'component-1',
        inputs: {
          edited: {
            sourceType: 'static:field_item:string',
            value: { value: '<p>Edited</p>', format: 'basic_html' },
          },
          untouched: {
            sourceType: 'static:field_item:string',
            value: 'Unchanged',
          },
          dynamic: { sourceType: 'entity-field', expression: 'title' },
        },
      },
    ];

    expect(collapseDrupalComponentInputs(components)).toEqual([
      {
        uuid: 'component-1',
        inputs: {
          edited: { value: '<p>Edited</p>', format: 'basic_html' },
          untouched: 'Unchanged',
          dynamic: { sourceType: 'entity-field', expression: 'title' },
        },
      },
    ]);
  });

  it('refuses missing or non-static inputs instead of silently losing edits', () => {
    const components = [
      {
        uuid: 'component-1',
        inputs: {
          text: {
            sourceType: 'entity-field',
            expression: 'title',
          },
        },
      },
    ];

    expect(
      updateDrupalComponentInput(components, 'component-1', 'text', 'Edited'),
    ).toBeNull();
    expect(
      updateDrupalComponentInput(components, 'component-1', 'missing', 'Edited'),
    ).toBeNull();
  });

  it('validates component rows returned by Drupal', () => {
    expect(
      isDrupalCanvasComponent({ uuid: 'component-1', inputs: { title: 'Title' } }),
    ).toBe(true);
    expect(isDrupalCanvasComponent({ uuid: 1, inputs: {} })).toBe(false);
    expect(isDrupalCanvasComponent({ uuid: 'component-1', inputs: [] })).toBe(false);
  });

  it('reads static text without treating dynamic references as editable values', () => {
    expect(
      getStaticInputText({
        sourceType: 'static:field_item:string',
        value: { value: '<p>Draft</p>', format: 'basic_html' },
      }),
    ).toBe('<p>Draft</p>');
    expect(
      getStaticInputText({
        sourceType: 'entity-field',
        expression: 'title',
      }),
    ).toBeUndefined();
  });
});
