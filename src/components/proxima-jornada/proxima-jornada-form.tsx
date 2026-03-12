'use client';

import { useState, useEffect, useCallback } from 'react';
import { useFormContext } from 'react-hook-form';
import { ProximaJornadaFormData } from './proxima-jornada-editor';
import { processSeniorImage } from '@/app/actions';
import { useToast } from '@/hooks/use-toast';
import { Card, CardContent } from '@/components/ui/card';
import { FormControl, FormField, FormItem, FormLabel } from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Loader2, ImageIcon, Library, Upload } from 'lucide-react';
import ImageUpload from '../poster/image-upload';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { useStorage } from '@/firebase';
import { ref, listAll, getDownloadURL } from 'firebase/storage';
import Image from 'next/image';
import { ScrollArea } from '@/components/ui/scroll-area';

interface ProximaJornadaFormProps {
  setBackgroundImage: (url: string | null) => void;
}

export function ProximaJornadaForm({ setBackgroundImage }: ProximaJornadaFormProps) {
  const form = useFormContext<ProximaJornadaFormData>();
  const { toast } = useToast();
  const storage = useStorage();
  
  const [isProcessing, setIsProcessing] = useState(false);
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
      console.error("Error loading gallery for form:", error);
    } finally {
      setIsLoadingGallery(false);
    }
  }, [storage]);

  useEffect(() => {
    loadGallery();
  }, [loadGallery]);

  const handleAIProcess = async () => {
    if (!imageFile) {
      toast({ title: 'Selecciona una imagen', description: 'Sube una captura para analizar.', variant: 'destructive' });
      return;
    }

    setIsProcessing(true);
    const reader = new FileReader();
    reader.readAsDataURL(imageFile);
    reader.onload = async () => {
      const imageDataUri = reader.result as string;
      const result = await processSeniorImage({ imageDataUri });
      if (result.success && result.data) {
        const d = result.data;
        form.setValue('rivalName', d.rival.toUpperCase());
        form.setValue('raveloName', "S.D. RAVELO");
        form.setValue('isAway', d.isAway);
        form.setValue('day', d.day.toUpperCase());
        form.setValue('date', d.date.toUpperCase());
        form.setValue('time', d.time);
        form.setValue('field', d.field.toUpperCase());
        form.setValue('matchday', d.matchday.toUpperCase());
        toast({ title: 'Datos Extraídos', description: 'Campos rellenados automáticamente.' });
      } else {
        toast({ title: 'Error', description: result.error, variant: 'destructive' });
      }
      setIsProcessing(false);
    };
  };

  return (
    <div className="space-y-8">
      <section className="space-y-4">
        <h2 className="text-xl font-black font-headline flex items-center gap-2 uppercase tracking-tighter">
          <span className="bg-primary text-primary-foreground w-6 h-6 rounded-full flex items-center justify-center text-[10px]">1</span>
          Plantilla de fondo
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
        <h2 className="text-xl font-black font-headline flex items-center gap-2 uppercase tracking-tighter">
          <span className="bg-primary text-primary-foreground w-6 h-6 rounded-full flex items-center justify-center text-[10px]">2</span>
          Analizar Federación (IA)
        </h2>
        <Card className="border-2 border-primary/5">
          <CardContent className="pt-6 space-y-4">
            <Label className="text-[10px] uppercase font-bold text-muted-foreground tracking-widest">Captura de la web de la federación</Label>
            <Input type="file" accept="image/*" onChange={(e) => setImageFile(e.target.files?.[0] || null)} className="cursor-pointer" />
            <Button onClick={handleAIProcess} disabled={isProcessing || !imageFile} className="w-full bg-accent hover:bg-accent/90 font-black uppercase tracking-tighter text-lg h-14 shadow-lg">
              {isProcessing ? <Loader2 className="mr-2 h-6 w-6 animate-spin" /> : <ImageIcon className="mr-2 h-6 w-6" />}
              {isProcessing ? 'PROCESANDO...' : 'EXTRAER CON IA'}
            </Button>
          </CardContent>
        </Card>
      </section>

      <section className="space-y-4">
        <h2 className="text-xl font-black font-headline flex items-center gap-2 uppercase tracking-tighter">
          <span className="bg-primary text-primary-foreground w-6 h-6 rounded-full flex items-center justify-center text-[10px]">3</span>
          Ajustes del partido
        </h2>
        <Card>
          <CardContent className="pt-6 space-y-6">
            <FormField
              control={form.control}
              name="isAway"
              render={({ field }) => (
                <FormItem className="flex items-center justify-between rounded-lg border-2 border-primary/10 p-4 bg-primary/5">
                  <div className="space-y-0.5">
                    <FormLabel className="text-sm font-black uppercase italic tracking-tighter">¿Fuera de casa?</FormLabel>
                    <p className="text-[10px] text-muted-foreground uppercase font-bold">Invertirá escudos y nombres automáticamente.</p>
                  </div>
                  <FormControl>
                    <Switch checked={field.value} onCheckedChange={field.onChange} />
                  </FormControl>
                </FormItem>
              )}
            />

            <div className="grid grid-cols-2 gap-4">
              <FormField control={form.control} name="raveloName" render={({ field }) => (
                <FormItem className="col-span-2">
                  <FormLabel className="text-[10px] uppercase font-bold text-primary">Nombre Equipo Ravelo</FormLabel>
                  <FormControl><Input {...field} className="font-bold text-lg border-primary/20" placeholder="S.D. RAVELO" /></FormControl>
                </FormItem>
              )} />

              <FormField control={form.control} name="rivalName" render={({ field }) => (
                <FormItem className="col-span-2">
                  <FormLabel className="text-[10px] uppercase font-bold">Nombre del Rival</FormLabel>
                  <FormControl><Input {...field} className="font-bold text-lg" placeholder="U.D. COROMOTO" /></FormControl>
                </FormItem>
              )} />

              <div className="col-span-2 grid grid-cols-2 gap-4 border-y py-4 border-dashed">
                 <div className="space-y-2">
                   <Label className="text-[10px] uppercase font-bold">Escudo Ravelo</Label>
                   <ImageUpload id="upload-ravelo-logo" onUpload={(url) => form.setValue('raveloLogo', url as string)} />
                 </div>
                 <div className="space-y-2">
                   <Label className="text-[10px] uppercase font-bold">Escudo Rival</Label>
                   <ImageUpload id="upload-rival-logo" onUpload={(url) => form.setValue('rivalLogo', url as string)} />
                 </div>
              </div>

              <FormField control={form.control} name="day" render={({ field }) => (
                <FormItem><FormLabel className="text-[10px] uppercase font-bold">Día</FormLabel><FormControl><Input {...field} placeholder="VIERNES" /></FormControl></FormItem>
              )} />
              <FormField control={form.control} name="date" render={({ field }) => (
                <FormItem><FormLabel className="text-[10px] uppercase font-bold">Fecha</FormLabel><FormControl><Input {...field} placeholder="10 DE OCT." /></FormControl></FormItem>
              )} />
              <FormField control={form.control} name="time" render={({ field }) => (
                <FormItem><FormLabel className="text-[10px] uppercase font-bold">Hora</FormLabel><FormControl><Input {...field} placeholder="20:30" /></FormControl></FormItem>
              )} />
              <FormField control={form.control} name="matchday" render={({ field }) => (
                <FormItem><FormLabel className="text-[10px] uppercase font-bold">Jornada</FormLabel><FormControl><Input {...field} placeholder="J.18" /></FormControl></FormItem>
              )} />
              <FormField control={form.control} name="field" render={({ field }) => (
                <FormItem className="col-span-2"><FormLabel className="text-[10px] uppercase font-bold">Campo de juego</FormLabel><FormControl><Input {...field} placeholder="RAVELO" /></FormControl></FormItem>
              )} />
            </div>
          </CardContent>
        </Card>
      </section>
    </div>
  );
}
