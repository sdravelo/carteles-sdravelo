'use client';

import { useState } from 'react';
import { useFormContext, useFieldArray } from 'react-hook-form';
import { ResultsFormData } from './results-editor';
import { processResultsImage } from '@/app/actions';
import { useToast } from '@/hooks/use-toast';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Form, FormControl, FormField, FormItem, FormLabel } from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Loader2, ImageIcon, Users, Hash } from 'lucide-react';
import ImageUpload from '../poster/image-upload';
import { Label } from '@/components/ui/label';
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@/components/ui/accordion';

interface ResultsFormProps {
  setBackgroundImage: (url: string | null) => void;
}

export function ResultsForm({ setBackgroundImage }: ResultsFormProps) {
  const form = useFormContext<ResultsFormData>();
  const { fields } = useFieldArray({
    control: form.control,
    name: "partidos"
  });
  const { toast } = useToast();
  const [isProcessingImage, setIsProcessingImage] = useState(false);
  const [resultsImageFile, setResultsImageFile] = useState<File | null>(null);

  const handleImageFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      setResultsImageFile(file);
    }
  };

  // Limpiar texto basura de la IA
  const cleanAIText = (text: string | null | undefined) => {
    if (!text) return "";
    const forbidden = ["If you want", "let me know", "analyze more", "specific requirements"];
    const value = String(text).trim();
    if (forbidden.some(f => value.includes(f))) return "";
    return value;
  };

  const handleAIProcess = async () => {
    if (!resultsImageFile) {
      toast({
        title: 'No se ha seleccionado una imagen',
        description: 'Por favor, elige una imagen con los resultados para procesar.',
        variant: 'destructive',
      });
      return;
    }

    setIsProcessingImage(true);
    const reader = new FileReader();
    reader.readAsDataURL(resultsImageFile);
    reader.onload = async () => {
      const imageDataUri = reader.result as string;
      const result = await processResultsImage({ imageDataUri });
      if (result.success && result.data) {
        const currentPartidos = form.getValues('partidos');
        
        // Solo tomar los primeros 8 resultados y limpiarlos
        const updatedPartidos = currentPartidos.map((p, index) => {
          const aiMatch = result.data[index];
          if (aiMatch) {
            return {
              ...p,
              equipoLocal: cleanAIText(aiMatch.equipoLocal) || p.equipoLocal,
              resultadoLocal: cleanAIText(aiMatch.resultadoLocal) || p.resultadoLocal,
              resultadoVisitante: cleanAIText(aiMatch.resultadoVisitante) || p.resultadoVisitante,
              equipoVisitante: cleanAIText(aiMatch.equipoVisitante) || p.equipoVisitante,
            };
          }
          return p;
        });

        form.setValue('partidos', updatedPartidos);
        toast({
          title: 'Resultados Extraídos',
          description: 'Se han detectado los equipos y marcadores correctamente.',
        });
      } else {
        toast({
          title: 'Error de Procesamiento',
          description: result.error,
          variant: 'destructive',
        });
      }
      setIsProcessingImage(false);
    };
  };

  return (
    <div className="space-y-10">
      {/* SECCIÓN 1: SUBIR FONDO */}
      <section className="space-y-4">
        <div className="flex items-center gap-2">
          <div className="bg-primary text-primary-foreground w-6 h-6 rounded-full flex items-center justify-center font-bold text-xs">1</div>
          <h2 className="text-xl font-bold font-headline">Subir fondo del cartel</h2>
        </div>
        <Card className="border-2 border-dashed">
          <CardContent className="pt-6 text-center">
            <ImageUpload onUpload={setBackgroundImage} />
            <p className="text-xs text-muted-foreground mt-2">Usa la plantilla estándar de 1080x1080.</p>
          </CardContent>
        </Card>
      </section>

      {/* SECCIÓN 2: SUBIR IMAGEN CON RESULTADOS */}
      <section className="space-y-4">
        <div className="flex items-center gap-2">
          <div className="bg-primary text-primary-foreground w-6 h-6 rounded-full flex items-center justify-center font-bold text-xs">2</div>
          <h2 className="text-xl font-bold font-headline">Subir imagen con resultados (IA)</h2>
        </div>
        <Card>
          <CardContent className="pt-6 space-y-4">
            <div className="space-y-2">
              <Label htmlFor="results-image" className="text-sm font-medium">Captura de pantalla o foto de marcadores</Label>
              <Input id="results-image" type="file" accept="image/*" onChange={handleImageFileChange} className="cursor-pointer" />
            </div>
            <Button 
              type="button" 
              onClick={handleAIProcess} 
              disabled={isProcessingImage || !resultsImageFile}
              className="w-full bg-accent hover:bg-accent/90 transition-all shadow-md"
            >
              {isProcessingImage ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <ImageIcon className="mr-2 h-4 w-4" />}
              {isProcessingImage ? 'Analizando marcadores...' : 'Detección automática de resultados'}
            </Button>
          </CardContent>
        </Card>
      </section>

      {/* SECCIÓN 3: FORMULARIO MANUAL */}
      <section className="space-y-4">
        <div className="flex items-center gap-2">
          <div className="bg-primary text-primary-foreground w-6 h-6 rounded-full flex items-center justify-center font-bold text-xs">3</div>
          <h2 className="text-xl font-bold font-headline">Formulario manual de resultados</h2>
        </div>
        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Revisa o completa los datos para los 8 partidos del cartel.</CardDescription>
          </CardHeader>
          <CardContent>
            <Accordion type="single" collapsible className="w-full">
              {fields.map((field, index) => (
                <AccordionItem key={field.id} value={`item-${index}`} className="border-b last:border-0">
                  <AccordionTrigger className="text-sm font-bold hover:no-underline py-4">
                    <div className="flex items-center gap-2">
                      <Hash className="w-4 h-4 text-primary" />
                      {field.categoria}
                    </div>
                  </AccordionTrigger>
                  <AccordionContent className="space-y-6 pt-2 pb-6">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div className="space-y-4">
                        <FormField
                          control={form.control}
                          name={`partidos.${index}.equipoLocal`}
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel className="flex items-center gap-2 text-xs uppercase"><Users className="w-3 h-3" /> Equipo Local</FormLabel>
                              <FormControl><Input {...field} placeholder="Nombre local" /></FormControl>
                            </FormItem>
                          )}
                        />
                        <FormField
                          control={form.control}
                          name={`partidos.${index}.resultadoLocal`}
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel className="text-xs uppercase">Goles Local</FormLabel>
                              <FormControl><Input {...field} className="text-center font-bold" /></FormControl>
                            </FormItem>
                          )}
                        />
                      </div>
                      <div className="space-y-4">
                        <FormField
                          control={form.control}
                          name={`partidos.${index}.equipoVisitante`}
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel className="flex items-center gap-2 text-xs uppercase"><Users className="w-3 h-3" /> Equipo Visitante</FormLabel>
                              <FormControl><Input {...field} placeholder="Nombre visitante" /></FormControl>
                            </FormItem>
                          )}
                        />
                        <FormField
                          control={form.control}
                          name={`partidos.${index}.resultadoVisitante`}
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel className="text-xs uppercase">Goles Visitante</FormLabel>
                              <FormControl><Input {...field} className="text-center font-bold" /></FormControl>
                            </FormItem>
                          )}
                        />
                      </div>
                    </div>
                  </AccordionContent>
                </AccordionItem>
              ))}
            </Accordion>
          </CardContent>
        </Card>
      </section>
    </div>
  );
}
