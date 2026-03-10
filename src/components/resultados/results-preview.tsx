
'use client';

import { useRef, useState } from 'react';
import Image from 'next/image';
import { ResultsFormData } from './results-editor';
import { Button } from '@/components/ui/button';
import { Download, Loader2, AlertCircle } from 'lucide-react';
import { toJpeg } from 'html-to-image';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';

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
        style: {
          transform: 'scale(1)',
          transformOrigin: 'top left',
        }
      });
      
      const link = document.createElement('a');
      link.download = `cartel-resultados-${new Date().getTime()}.jpg`;
      link.href = dataUrl;
      link.click();
    } catch (err) {
      console.error('Error al exportar imagen:', err);
    } finally {
      setIsExporting(false);
    }
  };

  const yCoords = [360, 440, 520, 600, 680, 760, 840, 920];
  
  return (
    <div className="flex flex-col items-center gap-8">
      {/* SECCIÓN 4: VISTA PREVIA (dentro del contenedor) */}
      <div className="relative border-8 border-muted shadow-2xl bg-neutral-900 overflow-hidden rounded-xl" style={{ width: '400px', height: '400px' }}>
        <div 
          ref={previewRef}
          className="relative w-[1080px] h-[1080px] bg-neutral-900 origin-top-left"
          style={{ transform: 'scale(0.37037)' }} 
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
          
          <div className="absolute inset-0 z-10 pointer-events-none">
            {data.partidos.map((partido, index) => {
              const y = yCoords[index];
              return (
                <div key={index} className="absolute w-full" style={{ top: `${y}px`, height: '60px' }}>
                  {/* Equipo Local - X = 200, Alineado derecha */}
                  <div 
                    className="absolute text-white font-bold" 
                    style={{ 
                      left: '0px', 
                      width: '200px', 
                      textAlign: 'right',
                      fontSize: '38px',
                      lineHeight: '60px',
                      whiteSpace: 'nowrap',
                      overflow: 'hidden',
                      textOverflow: 'ellipsis',
                      fontFamily: 'PT Sans, sans-serif'
                    }}
                  >
                    {partido.equipoLocal}
                  </div>

                  {/* Resultado Local - X = 505, Centrado */}
                  <div 
                    className="absolute text-white font-bold" 
                    style={{ 
                      left: '475px', 
                      width: '60px',
                      textAlign: 'center',
                      fontSize: '44px',
                      lineHeight: '60px',
                      fontFamily: 'PT Sans, sans-serif'
                    }}
                  >
                    {partido.resultadoLocal}
                  </div>

                  {/* Resultado Visitante - X = 575, Centrado */}
                  <div 
                    className="absolute text-white font-bold" 
                    style={{ 
                      left: '545px', 
                      width: '60px',
                      textAlign: 'center',
                      fontSize: '44px',
                      lineHeight: '60px',
                      fontFamily: 'PT Sans, sans-serif'
                    }}
                  >
                    {partido.resultadoVisitante}
                  </div>

                  {/* Equipo Visitante - X = 880, Alineado izquierda */}
                  <div 
                    className="absolute text-white font-bold" 
                    style={{ 
                      left: '880px', 
                      width: '200px',
                      textAlign: 'left',
                      fontSize: '38px',
                      lineHeight: '60px',
                      whiteSpace: 'nowrap',
                      overflow: 'hidden',
                      textOverflow: 'ellipsis',
                      fontFamily: 'PT Sans, sans-serif'
                    }}
                  >
                    {partido.equipoVisitante}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* SECCIÓN 5: BOTÓN EXPORTAR */}
      <div className="w-full max-w-sm space-y-4">
        <div className="flex items-center gap-2 mb-2">
          <div className="bg-primary text-primary-foreground w-6 h-6 rounded-full flex items-center justify-center font-bold text-xs">5</div>
          <h2 className="text-xl font-bold font-headline">Exportar cartel</h2>
        </div>

        {!backgroundImage && (
          <Alert variant="destructive">
            <AlertCircle className="h-4 w-4" />
            <AlertTitle>Falta el fondo</AlertTitle>
            <AlertDescription>
              Debes subir una imagen de fondo para poder exportar el cartel final.
            </AlertDescription>
          </Alert>
        )}

        <Button 
          onClick={handleExport} 
          disabled={!backgroundImage || isExporting}
          className="w-full h-16 text-xl font-bold bg-accent hover:bg-accent/90 shadow-lg transition-all transform hover:scale-[1.02] active:scale-[0.98]"
        >
          {isExporting ? <Loader2 className="mr-2 h-6 w-6 animate-spin" /> : <Download className="mr-2 h-6 w-6" />}
          {isExporting ? 'GENERANDO...' : 'EXPORTAR JPG'}
        </Button>
        
        <p className="text-xs text-center text-muted-foreground italic">
          Optimizado para Instagram (1080x1080 px, Alta Calidad)
        </p>
      </div>
    </div>
  );
}
