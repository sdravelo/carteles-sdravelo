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
  
  // Estados separados como pidió el usuario
  const [isUploading, setIsUploading] = useState(false);
  const [isLoadingGallery, setIsLoadingGallery] = useState(true);
  const [galleryItems, setGalleryItems] = useState<GalleryItem[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);

  // Función para cargar la galería usando listAll directamente desde Storage
  const loadGallery = useCallback(async () => {
    if (!storage) return;
    
    console.log("Cargando galería desde: carteles/");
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
      console.error("Error listando galería:", err);
      setError("No se pudo cargar la galería. Comprueba la conexión o permisos.");
      setGalleryItems([]);
    } finally {
      setIsLoadingGallery(false);
    }
  }, [storage]);

  // Cargar al montar el componente
  useEffect(() => {
    loadGallery();
  }, [loadGallery]);

  // Función para subir un nuevo cartel al servidor
  const handleAddTemplate = async () => {
    if (!selectedFile || !storage) {
      toast({ title: "Error", description: "Selecciona un archivo de imagen.", variant: "destructive" });
      return;
    }

    // Nombre único usando timestamp
    const fileName = `${Date.now()}-${selectedFile.name.replace(/\s+/g, '_')}`;
    const storageRef = ref(storage, `carteles/${fileName}`);
    
    console.log("Intentando subir archivo:", selectedFile.name);
    console.log("Ruta destino:", `carteles/${fileName}`);
    
    setIsUploading(true);
    setError(null);
    
    try {
      // Subida física del archivo
      await uploadBytes(storageRef, selectedFile);
      console.log("Subida correcta del archivo.");
      
      toast({ 
        title: "¡Guardado!", 
        description: "El cartel se ha subido correctamente al servidor." 
      });
      
      // Limpiar selección
      setSelectedFile(null);
      const fileInput = document.getElementById('cartel-upload') as HTMLInputElement;
      if (fileInput) fileInput.value = '';
      
      // Recargar la lista automáticamente
      await loadGallery();
    } catch (err: any) {
      console.error("Error subiendo cartel:", err);
      setError("No se pudo guardar el cartel. Revisa la consola para más detalles.");
      toast({ 
        title: "Error de subida", 
        description: "Fallo al conectar con el servidor de almacenamiento.", 
        variant: "destructive" 
      });
    } finally {
      setIsUploading(false);
    }
  };

  // Función para eliminar un cartel del servidor
  const handleDelete = async (path: string) => {
    if (!confirm("¿Estás seguro de que quieres eliminar este cartel?")) return;
    if (!storage) return;
    
    try {
      const itemRef = ref(storage, path);
      await deleteObject(itemRef);
      console.log("Archivo eliminado del servidor:", path);
      toast({ title: "Cartel eliminado correctamente" });
      await loadGallery();
    } catch (err: any) {
      console.error("Error eliminando cartel:", err);
      toast({ 
        title: "Error", 
        description: "No se pudo eliminar el archivo del servidor.", 
        variant: "destructive" 
      });
    }
  };

  return (
    <div className="space-y-12">
      {/* Panel de Subida */}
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
              <AlertTitle>Atención</AlertTitle>
              <AlertDescription>{error}</AlertDescription>
            </Alert>
          )}

          <div className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="cartel-upload" className="text-xs uppercase font-bold text-muted-foreground">
                Seleccionar Imagen del Equipo
              </Label>
              <div className="flex gap-2">
                <Input 
                  id="cartel-upload"
                  type="file" 
                  accept="image/*"
                  onChange={(e) => setSelectedFile(e.target.files?.[0] || null)}
                  disabled={isUploading}
                  className="cursor-pointer"
                />
              </div>
              <p className="text-[10px] text-muted-foreground italic">Formatos permitidos: PNG, JPG, WEBP.</p>
            </div>
            
            <Button 
              className="w-full h-14 text-lg font-bold uppercase shadow-md transition-all active:scale-95" 
              onClick={handleAddTemplate}
              disabled={isUploading || !selectedFile}
            >
              {isUploading ? (
                <><Loader2 className="mr-2 animate-spin h-6 w-6" /> GUARDANDO CARTEL...</>
              ) : (
                <><Upload className="mr-2 h-6 w-6" /> GUARDAR EN EL SERVIDOR</>
              )}
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Listado de la Galería */}
      <section className="space-y-8">
        <div className="flex items-center justify-between border-b-2 pb-4">
          <h2 className="text-3xl font-black uppercase tracking-tighter text-primary">Repositorio de Carteles</h2>
          <div className="flex items-center gap-2">
            <span className="bg-primary/10 text-primary text-[10px] font-bold px-3 py-1 rounded-full uppercase">
              {galleryItems.length} Elementos en la nube
            </span>
          </div>
        </div>

        {isLoadingGallery ? (
          <div className="flex flex-col items-center justify-center py-24 gap-4 bg-muted/5 rounded-2xl border-2 border-dashed">
            <Loader2 className="w-12 h-12 animate-spin text-primary/40" />
            <p className="text-xs font-bold uppercase text-muted-foreground tracking-widest">Cargando galería...</p>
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
                    className="object-contain transition-transform group-hover:scale-105"
                    unoptimized
                  />
                  {/* Botón borrar - Solo visible en hover */}
                  <div className="absolute top-2 right-2 opacity-0 group-hover:opacity-100 transition-opacity">
                    <Button 
                      variant="destructive" 
                      size="icon" 
                      className="h-9 w-9 shadow-lg"
                      onClick={() => handleDelete(item.path)}
                    >
                      <Trash2 className="w-5 h-5" />
                    </Button>
                  </div>
                </div>
                <CardFooter className="p-3 bg-card border-t flex flex-col items-start gap-1">
                  <p className="font-bold text-[9px] truncate uppercase w-full text-primary" title={item.name}>
                    {item.name.substring(item.name.indexOf('-') + 1)}
                  </p>
                  <p className="text-[8px] text-muted-foreground uppercase font-medium">
                    Guardado: {new Date(parseInt(item.name.split('-')[0])).toLocaleDateString()}
                  </p>
                </CardFooter>
              </Card>
            ))}
          </div>
        ) : (
          <div className="text-center py-24 bg-muted/10 rounded-2xl border-4 border-dashed border-primary/10 flex flex-col items-center gap-4">
            <div className="p-4 bg-primary/5 rounded-full">
               <Upload className="w-8 h-8 text-primary/20" />
            </div>
            <p className="text-muted-foreground font-bold uppercase tracking-tighter italic">No hay carteles guardados todavía</p>
            <p className="text-[10px] text-muted-foreground max-w-[200px] leading-tight">Sube tu primer fondo de equipo para que aparezca aquí.</p>
          </div>
        )}
      </section>
    </div>
  );
}
