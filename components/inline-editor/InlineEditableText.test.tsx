/* @vitest-environment jsdom */
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { useState } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  InlineEditableText,
  InlineEditingProvider,
} from './InlineEditableText';

afterEach(cleanup);

describe('InlineEditableText', () => {
  it('switches clicked rendered text to rich editing and reports its Drupal field', () => {
    const onChange = vi.fn();
    const onSelect = vi.fn();
    render(
      <InlineEditingProvider enabled onChange={onChange} onSelect={onSelect}>
        <InlineEditableText
          uuid="component-1"
          field="text"
          html
          label="Body"
          value="<p>Original copy</p>"
        >
          <p>Original copy</p>
        </InlineEditableText>
      </InlineEditingProvider>,
    );

    fireEvent.click(screen.getByRole('button', { name: 'Edit Body' }));

    const editor = screen.getByRole('textbox', { name: 'Body' });
    expect(editor.innerHTML).toBe('<p>Original copy</p>');
    expect(screen.getByRole('toolbar', { name: 'Body formatting' })).toBeTruthy();
    expect(onSelect).toHaveBeenCalledWith('component-1');

    editor.innerHTML = '<p>Updated copy</p>';
    fireEvent.input(editor);

    expect(onChange).toHaveBeenLastCalledWith(
      'component-1',
      'text',
      '<p>Updated copy</p>',
    );
  });

  it('does not make fields editable when editing is disabled', () => {
    const onChange = vi.fn();
    render(
      <InlineEditingProvider enabled={false} onChange={onChange}>
        <InlineEditableText
          uuid="component-1"
          field="text"
          label="Title"
          value="Original title"
        >
          Original title
        </InlineEditableText>
      </InlineEditingProvider>,
    );

    expect(screen.queryByRole('button', { name: 'Edit Title' })).toBeNull();
    expect(screen.queryByRole('textbox', { name: 'Title' })).toBeNull();
    expect(onChange).not.toHaveBeenCalled();
  });

  it('keeps an emptied field mounted and editable', () => {
    function InlineEditorHarness() {
      const [value, setValue] = useState('<p>Original copy</p>');
      return (
        <InlineEditingProvider
          enabled
          onChange={(_uuid, _field, nextValue) => setValue(nextValue)}
        >
          <InlineEditableText
            uuid="component-1"
            field="text"
            html
            label="Body"
            value={value}
          >
            {value ? <p>Original copy</p> : null}
          </InlineEditableText>
          <InlineEditableText
            uuid="component-2"
            field="heading"
            label="Other field"
            value="Other"
          >
            Other
          </InlineEditableText>
        </InlineEditingProvider>
      );
    }

    render(<InlineEditorHarness />);
    fireEvent.click(screen.getByRole('button', { name: 'Edit Body' }));

    const editor = screen.getByRole('textbox', { name: 'Body' });
    editor.innerHTML = '';
    fireEvent.input(editor);

    fireEvent.click(screen.getByRole('button', { name: 'Edit Other field' }));
    fireEvent.click(screen.getByRole('button', { name: 'Edit Body' }));

    expect(screen.getByRole('textbox', { name: 'Body' })).toBeTruthy();
  });
});
