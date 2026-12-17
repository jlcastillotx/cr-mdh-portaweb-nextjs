export type EditorHeaderProps = {
    page: unknown;
    fieldsLocked: boolean;
    setFieldsLocked: (locked: boolean) => void;
    saving: boolean;
    loadingPage: boolean;
    loadedPage: unknown;
    dirty: boolean;
    saveDraft: () => void;
    saveError: string | null;
    loadError: string | null;
    saveMessage: string | null;
    revisionConflict: boolean;
    structureChanged: boolean;
};
