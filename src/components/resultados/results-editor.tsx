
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
        resultadoLocal: '',
        resultadoVisitante: '',
        equipoVisitante: '',
      })),
    },
  });

  const formData = form.watch();

  return (
    <FormProvider {...form}>
      <div className="container mx-auto p-4 md:p-8">
        <header className="mb-10 text-center">
          <h1 className="text-4xl font-bold font-headline tracking-tight text-primary">CARTEL RESULTADOS</h1>
          <p className="text-muted-foreground mt-2 max-w-2xl mx-auto">
            Genera automáticamente el cartel de la jornada superponiendo los datos sobre tu fondo personalizado.
          </p>
        </header>
        
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
          {/* Secciones 1, 2 y 3: Entrada de Datos */}
          <div className="lg:col-span-5 space-y-8">
            <ResultsForm setBackgroundImage={setBackgroundImage} />
          </div>

          {/* Secciones 4 y 5: Vista Previa y Exportación */}
          <div className="lg:col-span-7 lg:sticky lg:top-24">
            <section className="space-y-6">
              <div className="flex items-center gap-2 mb-2">
                <div className="bg-primary text-primary-foreground w-6 h-6 rounded-full flex items-center justify-center font-bold text-xs">4</div>
                <h2 className="text-xl font-bold font-headline">Vista previa del cartel</h2>
              </div>
              <Card className="p-8 bg-card border-2 border-primary/10 shadow-xl min-h-[500px] flex items-center justify-center">
                <ResultsPreview 
                  data={formData} 
                  backgroundImage={backgroundImage} 
                />
              </Card>
            </section>
          </div>
        </div>
      </div>
    </FormProvider>
  );
}
