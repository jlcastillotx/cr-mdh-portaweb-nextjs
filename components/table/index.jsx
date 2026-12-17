import { cn } from "drupal-canvas";

const Table = ({ columns = 4, className, rows }) => {
  const count = Math.min(12, Math.max(1, Number(columns) || 1));
  return (
    <div className="w-full overflow-x-auto">
      <div
        aria-label="Table"
        className={cn(
          "min-w-[36rem] overflow-hidden rounded-2xl bg-white shadow-lg",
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
