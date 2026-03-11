'use client';

import { useState } from 'react';
import { useFormContext, useFieldArray } from 'react-hook-form';
import { FutbolBaseFormData, EQUIPOS_BASE } from './futbol-base-editor';
import { processFutbolBaseImage } from '@/app/actions';
import { useToast } from '@/hooks/use-toast';
import { Card, CardContent } from '@/components/ui/card';
import { FormControl, FormField, FormItem, FormLabel } from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Loader2, ImageIcon, BadgeCheck } from 'lucide-react';
import ImageUpload from '../poster/image-upload';
import { Label } from '@/components/ui/label';
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@/components/ui/accordion';
import { Switch } from '@/components/ui/switch';

interface FutbolBaseFormProps {
  setBackgroundImage: (url: string | null) => void;
}

export function FutbolBaseForm({ setBackgroundImage }: FutbolBaseFormProps) {
  const form = useFormContext<FutbolBaseFormData>();
  const { fields } = useFieldArray({
    control: form.control,
    name: "matches"
  });
  const { toast } = useToast();
  const [isProcessingImage, setIsProcessingImage] = useState(false);
  const [imageFile, setImageFile] = useState<File | null>(null);

  const handleImageFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      setImageFile(file);
    }
  };

  const handleAIProcess = async () => {
    if (!imageFile) {
      toast({
        title: 'No se ha seleccionado una imagen',
        description: 'Por favor, elige una imagen con los partidos para procesar.',
        variant: 'destructive',
      });
      return;
    }

    setIsProcessingImage(true);
    const reader = new FileReader();
    reader.readAsDataURL(imageFile);
    reader.onload = async () => {
      const imageDataUri = reader.result as string;
      const result = await processFutbolBaseImage({ imageDataUri });
      if (result.success && result.data) {
        const aiMatches = result.data;
        
        // Emparejamiento por IA a los 6 fijos
        const updatedMatches = EQUIPOS_BASE.map((fixedTeam) => {
          // Buscar en los resultados de IA si hay algo que se parezca a este equipo fijo
          const match = aiMatches.find(m => 
            m.category.toUpperCase().includes(fixedTeam.split(' ')[0]) || // Match por primera palabra
            fixedTeam.toUpperCase().includes(m.category.toUpperCase())
          );

          if (match && !match.rest) {
            return {
              teamName: fixedTeam,
              rival: match.awayTeam || '',
              day: match.day || '',
              date: match.date || '',
              time: match.time || '',
              field: match.field || '',
              rest: false,
            };
          }

          return {
            teamName: fixedTeam,
            rival: '',
            day: '',
            date: '',
            time: '',
            field: '',
            rest: true,
          };
        });

        form.setValue('matches', updatedMatches);
        toast({
          title: 'Datos Extraídos',
          description: 'Se han emparejado los partidos detectados con los equipos fijos.',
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
      <section className="space-y-4">
        <h2 className="text-xl font-bold font-headline flex items-center gap-2">
          <span className="bg-primary text-primary-foreground w-6 h-6 rounded-full flex items-center justify-center text-xs">1</span>
          Subir fondo del cartel
        </h2>
        <Card className="border-2 border-dashed">
          <CardContent className="pt-6">
            <ImageUpload onUpload={setBackgroundImage} />
          </CardContent>
        </Card>
      </section>

      <section className="space-y-4">
        <h2 className="text-xl font-bold font-headline flex items-center gap-2">
          <span className="bg-primary text-primary-foreground w-6 h-6 rounded-full flex items-center justify-center text-xs">2</span>
          Analizar partidos (IA)
        </h2>
        <Card>
          <CardContent className="pt-6 space-y-4">
            <div className="space-y-2">
              <Label htmlFor="base-image" className="text-sm font-medium">Sube captura de los partidos</Label>
              <Input id="base-image" type="file" accept="image/*" onChange={handleImageFileChange} className="cursor-pointer" />
            </div>
            <Button 
              type="button" 
              onClick={handleAIProcess} 
              disabled={isProcessingImage || !imageFile}
              className="w-full bg-accent hover:bg-accent/90"
            >
              {isProcessingImage ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <ImageIcon className="mr-2 h-4 w-4" />}
              {isProcessingImage ? 'Analizando...' : 'Emparejar automáticamente'}
            </Button>
          </CardContent>
        </Card>
      </section>

      <section className="space-y-4">
        <h2 className="text-xl font-bold font-headline flex items-center gap-2">
          <span className="bg-primary text-primary-foreground w-6 h-6 rounded-full flex items-center justify-center text-xs">3</span>
          Revisión manual
        </h2>
        <Card>
          <CardContent className="pt-6">
            <Accordion type="single" collapsible className="w-full">
              {fields.map((field, index) => (
                <AccordionItem key={field.id} value={`match-${index}`} className="border-b last:border-0">
                  <AccordionTrigger className="text-sm font-bold hover:no-underline py-4">
                    <div className="flex flex-col items-start text-left">
                      <div className="flex items-center gap-2 text-primary">
                        <BadgeCheck className="w-4 h-4" />
                        <span className="uppercase tracking-tight text-xs font-bold">Bloque {index + 1}</span>
                      </div>
                      <span className="text-base">{EQUIPOS_BASE[index]}</span>
                    </div>
                  </AccordionTrigger>
                  <AccordionContent className="space-y-4 pt-2 pb-4">
                    <FormField
                      control={form.control}
                      name={`matches.${index}.rest`}
                      render={({ field }) => (
                        <FormItem className="flex items-center justify-between rounded-lg border p-3 shadow-sm bg-muted/30">
                          <div className="space-y-0.5">
                            <FormLabel className="text-base">¿Descansa?</FormLabel>
                          </div>
                          <FormControl>
                            <Switch
                              checked={field.value}
                              onCheckedChange={field.onChange}
                            />
                          </FormControl>
                        </FormItem>
                      )}
                    />

                    {!form.watch(`matches.${index}.rest`) ? (
                      <div className="space-y-4">
                        <FormField
                          control={form.control}
                          name={`matches.${index}.rival`}
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel className="text-xs uppercase">Rival</FormLabel>
                              <FormControl><Input {...field} placeholder="C. SOBRADILLO B" /></FormControl>
                            </FormItem>
                          )}
                        />
                        
                        <div className="grid grid-cols-2 gap-4">
                          <FormField
                            control={form.control}
                            name={`matches.${index}.day`}
                            render={({ field }) => (
                              <FormItem>
                                <FormLabel className="text-xs uppercase">Día</FormLabel>
                                <FormControl><Input {...field} placeholder="SABADO" /></FormControl>
                              </FormItem>
                            )}
                          />
                          <FormField
                            control={form.control}
                            name={`matches.${index}.date`}
                            render={({ field }) => (
                              <FormItem>
                                <FormLabel className="text-xs uppercase">Fecha</FormLabel>
                                <FormControl><Input {...field} placeholder="07/02" /></FormControl>
                              </FormItem>
                            )}
                          />
                          <FormField
                            control={form.control}
                            name={`matches.${index}.time`}
                            render={({ field }) => (
                              <FormItem>
                                <FormLabel className="text-xs uppercase">Hora</FormLabel>
                                <FormControl><Input {...field} placeholder="12:45" /></FormControl>
                              </FormItem>
                            )}
                          />
                          <FormField
                            control={form.control}
                            name={`matches.${index}.field`}
                            render={({ field }) => (
                              <FormItem>
                                <FormLabel className="text-xs uppercase">Campo</FormLabel>
                                <FormControl><Input {...field} placeholder="RAVELO" /></FormControl>
                              </FormItem>
                            )}
                          />
                        </div>
                      </div>
                    ) : (
                      <div className="p-4 bg-primary/5 rounded-md border border-primary/10 text-center">
                        <p className="text-sm font-bold text-primary italic">Este equipo aparecerá como DESCANSA</p>
                      </div>
                    )}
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
