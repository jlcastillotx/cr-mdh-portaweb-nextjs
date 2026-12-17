import type { JsonValue } from '@drupal-canvas/headless';

export interface DrupalCanvasComponent {
  uuid: string;
  inputs?: Record<string, JsonValue> | null;
  [key: string]: JsonValue | undefined;
}

function isJsonRecord(value: JsonValue | undefined): value is {
  [key: string]: JsonValue;
} {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

export function isDrupalCanvasComponent(
  value: unknown,
): value is DrupalCanvasComponent {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) {
    return false;
  }
  const component = value as Record<string, unknown>;
  return (
    typeof component.uuid === 'string' &&
    (component.inputs === undefined ||
      component.inputs === null ||
      isJsonRecord(component.inputs as JsonValue))
  );
}

export function collapseDrupalComponentInputs(
  components: DrupalCanvasComponent[],
): DrupalCanvasComponent[] {
  return components.map((component) => {
    if (!component.inputs) return component;
    let changed = false;
    const inputs = Object.fromEntries(
      Object.entries(component.inputs).map(([name, input]) => {
        if (
          !isJsonRecord(input) ||
          typeof input.sourceType !== 'string' ||
          !input.sourceType.startsWith('static:') ||
          !Object.hasOwn(input, 'value')
        ) {
          return [name, input];
        }
        changed = true;
        return [name, input.value];
      }),
    );
    return changed ? { ...component, inputs } : component;
  });
}

function replaceStaticInputValue(
  input: JsonValue,
  value: JsonValue,
): JsonValue | undefined {
  if (Array.isArray(input)) return undefined;
  if (isJsonRecord(input)) {
    const sourceType = input.sourceType;
    if (
      typeof sourceType === 'string' &&
      !sourceType.startsWith('static:')
    ) {
      return undefined;
    }
    if (!Object.hasOwn(input, 'value')) return undefined;
    const updatedValue = replaceStaticInputValue(input.value, value);
    return updatedValue === undefined
      ? undefined
      : typeof sourceType === 'string'
        ? updatedValue
        : { ...input, value: updatedValue };
  }
  return value;
}

export function getStaticInputText(input: JsonValue | undefined): string | undefined {
  if (typeof input === 'string') return input;
  if (!isJsonRecord(input)) return undefined;
  if (
    typeof input.sourceType === 'string' &&
    !input.sourceType.startsWith('static:')
  ) {
    return undefined;
  }
  if (!Object.hasOwn(input, 'value')) return undefined;
  const value = input.value;
  if (typeof value === 'string') return value;
  return getStaticInputText(value);
}

export function updateDrupalComponentInput(
  components: DrupalCanvasComponent[],
  uuid: string,
  name: string,
  value: JsonValue,
): DrupalCanvasComponent[] | null {
  let matched = false;
  let unsupportedInput = false;
  const updated = components.map((component) => {
    if (component.uuid !== uuid) return component;
    matched = true;
    const input = component.inputs?.[name];
    if (input === undefined) {
      unsupportedInput = true;
      return component;
    }
    const nextInput = replaceStaticInputValue(input, value);
    if (nextInput === undefined) {
      unsupportedInput = true;
      return component;
    }
    return {
      ...component,
      inputs: { ...component.inputs, [name]: nextInput },
    };
  });

  return matched && !unsupportedInput ? updated : null;
}
