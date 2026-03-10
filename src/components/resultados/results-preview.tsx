
'use client';

import { useRef } from 'react';
import Image from 'next/image';
import { ResultsFormData } from './results-editor';
import { Button } from '@/components/ui/button';
import { Download, Loader2 } from 'lucide-react';
import { toJpeg } from 'html-to-image';
import { useState } from 'react';

interface ResultsPreviewProps {
  data: ResultsFormData;
  backgroundImage: string | null;
}

export function ResultsPreview({ data, backgroundImage }: ResultsPreviewProps) {
  const previewRef = useRef<HTMLDivElement>(null);
  const [isExporting, setIsExporting] = useState(false);

  const handleExport = async () => {
    if (!previewRef.current) return;
    
    setIsExporting(true);
    try {
      const dataUrl = await toJpeg(previewRef.current, {
        quality: 0.95,
        width: 1080,
        height: 1080,
      });
      
      const link = document.createElement('a');
      link.download = `resultados-${new Date().getTime()}.jpg`;
      link.href = dataUrl;
      link.click();
    } catch (err) {
      console.error('Error al exportar imagen:', err);
    } finally {
      setIsExporting(false);
    }
  };

  return (
    <div className="flex flex-col items-center gap-6">
      <div 
        ref={previewRef}
        className="relative w-[1080px] h-[1080px] overflow-hidden bg-neutral-900 shadow-2xl origin-top"
        style={{ transform: 'scale(0.4)', marginBottom: '-648px' }} // Escala para visualización en web
      >
        {backgroundImage && (
          <Image
            src={backgroundImage}
            alt="Fondo Resultados"
            fill
            className="object-cover"
            unoptimized
          />
        )}
        
        <div className="absolute inset-0 z-10 p-12 flex flex-col pointer-events-none">
          {/* Grid de Partidos - 2 columnas, 4 filas */}
          <div className="grid grid-cols-2 h-full gap-x-12 gap-y-8 mt-48">
            {data.partidos.map((partido, index) => (
              <div key={index} className="flex flex-col justify-center">
                {/* Categoría - Centrada arriba del bloque de partido */}
                <div className="text-center mb-2">
                   <span className="text-white font-bold text-xl uppercase tracking-wider opacity-90">
                     {partido.categoria}
                   </span>
                </div>
                
                {/* Bloque de Partido: Local | Goles - Goles | Visitante */}
                <div className="flex items-center justify-between bg-black/30 backdrop-blur-sm rounded-lg p-4 border border-white/10">
                  <div className="flex-1 text-right pr-4">
                    <span className="text-white font-black text-2xl uppercase truncate block">
                      {partido.equipoLocal || '---'}
                    </span>
                  </div>
                  
                  <div className="flex items-center justify-center gap-2 px-6 py-2 bg-primary rounded text-primary-foreground font-black text-4xl shadow-lg">
                    <span>{partido.resultadoLocal}</span>
                    <span className="opacity-50">-</span>
                    <span>{partido.resultadoVisitante}</span>
                  </div>
                  
                  <div className="flex-1 text-left pl-4">
                    <span className="text-white font-black text-2xl uppercase truncate block">
                      {partido.equipoVisitante || '---'}
                    </span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      <Button 
        onClick={handleExport} 
        disabled={!backgroundImage || isExporting}
        className="w-full max-w-xs h-12 text-lg font-bold bg-accent hover:bg-accent/90"
      >
        {isExporting ? <Loader2 className="mr-2 h-5 w-5 animate-spin" /> : <Download className="mr-2 h-5 w-5" />}
        {isExporting ? 'Exportando...' : 'Exportar Cartel (JPG)'}
      </Button>
      
      {!backgroundImage && (
        <p className="text-xs text-muted-foreground italic text-center">
          Sube una imagen de fondo para poder exportar.
        </p>
      )}
    </div>
  );
}
