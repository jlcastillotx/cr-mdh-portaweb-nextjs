/* @vitest-environment jsdom */
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import CollapsibleSection from './index';

// Isolate this unit from the full Button module chain.
// We only care that CollapsibleSection *uses* buttonVariants; the Button
// component itself is tested separately.
vi.mock('@/components/button', () => ({
  buttonVariants: ({ variant }: { variant?: string } = {}) =>
    `btn btn-${variant ?? 'solid'}`,
}));

afterEach(cleanup);

describe('CollapsibleSection', () => {
  // ─── Rendering ────────────────────────────────────────────────────────────

  it('renders a toggle button with the given label', () => {
    render(<CollapsibleSection label="Presentación" content={<p>Body</p>} />);
    expect(
      screen.getByRole('button', { name: /presentación/i }),
    ).toBeTruthy();
  });

  it('renders slot content inside the panel', () => {
    render(
      <CollapsibleSection
        label="Toggle"
        defaultOpen
        content={<p>Slot content text</p>}
      />,
    );
    expect(screen.getByText('Slot content text')).toBeTruthy();
  });

  it('renders any type of content, not just text', () => {
    render(
      <CollapsibleSection
        label="Toggle"
        defaultOpen
        content={
          <ul>
            <li>Item A</li>
            <li>Item B</li>
          </ul>
        }
      />,
    );
    expect(screen.getByText('Item A')).toBeTruthy();
    expect(screen.getByText('Item B')).toBeTruthy();
  });

  // ─── Default state ────────────────────────────────────────────────────────

  it('starts closed when defaultOpen is omitted', () => {
    render(<CollapsibleSection label="Toggle" content={<p>Hidden</p>} />);
    expect(
      screen.getByRole('button', { name: /toggle/i }).getAttribute('aria-expanded'),
    ).toBe('false');
  });

  it('starts open when defaultOpen is true', () => {
    render(
      <CollapsibleSection label="Toggle" defaultOpen content={<p>Visible</p>} />,
    );
    expect(
      screen.getByRole('button', { name: /toggle/i }).getAttribute('aria-expanded'),
    ).toBe('true');
  });

  // ─── Toggle behaviour ─────────────────────────────────────────────────────

  it('opens the panel on first click', () => {
    render(<CollapsibleSection label="Toggle" content={<p>Content</p>} />);
    const btn = screen.getByRole('button', { name: /toggle/i });

    fireEvent.click(btn);

    expect(btn.getAttribute('aria-expanded')).toBe('true');
  });

  it('closes the panel on a second click', () => {
    render(<CollapsibleSection label="Toggle" content={<p>Content</p>} />);
    const btn = screen.getByRole('button', { name: /toggle/i });

    fireEvent.click(btn);
    fireEvent.click(btn);

    expect(btn.getAttribute('aria-expanded')).toBe('false');
  });

  // ─── Accessibility ────────────────────────────────────────────────────────

  it('aria-controls on the button references the panel id', () => {
    render(<CollapsibleSection label="Toggle" content={<p>Content</p>} />);
    const btn = screen.getByRole('button', { name: /toggle/i });
    const panelId = btn.getAttribute('aria-controls');

    expect(panelId).toBeTruthy();
    expect(document.getElementById(panelId!)).toBeTruthy();
  });

  it('panel has role="region" with an accessible label', () => {
    render(<CollapsibleSection label="Presentación" content={<p>Content</p>} />);
    const btn = screen.getByRole('button', { name: /presentación/i });

    // Open the panel so it leaves the inert state and enters the a11y tree.
    fireEvent.click(btn);

    const region = screen.getByRole('region', { name: /presentación/i });
    expect(region).toBeTruthy();
  });

  it('marks the panel aria-hidden when closed and aria-visible when open', () => {
    render(<CollapsibleSection label="Toggle" content={<p>Content</p>} />);
    const btn = screen.getByRole('button', { name: /toggle/i });
    const panel = document.getElementById(btn.getAttribute('aria-controls')!)!;

    expect(panel.getAttribute('aria-hidden')).toBe('true');

    fireEvent.click(btn);
    expect(panel.getAttribute('aria-hidden')).toBe('false');
  });

  it('applies inert to the panel when closed and removes it when open', () => {
    render(<CollapsibleSection label="Toggle" content={<p>Content</p>} />);
    const btn = screen.getByRole('button', { name: /toggle/i });
    const panel = document.getElementById(btn.getAttribute('aria-controls')!)!;

    // Closed → inert present
    expect(panel.hasAttribute('inert')).toBe(true);

    fireEvent.click(btn);

    // Open → inert removed
    expect(panel.hasAttribute('inert')).toBe(false);
  });

  // ─── Variants ─────────────────────────────────────────────────────────────

  it('applies the variant class returned by buttonVariants to the trigger', () => {
    render(
      <CollapsibleSection label="Toggle" variant="brand_navy" content={<p />} />,
    );
    const btn = screen.getByRole('button', { name: /toggle/i });
    // The mock returns `btn btn-<variant>` so we can assert it was forwarded
    expect(btn.className).toContain('btn-brand_navy');
  });

  it('defaults to brand_blue when no variant is provided', () => {
    render(<CollapsibleSection label="Toggle" content={<p />} />);
    const btn = screen.getByRole('button', { name: /toggle/i });
    expect(btn.className).toContain('btn-brand_blue');
  });

  // ─── Alignment ────────────────────────────────────────────────────────────

  it.each([
    ['left', 'justify-start'],
    ['center', 'justify-center'],
    ['right', 'justify-end'],
  ] as const)(
    'applies %s alignment wrapper class "%s"',
    (alignment, expectedClass) => {
      render(
        <CollapsibleSection
          label="Toggle"
          alignment={alignment}
          content={<p />}
        />,
      );
      const btn = screen.getByRole('button', { name: /toggle/i });
      // The alignment class lives on the wrapper div that contains the button
      expect(btn.parentElement?.className).toContain(expectedClass);
    },
  );
});
