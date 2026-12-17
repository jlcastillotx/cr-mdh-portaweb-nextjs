import { describe, expect, it } from 'vitest';
import {
  createComponentNode,
  getDropInsertionIndex,
  getExampleProps,
  manifest,
} from './component-defaults';

describe('component defaults', () => {
  it('creates a Canvas component node using manifest examples', () => {
    const component = manifest.components.find(
      (item) => item.machineName === 'two_column_text',
    );
    expect(component).toBeDefined();
    if (!component) return;

    const node = createComponentNode(component, 'new-component-id');

    expect(node.element).toBe('js-two-column-text');
    expect(node.props?.canvasUuid).toBe('new-component-id');
    expect(node.props?.heading).toBe(getExampleProps(component).heading);
  });

  it('chooses a drop position before or after the component under the pointer', () => {
    expect(getDropInsertionIndex(1, 3, 120, 100, 40)).toBe(1);
    expect(getDropInsertionIndex(1, 3, 130, 100, 40)).toBe(2);
    expect(getDropInsertionIndex(-1, 3, null, 0, 0)).toBe(3);
  });
});
