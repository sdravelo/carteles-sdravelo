'use client';

import { useState, useEffect, useCallback } from 'react';
import { useStorage } from '@/firebase';
import { ref, uploadBytes, getDownloadURL, listAll, deleteObject } from 'firebase/storage';
import { Card, CardContent, CardHeader, CardTitle, CardFooter } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Loader2, Trash2, Upload, Plus, AlertCircle, ImageIcon } from 'lucide-react';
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
    
    console.log("--- INICIANDO CARGA DE GALERÍA (RAÍZ) ---");
    setIsLoadingGallery(true);
    setError(null);
    
    try {
      // Listar contenido de la raíz según petición del usuario
      const folderRef = ref(storage, "");
      const result = await listAll(folderRef);
      
      console.log("Archivos encontrados en raíz:", result.items.length);

      const files = await Promise.all(
        result.items.map(async (item) => {
          try {
            const url = await getDownloadURL(item);
            return {
              name: item.name,
              path: item.fullPath,
              url,
            };
          } catch (e) {
            console.error(`Error obteniendo URL para ${item.name}:`, e);
            return null;
          }
        })
      );
      
      // Filtrar nulos y ordenar por nombre (que incluye timestamp)
      const validFiles = (files.filter(f => f !== null) as GalleryItem[])
        .sort((a, b) => b.name.localeCompare(a.name));
      
      setGalleryItems(validFiles);
      console.log("Galería renderizada con:", validFiles.length, "elementos.");
    } catch (err: any) {
      console.error("--- ERROR AL LISTAR GALERÍA ---");
      console.error("Código:", err.code);
      console.error("Mensaje:", err.message);
      
      setError(`Error de acceso: ${err.code || err.message}. Revisa los permisos de Storage.`);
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

    // Nombre único para evitar colisiones
    const fileName = `${Date.now()}-${selectedFile.name.replace(/\s+/g, '_')}`;
    const storageRef = ref(storage, fileName);
    
    console.log("--- INICIANDO SUBIDA A RAÍZ ---");
    console.log("Archivo:", selectedFile.name);
    console.log("Destino:", fileName);
    
    setIsUploading(true);
    setError(null);
    
    try {
      await uploadBytes(storageRef, selectedFile);
      console.log("Subida exitosa.");
      
      toast({ 
        title: "¡Guardado!", 
        description: "El cartel se ha subido correctamente." 
      });
      
      setSelectedFile(null);
      const fileInput = document.getElementById('cartel-upload') as HTMLInputElement;
      if (fileInput) fileInput.value = '';
      
      await loadGallery();
    } catch (err: any) {
      console.error("--- ERROR AL SUBIR ---");
      console.error("Código:", err.code);
      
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
    if (!confirm("¿Eliminar este cartel permanentemente?")) return;
    if (!storage) return;
    
    try {
      const itemRef = ref(storage, path);
      await deleteObject(itemRef);
      toast({ title: "Archivo eliminado" });
      await loadGallery();
    } catch (err: any) {
      console.error("Error eliminando:", err.code);
      toast({ title: "Error", description: "No se pudo eliminar el archivo.", variant: "destructive" });
    }
  };

  return (
    <div className="space-y-12">
      <Card className="max-w-2xl mx-auto border-2 border-primary/10 shadow-lg">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-primary font-headline uppercase tracking-tight">
            <Plus className="w-5 h-5" />
            Añadir a la Galería
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-6">
          {error && (
            <Alert variant="destructive">
              <AlertCircle className="h-4 w-4" />
              <AlertTitle>Fallo en la conexión</AlertTitle>
              <AlertDescription className="font-mono text-[10px]">{error}</AlertDescription>
            </Alert>
          )}

          <div className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="cartel-upload" className="text-[10px] uppercase font-bold text-muted-foreground tracking-widest">
                Seleccionar Imagen
              </Label>
              <Input 
                id="cartel-upload"
                type="file" 
                accept="image/*"
                onChange={(e) => setSelectedFile(e.target.files?.[0] || null)}
                disabled={isUploading}
                className="cursor-pointer"
              />
            </div>
            
            <Button 
              className="w-full h-14 text-lg font-bold uppercase tracking-tighter" 
              onClick={handleAddTemplate}
              disabled={isUploading || !selectedFile}
            >
              {isUploading ? (
                <><Loader2 className="mr-2 animate-spin h-6 w-6" /> SUBIENDO...</>
              ) : (
                <><Upload className="mr-2 h-6 w-6" /> GUARDAR EN REPOSITORIO</>
              )}
            </Button>
          </div>
        </CardContent>
      </Card>

      <section className="space-y-8">
        <div className="flex items-center justify-between border-b-2 pb-4">
          <h2 className="text-3xl font-black uppercase tracking-tighter text-primary">Repositorio Global</h2>
          <span className="bg-primary/10 text-primary text-[10px] font-bold px-4 py-1.5 rounded-full uppercase tracking-widest">
            {galleryItems.length} archivos detectados
          </span>
        </div>

        {isLoadingGallery ? (
          <div className="flex flex-col items-center justify-center py-24 gap-4 bg-muted/5 rounded-2xl border-4 border-dashed border-primary/5">
            <Loader2 className="w-12 h-12 animate-spin text-primary/40" />
            <p className="text-xs font-bold uppercase tracking-widest text-muted-foreground animate-pulse">Sincronizando con el servidor...</p>
          </div>
        ) : galleryItems.length > 0 ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
            {galleryItems.map((item) => (
              <Card key={item.path} className="overflow-hidden group hover:shadow-2xl transition-all border-2 border-primary/5 relative">
                <div className="aspect-[4/5] relative bg-neutral-900 flex items-center justify-center overflow-hidden">
                  <Image 
                    src={item.url} 
                    alt={item.name} 
                    fill 
                    className="object-contain group-hover:scale-105 transition-transform duration-500"
                    unoptimized
                  />
                  <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                    <Button 
                      variant="destructive" 
                      size="lg" 
                      onClick={() => handleDelete(item.path)}
                      className="font-bold uppercase tracking-tighter"
                    >
                      <Trash2 className="mr-2 h-5 w-5" /> Eliminar
                    </Button>
                  </div>
                </div>
                <CardFooter className="p-4 bg-card border-t">
                  <div className="flex flex-col gap-1 w-full">
                    <p className="font-bold text-[10px] truncate uppercase text-primary tracking-tight">
                      {item.name.split('-').slice(1).join('-') || item.name}
                    </p>
                    <p className="text-[8px] text-muted-foreground uppercase font-medium">
                      ID: {item.name.split('-')[0]}
                    </p>
                  </div>
                </CardFooter>
              </Card>
            ))}
          </div>
        ) : (
          <div className="text-center py-24 bg-muted/10 rounded-2xl border-4 border-dashed border-primary/10 flex flex-col items-center gap-6">
            <ImageIcon className="w-16 h-16 text-primary/10" />
            <div className="space-y-2">
              <p className="text-muted-foreground font-black uppercase italic text-xl tracking-tighter">El repositorio está vacío</p>
              <p className="text-xs text-muted-foreground/60 uppercase font-bold">Sube tu primer cartel para empezar</p>
            </div>
          </div>
        )}
      </section>
    </div>
  );
}
