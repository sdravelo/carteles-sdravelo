
'use client';

import { useState, useEffect } from 'react';
import { useForm, FormProvider } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import { SeniorForm } from './senior-form';
import { SeniorPreview } from './senior-preview';
import { Card } from '@/components/ui/card';
import { useFirebase } from '@/firebase';
import { ref, getDownloadURL } from 'firebase/storage';
import { useToast } from '@/hooks/use-toast';

const seniorSchema = z.object({
  seniorType: z.enum(['Juvenil', 'Regional']).default('Juvenil'),
  templateSource: z.enum(['saved', 'new']).default('saved'),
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
  const [backgroundImage, setBackgroundImage] = useState<string | null>(null);
  const [isLoadingTemplate, setIsLoadingTemplate] = useState(false);
  const { storage } = useFirebase();
  const { toast } = useToast();

  const form = useForm<SeniorFormData>({
    resolver: zodResolver(seniorSchema),
    defaultValues: {
      seniorType: 'Juvenil',
      templateSource: 'saved',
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

  const seniorType = form.watch('seniorType');
  const templateSource = form.watch('templateSource');

  useEffect(() => {
    if (templateSource === 'saved' && storage) {
      setIsLoadingTemplate(true);
      const fileName = seniorType === 'Juvenil' ? 'senior-juvenil.jpg' : 'senior-regional.jpg';
      const templateRef = ref(storage, `templates/${fileName}`);
      
      getDownloadURL(templateRef)
        .then((url) => {
          setBackgroundImage(url);
        })
        .catch((error) => {
          console.warn("Template not found in storage:", error);
          setBackgroundImage(null);
          toast({
            title: "Plantilla no encontrada",
            description: `No hay una plantilla guardada para ${seniorType}. Sube una nueva para empezar.`,
            variant: "destructive",
          });
        })
        .finally(() => {
          setIsLoadingTemplate(false);
        });
    } else if (templateSource === 'new') {
      // We don't clear the background image here immediately to avoid flickering 
      // when switching if the user has already uploaded one.
      // Instead, we let the SeniorForm handle the upload and setBackgroundImage.
    }
  }, [seniorType, templateSource, storage, toast]);

  const formData = form.watch();

  return (
    <FormProvider {...form}>
      <div className="container mx-auto p-4 md:p-8">
        <header className="mb-10 text-center">
          <h1 className="text-4xl font-bold font-headline tracking-tight text-primary uppercase">Cartel Senior</h1>
          <p className="text-muted-foreground mt-2 max-w-2xl mx-auto">
            Gestiona tus plantillas guardadas o sube nuevas para tus partidos de Regional y Juvenil.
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
                {isLoadingTemplate ? (
                  <div className="flex flex-col items-center gap-2">
                    <div className="w-8 h-8 border-4 border-primary border-t-transparent rounded-full animate-spin"></div>
                    <p className="text-sm text-muted-foreground">Cargando plantilla guardada...</p>
                  </div>
                ) : (
                  <SeniorPreview 
                    data={formData} 
                    backgroundImage={backgroundImage} 
                  />
                )}
              </Card>
            </section>
          </div>
        </div>
      </div>
    </FormProvider>
  );
}
