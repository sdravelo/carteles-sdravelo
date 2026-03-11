'use client';

import { useState } from 'react';
import { useForm, FormProvider } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import { FutbolBaseForm } from './futbol-base-form';
import { FutbolBasePreview } from './futbol-base-preview';
import { Card } from '@/components/ui/card';

export const EQUIPOS_BASE = [
  'INFANTIL P. GIOBA',
  'INFANTIL CUMANA',
  'ALEVIN',
  'BENJAMIN A',
  'BENJAMIN B',
  'PREBENJAMIN',
];

const matchSchema = z.object({
  teamName: z.string(), // Fijo según EQUIPOS_BASE
  rival: z.string().optional(),
  day: z.string().optional(),
  date: z.string().optional(),
  time: z.string().optional(),
  field: z.string().optional(),
  rest: z.boolean().default(true),
});

const futbolBaseSchema = z.object({
  matches: z.array(matchSchema).length(6),
});

export type FutbolBaseFormData = z.infer<typeof futbolBaseSchema>;

export function FutbolBaseEditor() {
  const [backgroundImage, setBackgroundImage] = useState<string | null>(null);

  const form = useForm<FutbolBaseFormData>({
    resolver: zodResolver(futbolBaseSchema),
    defaultValues: {
      matches: EQUIPOS_BASE.map((team) => ({
        teamName: team,
        rival: '',
        day: '',
        date: '',
        time: '',
        field: '',
        rest: true,
      })),
    },
  });

  const formData = form.watch();

  return (
    <FormProvider {...form}>
      <div className="container mx-auto p-4 md:p-8">
        <header className="mb-10 text-center">
          <h1 className="text-4xl font-bold font-headline tracking-tight text-primary uppercase">Cartel Fútbol Base</h1>
          <p className="text-muted-foreground mt-2 max-w-2xl mx-auto">
            Estructura fija de 6 equipos. Sube la imagen de los partidos y el sistema los emparejará automáticamente.
          </p>
        </header>
        
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
          <div className="lg:col-span-5 space-y-8">
            <FutbolBaseForm setBackgroundImage={setBackgroundImage} />
          </div>

          <div className="lg:col-span-7 lg:sticky lg:top-24">
            <section className="space-y-6">
              <h2 className="text-xl font-bold font-headline flex items-center gap-2">
                <span className="bg-primary text-primary-foreground w-6 h-6 rounded-full flex items-center justify-center text-xs">V</span>
                Vista previa del cartel
              </h2>
              <Card className="p-8 bg-card border-2 border-primary/10 shadow-xl min-h-[600px] flex items-center justify-center relative overflow-hidden">
                <FutbolBasePreview 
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
