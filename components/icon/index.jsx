import { cva } from 'class-variance-authority';
import { cn } from 'drupal-canvas';
import {
  FiArrowRight,
  FiArrowUp,
  FiCalendar,
  FiCheck,
  FiDownload,
  FiExternalLink,
  FiFileText,
  FiHome,
  FiInfo,
  FiMail,
  FiPhone,
  FiSearch,
  FiUser,
} from 'react-icons/fi';
import {
  TbCalendarDollar,
  TbCoins,
  TbFileAnalytics,
  TbFileDollar,
  TbFiles,
  TbHierarchy2,
  TbMessageUser,
  TbMoneybag,
  TbShoppingCart,
  TbSpy,
  TbWorldCheck,
  TbChartBar,
} from 'react-icons/tb';

const icons = {
  home: FiHome,
  search: FiSearch,
  user: FiUser,
  mail: FiMail,
  phone: FiPhone,
  calendar: FiCalendar,
  document: FiFileText,
  download: FiDownload,
  external_link: FiExternalLink,
  arrow_right: FiArrowRight,
  check: FiCheck,
  info: FiInfo,
  arrow_up: FiArrowUp,
  world_check: TbWorldCheck,
  payment_calendar: TbCalendarDollar,
  consultation: TbMessageUser,
  treasury: TbCoins,
  accounting: TbFileDollar,
  shopping_cart: TbShoppingCart,
  fiscal_report: TbFileAnalytics,
  statistics: TbChartBar,
  budget: TbMoneybag,
  network: TbHierarchy2,
  illicit_trade: TbSpy,
  documents: TbFiles,
};

const iconVariants = cva('inline-block shrink-0', {
  variants: {
    size: {
      small: 'size-4',
      medium: 'size-6',
      large: 'size-8',
      extra_large: 'size-12',
    },
  },
  defaultVariants: {
    size: 'medium',
  },
});

const colors = {
  current: '',
  navy: 'text-brand-navy',
  blue: 'text-brand-blue',
  white: 'text-white',
  orange: 'text-brand-orange',
};

const Icon = ({
  icon = 'home',
  size,
  color = 'current',
  marginTop = 0,
  marginRight = 0,
  marginBottom = 0,
  marginLeft = 0,
  link = '',
  accessibleLabel = '',
  className = '',
}) => {
  const IconComponent = icons[icon];

  if (!IconComponent) {
    return null;
  }

  const margin = `${marginTop}px ${marginRight}px ${marginBottom}px ${marginLeft}px`;
  const iconClassName = cn(iconVariants({ size }), colors[color], className);

  if (link) {
    return (
      <a
        href={link}
        className="inline-block leading-none"
        style={{ margin }}
        aria-label={accessibleLabel || undefined}
      >
        <IconComponent className={iconClassName} aria-hidden="true" />
      </a>
    );
  }

  return (
    <IconComponent
      className={iconClassName}
      style={{ margin }}
      aria-hidden={accessibleLabel ? undefined : true}
      aria-label={accessibleLabel || undefined}
      role={accessibleLabel ? 'img' : undefined}
    />
  );
};

export default Icon;
