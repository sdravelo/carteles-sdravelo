'use client';

import { useState } from 'react';
import { useForm, FormProvider } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import { SeniorForm } from './senior-form';
import { SeniorPreview } from './senior-preview';
import { Card } from '@/components/ui/card';

const seniorSchema = z.object({
  seniorType: z.enum(['Juvenil', 'Regional']).default('Juvenil'),
  category: z.string().default(''),
  day: z.string().default(''),
  date: z.string().default(''),
  field: z.string().default(''),
  matchday: z.string().default(''),
  time: z.string().default(''),
  rivalName: z.string().default(''),
  rivalLogo: z.string().nullable().default(null),
  isAway: z.boolean().default(false),
  raveloLogo: z.string().nullable().default(null),
});

export type SeniorFormData = z.infer<typeof seniorSchema>;

export function SeniorEditor() {
  const [templateUrl, setTemplateUrl] = useState<string | null>(null);

  const form = useForm<SeniorFormData>({
    resolver: zodResolver(seniorSchema),
    defaultValues: {
      seniorType: 'Juvenil',
      category: '',
      day: '',
      date: '',
      field: '',
      matchday: '',
      time: '',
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
          <h1 className="text-4xl font-bold font-headline tracking-tight text-primary uppercase">Cartel Senior</h1>
          <p className="text-muted-foreground mt-2 max-w-2xl mx-auto">
            Sube tu plantilla de Regional o Juvenil y genera el cartel del partido al instante.
          </p>
        </header>
        
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
          <div className="lg:col-span-5 space-y-8">
            <SeniorForm setBackgroundImage={setTemplateUrl} />
          </div>

          <div className="lg:col-span-7 lg:sticky lg:top-24">
            <section className="space-y-6">
              <h2 className="text-xl font-bold font-headline flex items-center gap-2">
                <span className="bg-primary text-primary-foreground w-6 h-6 rounded-full flex items-center justify-center text-xs">V</span>
                Vista previa del cartel
              </h2>
              <Card className="p-4 md:p-8 bg-card border-2 border-primary/10 shadow-xl min-h-[600px] flex flex-col items-center justify-center relative overflow-hidden">
                <SeniorPreview 
                  data={formData} 
                  backgroundImage={templateUrl} 
                />
              </Card>
            </section>
          </div>
        </div>
      </div>
    </FormProvider>
  );
}
