'use client';

import { Button } from '@/components/ui/button';
import { Home } from 'lucide-react';
import Link from 'next/link';

export function BackButton() {
  return (
    <div className="container mx-auto px-4 pt-6">
      <Button variant="outline" asChild className="group border-primary/20 hover:border-primary hover:bg-primary/5 transition-all">
        <Link href="/">
          <Home className="mr-2 h-4 w-4 transition-transform group-hover:scale-110 text-primary" />
          <span className="font-bold uppercase tracking-tight text-xs">Volver al menú principal</span>
        </Link>
      </Button>
    </div>
  );
}
