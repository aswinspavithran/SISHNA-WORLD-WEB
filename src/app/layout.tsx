import type { Metadata, Viewport } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'SISHNA WORLD — A World of Endless Little Adventures',
  description: 'A premium 3D open-world browser adventure created with care by Aswin for Sishna. Explore Paradise Island, play arcade games, find birthday stars and discover a special surprise.',
  manifest: undefined,
  icons: { icon: '/favicon.svg' }
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  maximumScale: 1,
  userScalable: false,
  themeColor: '#0e1a38'
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
