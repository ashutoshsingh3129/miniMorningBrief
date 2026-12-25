'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';

const LINKS = [
  { href: '/', label: 'Brief' },
  { href: '/watchlist', label: 'Watchlist' },
];

export function SiteNav() {
  const pathname = usePathname();
  return (
    <nav>
      {LINKS.map(({ href, label }) => (
        <Link key={href} href={href} aria-current={pathname === href ? 'page' : undefined}>
          {label}
        </Link>
      ))}
    </nav>
  );
}
