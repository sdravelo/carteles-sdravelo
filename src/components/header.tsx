
'use client';

import Link from 'next/link';
import { Goal, Image as ImageIcon, CalendarDays, Trophy } from 'lucide-react';
import { usePathname } from 'next/navigation';
import { cn } from '@/lib/utils';

export function AppHeader() {
  const pathname = usePathname();

  const navItems = [
    { name: 'Inicio', href: '/' },
    { name: 'P. Jornada', href: '/proxima-jornada', icon: CalendarDays },
    { name: 'Resultados', href: '/resultados', icon: Trophy },
    { name: 'Base', href: '/futbol-base', icon: Goal },
    { name: 'Galería', href: '/carteles', icon: ImageIcon },
  ];

  return (
    <header className="sticky top-0 z-50 w-full border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
      <div className="container flex h-14 items-center">
        <Link href="/" className="mr-6 flex items-center space-x-2">
          <Goal className="h-6 w-6 text-primary" />
          <span className="font-black sm:inline-block font-headline text-lg uppercase tracking-tighter">
            PosterPro Ravelo
          </span>
        </Link>
        <nav className="flex items-center space-x-4 text-[10px] sm:text-xs font-bold uppercase tracking-widest">
          {navItems.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                "transition-colors hover:text-primary flex items-center gap-1",
                pathname === item.href ? "text-primary border-b-2 border-primary pb-0.5" : "text-muted-foreground"
              )}
            >
              {item.icon && <item.icon className="w-3 h-3 sm:w-4 sm:h-4" />}
              {item.name}
            </Link>
          ))}
        </nav>
      </div>
    </header>
  );
}
