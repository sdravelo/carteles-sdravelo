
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

  // Coordenadas Y para las 8 filas
  const yCoords = [350, 430, 510, 590, 670, 750, 830, 910];

  return (
    <div className="flex flex-col items-center gap-6">
      {/* Contenedor de previsualización escalado para la interfaz web */}
      <div className="relative border shadow-xl bg-neutral-800 overflow-hidden" style={{ width: '400px', height: '400px' }}>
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
                  {/* Equipo Local - X = 180, Alineado derecha */}
                  <div 
                    className="absolute text-white font-bold" 
                    style={{ 
                      left: '40px', 
                      width: '420px', // De 40 a 460 (cerca de 500)
                      textAlign: 'right',
                      fontSize: '38px',
                      lineHeight: '60px',
                      whiteSpace: 'nowrap',
                      overflow: 'hidden',
                      textOverflow: 'ellipsis'
                    }}
                  >
                    {partido.equipoLocal}
                  </div>

                  {/* Resultado Local - X = 500, Centrado */}
                  <div 
                    className="absolute text-white font-bold" 
                    style={{ 
                      left: '470px', 
                      width: '60px',
                      textAlign: 'center',
                      fontSize: '42px',
                      lineHeight: '60px'
                    }}
                  >
                    {partido.resultadoLocal}
                  </div>

                  {/* Resultado Visitante - X = 580, Centrado */}
                  <div 
                    className="absolute text-white font-bold" 
                    style={{ 
                      left: '550px', 
                      width: '60px',
                      textAlign: 'center',
                      fontSize: '42px',
                      lineHeight: '60px'
                    }}
                  >
                    {partido.resultadoVisitante}
                  </div>

                  {/* Equipo Visitante - X = 900, Alineado izquierda */}
                  <div 
                    className="absolute text-white font-bold" 
                    style={{ 
                      left: '620px', // Comienza después de los marcadores
                      width: '420px',
                      textAlign: 'left',
                      fontSize: '38px',
                      lineHeight: '60px',
                      whiteSpace: 'nowrap',
                      overflow: 'hidden',
                      textOverflow: 'ellipsis'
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
        <Button 
          onClick={handleExport} 
          disabled={!backgroundImage || isExporting}
          className="w-full h-12 text-lg font-bold bg-accent hover:bg-accent/90"
        >
          {isExporting ? <Loader2 className="mr-2 h-5 w-5 animate-spin" /> : <Download className="mr-2 h-5 w-5" />}
          {isExporting ? 'Exportando...' : 'EXPORTAR CARTEL (JPG)'}
        </Button>
        
        {!backgroundImage && (
          <p className="text-sm text-center text-destructive font-medium">
            ⚠️ Debes subir una imagen de fondo para poder exportar.
          </p>
        )}
      </div>
    </div>
  );
}
