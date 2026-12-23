import { cn } from "drupal-canvas";

// Colors are exposed as CSS variables so table-row can read them without
// needing props from its parent (Canvas renders rows as independent slots).
const headerColorClassName = {
  brand_navy:
    "[--table-header-bg:var(--color-brand-navy)] [--table-header-fg:var(--color-brand-white)]",
  brand_blue:
    "[--table-header-bg:var(--color-brand-blue)] [--table-header-fg:var(--color-brand-white)]",
  brand_blue_deep:
    "[--table-header-bg:var(--color-brand-blue-deep)] [--table-header-fg:var(--color-brand-white)]",
  brand_orange:
    "[--table-header-bg:var(--color-brand-orange)] [--table-header-fg:var(--color-brand-white)]",
  brand_gold:
    "[--table-header-bg:var(--color-brand-gold)] [--table-header-fg:var(--color-brand-navy)]",
  brand_blue_soft:
    "[--table-header-bg:var(--color-brand-blue-soft)] [--table-header-fg:var(--color-brand-navy)]",
};

const borderColorClassName = {
  brand_gray: "[--table-row-border:var(--color-brand-gray)]",
  brand_blue_soft: "[--table-row-border:var(--color-brand-blue-soft)]",
  brand_blue: "[--table-row-border:var(--color-brand-blue)]",
  brand_navy: "[--table-row-border:var(--color-brand-navy)]",
  brand_gold: "[--table-row-border:var(--color-brand-gold)]",
};

const Table = ({
  columns = 4,
  headerColor = "brand_navy",
  borderColor = "brand_gray",
  className,
  rows,
}) => {
  const count = Math.min(12, Math.max(1, Number(columns) || 1));
  return (
    // Outer wrapper scrolls horizontally; its padding keeps the card shadow
    // from being clipped by overflow.
    <div className="w-full overflow-x-auto p-2 pb-4">
      <div
        aria-label="Table"
        className={cn(
          "min-w-[36rem] rounded-2xl bg-white p-3 shadow-lg ring-1 ring-black/5",
          headerColorClassName[headerColor] ?? headerColorClassName.brand_navy,
          borderColorClassName[borderColor] ?? borderColorClassName.brand_gray,
          className,
        )}
        role="table"
        style={{ "--table-columns": count }}
      >
        {rows}
      </div>
    </div>
  );
};

export default Table;
