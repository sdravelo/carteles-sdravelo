
'use client';

import { useState } from 'react';
import { useForm, FormProvider } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import { ResultsForm } from './results-form';
import { ResultsPreview } from './results-preview';
import { Card } from '@/components/ui/card';
import { detectBoxesAction } from '@/app/actions';
import { useToast } from '@/hooks/use-toast';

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
  const [detectedBoxes, setDetectedBoxes] = useState<any[] | null>(null);
  const [isDetecting, setIsDetecting] = useState(false);
  const { toast } = useToast();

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

  const handleBackgroundUpload = async (url: string | null) => {
    setBackgroundImage(url);
    if (url) {
      setIsDetecting(true);
      const result = await detectBoxesAction({ imageDataUri: url });
      if (result.success && result.data) {
        setDetectedBoxes(result.data);
        toast({
          title: 'Zonas Detectadas',
          description: 'Se han identificado automáticamente los recuadros del fondo.',
        });
      } else {
        toast({
          title: 'Error de Detección',
          description: 'No se pudieron detectar las zonas automáticamente. Se usarán posiciones estándar.',
          variant: 'destructive',
        });
        setDetectedBoxes(null);
      }
      setIsDetecting(false);
    } else {
      setDetectedBoxes(null);
    }
  };

  const formData = form.watch();

  return (
    <FormProvider {...form}>
      <div className="container mx-auto p-4 md:p-8">
        <header className="mb-10 text-center">
          <h1 className="text-4xl font-bold font-headline tracking-tight text-primary uppercase">Cartel Resultados</h1>
          <p className="text-muted-foreground mt-2 max-w-2xl mx-auto">
            Sube tu fondo con recuadros y deja que la IA posicione los resultados automáticamente.
          </p>
        </header>
        
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
          <div className="lg:col-span-5 space-y-8">
            <ResultsForm setBackgroundImage={handleBackgroundUpload} isDetecting={isDetecting} />
          </div>

          <div className="lg:col-span-7 lg:sticky lg:top-24">
            <section className="space-y-6">
              <div className="flex items-center gap-2 mb-2">
                <div className="bg-primary text-primary-foreground w-6 h-6 rounded-full flex items-center justify-center font-bold text-xs">4</div>
                <h2 className="text-xl font-bold font-headline">Vista previa del cartel</h2>
              </div>
              <Card className="p-8 bg-card border-2 border-primary/10 shadow-xl min-h-[500px] flex items-center justify-center relative">
                <ResultsPreview 
                  data={formData} 
                  backgroundImage={backgroundImage} 
                  detectedBoxes={detectedBoxes}
                  isDetecting={isDetecting}
                />
              </Card>
            </section>
          </div>
        </div>
      </div>
    </FormProvider>
  );
}
