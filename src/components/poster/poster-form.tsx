'use client';

import { useState } from 'react';
import { useFormContext } from 'react-hook-form';
import { PosterFormData, PosterType } from './poster-editor';
import { processPdf } from '@/app/actions';
import { useToast } from '@/hooks/use-toast';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Loader2, UploadCloud } from 'lucide-react';
import ImageUpload from './image-upload';
import { Label } from '@/components/ui/label';

interface PosterFormProps {
  posterType: PosterType;
  setBackgroundImage: (url: string | null) => void;
  setSponsors: (urls: string[]) => void;
}

export function PosterForm({ posterType, setBackgroundImage, setSponsors }: PosterFormProps) {
  const form = useFormContext<PosterFormData>();
  const { toast } = useToast();
  const [isProcessingPdf, setIsProcessingPdf] = useState(false);
  const [pdfFile, setPdfFile] = useState<File | null>(null);

  const handlePdfFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      setPdfFile(file);
    }
  };

  const handlePdfUpload = async () => {
    if (!pdfFile) {
      toast({
        title: 'No se ha seleccionado un PDF',
        description: 'Por favor, elige un archivo PDF para subir.',
        variant: 'destructive',
      });
      return;
    }

    setIsProcessingPdf(true);
    const reader = new FileReader();
    reader.readAsDataURL(pdfFile);
    reader.onload = async () => {
      const pdfDataUri = reader.result as string;
      const result = await processPdf({ pdfDataUri, posterType });
      if (result.success && result.data) {
        // Assuming the AI returns data matching form fields
        form.reset(result.data);
        toast({
          title: 'PDF Procesado Correctamente',
          description: 'Los datos del partido han sido extraídos y rellenados en el formulario.',
        });
      } else {
        toast({
          title: 'Falló el Procesamiento del PDF',
          description: result.error,
          variant: 'destructive',
        });
      }
      setIsProcessingPdf(false);
    };
    reader.onerror = () => {
      toast({
        title: 'Error al Leer el Archivo',
        description: 'No se pudo leer el archivo seleccionado.',
        variant: 'destructive',
      });
      setIsProcessingPdf(false);
    };
  };

  return (
    <Form {...form}>
      <form className="space-y-6">
        <Tabs defaultValue="manual">
          <TabsList className="grid w-full grid-cols-2">
            <TabsTrigger value="manual">Manual</TabsTrigger>
            <TabsTrigger value="pdf">Desde PDF</TabsTrigger>
          </TabsList>
          <TabsContent value="manual" className="mt-4">
            <Card>
              <CardHeader>
                <CardTitle>Detalles del Partido</CardTitle>
                <CardDescription>Introduce la información para el póster manually.</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <FormField name="jornada" render={({ field }) => (
                  <FormItem>
                    <FormLabel>Jornada / Nombre del Evento</FormLabel>
                    <FormControl><Input placeholder="Ej., Jornada 24" {...field} /></FormControl>
                  </FormItem>
                )} />
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <FormField name="teamAName" render={({ field }) => (
                    <FormItem>
                      <FormLabel>Equipo Local</FormLabel>
                      <FormControl><Input placeholder="Nombre del Equipo Local" {...field} /></FormControl>
                      <FormMessage />
                    </FormItem>
                  )} />
                  <FormField name="teamBName" render={({ field }) => (
                    <FormItem>
                      <FormLabel>Equipo Visitante</FormLabel>
                      <FormControl><Input placeholder="Nombre del Equipo Visitante" {...field} /></FormControl>
                      <FormMessage />
                    </FormItem>
                  )} />
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <FormField name="matchDate" render={({ field }) => (
                    <FormItem>
                      <FormLabel>Fecha</FormLabel>
                      <FormControl><Input type="date" {...field} /></FormControl>
                    </FormItem>
                  )} />
                  <FormField name="matchTime" render={({ field }) => (
                    <FormItem>
                      <FormLabel>Hora</FormLabel>
                      <FormControl><Input type="time" {...field} /></FormControl>
                    </FormItem>
                  )} />
                </div>
                <FormField name="stadium" render={({ field }) => (
                  <FormItem>
                    <FormLabel>Estadio / Ubicación</FormLabel>
                    <FormControl><Input placeholder="Nombre del Estadio" {...field} /></FormControl>
                  </FormItem>
                )} />
              </CardContent>
            </Card>
          </TabsContent>
          <TabsContent value="pdf" className="mt-4">
            <Card>
              <CardHeader>
                <CardTitle>Subir PDF</CardTitle>
                <CardDescription>Extrae automáticamente los datos del partido desde un archivo PDF.</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <Input type="file" accept=".pdf" onChange={handlePdfFileChange} />
                <Button type="button" onClick={handlePdfUpload} disabled={isProcessingPdf || !pdfFile} className="w-full bg-accent hover:bg-accent/90">
                  {isProcessingPdf ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <UploadCloud className="mr-2 h-4 w-4" />}
                  {isProcessingPdf ? 'Procesando...' : 'Procesar PDF'}
                </Button>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>

        <Card>
          <CardHeader>
            <CardTitle>Imágenes y Logos</CardTitle>
            <CardDescription>Sube imágenes para el fondo del póster y los logos de equipos/patrocinadores.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            <div className="space-y-2">
              <Label>Imagen de Fondo</Label>
              <ImageUpload onUpload={setBackgroundImage} />
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Logo del Equipo Local</Label>
                <ImageUpload onUpload={(url) => form.setValue('teamALogo', url)} />
              </div>
              <div className="space-y-2">
                <Label>Logo del Equipo Visitante</Label>
                <ImageUpload onUpload={(url) => form.setValue('teamBLogo', url)} />
              </div>
            </div>
             <div className="space-y-2">
              <Label>Logos de Patrocinadores</Label>
              <ImageUpload onUpload={setSponsors} multiple />
            </div>
          </CardContent>
        </Card>
      </form>
    </Form>
  );
}
