import { cva } from 'class-variance-authority';

const dividerVariants = cva('w-full', {
  variants: {
    color: {
      dark: 'border-primary-dark',
      light: 'border-primary-light',
      black:  'border-brand-black',
      navy: 'border-brand-navy',
      blue: 'border-brand-blue',
      blueSoft: 'border-brand-blue-soft',
      white: 'border-brand-white',
      gold: 'border-brand-gold',
      goldSoft: 'border-brand-gold-soft',
      gray: 'border-brand-gray',
      orange: 'border-brand-orange',
      orangeSoft: 'border-brand-orange-soft',
    },
    thickness: {
      thin: 'border-t',
      medium: 'border-t-2',
      thick: 'border-t-4',
    },
  },
  defaultVariants: {
    color: 'gray',
    thickness: 'thin',
  },
});

const Divider = ({ color = 'gray', thickness = 'thin' }) => {
  return <hr className={dividerVariants({ color, thickness })} />;
};

export default Divider;
