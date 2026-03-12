'use client';

import { useState, useMemo } from 'react';
import { useFirestore, useStorage, useCollection, useMemoFirebase } from '@/firebase';
import { collection, addDoc, deleteDoc, doc, serverTimestamp, query, orderBy } from 'firebase/firestore';
import { ref, uploadBytes, getDownloadURL } from 'firebase/storage';
import { Card, CardContent, CardHeader, CardTitle, CardFooter } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Loader2, Trash2, Upload, Plus, Image as ImageIcon, AlertCircle } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import Image from 'next/image';
import ImageUpload from '../poster/image-upload';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';

interface Template {
  id: string;
  name: string;
  url: string;
  category: string;
  updatedAt?: any;
}

export function TemplateGallery() {
  const db = useFirestore();
  const storage = useStorage();
  const { toast } = useToast();
  
  const [isUploading, setIsUploading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  
  const [newName, setNewName] = useState('');
  const [newCategory, setNewCategory] = useState('resultados');
  const [selectedFile, setSelectedFile] = useState<File | null>(null);

  const templatesQuery = useMemoFirebase(() => {
    if (!db) return null;
    return query(collection(db, 'templates'), orderBy('updatedAt', 'desc'));
  }, [db]);

  const { data: templates, isLoading: loadingGallery, error: galleryError } = useCollection<Template>(templatesQuery);

  const handleAddTemplate = async () => {
    if (!selectedFile) {
      toast({ title: "Falta la imagen", description: "Selecciona una imagen de fondo.", variant: "destructive" });
      return;
    }
    if (!newName.trim()) {
      toast({ title: "Falta el nombre", description: "Ponle un nombre a tu plantilla.", variant: "destructive" });
      return;
    }

    setIsUploading(true);
    setErrorMessage(null);
    
    try {
      console.log("Iniciando subida a Storage...");
      const fileExtension = selectedFile.name.split('.').pop() || 'jpg';
      const fileName = `templates/${Date.now()}_${Math.random().toString(36).substring(7)}.${fileExtension}`;
      const storageRef = ref(storage, fileName);
      
      const uploadResult = await uploadBytes(storageRef, selectedFile);
      const downloadUrl = await getDownloadURL(uploadResult.ref);
      console.log("Archivo subido correctamente:", downloadUrl);
      
      const templatesRef = collection(db, 'templates');
      await addDoc(templatesRef, {
        name: newName.trim(),
        url: downloadUrl,
        category: newCategory,
        updatedAt: serverTimestamp(),
      });

      toast({ 
        title: "¡Guardado!", 
        description: "La plantilla se ha añadido correctamente a la galería." 
      });

      setNewName('');
      setSelectedFile(null);
      
    } catch (error: any) {
      console.error("Error completo al guardar:", error);
      setErrorMessage(error.message || "Ocurrió un error al subir la imagen.");
      toast({ 
        title: "Error de subida", 
        description: "No se pudo completar la operación. Revisa la consola para más detalles.", 
        variant: "destructive" 
      });
    } finally {
      setIsUploading(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm("¿Estás seguro de que quieres eliminar esta plantilla?")) return;
    
    try {
      await deleteDoc(doc(db, 'templates', id));
      toast({ title: "Plantilla eliminada" });
    } catch (err) {
      toast({ title: "Error", description: "No se pudo eliminar el archivo.", variant: "destructive" });
    }
  };

  const categories = [
    { id: 'resultados', name: 'Resultados' },
    { id: 'futbol-base', name: 'Fútbol Base' },
    { id: 'juvenil', name: 'Juvenil' },
    { id: 'regional', name: 'Regional' },
  ];

  return (
    <div className="space-y-12">
      <Card className="max-w-3xl mx-auto border-2 border-primary/10 shadow-lg">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-primary">
            <Plus className="w-5 h-5" />
            Añadir nueva plantilla
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-6">
          {(errorMessage || galleryError) && (
            <Alert variant="destructive">
              <AlertCircle className="h-4 w-4" />
              <AlertTitle>Error del sistema</AlertTitle>
              <AlertDescription>
                {errorMessage || "Error al conectar con la base de datos de imágenes."}
              </AlertDescription>
            </Alert>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="space-y-4">
              <div className="space-y-2">
                <Label className="text-xs uppercase font-bold">Nombre</Label>
                <Input 
                  placeholder="Ej: Fondo Resultados Azul" 
                  value={newName} 
                  onChange={(e) => setNewName(e.target.value)}
                  disabled={isUploading}
                />
              </div>
              <div className="space-y-2">
                <Label className="text-xs uppercase font-bold">Categoría</Label>
                <Select value={newCategory} onValueChange={setNewCategory} disabled={isUploading}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {categories.map(cat => (
                      <SelectItem key={cat.id} value={cat.id}>{cat.name}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div className="space-y-2">
              <Label className="text-xs uppercase font-bold">Imagen</Label>
              <ImageUpload 
                onUpload={() => {}} 
                onFileSelect={setSelectedFile}
              />
            </div>
          </div>
          
          <Button 
            className="w-full h-12 text-lg font-bold uppercase" 
            onClick={handleAddTemplate}
            disabled={isUploading || !selectedFile || !newName}
          >
            {isUploading ? (
              <><Loader2 className="mr-2 animate-spin h-5 w-5" /> GUARDANDO...</>
            ) : (
              <><Upload className="mr-2 h-5 w-5" /> SUBIR A LA GALERÍA</>
            )}
          </Button>
        </CardContent>
      </Card>

      <section className="space-y-8">
        <div className="flex items-center justify-between border-b-2 pb-4">
          <h2 className="text-3xl font-black uppercase tracking-tighter text-primary">Tus Plantillas</h2>
        </div>

        {loadingGallery ? (
          <div className="flex flex-col items-center justify-center py-20 gap-4">
            <Loader2 className="w-10 h-10 animate-spin text-primary" />
            <p className="text-xs font-bold uppercase text-muted-foreground">Cargando galería...</p>
          </div>
        ) : templates && templates.length > 0 ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {templates.map((template) => (
              <Card key={template.id} className="overflow-hidden group hover:shadow-xl transition-all border-2">
                <div className="aspect-[4/5] relative bg-neutral-100">
                  <Image 
                    src={template.url} 
                    alt={template.name} 
                    fill 
                    className="object-cover"
                    unoptimized
                  />
                  <div className="absolute top-2 right-2 opacity-0 group-hover:opacity-100 transition-opacity">
                    <Button 
                      variant="destructive" 
                      size="icon" 
                      className="h-8 w-8"
                      onClick={() => handleDelete(template.id)}
                    >
                      <Trash2 className="w-4 h-4" />
                    </Button>
                  </div>
                  <div className="absolute bottom-2 left-2">
                    <span className="bg-primary text-primary-foreground text-[10px] font-bold px-2 py-0.5 rounded uppercase">
                      {template.category}
                    </span>
                  </div>
                </div>
                <CardFooter className="p-3 bg-card">
                  <p className="font-bold text-xs truncate uppercase w-full">{template.name}</p>
                </CardFooter>
              </Card>
            ))}
          </div>
        ) : (
          <div className="text-center py-20 bg-muted/10 rounded-xl border-4 border-dashed">
            <p className="text-muted-foreground font-bold uppercase italic">No hay plantillas guardadas</p>
          </div>
        )}
      </section>
    </div>
  );
}
