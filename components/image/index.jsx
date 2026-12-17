import { Image as ResponsiveImage } from 'drupal-canvas';

const px = (value) => (value ? `${value}px` : undefined);

const Image = ({
  image,
  widthPx: displayWidth,
  heightPx: displayHeight,
  widthTabletPx,
  heightTabletPx,
  widthDesktopPx,
  heightDesktopPx,
}) => {
  if (!image?.src) {
    return null;
  }

  const { src, alt, width, height } = image;

  // Each breakpoint inherits the previous one when not set.
  const w = displayWidth || width;
  const h = displayHeight;
  const wMd = widthTabletPx || w;
  const hMd = heightTabletPx || h;
  const wLg = widthDesktopPx || wMd;
  const hLg = heightDesktopPx || hMd;

  const style = {
    '--img-w': px(w),
    '--img-h': px(h) ?? 'auto',
    '--img-w-md': px(wMd),
    '--img-h-md': px(hMd) ?? 'auto',
    '--img-w-lg': px(wLg),
    '--img-h-lg': px(hLg) ?? 'auto',
  };

  return (
    <ResponsiveImage
      {...{ src, alt, width, height, style }}
      className="my-8 max-w-full w-[var(--img-w)] h-[var(--img-h)] md:w-[var(--img-w-md)] md:h-[var(--img-h-md)] lg:w-[var(--img-w-lg)] lg:h-[var(--img-h-lg)]"
    />
  );
};

export default Image;
