import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import { SiteNav } from '@/components/site-nav';
import './globals.css';

export const metadata: Metadata = {
  title: 'Mini Morning Brief',
  description: 'What changed in the stocks you follow, in numbers.',
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body>
        <header className="site-header">
          <p className="site-name">Mini Morning Brief</p>
          <SiteNav />
        </header>
        <main>{children}</main>
        <footer>Fictional sample data. Facts only, not investment advice.</footer>
      </body>
    </html>
  );
}
