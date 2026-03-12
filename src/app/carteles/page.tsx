
'use client';

import { TemplateGallery } from '@/components/carteles/template-gallery';

export default function CartelesPage() {
  return (
    <div className="min-h-screen bg-background">
      <div className="container mx-auto py-10 px-4">
        <header className="mb-10 text-center">
          <h1 className="text-4xl font-bold font-headline tracking-tight text-primary uppercase">Gestión de Carteles</h1>
          <p className="text-muted-foreground mt-2 max-w-2xl mx-auto">
            Aquí guardaremos todos los carteles y plantillas de fondo que vamos a usar en las diferentes secciones.
          </p>
        </header>
        <TemplateGallery />
      </div>
    </div>
  );
}
