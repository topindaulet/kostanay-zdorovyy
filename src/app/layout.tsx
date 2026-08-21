import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'Meal Planner',
  description: 'Автоматическое планирование питания и закупок',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ru">
      <body>{children}</body>
    </html>
  );
}
