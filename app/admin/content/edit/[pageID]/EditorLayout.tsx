'use client';

import CanvasComponentTree from '@drupal-canvas/headless-next/CanvasComponentTree';
import type { Page } from '@drupal-canvas/headless-next';
import {
    componentElementFromName,
    normalizeCanvasComponentTreeSlot,
    type CanvasComponentTreeSlot,
    type CanvasComponentTreeElement,
    type JsonValue,
} from '@drupal-canvas/headless';
import {
    getStaticInputText,
    isDrupalCanvasComponent,
    collapseDrupalComponentInputs,
    updateDrupalComponentInput,
    type DrupalCanvasComponent,
} from '@/lib/canvas-editor/component-inputs';
import {
    closestCenter,
    DragOverlay,
    DndContext,
    KeyboardSensor,
    pointerWithin,
    PointerSensor,
    useSensor,
    useSensors,
    useDroppable,
    type DragEndEvent,
    type CollisionDetection,
} from '@dnd-kit/core';
import {
    arrayMove,
    SortableContext,
    sortableKeyboardCoordinates,
    useSortable,
    verticalListSortingStrategy,
} from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { useEffect, useState } from 'react';
import { InlineEditingProvider } from '@/components/inline-editor/InlineEditableText';
import EditorFormOptions from './components/EditorFormOptions';
import EditorSidebar from './components/EditorSidebar';
import {
    createComponentNode,
    getDropInsertionIndex,
} from './components/component-defaults';
import manifest from '@/.canvas/components.manifest.json';
import { EditorHeader } from './components/EditorHeader';

type ComponentNode = string | CanvasComponentTreeElement;
const canvasDropZoneId = 'canvas-drop-zone';

interface EditorItem {
    id: string;
    component: ComponentNode;
}

interface EditableComponent {
    uuid: string;
    component: CanvasComponentTreeElement;
}

interface LoadedPage {
    revisionId: number;
    components: DrupalCanvasComponent[];
    unsupportedEdit: boolean;
}

function getComponents(page: Page): ComponentNode[] {
    return page.content?.element === 'renderless-container'
        ? normalizeCanvasComponentTreeSlot(page.content.slots?.default)
        : page.content
            ? [page.content]
            : [];
}

function getEditableComponents(items: EditorItem[]): EditableComponent[] {
    const components: EditableComponent[] = [];

    function visitSlot(slot: CanvasComponentTreeSlot) {
        if (typeof slot === 'string') return;
        if (Array.isArray(slot)) {
            slot.forEach(visitSlot);
            return;
        }
        visitComponent(slot);
    }

    function visitComponent(component: CanvasComponentTreeElement) {
        const uuid = component.props?.canvasUuid;
        if (typeof uuid === 'string') {
            components.push({ uuid, component });
        }
        Object.values(component.slots ?? {}).forEach(visitSlot);
    }

    items.forEach((item) => {
        if (typeof item.component !== 'string') visitComponent(item.component);
    });
    return components;
}

function updateComponentTreeProp(
    component: CanvasComponentTreeElement,
    uuid: string,
    name: string,
    value: JsonValue,
): CanvasComponentTreeElement {
    if (component.props?.canvasUuid === uuid) {
        return {
            ...component,
            props: { ...component.props, [name]: value },
        };
    }

    return {
        ...component,
        slots: Object.fromEntries(
            Object.entries(component.slots ?? {}).map(([slotName, slot]) => [
                slotName,
                updateComponentTreeSlot(slot, uuid, name, value),
            ]),
        ),
    };
}

function updateComponentTreeSlot(
    slot: CanvasComponentTreeSlot,
    uuid: string,
    name: string,
    value: JsonValue,
): CanvasComponentTreeSlot {
    if (typeof slot === 'string') return slot;
    if (Array.isArray(slot)) {
        return slot.map((child) =>
            updateComponentTreeSlot(child, uuid, name, value),
        );
    }
    return updateComponentTreeProp(slot, uuid, name, value);
}

function addInlineEditorUuids(
    component: CanvasComponentTreeElement,
): CanvasComponentTreeElement {
    const uuid = component.props?.canvasUuid;
    return {
        ...component,
        props: {
            ...component.props,
            ...(typeof uuid === 'string' ? { editorCanvasUuid: uuid } : {}),
        },
        slots: Object.fromEntries(
            Object.entries(component.slots ?? {}).map(([slotName, slot]) => [
                slotName,
                addInlineEditorUuidToSlot(slot),
            ]),
        ),
    };
}

function addInlineEditorUuidToSlot(
    slot: CanvasComponentTreeSlot,
): CanvasComponentTreeSlot {
    if (typeof slot === 'string') return slot;
    if (Array.isArray(slot)) return slot.map(addInlineEditorUuidToSlot);
    return addInlineEditorUuids(slot);
}

function mergeDrupalTextInputs(
    items: EditorItem[],
    components: DrupalCanvasComponent[],
): EditorItem[] {
    const componentsByUuid = new Map(
        components.map((component) => [component.uuid, component]),
    );

    function mergeComponent(component: CanvasComponentTreeElement): CanvasComponentTreeElement {
        const uuid = component.props?.canvasUuid;
        const rawComponent = typeof uuid === 'string'
            ? componentsByUuid.get(uuid)
            : undefined;
        const definition = manifest.components.find(
            (item) =>
                componentElementFromName(item.machineName) === component.element,
        );
        const props = { ...component.props };

        if (rawComponent && definition) {
            for (const [name, schema] of Object.entries(definition.props)) {
                if (schema.type !== 'string' || schema.enum) continue;
                const text = getStaticInputText(rawComponent.inputs?.[name]);
                if (text !== undefined) props[name] = text;
            }
        }

        return {
            ...component,
            props,
            slots: Object.fromEntries(
                Object.entries(component.slots ?? {}).map(([slotName, slot]) => [
                    slotName,
                    mergeComponentSlot(slot),
                ]),
            ),
        };
    }

    function mergeComponentSlot(slot: CanvasComponentTreeSlot): CanvasComponentTreeSlot {
        if (typeof slot === 'string') return slot;
        if (Array.isArray(slot)) return slot.map(mergeComponentSlot);
        return mergeComponent(slot);
    }

    return items.map((item) =>
        typeof item.component === 'string'
            ? item
            : { ...item, component: mergeComponent(item.component) },
    );
}

function componentTreeMatchesDrupal(
    items: EditorItem[],
    components: DrupalCanvasComponent[],
): boolean {
    const treeUuids = getEditableComponents(items)
        .map(({ uuid }) => uuid)
        .sort();
    const fieldUuids = components.map(({ uuid }) => uuid).sort();
    return (
        treeUuids.length === fieldUuids.length &&
        treeUuids.every((uuid, index) => uuid === fieldUuids[index])
    );
}

function SortableComponent({
    item,
    selected,
    componentName,
    context,
    onSelect,
}: {
    item: EditorItem;
    selected: boolean;
    componentName: string;
    context: Page['context'];
    onSelect: () => void;
}) {
    const {
        attributes,
        listeners,
        setActivatorNodeRef,
        setNodeRef,
        transform,
        transition,
        isDragging,
    } = useSortable({ id: item.id });

    return (
        <div
            ref={setNodeRef}
            data-editor-item-id={item.id}
            style={{
                transform: CSS.Transform.toString(transform),
                transition,
                opacity: isDragging ? 0.35 : 1,
            }}
            onClick={onSelect}
            className={`relative bg-white border-2 border-dotted ${
                selected ? 'border-blue-500' : 'border-transparent'
            }`}
        >
            {selected && (
                <span className="absolute -top-6 left-0 bg-blue-500 px-2 py-1 text-xs text-white">
                    {componentName}
                </span>
            )}
            <button
                ref={setActivatorNodeRef}
                type="button"
                aria-label={`Move ${componentName}`}
                className="absolute right-2 top-2 z-10 cursor-grab rounded bg-white/90 px-2 py-1 shadow active:cursor-grabbing"
                {...attributes}
                {...listeners}
            >
                ⠿
            </button>
            {typeof item.component === 'string'
                ? item.component
                : <CanvasComponentTree tree={item.component} context={context} />}
        </div>
    );
}

function CanvasDropArea({
    items,
    selectedId,
    context,
    onSelect,
}: {
    items: EditorItem[];
    selectedId: string | null;
    context: Page['context'];
    onSelect: (id: string) => void;
}) {
    const { setNodeRef, isOver } = useDroppable({ id: canvasDropZoneId });

    return (
        <main
            ref={setNodeRef}
            id={canvasDropZoneId}
            className={`w-4/6 min-w-0 overflow-y-auto p-8 ${
                isOver ? 'bg-blue-50' : 'bg-gray-200'
            }`}
        >
            <SortableContext
                items={items.map((item) => item.id)}
                strategy={verticalListSortingStrategy}
            >
                {items.map((item) => {
                    const component = item.component;
                    const machineName =
                        typeof component === 'string'
                            ? null
                            : manifest.components.find(
                                (definition) =>
                                    componentElementFromName(definition.machineName) === component.element,
                            )?.machineName;
                    const componentName =
                        manifest.components.find(
                            (definition) => definition.machineName === machineName,
                        )?.name ?? machineName ?? 'Markup';

                    return (
                        <SortableComponent
                            key={item.id}
                            item={item}
                            selected={selectedId === item.id}
                            componentName={componentName}
                            context={context}
                            onSelect={() => onSelect(item.id)}
                        />
                    );
                })}
            </SortableContext>
        </main>
    );
}

const canvasCollisionDetection: CollisionDetection = (args) => {
    const pointerCollisions = pointerWithin(args);
    const itemCollisions = pointerCollisions.filter(
        (collision) => collision.id !== canvasDropZoneId,
    );
    return itemCollisions.length
        ? itemCollisions
        : pointerCollisions.length
            ? pointerCollisions
            : closestCenter(args);
};

const EditorLayout = ({ page, pageID }: { page: Page; pageID: string }) => {
    const [selectedId, setSelectedId] = useState<string | null>(null);
    const [fieldsLocked, setFieldsLocked] = useState(false);
    const [items, setItems] = useState<EditorItem[]>(() =>
        getComponents(page).map((component, index) => ({
            id: `${index}:${typeof component === 'string'
                ? 'markup'
                : String(component.props?.canvasUuid ?? component.element)}`,
                component: typeof component === 'string'
                    ? component
                    : addInlineEditorUuids(component),
        })),
    );
    const [initialItems] = useState(items);
    const [initialItemIds] = useState(() => items.map((item) => item.id));
    const [activeDragLabel, setActiveDragLabel] = useState<string | null>(null);
    const [loadedPage, setLoadedPage] = useState<LoadedPage | null>(null);
    const [loadingPage, setLoadingPage] = useState(true);
    const [saving, setSaving] = useState(false);
    const [dirty, setDirty] = useState(false);
    const [loadError, setLoadError] = useState('');
    const [saveError, setSaveError] = useState('');
    const [saveMessage, setSaveMessage] = useState('');
    const [revisionConflict, setRevisionConflict] = useState(false);
    const structureChanged =
        items.length !== initialItemIds.length ||
        items.some((item, index) => item.id !== initialItemIds[index]);
    const sensors = useSensors(
        useSensor(PointerSensor),
        useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
    );

    useEffect(() => {
        let cancelled = false;
        setLoadingPage(true);
        fetch(`/api/editor/pages/${encodeURIComponent(pageID)}`, {
            cache: 'no-store',
        })
            .then(async (response) => {
                const result: unknown = await response.json();
                if (!response.ok) {
                    throw new Error(
                        typeof result === 'object' &&
                            result !== null &&
                            'error' in result &&
                            typeof result.error === 'string'
                            ? result.error
                            : 'Unable to load the page for editing.',
                    );
                }
                if (
                    typeof result !== 'object' ||
                    result === null ||
                    !('revisionId' in result) ||
                    typeof result.revisionId !== 'number' ||
                    !('components' in result) ||
                    !Array.isArray(result.components) ||
                    !result.components.every(isDrupalCanvasComponent)
                ) {
                    throw new Error('Drupal returned invalid page data.');
                }
                if (!cancelled) {
                    setItems(
                        mergeDrupalTextInputs(initialItems, result.components),
                    );
                    setLoadedPage({
                        revisionId: result.revisionId,
                        components: result.components,
                        unsupportedEdit: !componentTreeMatchesDrupal(
                            initialItems,
                            result.components,
                        ),
                    });
                    setLoadError('');
                    setSaveError('');
                    setLoadingPage(false);
                }
            })
            .catch((error: unknown) => {
                if (!cancelled) {
                    setLoadError(
                        error instanceof Error ? error.message : 'Unable to load the page for editing.',
                    );
                    setLoadingPage(false);
                }
            });

        return () => {
            cancelled = true;
        };
    }, [initialItems, pageID]);

    const updateComponentProp = (uuid: string, name: string, value: JsonValue) => {
        setItems((current) =>
            current.map((item) =>
                typeof item.component === 'string'
                    ? item
                    : {
                        ...item,
                        component: updateComponentTreeProp(
                            item.component,
                            uuid,
                            name,
                            value,
                        ),
                    },
            ),
        );
        setLoadedPage((current) => {
            if (!current) return current;
            const components = updateDrupalComponentInput(
                current.components,
                uuid,
                name,
                value,
            );
            return components
                ? { ...current, components }
                : { ...current, unsupportedEdit: true };
        });
        setDirty(true);
        if (loadedPage) setSaveError('');
        setSaveMessage('');
        setRevisionConflict(false);
    };

    const selectedItem = items.find((item) => item.id === selectedId);
    const editableComponents = selectedItem
        ? getEditableComponents([selectedItem])
        : [];
    const selectComponent = (uuid: string) => {
        const owner = items.find((item) =>
            getEditableComponents([item]).some(
                (editableComponent) => editableComponent.uuid === uuid,
            ),
        );
        if (owner) setSelectedId(owner.id);
    };
    const fieldEditingEnabled =
        !fieldsLocked &&
        !loadingPage &&
        !loadedPage?.unsupportedEdit &&
        !structureChanged &&
        !saving &&
        !revisionConflict;
    const saveDraft = async () => {
        if (
            !loadedPage ||
            !dirty ||
            loadedPage.unsupportedEdit ||
            structureChanged ||
            revisionConflict
        ) {
            return;
        }

        setSaving(true);
        setSaveError('');
        setSaveMessage('');
        try {
            const response = await fetch(
                `/api/editor/pages/${encodeURIComponent(pageID)}`,
                {
                    method: 'PATCH',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({
                        action: 'save_draft',
                        baseRevisionId: loadedPage.revisionId,
                        components: collapseDrupalComponentInputs(
                            loadedPage.components,
                        ),
                    }),
                },
            );
            const result = await response.json();
            if (!response.ok) {
                if (response.status === 409) setRevisionConflict(true);
                throw new Error(result.error ?? 'Unable to save the draft.');
            }
            if (typeof result.revisionId !== 'number') {
                throw new Error('Drupal saved the page but returned an invalid revision.');
            }
            setLoadedPage((current) =>
                current ? { ...current, revisionId: result.revisionId } : current,
            );
            setDirty(false);
            setSaveMessage('Draft saved to Drupal.');
        } catch (error) {
            setSaveError(
                error instanceof Error ? error.message : 'Unable to save the draft.',
            );
        } finally {
            setSaving(false);
        }
    };

    const handleDragEnd = (event: DragEndEvent) => {
        const { active, over } = event;
        if (active.data.current?.type === 'palette-component') {
            const machineName = active.data.current.machineName;
            const definition = manifest.components.find(
                (component) => component.machineName === machineName,
            );
            if (!definition) return;

            const activator = event.activatorEvent;
            const pointerX =
                'clientX' in activator && typeof activator.clientX === 'number'
                    ? activator.clientX + event.delta.x
                    : null;
            const pointerY =
                'clientY' in activator && typeof activator.clientY === 'number'
                    ? activator.clientY + event.delta.y
                    : null;
            const canvas = document.getElementById(canvasDropZoneId);
            if (!canvas) return;

            const canvasRect = canvas.getBoundingClientRect();
            const pointerInsideCanvas =
                pointerX !== null &&
                pointerY !== null &&
                pointerX >= canvasRect.left &&
                pointerX <= canvasRect.right &&
                pointerY >= canvasRect.top &&
                pointerY <= canvasRect.bottom;
            if (!pointerInsideCanvas && !over) return;

            const target = pointerInsideCanvas
                ? document
                    .elementFromPoint(pointerX, pointerY)
                    ?.closest<HTMLElement>('[data-editor-item-id]')
                : null;
            const targetId = target?.dataset.editorItemId;
            const targetIndex = targetId
                ? items.findIndex((item) => item.id === targetId)
                : over && over.id !== canvasDropZoneId
                    ? items.findIndex((item) => item.id === over.id)
                    : -1;
            const targetRect = target?.getBoundingClientRect();
            const insertionIndex = targetIndex < 0
                ? items.length
                : getDropInsertionIndex(
                    targetIndex,
                    items.length,
                    pointerY,
                    targetRect?.top ?? over?.rect.top ?? 0,
                    targetRect?.height ?? over?.rect.height ?? 0,
                );
            const id = crypto.randomUUID();
            setItems((current) => {
                const next = [...current];
                next.splice(Math.min(insertionIndex, next.length), 0, {
                    id,
                    component: createComponentNode(definition, id),
                });
                return next;
            });
            setSelectedId(id);
            return;
        }

        if (!over || active.id === over.id) return;
        setItems((current) => {
            const from = current.findIndex((item) => item.id === active.id);
            const to = current.findIndex((item) => item.id === over.id);
            return from < 0 || to < 0 ? current : arrayMove(current, from, to);
        });
    };

    return (
        <DndContext
            sensors={sensors}
            collisionDetection={canvasCollisionDetection}
            onDragStart={({ active }) => {
                const draggedItem = items.find((item) => item.id === active.id);
                const component = draggedItem?.component;
                const name =
                    active.data.current?.componentName ??
                    (component && typeof component !== 'string'
                        ? manifest.components.find(
                            (definition) =>
                                componentElementFromName(definition.machineName) === component.element,
                        )?.name
                        : null) ??
                    'Component';
                setActiveDragLabel(String(name));
            }}
            onDragEnd={(event) => {
                handleDragEnd(event);
                setActiveDragLabel(null);
            }}
            onDragCancel={() => setActiveDragLabel(null)}
        >
            <div className="flex h-screen flex-col overflow-hidden">
                <EditorHeader
                    page={page}
                    fieldsLocked={fieldsLocked}
                    setFieldsLocked={setFieldsLocked}
                    saving={saving}
                    loadingPage={loadingPage}
                    loadedPage={loadedPage}
                    dirty={dirty}
                    saveDraft={saveDraft}
                    saveError={saveError}
                    loadError={loadError}
                    saveMessage={saveMessage}
                    revisionConflict={revisionConflict}
                    structureChanged={structureChanged}
                />
                {(loadingPage || loadedPage?.unsupportedEdit || structureChanged) && (
                    <p className="shrink-0 bg-amber-100 px-4 py-2 text-sm text-amber-950" role="status">
                        {loadingPage
                            ? 'Loading the latest Drupal revision…'
                            : loadedPage?.unsupportedEdit
                                ? 'The latest Drupal components do not match this preview or include a non-static input; editing is blocked to avoid losing content.'
                                : 'Component layout changes are not saved by this text editor. Reload to discard them before saving text.'}
                    </p>
                )}
                {!loadingPage &&
                    !loadedPage?.unsupportedEdit &&
                    !structureChanged && (
                        <p className="shrink-0 bg-blue-50 px-4 py-2 text-sm text-blue-950">
                            {loadedPage
                                ? 'Click any highlighted text on the page to edit it. Use the formatting toolbar, then choose Save draft.'
                                : 'Preview editing is available. Drupal must load the latest revision before edits can be saved.'}
                        </p>
                    )}
                <div className="flex min-h-0 flex-1">
                    <aside className="w-1/6 shrink-0 overflow-y-auto">
                        <EditorSidebar page={page} />
                    </aside>
                    <InlineEditingProvider
                        enabled={fieldEditingEnabled}
                        onChange={(uuid, name, value) =>
                            updateComponentProp(uuid, name, value)
                        }
                        onSelect={selectComponent}
                    >
                        <CanvasDropArea
                            items={items}
                            selectedId={selectedId}
                            context={page.context}
                            onSelect={setSelectedId}
                        />
                    </InlineEditingProvider>
                    <aside className="w-1/3 shrink-0 overflow-y-auto bg-white">
                        <h2 className="border-b p-4 font-semibold">Page text</h2>
                        {editableComponents.map(({ uuid, component }) => (
                            <EditorFormOptions
                                key={uuid}
                                component={component}
                                textOnly
                                onPropChange={(name, value) =>
                                    updateComponentProp(uuid, name, value)
                                }
                                disabled={!fieldEditingEnabled}
                            />
                        ))}
                        {editableComponents.length === 0 && (
                            <p className="p-4 text-sm text-gray-700">
                                Select a page component to edit its text fields.
                            </p>
                        )}
                    </aside>
                </div>
                <DragOverlay dropAnimation={null}>
                    {activeDragLabel && (
                        <div className="w-64 rounded border bg-white px-4 py-3 text-sm shadow-lg">
                            {activeDragLabel}
                        </div>
                    )}
                </DragOverlay>
            </div>
        </DndContext>
    );
}

export default EditorLayout;