import type { Page } from '@drupal-canvas/headless-next';

export type EditorHeaderProps = {
    page: Page;
    fieldsLocked: boolean;
    setFieldsLocked: (locked: boolean) => void;
    saving: boolean;
    loadingPage: boolean;
    loadedPage: { unsupportedEdit: boolean } | null;
    dirty: boolean;
    saveDraft: () => void;
    saveError: string | null;
    loadError: string | null;
    saveMessage: string | null;
    revisionConflict: boolean;
    structureChanged: boolean;
};
