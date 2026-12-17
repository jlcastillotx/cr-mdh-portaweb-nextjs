import { cn, sortMenu } from 'drupal-canvas';
import { useJsonApiClient } from 'drupal-canvas/react';
import { FaFacebookF, FaInstagram, FaXTwitter, FaYoutube } from 'react-icons/fa6';
import useSWR from 'swr';

// Rendered when the Drupal menu is empty or not created yet.
const FALLBACK_LINKS = [
  { id: 'facebook', title: 'Facebook', url: 'https://facebook.com', icon: 'facebook' },
  { id: 'instagram', title: 'Instagram', url: 'https://instagram.com', icon: 'instagram' },
  { id: 'x', title: 'X', url: 'https://x.com', icon: 'x' },
  { id: 'youtube', title: 'YouTube', url: 'https://youtube.com', icon: 'youtube' },
];

const ICONS = {
  facebook: FaFacebookF,
  instagram: FaInstagram,
  x: FaXTwitter,
  youtube: FaYoutube,
};

// Value of field_social_media, e.g. "facebook". Falls back to guessing from the URL.
const getIconKey = (item) => {
  const raw = item.field_social_media;
  const value = String(raw?.value ?? raw ?? '').toLowerCase();
  if (ICONS[value]) return value;
  const url = String(item.url ?? '').toLowerCase();
  if (url.includes('facebook.')) return 'facebook';
  if (url.includes('instagram.')) return 'instagram';
  if (url.includes('twitter.') || url.includes('x.com')) return 'x';
  if (url.includes('youtube.') || url.includes('youtu.be')) return 'youtube';
  return null;
};

const byWeight = (a, b) =>
  (Number(a.weight) || 0) - (Number(b.weight) || 0) ||
  String(a.title ?? '').localeCompare(String(b.title ?? ''));

const SocialMediaMenu = ({ menuName = 'social-media', theme = 'light', className }) => {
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
  const isDark = theme === 'dark';

  return (
    <div
      className={cn(
        'px-4 py-4',
        isDark ? 'bg-brand-navy' : 'bg-transparent',
        className,
      )}
    >
      <nav aria-label="Redes sociales">
        <ul className="flex items-center justify-center gap-4">
          {links.map((item) => {
            const Icon = ICONS[item.icon ?? getIconKey(item)];
            if (!Icon) return null;
            return (
              <li key={item.id}>
                <a
                  href={item.url}
                  target="_blank"
                  rel="noreferrer noopener"
                  className={cn(
                    'flex size-6 items-center justify-center rounded-full transition hover:opacity-75 focus-visible:outline-2 focus-visible:outline-offset-2',
                    isDark
                      ? 'bg-brand-white text-brand-navy focus-visible:outline-brand-white'
                      : 'bg-brand-navy text-white focus-visible:outline-brand-navy',
                  )}
                >
                  <span className="sr-only">{item.title}</span>
                  <Icon className="size-3" aria-hidden="true" />
                </a>
              </li>
            );
          })}
        </ul>
      </nav>
    </div>
  );
};

export default SocialMediaMenu;
