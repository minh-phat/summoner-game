import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'KAMI — Thế giới linh thú',
  description: 'Gặp gỡ những linh thú đáng yêu và viết nên câu chuyện phép màu của riêng bạn.',
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="vi">
      <body>{children}</body>
    </html>
  );
}
