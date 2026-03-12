'use client';

import { useState, useEffect, useCallback } from 'react';
import { useStorage } from '@/firebase';
import { ref, uploadBytes, getDownloadURL, listAll, deleteObject } from 'firebase/storage';
import { Card, CardContent, CardHeader, CardTitle, CardFooter } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Loader2, Trash2, Upload, Plus, AlertCircle } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import Image from 'next/image';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';

interface GalleryItem {
  name: string;
  path: string;
  url: string;
}

export function TemplateGallery() {
  const storage = useStorage();
  const { toast } = useToast();
  
  const [isUploading, setIsUploading] = useState(false);
  const [isLoadingGallery, setIsLoadingGallery] = useState(true);
  const [galleryItems, setGalleryItems] = useState<GalleryItem[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);

  const loadGallery = useCallback(async () => {
    if (!storage) return;
    
    console.log("--- INICIANDO CARGA DE GALERÍA ---");
    console.log("Ruta: carteles/");
    setIsLoadingGallery(true);
    setError(null);
    
    try {
      const folderRef = ref(storage, "carteles");
      const result = await listAll(folderRef);
      
      const files = await Promise.all(
        result.items.map(async (item) => {
          const url = await getDownloadURL(item);
          return {
            name: item.name,
            path: item.fullPath,
            url,
          };
        })
      );
      
      console.log("Galería cargada con éxito. Items:", files.length);
      setGalleryItems(files);
    } catch (err: any) {
      console.error("--- ERROR AL LISTAR GALERÍA ---");
      console.error("Código de Error:", err.code);
      console.error("Mensaje de Error:", err.message);
      console.error("Objeto de Error completo:", err);
      
      setError(`Error al cargar: ${err.code || err.message}`);
      setGalleryItems([]);
    } finally {
      setIsLoadingGallery(false);
    }
  }, [storage]);

  useEffect(() => {
    loadGallery();
  }, [loadGallery]);

  const handleAddTemplate = async () => {
    if (!selectedFile || !storage) {
      toast({ title: "Error", description: "Selecciona un archivo.", variant: "destructive" });
      return;
    }

    const fileName = `${Date.now()}-${selectedFile.name.replace(/\s+/g, '_')}`;
    const storageRef = ref(storage, `carteles/${fileName}`);
    
    console.log("--- INICIANDO SUBIDA DE ARCHIVO ---");
    console.log("Archivo:", selectedFile.name);
    console.log("Destino:", `carteles/${fileName}`);
    
    setIsUploading(true);
    setError(null);
    
    try {
      await uploadBytes(storageRef, selectedFile);
      console.log("Upload exitoso. Obteniendo URL...");
      
      const url = await getDownloadURL(storageRef);
      console.log("URL obtenida:", url);

      toast({ 
        title: "¡Guardado!", 
        description: "El cartel se ha subido correctamente." 
      });
      
      setSelectedFile(null);
      const fileInput = document.getElementById('cartel-upload') as HTMLInputElement;
      if (fileInput) fileInput.value = '';
      
      await loadGallery();
    } catch (err: any) {
      console.error("--- ERROR AL SUBIR ARCHIVO ---");
      console.error("Código de Error:", err.code);
      console.error("Mensaje de Error:", err.message);
      console.error("Objeto de Error completo:", err);
      
      setError(`Fallo al subir: ${err.code || err.message}`);
      toast({ 
        title: "Error de subida", 
        description: `Código: ${err.code || 'Desconocido'}`, 
        variant: "destructive" 
      });
    } finally {
      setIsUploading(false);
    }
  };

  const handleDelete = async (path: string) => {
    if (!confirm("¿Eliminar este cartel?")) return;
    if (!storage) return;
    
    try {
      const itemRef = ref(storage, path);
      await deleteObject(itemRef);
      toast({ title: "Eliminado correctamente" });
      await loadGallery();
    } catch (err: any) {
      console.error("Error eliminando:", err.code);
      toast({ title: "Error", description: err.code, variant: "destructive" });
    }
  };

  return (
    <div className="space-y-12">
      <Card className="max-w-2xl mx-auto border-2 border-primary/10 shadow-lg">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-primary">
            <Plus className="w-5 h-5" />
            Subir nuevo cartel
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-6">
          {error && (
            <Alert variant="destructive">
              <AlertCircle className="h-4 w-4" />
              <AlertTitle>Error Detectado</AlertTitle>
              <AlertDescription className="font-mono text-xs">{error}</AlertDescription>
            </Alert>
          )}

          <div className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="cartel-upload" className="text-xs uppercase font-bold text-muted-foreground">
                Imagen del Equipo (PNG, JPG, WEBP)
              </Label>
              <Input 
                id="cartel-upload"
                type="file" 
                accept="image/*"
                onChange={(e) => setSelectedFile(e.target.files?.[0] || null)}
                disabled={isUploading}
              />
            </div>
            
            <Button 
              className="w-full h-14 text-lg font-bold uppercase" 
              onClick={handleAddTemplate}
              disabled={isUploading || !selectedFile}
            >
              {isUploading ? (
                <><Loader2 className="mr-2 animate-spin h-6 w-6" /> SUBIENDO...</>
              ) : (
                <><Upload className="mr-2 h-6 w-6" /> GUARDAR CARTEL</>
              )}
            </Button>
          </div>
        </CardContent>
      </Card>

      <section className="space-y-8">
        <div className="flex items-center justify-between border-b-2 pb-4">
          <h2 className="text-3xl font-black uppercase tracking-tighter text-primary">Repositorio</h2>
          <span className="bg-primary/10 text-primary text-[10px] font-bold px-3 py-1 rounded-full uppercase">
            {galleryItems.length} ARCHIVOS
          </span>
        </div>

        {isLoadingGallery ? (
          <div className="flex flex-col items-center justify-center py-24 gap-4 bg-muted/5 rounded-2xl border-2 border-dashed">
            <Loader2 className="w-12 h-12 animate-spin text-primary/40" />
            <p className="text-xs font-bold uppercase text-muted-foreground">Cargando galería...</p>
          </div>
        ) : galleryItems.length > 0 ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {galleryItems.map((item) => (
              <Card key={item.path} className="overflow-hidden group hover:shadow-2xl transition-all border-2 border-primary/5">
                <div className="aspect-[4/5] relative bg-neutral-900 flex items-center justify-center overflow-hidden">
                  <Image 
                    src={item.url} 
                    alt={item.name} 
                    fill 
                    className="object-contain"
                    unoptimized
                  />
                  <div className="absolute top-2 right-2 opacity-0 group-hover:opacity-100 transition-opacity">
                    <Button 
                      variant="destructive" 
                      size="icon" 
                      onClick={() => handleDelete(item.path)}
                    >
                      <Trash2 className="w-5 h-5" />
                    </Button>
                  </div>
                </div>
                <CardFooter className="p-3 bg-card border-t flex flex-col items-start gap-1">
                  <p className="font-bold text-[9px] truncate uppercase w-full text-primary">
                    {item.name.split('-').slice(1).join('-')}
                  </p>
                </CardFooter>
              </Card>
            ))}
          </div>
        ) : (
          <div className="text-center py-24 bg-muted/10 rounded-2xl border-4 border-dashed border-primary/10 flex flex-col items-center gap-4">
            <Upload className="w-8 h-8 text-primary/20" />
            <p className="text-muted-foreground font-bold uppercase italic">No hay carteles guardados</p>
          </div>
        )}
      </section>
    </div>
  );
}
