import { cva } from "class-variance-authority";
import { cn } from "drupal-canvas";

const rowVariants = cva(
  "group/row grid grid-cols-[repeat(var(--table-columns,4),minmax(0,1fr))] items-center",
  {
    variants: {
      variant: {
        header:
          "rounded-xl bg-[var(--table-header-bg,var(--color-brand-navy))] text-[color:var(--table-header-fg,var(--color-brand-white))]",
        default:
          "border-b border-[color:var(--table-row-border,var(--color-brand-gray))] text-brand-navy last:border-b-0",
        accent: "border-b border-[color:var(--table-row-border,var(--color-brand-gray))] text-brand-navy last:border-b-0",
      },
    },
    defaultVariants: { variant: "default" },
  },
);

const TableRow = ({
  variant = "default",
  spacedAbove = false,
  className,
  cells,
}) => {
  return (
    <div
      className={cn(rowVariants({ variant }), spacedAbove && "mt-6", className)}
      data-variant={variant}
      role="row"
    >
      {cells}
    </div>
  );
};

export default TableRow;
