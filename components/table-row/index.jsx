import { cva } from "class-variance-authority";
import { cn } from "drupal-canvas";

const rowVariants = cva(
  "group/row grid grid-cols-[repeat(var(--table-columns,4),minmax(0,1fr))] items-center",
  {
    variants: {
      variant: {
        header: "bg-brand-navy text-white",
        default:
          "border-b border-brand-gray/30 text-brand-navy last:border-b-0",
        accent: "border-b border-brand-gray/30 text-brand-navy last:border-b-0",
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
