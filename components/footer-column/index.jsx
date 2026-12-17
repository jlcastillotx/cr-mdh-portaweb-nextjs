// Stacks its content vertically. Child components keep their natural size
// (items-start), and their own vertical margins are removed so the gap controls spacing.
const FooterColumn = ({ content, showBackToTop = false }) => {
  return (
    <div className="flex min-h-16 min-w-32 flex-col items-start gap-4 text-sm *:my-0! [&_img]:my-0!">
      {content}

      {showBackToTop && (
        <a
          href="#"
          aria-label="Volver arriba"
          className="ml-11 text-white transition hover:opacity-75 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
        >
          <svg
            aria-hidden="true"
            className="size-8"
            fill="none"
            viewBox="0 0 24 24"
          >
            <path
              d="M12 19V5m0 0-6 6m6-6 6 6"
              stroke="currentColor"
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth="2"
            />
          </svg>
        </a>
      )}
    </div>
  );
};

export default FooterColumn;
