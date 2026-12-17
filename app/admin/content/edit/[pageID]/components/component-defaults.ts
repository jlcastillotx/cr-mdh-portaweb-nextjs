import { componentElementFromName } from '@drupal-canvas/headless';
import type { CanvasComponentTreeElement } from '@drupal-canvas/headless';
import manifest from '../../../../../../.canvas/components.manifest.json';

export { manifest };
export type ManifestComponent = (typeof manifest.components)[number];

export function getExampleProps(component: ManifestComponent) {
  return Object.fromEntries(
    Object.entries(component.props).flatMap(([name, definition]) =>
      definition.examples?.[0] === undefined
        ? []
        : [[name, definition.examples[0]]],
    ),
  );
}

export function createComponentNode(
  component: ManifestComponent,
  canvasUuid: string,
): CanvasComponentTreeElement {
  return {
    element: componentElementFromName(component.machineName),
    props: { ...getExampleProps(component), canvasUuid },
  };
}

export function getDropInsertionIndex(
  targetIndex: number,
  itemCount: number,
  pointerY: number | null,
  targetTop: number,
  targetHeight: number,
): number {
  if (targetIndex < 0) return itemCount;
  return targetIndex + (
    pointerY !== null && pointerY > targetTop + targetHeight / 2 ? 1 : 0
  );
}
