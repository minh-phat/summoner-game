import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'KAMI — Summoner’s Atelier',
  description: 'A little magic, a lot of heart. Enter your summoner’s atelier.',
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="vi">
      <body>{children}</body>
    </html>
  );
}
