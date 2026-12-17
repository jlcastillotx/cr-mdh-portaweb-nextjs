import { EditorHeaderProps } from "./types";
import { logoutAction } from '@/app/ingresar/actions';

export const EditorHeader = ({
    page,
    fieldsLocked,
    setFieldsLocked,
    saving,
    loadingPage,
    loadedPage,
    dirty,
    saveDraft,
    saveError,
    loadError,
    saveMessage,
    revisionConflict,
    structureChanged,
}: EditorHeaderProps) => (
    <header className="flex shrink-0 items-center justify-between gap-4 bg-gray-200 p-4">
        <div className="flex items-center gap-3">
            <h1 className="font-semibold">{page.head.title ?? 'Edit Canvas page'}</h1>
            <button
                type="button"
                aria-pressed={fieldsLocked}
                className="flex items-center gap-2 rounded border bg-white px-3 py-2 text-sm"
                onClick={() => setFieldsLocked(!fieldsLocked)}
            >
                <svg
                    aria-hidden="true"
                    className="h-4 w-4"
                    fill="none"
                    stroke="currentColor"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth="2"
                    viewBox="0 0 24 24"
                >
                    {fieldsLocked ? (
                        <>
                            <rect x="3" y="11" width="18" height="11" rx="2" />
                            <path d="M7 11V7a5 5 0 0 1 9.9-1" />
                        </>
                    ) : (
                        <>
                            <rect x="3" y="11" width="18" height="11" rx="2" />
                            <path d="M7 11V7a5 5 0 0 1 10 0v4" />
                        </>
                    )}
                </svg>
                {fieldsLocked ? 'Unlock fields' : 'Lock fields'}
            </button>
        </div>
        <div className="flex items-center gap-3">
            {saveError && <p role="alert" className="text-sm text-red-700">{saveError}</p>}
            {loadError && <p role="alert" className="text-sm text-red-700">{loadError}</p>}
            {saveMessage && <p role="status" className="text-sm text-green-800">{saveMessage}</p>}
            {revisionConflict && (
                <button
                    type="button"
                    className="rounded border bg-white px-3 py-2 text-sm"
                    onClick={() => window.location.reload()}
                >
                    Reload latest revision
                </button>
            )}
            <button
                type="button"
                className="rounded bg-blue-700 px-3 py-2 text-sm text-white disabled:opacity-50"
                disabled={
                    loadingPage ||
                    !loadedPage ||
                    saving ||
                    !dirty ||
                    loadedPage?.unsupportedEdit === true ||
                    structureChanged ||
                    revisionConflict
                }
                onClick={saveDraft}
            >
                {saving ? 'Saving…' : 'Save draft'}
            </button>
            <button
                type="button"
                className="rounded bg-gray-700 px-3 py-2 text-sm text-white"
                onClick={() => logoutAction()}
            >
                Log out
            </button>
        </div>
    </header>
);