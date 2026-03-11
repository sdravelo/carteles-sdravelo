'use client';

import { useState } from 'react';
import { useForm, FormProvider } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import { FutbolBaseForm } from './futbol-base-form';
import { FutbolBasePreview } from './futbol-base-preview';
import { Card } from '@/components/ui/card';

const matchSchema = z.object({
  category: z.string().optional(),
  homeTeam: z.string().optional(),
  awayTeam: z.string().optional(),
  day: z.string().optional(),
  date: z.string().optional(),
  time: z.string().optional(),
  field: z.string().optional(),
  rest: z.boolean().default(false),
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
      matches: Array(6).fill({
        category: '',
        homeTeam: '',
        awayTeam: '',
        day: '',
        date: '',
        time: '',
        field: '',
        rest: false,
      }),
    },
  });

  const formData = form.watch();

  return (
    <FormProvider {...form}>
      <div className="container mx-auto p-4 md:p-8">
        <header className="mb-10 text-center">
          <h1 className="text-4xl font-bold font-headline tracking-tight text-primary uppercase">Cartel Fútbol Base</h1>
          <p className="text-muted-foreground mt-2 max-w-2xl mx-auto">
            Sube la imagen con los partidos de la semana y el sistema generará el cartel automáticamente.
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
