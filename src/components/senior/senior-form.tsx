'use client';

import { useState } from 'react';
import { useFormContext } from 'react-hook-form';
import { SeniorFormData } from './senior-editor';
import { processSeniorImage } from '@/app/actions';
import { useToast } from '@/hooks/use-toast';
import { Card, CardContent } from '@/components/ui/card';
import { FormControl, FormField, FormItem, FormLabel } from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Loader2, ImageIcon, Save, History } from 'lucide-react';
import ImageUpload from '../poster/image-upload';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { useFirebase } from '@/firebase';
import { ref, uploadBytes, getDownloadURL } from 'firebase/storage';

interface SeniorFormProps {
  setBackgroundImage: (url: string | null) => void;
}

export function SeniorForm({ setBackgroundImage }: SeniorFormProps) {
  const form = useFormContext<SeniorFormData>();
  const { toast } = useToast();
  const [isProcessing, setIsProcessing] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [imageFile, setImageFile] = useState<File | null>(null);
  const { storage } = useFirebase();

  const seniorType = form.watch('seniorType');
  const templateSource = form.watch('templateSource');

  const handleAIProcess = async () => {
    if (!imageFile) {
      toast({
        title: 'Selecciona una imagen',
        description: 'Sube una captura de la federación.',
        variant: 'destructive',
      });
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
        form.setValue('category', d.category.toUpperCase());
        form.setValue('rivalName', d.rival.toUpperCase());
        form.setValue('isAway', d.isAway);
        form.setValue('day', d.day.toUpperCase());
        form.setValue('date', d.date);
        form.setValue('time', d.time);
        form.setValue('field', d.field.toUpperCase());
        form.setValue('matchday', d.matchday.toUpperCase());
        
        toast({ title: 'Datos Extraídos', description: 'Revisa los campos rellenados.' });
      } else {
        toast({ title: 'Error', description: result.error, variant: 'destructive' });
      }
      setIsProcessing(false);
    };
  };

  const handleNewTemplateUpload = async (url: string | null | string[]) => {
    if (!url || typeof url !== 'string' || !storage) {
      setBackgroundImage(null);
      return;
    }

    setBackgroundImage(url);
    setIsUploading(true);

    try {
      const response = await fetch(url);
      const blob = await response.blob();
      const fileName = seniorType === 'Juvenil' ? 'senior-juvenil.jpg' : 'senior-regional.jpg';
      const storageRef = ref(storage, `templates/${fileName}`);
      
      await uploadBytes(storageRef, blob);
      toast({
        title: 'Plantilla Guardada',
        description: `La plantilla ${seniorType} ha sido actualizada en el servidor.`,
      });
    } catch (error) {
      console.error('Error uploading template:', error);
      toast({
        title: 'Error al Guardar',
        description: 'No se pudo guardar la plantilla en el servidor.',
        variant: 'destructive',
      });
    } finally {
      setIsUploading(false);
    }
  };

  return (
    <div className="space-y-8">
      <section className="space-y-4">
        <h2 className="text-xl font-bold font-headline flex items-center gap-2">
          <span className="bg-primary text-primary-foreground w-6 h-6 rounded-full flex items-center justify-center text-xs">1</span>
          Tipo de cartel
        </h2>
        <Card>
          <CardContent className="pt-6">
            <FormField
              control={form.control}
              name="seniorType"
              render={({ field }) => (
                <FormItem className="space-y-3">
                  <FormControl>
                    <RadioGroup
                      onValueChange={field.onChange}
                      defaultValue={field.value}
                      className="flex flex-col space-y-1"
                    >
                      <FormItem className="flex items-center space-x-3 space-y-0">
                        <FormControl>
                          <RadioGroupItem value="Juvenil" />
                        </FormControl>
                        <FormLabel className="font-normal">Juvenil</FormLabel>
                      </FormItem>
                      <FormItem className="flex items-center space-x-3 space-y-0">
                        <FormControl>
                          <RadioGroupItem value="Regional" />
                        </FormControl>
                        <FormLabel className="font-normal">Regional</FormLabel>
                      </FormItem>
                    </RadioGroup>
                  </FormControl>
                </FormItem>
              )}
            />
          </CardContent>
        </Card>
      </section>

      <section className="space-y-4">
        <h2 className="text-xl font-bold font-headline flex items-center gap-2">
          <span className="bg-primary text-primary-foreground w-6 h-6 rounded-full flex items-center justify-center text-xs">2</span>
          Plantilla de fondo
        </h2>
        <Card>
          <CardContent className="pt-6 space-y-4">
            <FormField
              control={form.control}
              name="templateSource"
              render={({ field }) => (
                <FormItem className="space-y-3">
                  <FormControl>
                    <RadioGroup
                      onValueChange={field.onChange}
                      defaultValue={field.value}
                      className="flex gap-4"
                    >
                      <FormItem className="flex items-center space-x-3 space-y-0">
                        <FormControl>
                          <RadioGroupItem value="saved" />
                        </FormControl>
                        <FormLabel className="font-normal flex items-center gap-2 cursor-pointer">
                          <History className="w-4 h-4" /> Usar guardada
                        </FormLabel>
                      </FormItem>
                      <FormItem className="flex items-center space-x-3 space-y-0">
                        <FormControl>
                          <RadioGroupItem value="new" />
                        </FormControl>
                        <FormLabel className="font-normal flex items-center gap-2 cursor-pointer">
                          <Save className="w-4 h-4" /> Subir nueva
                        </FormLabel>
                      </FormItem>
                    </RadioGroup>
                  </FormControl>
                </FormItem>
              )}
            />

            {templateSource === 'new' && (
              <div className="pt-4 border-t">
                <ImageUpload onUpload={handleNewTemplateUpload} />
                {isUploading && (
                  <div className="flex items-center gap-2 mt-2 text-xs text-primary animate-pulse">
                    <Loader2 className="w-3 h-3 animate-spin" />
                    Guardando plantilla en el servidor...
                  </div>
                )}
              </div>
            )}
          </CardContent>
        </Card>
      </section>

      <section className="space-y-4">
        <h2 className="text-xl font-bold font-headline flex items-center gap-2">
          <span className="bg-primary text-primary-foreground w-6 h-6 rounded-full flex items-center justify-center text-xs">3</span>
          Analizar Federación
        </h2>
        <Card>
          <CardContent className="pt-6 space-y-4">
            <Input type="file" accept="image/*" onChange={(e) => setImageFile(e.target.files?.[0] || null)} />
            <Button onClick={handleAIProcess} disabled={isProcessing || !imageFile} className="w-full bg-accent hover:bg-accent/90">
              {isProcessing ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <ImageIcon className="mr-2 h-4 w-4" />}
              Extraer datos con IA
            </Button>
          </CardContent>
        </Card>
      </section>

      <section className="space-y-4">
        <h2 className="text-xl font-bold font-headline flex items-center gap-2">
          <span className="bg-primary text-primary-foreground w-6 h-6 rounded-full flex items-center justify-center text-xs">4</span>
          Editar detalles
        </h2>
        <Card>
          <CardContent className="pt-6 space-y-4">
            <FormField
              control={form.control}
              name="isAway"
              render={({ field }) => (
                <FormItem className="flex items-center justify-between rounded-lg border p-3 bg-muted/30">
                  <div className="space-y-0.5">
                    <FormLabel className="text-base font-bold">¿Ravelo fuera de casa?</FormLabel>
                    <p className="text-xs text-muted-foreground">Invierte logos y nombres automáticamente.</p>
                  </div>
                  <FormControl>
                    <Switch checked={field.value} onCheckedChange={field.onChange} />
                  </FormControl>
                </FormItem>
              )}
            />

            <div className="grid grid-cols-2 gap-4">
              <FormField control={form.control} name="category" render={({ field }) => (
                <FormItem className="col-span-2">
                  <FormLabel className="text-xs uppercase">Categoría (Recuadro Blanco)</FormLabel>
                  <FormControl><Input {...field} /></FormControl>
                </FormItem>
              )} />
              
              <FormField control={form.control} name="rivalName" render={({ field }) => (
                <FormItem className="col-span-2">
                  <FormLabel className="text-xs uppercase">Nombre del Rival</FormLabel>
                  <FormControl><Input {...field} /></FormControl>
                </FormItem>
              )} />

              <div className="col-span-2 grid grid-cols-2 gap-4">
                 <div className="space-y-2">
                   <Label className="text-xs uppercase">Logo Ravelo</Label>
                   <ImageUpload onUpload={(url) => form.setValue('raveloLogo', url as string)} />
                 </div>
                 <div className="space-y-2">
                   <Label className="text-xs uppercase">Logo Rival</Label>
                   <ImageUpload onUpload={(url) => form.setValue('rivalLogo', url as string)} />
                 </div>
              </div>

              <FormField control={form.control} name="day" render={({ field }) => (
                <FormItem><FormLabel className="text-xs uppercase">Día</FormLabel><FormControl><Input {...field} /></FormControl></FormItem>
              )} />
              <FormField control={form.control} name="date" render={({ field }) => (
                <FormItem><FormLabel className="text-xs uppercase">Fecha</FormLabel><FormControl><Input {...field} /></FormControl></FormItem>
              )} />
              <FormField control={form.control} name="time" render={({ field }) => (
                <FormItem><FormLabel className="text-xs uppercase">Hora</FormLabel><FormControl><Input {...field} /></FormControl></FormItem>
              )} />
              <FormField control={form.control} name="matchday" render={({ field }) => (
                <FormItem><FormLabel className="text-xs uppercase">Jornada</FormLabel><FormControl><Input {...field} /></FormControl></FormItem>
              )} />
              <FormField control={form.control} name="field" render={({ field }) => (
                <FormItem className="col-span-2"><FormLabel className="text-xs uppercase">Campo</FormLabel><FormControl><Input {...field} /></FormControl></FormItem>
              )} />
            </div>
          </CardContent>
        </Card>
      </section>
    </div>
  );
}
