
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
      // Exportamos a tamaño real 1080x1080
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

  // Coordenadas Y exactas proporcionadas para las 8 filas
  const yCoords = [360, 440, 520, 600, 680, 760, 840, 920];
  
  // Coordenadas X exactas:
  // Equipo Local -> X = 200 (Alineado Derecha)
  // Resultado Local -> X = 505 (Centrado)
  // Resultado Visitante -> X = 575 (Centrado)
  // Equipo Visitante -> X = 880 (Alineado Izquierda)

  return (
    <div className="flex flex-col items-center gap-6">
      {/* Contenedor de previsualización escalado para la interfaz web */}
      <div className="relative border-4 border-muted shadow-2xl bg-neutral-900 overflow-hidden rounded-md" style={{ width: '400px', height: '400px' }}>
        <div 
          ref={previewRef}
          className="relative w-[1080px] h-[1080px] bg-neutral-900 origin-top-left"
          style={{ transform: 'scale(0.37037)' }} // 400 / 1080 = 0.37037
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
                      width: '200px', // Ocupa hasta el X=200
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
                      left: '475px', // Centrado en 505 (505 - 30)
                      width: '60px',
                      textAlign: 'center',
                      fontSize: '42px',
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
                      left: '545px', // Centrado en 575 (575 - 30)
                      width: '60px',
                      textAlign: 'center',
                      fontSize: '42px',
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
                      left: '880px', // Empieza en X=880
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

      <div className="w-full max-w-sm space-y-4">
        {!backgroundImage && (
          <Alert variant="destructive">
            <AlertCircle className="h-4 w-4" />
            <AlertTitle>Falta el fondo</AlertTitle>
            <AlertDescription>
              Debes subir una imagen de fondo (1080x1080) para poder exportar el cartel.
            </AlertDescription>
          </Alert>
        )}

        <Button 
          onClick={handleExport} 
          disabled={!backgroundImage || isExporting}
          className="w-full h-14 text-xl font-bold bg-accent hover:bg-accent/90 shadow-lg transition-all"
        >
          {isExporting ? <Loader2 className="mr-2 h-6 w-6 animate-spin" /> : <Download className="mr-2 h-6 w-6" />}
          {isExporting ? 'GENERANDO...' : 'EXPORTAR CARTEL (JPG)'}
        </Button>
        
        <p className="text-xs text-center text-muted-foreground">
          Formato optimizado para Instagram (1080x1080 px, Alta Calidad)
        </p>
      </div>
    </div>
  );
}
