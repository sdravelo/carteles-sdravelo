
'use client';

import { useState } from 'react';
import { useForm, FormProvider } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import { ProximaJornadaForm } from './proxima-jornada-form';
import { ProximaJornadaPreview } from './proxima-jornada-preview';
import { Card } from '@/components/ui/card';

const posterSchema = z.object({
  day: z.string().default(''),
  date: z.string().default(''),
  field: z.string().default(''),
  matchday: z.string().default(''),
  time: z.string().default(''),
  raveloName: z.string().default(''),
  rivalName: z.string().default(''),
  rivalLogo: z.string().nullable().default(null),
  isAway: z.boolean().default(false),
  raveloLogo: z.string().nullable().default(null),
});

export type ProximaJornadaFormData = z.infer<typeof posterSchema>;

export function ProximaJornadaEditor() {
  const [backgroundImage, setBackgroundImage] = useState<string | null>(null);
  
  const form = useForm<ProximaJornadaFormData>({
    resolver: zodResolver(posterSchema),
    defaultValues: {
      day: '',
      date: '',
      field: '',
      matchday: '',
      time: '',
      raveloName: '',
      rivalName: '',
      isAway: false,
      rivalLogo: null,
      raveloLogo: null,
    },
  });

  const formData = form.watch();

  return (
    <FormProvider {...form}>
      <div className="container mx-auto p-4 md:p-8">
        <header className="mb-10 text-center">
          <h1 className="text-4xl font-black font-headline tracking-tighter text-primary uppercase italic">Próxima Jornada</h1>
          <p className="text-muted-foreground mt-2 max-w-2xl mx-auto uppercase font-bold text-xs tracking-widest">
            Generador oficial con coordenadas fijas 1080x1350. Selecciona una plantilla de la galería.
          </p>
        </header>
        
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
          <div className="lg:col-span-5 space-y-8">
            <ProximaJornadaForm setBackgroundImage={setBackgroundImage} />
          </div>

          <div className="lg:col-span-7 lg:sticky lg:top-24">
            <section className="space-y-6">
              <h2 className="text-xl font-black font-headline flex items-center gap-2 uppercase tracking-tighter">
                <span className="bg-primary text-primary-foreground w-6 h-6 rounded-full flex items-center justify-center text-[10px]">V</span>
                Vista previa oficial
              </h2>
              <Card className="p-4 md:p-8 bg-card border-2 border-primary/10 shadow-xl min-h-[600px] flex flex-col items-center justify-center relative overflow-hidden">
                <ProximaJornadaPreview 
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
