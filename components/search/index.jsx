import { useEffect, useId, useRef, useState } from 'react';

import SearchIcon from '@/shared/icons/search-icon';

const Search = ({
  action = '/search',
  paramName = 'q',
  placeholder = 'Buscar',
  label = 'Buscar',
}) => {
  const [open, setOpen] = useState(false);
  const rootRef = useRef(null);
  const inputRef = useRef(null);
  const inputId = useId();

  useEffect(() => {
    if (!open) return undefined;
    inputRef.current?.focus();

    const onPointerDown = (e) => {
      if (rootRef.current && !rootRef.current.contains(e.target)) {
        setOpen(false);
      }
    };
    document.addEventListener('pointerdown', onPointerDown);
    return () => document.removeEventListener('pointerdown', onPointerDown);
  }, [open]);

  return (
    <div
      ref={rootRef}
      className="relative inline-block"
      onKeyDown={(e) => e.key === 'Escape' && setOpen(false)}
    >
      <button
        type="button"
        aria-label={label}
        aria-expanded={open}
        aria-controls={inputId}
        onClick={() => setOpen((v) => !v)}
        className="rounded p-2 text-primary-900 hover:text-primary-600 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-500"
      >
        <SearchIcon />
      </button>
      {open && (
        <form
          role="search"
          action={action}
          method="get"
          className="absolute right-0 top-full z-50 mt-2 w-64 rounded-lg bg-white p-2 shadow-lg"
        >
          <input
            ref={inputRef}
            id={inputId}
            type="search"
            name={paramName}
            placeholder={placeholder}
            aria-label={label}
            className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm text-gray-900 focus:border-primary-500 focus:outline-2 focus:outline-primary-500"
          />
        </form>
      )}
    </div>
  );
};

export default Search;
