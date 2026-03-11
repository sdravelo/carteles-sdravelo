'use client';

import { useState } from 'react';
import { useForm, FormProvider } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import { SeniorForm } from './senior-form';
import { SeniorPreview } from './senior-preview';
import { Card } from '@/components/ui/card';

const seniorSchema = z.object({
  category: z.string().default('REGIONAL SEGUNDA'),
  day: z.string().default('SABADO'),
  date: z.string().default('07/02'),
  field: z.string().default('RAVELO'),
  matchday: z.string().default('J.18'),
  time: z.string().default('18:00'),
  rivalName: z.string().default('EQUIPO RIVAL'),
  rivalLogo: z.string().nullable().default(null),
  isAway: z.boolean().default(false),
  raveloLogo: z.string().nullable().default(null),
});

export type SeniorFormData = z.infer<typeof seniorSchema>;

export function SeniorEditor() {
  const [backgroundImage, setBackgroundImage] = useState<string | null>(null);

  const form = useForm<SeniorFormData>({
    resolver: zodResolver(seniorSchema),
    defaultValues: {
      category: 'REGIONAL SEGUNDA',
      day: 'SABADO',
      date: '07/02',
      field: 'RAVELO',
      matchday: 'J.18',
      time: '18:00',
      rivalName: 'EQUIPO RIVAL',
      isAway: false,
    },
  });

  const formData = form.watch();

  return (
    <FormProvider {...form}>
      <div className="container mx-auto p-4 md:p-8">
        <header className="mb-10 text-center">
          <h1 className="text-4xl font-bold font-headline tracking-tight text-primary uppercase">Cartel Senior</h1>
          <p className="text-muted-foreground mt-2 max-w-2xl mx-auto">
            Unifica Regional y Juvenil. Sube la captura de la federación para rellenar los datos automáticamente.
          </p>
        </header>
        
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
          <div className="lg:col-span-5 space-y-8">
            <SeniorForm setBackgroundImage={setBackgroundImage} />
          </div>

          <div className="lg:col-span-7 lg:sticky lg:top-24">
            <section className="space-y-6">
              <h2 className="text-xl font-bold font-headline flex items-center gap-2">
                <span className="bg-primary text-primary-foreground w-6 h-6 rounded-full flex items-center justify-center text-xs">V</span>
                Vista previa del cartel
              </h2>
              <Card className="p-4 md:p-8 bg-card border-2 border-primary/10 shadow-xl min-h-[600px] flex items-center justify-center relative overflow-hidden">
                <SeniorPreview 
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
