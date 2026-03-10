
'use client';

import { useState } from 'react';
import { useForm, FormProvider } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import { ResultsForm } from './results-form';
import { ResultsPreview } from './results-preview';
import { Card } from '@/components/ui/card';

const partidoSchema = z.object({
  categoria: z.string(),
  equipoLocal: z.string().optional(),
  resultadoLocal: z.string().optional(),
  resultadoVisitante: z.string().optional(),
  equipoVisitante: z.string().optional(),
});

const resultsSchema = z.object({
  partidos: z.array(partidoSchema).length(8),
});

export type ResultsFormData = z.infer<typeof resultsSchema>;

const categoriasFijas = [
  'SEGUNDA REGIONAL G.1',
  'JUVENIL PRIMERA G.1',
  'INFANTIL SEGUNDA G.3',
  'INFANTIL SEGUNDA G.2',
  'ALEVIN SEGUNDA G.2',
  'BENJAMIN SEGUNDA G.1',
  'BENJAMIN SEGUNDA G.3',
  'PREBENJAMIN PRIMERA G.1',
];

export function ResultsEditor() {
  const [backgroundImage, setBackgroundImage] = useState<string | null>(null);

  const form = useForm<ResultsFormData>({
    resolver: zodResolver(resultsSchema),
    defaultValues: {
      partidos: categoriasFijas.map((cat) => ({
        categoria: cat,
        equipoLocal: '',
        resultadoLocal: '-',
        resultadoVisitante: '-',
        equipoVisitante: '',
      })),
    },
  });

  const formData = form.watch();

  return (
    <FormProvider {...form}>
      <div className="container mx-auto p-4 md:p-8">
        <header className="mb-8">
          <h1 className="text-3xl font-bold font-headline">Cartel Resultados</h1>
          <p className="text-muted-foreground mt-1">Genera automáticamente el cartel de la jornada superponiendo los datos sobre tu fondo.</p>
        </header>
        
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          <div className="lg:col-span-5 space-y-6">
            <ResultsForm setBackgroundImage={setBackgroundImage} />
          </div>
          <div className="lg:col-span-7 lg:sticky lg:top-24">
            <Card className="p-6 bg-card border-2 border-primary/10">
              <h2 className="text-xl font-bold mb-6 font-headline text-center">Vista Previa del Cartel</h2>
              <ResultsPreview 
                data={formData} 
                backgroundImage={backgroundImage} 
              />
            </Card>
          </div>
        </div>
      </div>
    </FormProvider>
  );
}
