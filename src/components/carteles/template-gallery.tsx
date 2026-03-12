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
import { Loader2, Trash2, Upload, Plus, Image as ImageIcon } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import Image from 'next/image';
import ImageUpload from '../poster/image-upload';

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
  const [newName, setNewName] = useState('');
  const [newCategory, setNewCategory] = useState('resultados');
  const [selectedFile, setSelectedFile] = useState<File | null>(null);

  const templatesQuery = query(collection(db, 'templates'), orderBy('updatedAt', 'desc'));
  const { data: templates, loading } = useCollection<Template>(templatesQuery);

  const handleAddTemplate = async () => {
    if (!selectedFile || !newName) {
      toast({
        title: "Faltan datos",
        description: "Por favor, introduce un nombre y selecciona una imagen.",
        variant: "destructive"
      });
      return;
    }

    setIsUploading(true);
    try {
      // 1. Subir a Storage
      const storageRef = ref(storage, `templates/${Date.now()}_${selectedFile.name}`);
      const uploadResult = await uploadBytes(storageRef, selectedFile);
      const downloadUrl = await getDownloadURL(uploadResult.ref);

      // 2. Guardar en Firestore (Sin await para evitar bloqueos)
      addDoc(collection(db, 'templates'), {
        name: newName,
        url: downloadUrl,
        category: newCategory,
        updatedAt: serverTimestamp(),
      });

      // Resetear estado inmediatamente
      setNewName('');
      setSelectedFile(null);
      toast({ title: "Plantilla guardada", description: "La plantilla se está añadiendo a tu galería." });
    } catch (error: any) {
      console.error("Error al guardar plantilla:", error);
      toast({ 
        title: "Error", 
        description: "No se pudo subir la imagen al servidor.", 
        variant: "destructive" 
      });
    } finally {
      setIsUploading(false);
    }
  };

  const handleDelete = (id: string) => {
    // Sin await para respuesta instantánea
    deleteDoc(doc(db, 'templates', id)).catch((err) => {
      console.error("Error al eliminar:", err);
      toast({ title: "Error", description: "No se pudo eliminar la plantilla.", variant: "destructive" });
    });
    toast({ title: "Plantilla eliminada" });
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
      <Card className="max-w-3xl mx-auto border-2 border-primary/10">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Plus className="w-5 h-5 text-primary" />
            Nueva Plantilla
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="space-y-4">
              <div className="space-y-2">
                <Label>Nombre de la plantilla</Label>
                <Input 
                  placeholder="Ej: Fondo Resultados 2024" 
                  value={newName} 
                  onChange={(e) => setNewName(e.target.value)} 
                />
              </div>
              <div className="space-y-2">
                <Label>Categoría</Label>
                <Select value={newCategory} onValueChange={setNewCategory}>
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
              <Label>Imagen de fondo</Label>
              <ImageUpload 
                onUpload={() => {}} 
                onFileSelect={setSelectedFile}
              />
            </div>
          </div>
          <Button 
            className="w-full h-12 text-lg font-bold" 
            onClick={handleAddTemplate}
            disabled={isUploading || !selectedFile || !newName}
          >
            {isUploading ? (
              <><Loader2 className="mr-2 animate-spin" /> GUARDANDO...</>
            ) : (
              <><Upload className="mr-2" /> GUARDAR EN GALERÍA</>
            )}
          </Button>
        </CardContent>
      </Card>

      {/* Galería */}
      <section className="space-y-6">
        <div className="flex items-center justify-between border-b pb-4">
          <h2 className="text-2xl font-bold font-headline uppercase tracking-tight">Tu Galería</h2>
          <span className="text-sm text-muted-foreground">{templates?.length || 0} plantillas guardadas</span>
        </div>

        {loading ? (
          <div className="flex justify-center py-20">
            <Loader2 className="w-10 h-10 animate-spin text-primary" />
          </div>
        ) : templates && templates.length > 0 ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
            {templates.map((template) => (
              <Card key={template.id} className="overflow-hidden group hover:shadow-lg transition-all duration-300">
                <div className="aspect-[4/5] relative bg-muted">
                  <Image 
                    src={template.url} 
                    alt={template.name} 
                    fill 
                    className="object-cover transition-transform group-hover:scale-105"
                    unoptimized
                  />
                  <div className="absolute top-2 right-2">
                    <Button 
                      variant="destructive" 
                      size="icon" 
                      className="h-8 w-8 opacity-0 group-hover:opacity-100 transition-opacity"
                      onClick={() => handleDelete(template.id)}
                    >
                      <Trash2 className="w-4 h-4" />
                    </Button>
                  </div>
                  <div className="absolute bottom-2 left-2">
                    <span className="bg-primary text-primary-foreground text-[10px] font-bold px-2 py-1 rounded uppercase tracking-wider">
                      {template.category}
                    </span>
                  </div>
                </div>
                <CardFooter className="p-4 bg-card">
                  <p className="font-bold text-sm truncate uppercase">{template.name}</p>
                </CardFooter>
              </Card>
            ))}
          </div>
        ) : (
          <div className="text-center py-20 bg-muted/30 rounded-xl border-2 border-dashed">
            <ImageIcon className="w-16 h-16 text-muted-foreground/20 mx-auto mb-4" />
            <p className="text-muted-foreground font-medium">Aún no has guardado ninguna plantilla.</p>
          </div>
        )}
      </section>
    </div>
  );
}
