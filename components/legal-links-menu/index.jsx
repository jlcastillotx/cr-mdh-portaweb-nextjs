import { sortMenu } from 'drupal-canvas';
import { useJsonApiClient } from 'drupal-canvas/react';
import useSWR from 'swr';

// Rendered when the Drupal menu is empty or not created yet.
const FALLBACK_LINKS = [
  { id: 'terms', title: 'Términos y condiciones', url: '/terminos-y-condiciones' },
  { id: 'privacy', title: 'Política de privacidad', url: '/politica-de-privacidad' },
];

// Same order as the Drupal menu UI: weight ascending, then title.
const byWeight = (a, b) =>
  (Number(a.weight) || 0) - (Number(b.weight) || 0) ||
  String(a.title ?? '').localeCompare(String(b.title ?? ''));

const LegalLinksMenu = ({ menuName = 'legal-links', className }) => {
  const client = useJsonApiClient();
  const { data, error } = useSWR(
    client && menuName ? ['menu_items', menuName] : null,
    ([type, id]) => client.getResource(type, id),
  );

  if (error?.name === 'DraftSessionError') {
    return <div>Preview session expired. Reconnect the preview.</div>;
  }

  const sorted = data
    ? Array.from(sortMenu(data))
        .filter((item) => item.enabled !== false)
        .sort(byWeight)
    : [];
  const links = sorted.length > 0 ? sorted : FALLBACK_LINKS;

  return (
    <nav aria-label="Enlaces legales" className={className}>
      <ul className="m-0 flex list-none flex-wrap gap-6 p-0">
        {links.map((item) => (
          <li key={item.id}>
            <a
              href={item.url}
              className="text-xs text-white transition hover:underline hover:underline-offset-2 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
            >
              {item.title}
            </a>
          </li>
        ))}
      </ul>
    </nav>
  );
};

export default LegalLinksMenu;
