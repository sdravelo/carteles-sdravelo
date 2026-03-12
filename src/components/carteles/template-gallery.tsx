'use client';

import { useState } from 'react';
import { useFirestore, useStorage, useCollection } from '@/firebase';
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
  
  // Estados de control
  const [isUploading, setIsUploading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  
  // Estados de formulario
  const [newName, setNewName] = useState('');
  const [newCategory, setNewCategory] = useState('resultados');
  const [selectedFile, setSelectedFile] = useState<File | null>(null);

  // Consulta de plantillas
  const templatesQuery = query(collection(db, 'templates'), orderBy('updatedAt', 'desc'));
  const { data: templates, loading: loadingGallery } = useCollection<Template>(templatesQuery);

  const handleAddTemplate = async () => {
    // Validaciones iniciales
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
      console.log("Iniciando subida de plantilla:", newName);
      
      // 1. Subir el archivo a Firebase Storage
      const fileExtension = selectedFile.name.split('.').pop();
      const fileName = `templates/${Date.now()}_${Math.random().toString(36).substring(7)}.${fileExtension}`;
      const storageRef = ref(storage, fileName);
      
      console.log("Subiendo archivo a Storage:", fileName);
      const uploadResult = await uploadBytes(storageRef, selectedFile);
      const downloadUrl = await getDownloadURL(uploadResult.ref);
      
      console.log("Archivo subido con éxito. URL obtenida.");

      // 2. Guardar la referencia en Firestore (No usamos await para optimismo)
      const templatesRef = collection(db, 'templates');
      const docData = {
        name: newName.trim(),
        url: downloadUrl,
        category: newCategory,
        updatedAt: serverTimestamp(),
      };

      addDoc(templatesRef, docData)
        .then(() => {
          console.log("Referencia guardada en Firestore.");
          toast({ 
            title: "¡Guardado!", 
            description: "La plantilla se ha añadido correctamente a la galería." 
          });
        })
        .catch((err) => {
          console.error("Error al guardar en Firestore:", err);
          toast({ 
            title: "Error de base de datos", 
            description: "La imagen se subió pero no se pudo registrar en la base de datos.", 
            variant: "destructive" 
          });
        });

      // Resetear formulario inmediatamente (UI Fluida)
      setNewName('');
      setSelectedFile(null);
      
    } catch (error: any) {
      console.error("Error crítico en el proceso de guardado:", error);
      setErrorMessage(error.message || "Ocurrió un error inesperado al subir la imagen.");
      toast({ 
        title: "Error de subida", 
        description: "No se pudo completar la operación. Revisa tu conexión.", 
        variant: "destructive" 
      });
    } finally {
      // SIEMPRE liberamos el botón, pase lo que pase
      setIsUploading(false);
    }
  };

  const handleDelete = (id: string) => {
    if (!confirm("¿Estás seguro de que quieres eliminar esta plantilla?")) return;
    
    deleteDoc(doc(db, 'templates', id))
      .then(() => {
        toast({ title: "Plantilla eliminada" });
      })
      .catch((err) => {
        console.error("Error al eliminar:", err);
        toast({ title: "Error", description: "No tienes permisos para eliminar este archivo.", variant: "destructive" });
      });
  };

  const categories = [
    { id: 'resultados', name: 'Resultados' },
    { id: 'futbol-base', name: 'Fútbol Base' },
    { id: 'juvenil', name: 'Juvenil' },
    { id: 'regional', name: 'Regional' },
  ];

  return (
    <div className="space-y-12">
      {/* Formulario de subida */}
      <Card className="max-w-3xl mx-auto border-2 border-primary/10 shadow-lg">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-primary">
            <Plus className="w-5 h-5" />
            Añadir nueva plantilla al repositorio
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-6">
          {errorMessage && (
            <Alert variant="destructive">
              <AlertCircle className="h-4 w-4" />
              <AlertTitle>Error de sistema</AlertTitle>
              <AlertDescription>{errorMessage}</AlertDescription>
            </Alert>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="space-y-4">
              <div className="space-y-2">
                <Label className="text-xs uppercase font-bold tracking-wider">Nombre descriptivo</Label>
                <Input 
                  placeholder="Ej: Fondo Resultados Azul 2024" 
                  value={newName} 
                  onChange={(e) => setNewName(e.target.value)}
                  disabled={isUploading}
                />
              </div>
              <div className="space-y-2">
                <Label className="text-xs uppercase font-bold tracking-wider">Sección del club</Label>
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
              <Label className="text-xs uppercase font-bold tracking-wider">Imagen de fondo</Label>
              <ImageUpload 
                onUpload={() => {}} 
                onFileSelect={setSelectedFile}
              />
            </div>
          </div>
          
          <Button 
            className="w-full h-14 text-lg font-black uppercase tracking-tighter" 
            onClick={handleAddTemplate}
            disabled={isUploading || !selectedFile || !newName}
          >
            {isUploading ? (
              <><Loader2 className="mr-2 animate-spin h-5 w-5" /> GUARDANDO EN EL SERVIDOR...</>
            ) : (
              <><Upload className="mr-2 h-5 w-5" /> SUBIR A LA GALERÍA</>
            )}
          </Button>
        </CardContent>
      </Card>

      {/* Galería */}
      <section className="space-y-8">
        <div className="flex items-center justify-between border-b-2 border-primary/10 pb-4">
          <h2 className="text-3xl font-black font-headline uppercase tracking-tighter text-primary">Tu Repositorio</h2>
          <span className="bg-muted px-3 py-1 rounded-full text-xs font-bold text-muted-foreground uppercase">
            {templates?.length || 0} Plantillas listas
          </span>
        </div>

        {loadingGallery ? (
          <div className="flex flex-col items-center justify-center py-24 gap-4">
            <Loader2 className="w-12 h-12 animate-spin text-primary" />
            <p className="text-sm font-bold text-muted-foreground uppercase animate-pulse">Cargando galería...</p>
          </div>
        ) : templates && templates.length > 0 ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-8">
            {templates.map((template) => (
              <Card key={template.id} className="overflow-hidden group hover:shadow-2xl transition-all duration-500 border-2 hover:border-primary/20">
                <div className="aspect-[4/5] relative bg-neutral-900">
                  <Image 
                    src={template.url} 
                    alt={template.name} 
                    fill 
                    className="object-cover transition-transform duration-700 group-hover:scale-110"
                    unoptimized
                  />
                  <div className="absolute inset-0 bg-black/0 group-hover:bg-black/20 transition-colors duration-500" />
                  
                  <div className="absolute top-3 right-3">
                    <Button 
                      variant="destructive" 
                      size="icon" 
                      className="h-10 w-10 shadow-xl opacity-0 translate-y-2 group-hover:opacity-100 group-hover:translate-y-0 transition-all duration-300"
                      onClick={() => handleDelete(template.id)}
                    >
                      <Trash2 className="w-5 h-5" />
                    </Button>
                  </div>
                  
                  <div className="absolute bottom-3 left-3">
                    <span className="bg-accent text-accent-foreground text-[10px] font-black px-3 py-1 rounded-sm uppercase tracking-widest shadow-lg">
                      {template.category}
                    </span>
                  </div>
                </div>
                <CardFooter className="p-5 bg-card border-t">
                  <p className="font-black text-xs md:text-sm truncate uppercase tracking-tight w-full">{template.name}</p>
                </CardFooter>
              </Card>
            ))}
          </div>
        ) : (
          <div className="text-center py-32 bg-muted/20 rounded-2xl border-4 border-dashed border-primary/10">
            <ImageIcon className="w-20 h-20 text-primary/10 mx-auto mb-6" />
            <p className="text-xl font-black text-muted-foreground/40 uppercase tracking-tighter italic">No hay plantillas guardadas todavía</p>
          </div>
        )}
      </section>
    </div>
  );
}
