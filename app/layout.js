import './globals.css';

export const metadata = {
  title: { default: 'Ministerio de Hacienda | Costa Rica', template: '%s | Ministerio de Hacienda' },
  description: 'Trámites, servicios e información fiscal del Ministerio de Hacienda de Costa Rica.',
  robots: { index: false, follow: false },
};

export default function Raiz({ children }) {
  return (
    <html lang="es">
      <body>{children}</body>
    </html>
  );
}
