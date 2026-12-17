const Header = ({ logo, menu, search, social }) => (
  <header className="relative w-full bg-gray-100 leading-[normal]">
    <div className="mx-auto flex w-full flex-wrap items-center gap-x-8 gap-y-2 px-4 py-2 md:flex-nowrap md:px-8">
      {/* The Image component adds vertical margin; remove it inside the header. */}
      <div className="flex shrink-0 items-center [&_img]:my-0">{logo}</div>

      <div className="order-last flex w-full justify-center md:order-none md:w-auto md:flex-1">
        {menu}
      </div>

      <div className="ml-auto flex shrink-0 items-center gap-4 md:ml-0">
        {search}
        {social}
      </div>
    </div>
  </header>
);

export default Header;
