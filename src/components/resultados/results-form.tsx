
'use client';

import { useState } from 'react';
import { useFormContext, useFieldArray } from 'react-hook-form';
import { ResultsFormData } from './results-editor';
import { processResultsImage } from '@/app/actions';
import { useToast } from '@/hooks/use-toast';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Form, FormControl, FormField, FormItem, FormLabel } from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Loader2, ImageIcon, UploadCloud } from 'lucide-react';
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
        // Mapear los datos de la IA a nuestro formulario
        const currentPartidos = form.getValues('partidos');
        const updatedPartidos = currentPartidos.map((p, index) => {
          const aiMatch = result.data[index];
          if (aiMatch) {
            return {
              ...p,
              equipoLocal: aiMatch.equipoLocal,
              resultadoLocal: aiMatch.resultadoLocal,
              resultadoVisitante: aiMatch.resultadoVisitante,
              equipoVisitante: aiMatch.equipoVisitante,
            };
          }
          return p;
        });

        form.setValue('partidos', updatedPartidos);
        toast({
          title: 'Resultados Extraídos',
          description: 'Se han procesado los datos de la imagen correctamente.',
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
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle>Imagen de Fondo</CardTitle>
          <CardDescription>Sube el diseño base (1080x1080) sobre el que se colocarán los resultados.</CardDescription>
        </CardHeader>
        <CardContent>
          <ImageUpload onUpload={setBackgroundImage} />
        </CardContent>
      </Card>

      <Tabs defaultValue="manual">
        <TabsList className="grid w-full grid-cols-2">
          <TabsTrigger value="manual">Entrada Manual</TabsTrigger>
          <TabsTrigger value="ai">Carga por Imagen (IA)</TabsTrigger>
        </TabsList>

        <TabsContent value="manual" className="mt-4">
          <Card>
            <CardHeader>
              <CardTitle>Resultados de la Jornada</CardTitle>
              <CardDescription>Completa los equipos y marcadores para cada categoría.</CardDescription>
            </CardHeader>
            <CardContent>
              <Accordion type="single" collapsible className="w-full">
                {fields.map((field, index) => (
                  <AccordionItem key={field.id} value={`item-${index}`}>
                    <AccordionTrigger className="text-sm font-semibold">
                      {field.categoria}
                    </AccordionTrigger>
                    <AccordionContent className="space-y-4 pt-4">
                      <div className="grid grid-cols-5 gap-2 items-end">
                        <div className="col-span-2">
                          <FormField
                            control={form.control}
                            name={`partidos.${index}.equipoLocal`}
                            render={({ field }) => (
                              <FormItem>
                                <FormLabel className="text-xs">Local</FormLabel>
                                <FormControl><Input {...field} placeholder="Local" className="h-8 text-xs" /></FormControl>
                              </FormItem>
                            )}
                          />
                        </div>
                        <div className="col-span-1 flex gap-1 items-center justify-center">
                          <FormField
                            control={form.control}
                            name={`partidos.${index}.resultadoLocal`}
                            render={({ field }) => (
                              <FormItem className="w-full">
                                <FormControl><Input {...field} className="h-8 text-center px-1 text-xs" /></FormControl>
                              </FormItem>
                            )}
                          />
                          <span className="text-xs font-bold">-</span>
                          <FormField
                            control={form.control}
                            name={`partidos.${index}.resultadoVisitante`}
                            render={({ field }) => (
                              <FormItem className="w-full">
                                <FormControl><Input {...field} className="h-8 text-center px-1 text-xs" /></FormControl>
                              </FormItem>
                            )}
                          />
                        </div>
                        <div className="col-span-2">
                          <FormField
                            control={form.control}
                            name={`partidos.${index}.equipoVisitante`}
                            render={({ field }) => (
                              <FormItem>
                                <FormLabel className="text-xs">Visitante</FormLabel>
                                <FormControl><Input {...field} placeholder="Visitante" className="h-8 text-xs" /></FormControl>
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
        </TabsContent>

        <TabsContent value="ai" className="mt-4">
          <Card>
            <CardHeader>
              <CardTitle>Extraer con IA</CardTitle>
              <CardDescription>Sube una foto de los resultados y Gemini los extraerá por ti.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="results-image">Imagen de resultados</Label>
                <Input id="results-image" type="file" accept="image/*" onChange={handleImageFileChange} />
              </div>
              <Button 
                type="button" 
                onClick={handleAIProcess} 
                disabled={isProcessingImage || !resultsImageFile}
                className="w-full bg-accent hover:bg-accent/90"
              >
                {isProcessingImage ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <ImageIcon className="mr-2 h-4 w-4" />}
                {isProcessingImage ? 'Analizando imagen...' : 'Extraer Resultados'}
              </Button>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
