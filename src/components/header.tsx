
'use client';

import Link from 'next/link';
import { Goal, Image as ImageIcon } from 'lucide-react';
import { usePathname } from 'next/navigation';
import { cn } from '@/lib/utils';

export function AppHeader() {
  const pathname = usePathname();

  const navItems = [
    { name: 'Inicio', href: '/' },
    { name: 'Fútbol Base', href: '/futbol-base' },
    { name: 'Resultados', href: '/resultados' },
    { name: 'Carteles', href: '/carteles', icon: ImageIcon },
  ];

  return (
    <header className="sticky top-0 z-50 w-full border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
      <div className="container flex h-14 items-center">
        <Link href="/" className="mr-6 flex items-center space-x-2">
          <Goal className="h-6 w-6 text-primary" />
          <span className="font-bold sm:inline-block font-headline text-lg">
            PosterPro Fútbol
          </span>
        </Link>
        <nav className="flex items-center space-x-6 text-sm font-medium">
          {navItems.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                "transition-colors hover:text-primary flex items-center gap-1",
                pathname === item.href ? "text-primary" : "text-muted-foreground"
              )}
            >
              {item.icon && <item.icon className="w-4 h-4" />}
              {item.name}
            </Link>
          ))}
        </nav>
      </div>
    </header>
  );
}
