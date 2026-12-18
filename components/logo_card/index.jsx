import { Image } from 'drupal-canvas';

const LogoCard = ({
  backgroundColor = '#F1F5F9',
  image,
  link,
  openInNewTab = false,
}) => {
  if (!image?.src) {
    return null;
  }

  const { src, alt, width, height } = image;

  const card = (
    <div
      className="align-center flex max-h-33 max-w-50 flex-col justify-center gap-4 rounded-2xl p-6 leading-[normal]"
      style={{ backgroundColor }}
    >
      <Image
        {...{ src, alt, width, height }}
        className="h-auto w-50 object-contain"
      />
    </div>
  );

  if (!link) {
    return card;
  }

  return (
    <a
      className="block w-fit rounded-2xl transition-opacity hover:opacity-80 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-500"
      href={link}
      {...(openInNewTab && { target: '_blank', rel: 'noopener noreferrer' })}
    >
      {card}
    </a>
  );
};

export default LogoCard;
