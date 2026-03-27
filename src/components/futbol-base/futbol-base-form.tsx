
'use client';

import { useState, useEffect, useCallback } from 'react';
import { useFormContext, useFieldArray } from 'react-hook-form';
import { FutbolBaseFormData, EQUIPOS_BASE } from './futbol-base-editor';
import { processFutbolBaseImage, processFutbolBasePDFFromClient } from '@/app/actions';
import { useToast } from '@/hooks/use-toast';
import { Card, CardContent } from '@/components/ui/card';
import { FormControl, FormField, FormItem, FormLabel } from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Loader2, ImageIcon, BadgeCheck, Library, Upload } from 'lucide-react';
import ImageUpload from '../poster/image-upload';
import { Label } from '@/components/ui/label';
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@/components/ui/accordion';
import { Switch } from '@/components/ui/switch';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { useStorage } from '@/firebase';
import { ref, listAll, getDownloadURL } from 'firebase/storage';
import Image from 'next/image';
import { ScrollArea } from '@/components/ui/scroll-area';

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
  const storage = useStorage();

  const [isProcessingImage, setIsProcessingImage] = useState(false);
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [galleryImages, setGalleryImages] = useState<{name: string, url: string}[]>([]);
  const [isLoadingGallery, setIsLoadingGallery] = useState(false);

  const loadGallery = useCallback(async () => {
    if (!storage) return;
    setIsLoadingGallery(true);
    try {
      const rootRef = ref(storage, "");
      const result = await listAll(rootRef);
      const images = await Promise.all(
        result.items.map(async (item) => ({
          name: item.name,
          url: await getDownloadURL(item)
        }))
      );
      setGalleryImages(images);
    } catch (error) {
      console.error("Error loading gallery for Futbol Base:", error);
    } finally {
      setIsLoadingGallery(false);
    }
  }, [storage]);

  useEffect(() => {
    loadGallery();
  }, [loadGallery]);

  const handleImageFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      setImageFile(file);
    }
  };

  const handleAIProcess = async () => {
    if (!imageFile) {
      toast({
        title: 'No se ha seleccionado un archivo',
        description: 'Por favor, elige una imagen o PDF con los partidos para procesar.',
        variant: 'destructive',
      });
      return;
    }

    setIsProcessingImage(true);
    const reader = new FileReader();
    reader.readAsDataURL(imageFile);
    reader.onload = async () => {
      try {
        const fileDataUri = reader.result as string;
        
        // Detectar tipo de archivo
        const isPDF = fileDataUri.startsWith('data:application/pdf;base64,');
        const isImage = /^data:image\/(png|jpeg|jpg|gif|webp);base64,/.test(fileDataUri);
        
        if (!isPDF && !isImage) {
          toast({
            title: 'Formato no soportado',
            description: 'Use PNG, JPG o PDF.',
            variant: 'destructive',
          });
          setIsProcessingImage(false);
          return;
        }

        // Si es imagen, usar flujo existente
        if (isImage) {
          console.log('[CLIENTE] Detectado archivo de imagen');
          const result = await processFutbolBaseImage({ imageDataUri: fileDataUri });
          if (result.success && result.data) {
            const aiMatches = result.data;
            
            const updatedMatches = EQUIPOS_BASE.map((fixedTeam) => {
              const match = aiMatches.find(m => m.teamName === fixedTeam);

              if (match && !match.rest) {
                return {
                  teamName: fixedTeam,
                  rival: match.rival || '',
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
              title: 'Datos Procesados',
              description: 'Se han filtrado las categorías base y emparejado los partidos correctamente.',
            });
          } else {
            toast({
              title: 'Error de Procesamiento',
              description: result.error,
              variant: 'destructive',
            });
          }
          setIsProcessingImage(false);
          return;
        }

        // Si es PDF, procesarlo en cliente primero
        console.log('[CLIENTE] Detectado archivo PDF. Iniciando procesamiento en cliente...');
        
        const { processPDFFile } = await import('@/lib/pdf-utils');
        
        let pdfContent;
        try {
          pdfContent = await processPDFFile(imageFile);
        } catch (pdfError) {
          const errorMsg = pdfError instanceof Error ? pdfError.message : 'Error desconocido';
          console.error('[CLIENTE] Error al procesar PDF:', errorMsg);
          toast({
            title: 'Error al leer PDF',
            description: 'No se pudo leer el archivo PDF.',
            variant: 'destructive',
          });
          setIsProcessingImage(false);
          return;
        }

        // Mostrar logs
        pdfContent.logs.forEach((log: string) => console.log(log));

        console.log('[CLIENTE] PDF procesado en cliente, enviando al servidor...');

        // Enviar al servidor con datos ya procesados
        const result = await processFutbolBasePDFFromClient({
          type: pdfContent.type,
          content: pdfContent.content,
          pdfText: pdfContent.textExtracted,
          logs: pdfContent.logs,
        });

        if (result.success && result.data) {
          const aiMatches = result.data;
          
          const updatedMatches = EQUIPOS_BASE.map((fixedTeam) => {
            const match = aiMatches.find(m => m.teamName === fixedTeam);

            if (match && !match.rest) {
              return {
                teamName: fixedTeam,
                rival: match.rival || '',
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
            title: 'Datos Procesados',
            description: 'Se han filtrado las categorías base y emparejado los partidos correctamente.',
          });
        } else {
          toast({
            title: 'Error de Procesamiento',
            description: result.error,
            variant: 'destructive',
          });
        }
      } catch (error) {
        const errorMsg = error instanceof Error ? error.message : 'Error desconocido';
        console.error('[CLIENTE] Error inesperado:', errorMsg);
        toast({
          title: 'Error inesperado',
          description: 'Ocurrió un error al procesar el archivo.',
          variant: 'destructive',
        });
      } finally {
        setIsProcessingImage(false);
      }
    };
  };

  return (
    <div className="space-y-10">
      <section className="space-y-4">
        <h2 className="text-xl font-bold font-headline flex items-center gap-2">
          <span className="bg-primary text-primary-foreground w-6 h-6 rounded-full flex items-center justify-center text-xs">1</span>
          Subir fondo del cartel
        </h2>
        <Tabs defaultValue="gallery" className="w-full">
          <TabsList className="grid w-full grid-cols-2">
            <TabsTrigger value="gallery" className="flex gap-2 font-bold uppercase text-[10px]"><Library className="w-3 h-3" /> Galería</TabsTrigger>
            <TabsTrigger value="upload" className="flex gap-2 font-bold uppercase text-[10px]"><Upload className="w-3 h-3" /> Subir</TabsTrigger>
          </TabsList>
          <TabsContent value="gallery" className="pt-4">
            <Card>
              <CardContent className="pt-6">
                {isLoadingGallery ? (
                  <div className="flex justify-center py-8"><Loader2 className="animate-spin text-primary" /></div>
                ) : galleryImages.length > 0 ? (
                  <ScrollArea className="h-64 rounded-md border p-2 bg-muted/20">
                    <div className="grid grid-cols-2 gap-2">
                      {galleryImages.map((img) => (
                        <button
                          key={img.url}
                          type="button"
                          onClick={() => {
                            setBackgroundImage(img.url);
                            toast({ title: "Fondo seleccionado" });
                          }}
                          className="relative aspect-[4/5] rounded-md overflow-hidden border-2 border-transparent hover:border-primary transition-all shadow-sm"
                        >
                          <Image src={img.url} alt={img.name} fill className="object-cover" unoptimized />
                        </button>
                      ))}
                    </div>
                  </ScrollArea>
                ) : (
                  <p className="text-center text-[10px] text-muted-foreground py-8 uppercase font-bold italic">No hay imágenes en la galería.</p>
                )}
                <Button variant="outline" size="sm" className="w-full mt-4 font-bold uppercase text-[10px]" onClick={loadGallery}>
                  Actualizar Repositorio
                </Button>
              </CardContent>
            </Card>
          </TabsContent>
          <TabsContent value="upload" className="pt-4">
            <Card>
              <CardContent className="pt-6">
                <ImageUpload onUpload={(url) => setBackgroundImage(url as string)} />
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </section>

      <section className="space-y-4">
        <h2 className="text-xl font-bold font-headline flex items-center gap-2">
          <span className="bg-primary text-primary-foreground w-6 h-6 rounded-full flex items-center justify-center text-xs">2</span>
          Analizar captura federación
        </h2>
        <Card>
          <CardContent className="pt-6 space-y-4">
            <div className="space-y-2">
              <Label htmlFor="base-image" className="text-sm font-medium">Imagen o PDF de la jornada</Label>
              <Input id="base-image" type="file" accept="image/*,.pdf" onChange={handleImageFileChange} className="cursor-pointer" />
            </div>
            <Button 
              type="button" 
              onClick={handleAIProcess} 
              disabled={isProcessingImage || !imageFile}
              className="w-full bg-accent hover:bg-accent/90"
            >
              {isProcessingImage ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <ImageIcon className="mr-2 h-4 w-4" />}
              {isProcessingImage ? 'Filtrando categorías...' : 'Extraer y Emparejar'}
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
                              <FormControl><Input {...field} placeholder="Nombre del rival" /></FormControl>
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
