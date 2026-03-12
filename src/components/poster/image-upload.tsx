'use client';

import { UploadCloud, X } from 'lucide-react';
import Image from 'next/image';
import { useState, useEffect, useId } from 'react';
import { Button } from '../ui/button';
import { Input } from '../ui/input';

interface ImageUploadProps {
  onUpload: (url: string | null | string[]) => void;
  onFileSelect?: (file: File | null) => void;
  multiple?: boolean;
  id?: string;
}

export default function ImageUpload({ onUpload, onFileSelect, multiple = false, id: providedId }: ImageUploadProps) {
  const [previews, setPreviews] = useState<string[]>([]);
  const [isClient, setIsClient] = useState(false);
  const generatedId = useId();
  const id = providedId || generatedId;

  useEffect(() => {
    setIsClient(true);
  }, []);

  const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const files = event.target.files;
    if (files) {
      const fileArray = Array.from(files);
      const newPreviews = fileArray.map(file => URL.createObjectURL(file));

      if (multiple) {
        const updatedPreviews = [...previews, ...newPreviews];
        setPreviews(updatedPreviews);
        onUpload(updatedPreviews);
      } else {
        setPreviews(newPreviews);
        onUpload(newPreviews[0] || null);
        if (onFileSelect) {
          onFileSelect(fileArray[0]);
        }
      }
    }
  };

  const removePreview = (index: number) => {
    const updatedPreviews = previews.filter((_, i) => i !== index);
    setPreviews(updatedPreviews);
    if (multiple) {
      onUpload(updatedPreviews);
    } else {
      onUpload(null);
      if (onFileSelect) onFileSelect(null);
    }
  };

  const clearAll = () => {
    setPreviews([]);
    onUpload(multiple ? [] : null);
    if (onFileSelect) onFileSelect(null);
  };
  
  if (!isClient) {
    return null;
  }

  return (
    <div className="space-y-2">
      <div className="relative flex items-center justify-center w-full">
        <label
          htmlFor={id}
          className="flex flex-col items-center justify-center w-full h-32 border-2 border-dashed rounded-lg cursor-pointer bg-card hover:bg-muted transition-colors"
        >
          <div className="flex flex-col items-center justify-center pt-5 pb-6">
            <UploadCloud className="w-8 h-8 mb-2 text-muted-foreground" />
            <p className="mb-2 text-sm text-muted-foreground">
              <span className="font-semibold">Haz clic para subir</span> o arrastra y suelta
            </p>
            <p className="text-xs text-muted-foreground">PNG, JPG, o WEBP</p>
          </div>
          <Input
            id={id}
            type="file"
            className="hidden"
            accept="image/png, image/jpeg, image/webp"
            multiple={multiple}
            onChange={handleFileChange}
          />
        </label>
      </div>

      {previews.length > 0 && (
        <div className="space-y-2">
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2">
            {previews.map((src, index) => (
              <div key={index} className="relative group aspect-square">
                <Image src={src} alt={`Vista previa ${index}`} fill className="object-cover rounded-md" />
                <Button
                  variant="destructive"
                  size="icon"
                  className="absolute top-1 right-1 h-6 w-6 opacity-0 group-hover:opacity-100 transition-opacity"
                  onClick={() => removePreview(index)}
                >
                  <X className="h-4 w-4" />
                </Button>
              </div>
            ))}
          </div>
          <Button variant="outline" size="sm" onClick={clearAll} className="w-full">
            Limpiar todo
          </Button>
        </div>
      )}
    </div>
  );
}
