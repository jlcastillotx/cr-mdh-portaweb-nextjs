import { sortMenu } from 'drupal-canvas';
import { useJsonApiClient } from 'drupal-canvas/react';
import { useState } from 'react';
import useSWR from 'swr';

// Rendered when the Drupal menu is empty or not created yet.
const FALLBACK_LINKS = [{ id: 'home', title: 'Inicio', url: '/', _children: [] }];

const linkClass =
  'block px-1 py-3 text-base font-normal text-gray-900 border-transparent hover:text-primary-600 hover:underline hover:underline-offset-3 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-500';

const subLinkClass =
  'block px-4 py-2 text-base text-gray-900 hover:bg-gray-100 focus-visible:bg-primary-50 focus-visible:outline-none';

// Same order as the Drupal menu UI: weight ascending, then title.
const byWeight = (a, b) =>
  (Number(a.weight) || 0) - (Number(b.weight) || 0) ||
  String(a.title ?? '').localeCompare(String(b.title ?? ''));

const sortTree = (items) =>
  items
    .filter((item) => item.enabled !== false)
    .sort(byWeight)
    .map((item) => ({
      ...item,
      _children: sortTree(item._children ?? []),
    }));

const DropdownItem = ({ item }) => {
  const [open, setOpen] = useState(false);
  const { title, url, _children } = item;

  return (
    <li
      className="relative"
      onMouseEnter={() => setOpen(true)}
      onMouseLeave={() => setOpen(false)}
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget)) setOpen(false);
      }}
      onKeyDown={(e) => e.key === 'Escape' && setOpen(false)}
    >
      <div className="flex items-center">
        <a href={url} className={linkClass}>
          {title}
        </a>
      </div>
      {open && (
        // Padding (not margin) keeps the hover area continuous down to the panel.
        <div className="absolute left-0 top-full z-50 pt-3">
          <ul className="min-w-36 rounded-xl bg-white py-3 shadow-md">
            {_children.map((child) => (
              <li key={child.id}>
                <a href={child.url} className={subLinkClass}>
                  {child.title}
                </a>
              </li>
            ))}
          </ul>
        </div>
      )}
    </li>
  );
};

const MenuList = ({ items }) => (
  <ul className="flex flex-wrap items-center justify-center gap-x-8 lg:gap-x-16 xl:gap-x-20">
    {items.map((item) =>
      item._children?.length > 0 ? (
        <DropdownItem key={item.id} item={item} />
      ) : (
        <li key={item.id}>
          <a href={item.url} className={linkClass}>
            {item.title}
          </a>
        </li>
      ),
    )}
  </ul>
);
const MainNavigation = ({ menuName = 'main' }) => {
  const client = useJsonApiClient();
  const { data, error } = useSWR(
    client && menuName ? ['menu_items', menuName] : null,
    ([type, id]) => client.getResource(type, id),
  );

  if (error?.name === 'DraftSessionError') {
    return <div>Preview session expired. Reconnect the preview.</div>;
  }

  const sorted = data ? sortTree(Array.from(sortMenu(data))) : [];
  const links = sorted.length > 0 ? sorted : FALLBACK_LINKS;

  return (
    <nav aria-label="Principal">
      <MenuList items={links} />
    </nav>
  );
};

export default MainNavigation;
