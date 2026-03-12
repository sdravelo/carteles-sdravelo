'use client';

import { useState, useEffect, useCallback } from 'react';
import { useForm, FormProvider } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import { SeniorForm } from './senior-form';
import { SeniorPreview } from './senior-preview';
import { Card } from '@/components/ui/card';
import { useFirebase } from '@/firebase';
import { ref, getDownloadURL, uploadBytes } from 'firebase/storage';
import { useToast } from '@/hooks/use-toast';
import { AlertCircle, Loader2 } from 'lucide-react';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';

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
  const [templateUrl, setTemplateUrl] = useState<string | null>(null);
  const [isLoadingSaved, setIsLoadingSaved] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [templateError, setTemplateError] = useState<string | null>(null);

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

  const getTemplatePath = (type: 'Juvenil' | 'Regional') => {
    return type === 'Juvenil' 
      ? 'templates/senior-juvenil.jpg' 
      : 'templates/senior-regional.jpg';
  };

  const loadSavedTemplate = useCallback(async (type: 'Juvenil' | 'Regional') => {
    if (!storage) return;

    setIsLoadingSaved(true);
    setTemplateError(null);
    const path = getTemplatePath(type);
    console.log("Intentando cargar plantilla desde:", path);

    try {
      const storageRef = ref(storage, path);
      const url = await getDownloadURL(storageRef);
      setTemplateUrl(url);
      console.log("Plantilla cargada con éxito:", url);
    } catch (error: any) {
      console.error("Error cargando plantilla guardada:", error);
      setTemplateUrl(null);
      if (error.code === 'storage/object-not-found') {
        setTemplateError(`No hay una plantilla guardada para ${type}. Sube una nueva para empezar.`);
      } else {
        setTemplateError("Error al conectar con el servidor de imágenes.");
      }
    } finally {
      setIsLoadingSaved(false);
    }
  }, [storage]);

  const handleUploadNewTemplate = async (file: File) => {
    if (!storage) return;

    setIsUploading(true);
    setTemplateError(null);
    const path = getTemplatePath(seniorType);
    console.log("Subiendo nueva plantilla a:", path);

    try {
      const storageRef = ref(storage, path);
      await uploadBytes(storageRef, file);
      const url = await getDownloadURL(storageRef);
      setTemplateUrl(url);
      
      toast({
        title: "Plantilla Actualizada",
        description: `La plantilla de ${seniorType} se ha guardado correctamente.`,
      });
      console.log("Subida completada:", url);
    } catch (error) {
      console.error("Error en la subida de plantilla:", error);
      setTemplateError("No se pudo guardar la plantilla en el servidor.");
      toast({
        title: "Error de Subida",
        description: "Hubo un problema al guardar la imagen.",
        variant: "destructive",
      });
    } finally {
      setIsUploading(false);
    }
  };

  useEffect(() => {
    if (templateSource === 'saved') {
      loadSavedTemplate(seniorType);
    } else if (templateSource === 'new' && !templateUrl) {
        // Si cambiamos a "new" pero no hay URL (nunca se ha subido nada en esta sesion), limpiamos
        setTemplateUrl(null);
        setTemplateError(null);
    }
  }, [seniorType, templateSource, loadSavedTemplate, templateUrl]);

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
            <SeniorForm 
              onUploadTemplate={handleUploadNewTemplate} 
              isUploading={isUploading}
            />
          </div>

          <div className="lg:col-span-7 lg:sticky lg:top-24">
            <section className="space-y-6">
              <h2 className="text-xl font-bold font-headline flex items-center gap-2">
                <span className="bg-primary text-primary-foreground w-6 h-6 rounded-full flex items-center justify-center text-xs">V</span>
                Vista previa del cartel
              </h2>
              <Card className="p-4 md:p-8 bg-card border-2 border-primary/10 shadow-xl min-h-[600px] flex flex-col items-center justify-center relative overflow-hidden">
                {isLoadingSaved || isUploading ? (
                  <div className="flex flex-col items-center gap-4 py-20">
                    <Loader2 className="w-12 h-12 text-primary animate-spin" />
                    <p className="text-sm font-medium text-muted-foreground">
                      {isUploading ? "Guardando en el servidor..." : "Cargando plantilla..."}
                    </p>
                  </div>
                ) : templateError ? (
                  <div className="w-full max-w-md p-6">
                    <Alert variant="destructive">
                      <AlertCircle className="h-4 w-4" />
                      <AlertTitle>Atención</AlertTitle>
                      <AlertDescription>
                        {templateError}
                      </AlertDescription>
                    </Alert>
                  </div>
                ) : (
                  <SeniorPreview 
                    data={formData} 
                    backgroundImage={templateUrl} 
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
