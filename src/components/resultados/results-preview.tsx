'use client';

import { useRef, useEffect, useState, useCallback } from 'react';
import { ResultsFormData } from './results-editor';
import { Button } from '@/components/ui/button';
import { Download, Loader2, AlertCircle, ImageIcon } from 'lucide-react';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';

interface ResultsPreviewProps {
  data: ResultsFormData;
  backgroundImage: string | null;
}

// COORDENADAS FIJAS SEGÚN ESPECIFICACIÓN
const ROWS_Y = [262, 342, 422, 502, 582, 662, 742, 822];

const COLS_X = {
  homeTeam: 235,
  homeGoals: 502,
  awayGoals: 578,
  awayTeam: 845
};

export function ResultsPreview({ data, backgroundImage }: ResultsPreviewProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [isExporting, setIsExporting] = useState(false);
  const [imageLoaded, setImageLoaded] = useState(false);

  const drawCanvas = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.clearRect(0, 0, canvas.width, canvas.height);

    if (backgroundImage) {
      const img = new Image();
      img.crossOrigin = "anonymous";
      img.src = backgroundImage;
      img.onload = () => {
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        
        // RENDER DE TEXTOS CON COORDENADAS FIJAS
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillStyle = "#ffffff";

        data.partidos.forEach((match, i) => {
          const y = ROWS_Y[i];
          if (!y) return;

          // Equipos: 28px bold
          ctx.font = "bold 28px Arial";
          if (match.equipoLocal) {
            ctx.fillText(match.equipoLocal, COLS_X.homeTeam, y);
          }
          if (match.equipoVisitante) {
            ctx.fillText(match.equipoVisitante, COLS_X.awayTeam, y);
          }

          // Resultados: 34px bold
          ctx.font = "bold 34px Arial";
          if (match.resultadoLocal !== undefined && match.resultadoLocal !== "") {
            ctx.fillText(String(match.resultadoLocal), COLS_X.homeGoals, y);
          }
          if (match.resultadoVisitante !== undefined && match.resultadoVisitante !== "") {
            ctx.fillText(String(match.resultadoVisitante), COLS_X.awayGoals, y);
          }
        });

        setImageLoaded(true);
      };
      img.onerror = () => setImageLoaded(false);
    } else {
      setImageLoaded(false);
    }
  }, [backgroundImage, data]);

  useEffect(() => {
    drawCanvas();
  }, [drawCanvas]);

  const handleExport = () => {
    const canvas = canvasRef.current;
    if (!canvas || !backgroundImage) return;

    setIsExporting(true);
    try {
      const dataUrl = canvas.toDataURL('image/jpeg', 0.95);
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

  return (
    <div className="flex flex-col items-center gap-8 w-full">
      <div className="relative border-8 border-muted shadow-2xl bg-neutral-900 overflow-hidden rounded-xl w-[400px] h-[400px]">
        {backgroundImage ? (
          <canvas
            ref={canvasRef}
            width={1080}
            height={1080}
            className="absolute top-0 left-0 origin-top-left"
            style={{ transform: 'scale(0.37037)', width: '1080px', height: '1080px' }}
          />
        ) : (
          <div className="flex flex-col items-center justify-center h-full p-8 text-center space-y-4">
            <ImageIcon className="w-16 h-16 text-muted-foreground/20" />
            <p className="text-sm text-muted-foreground font-medium leading-relaxed">
              Sube un fondo en la <span className="text-primary font-bold">Sección 1</span> para generar la vista previa
            </p>
          </div>
        )}
      </div>

      <div className="w-full max-w-sm space-y-4">
        {!backgroundImage && (
          <Alert variant="destructive" className="bg-destructive/10 border-destructive/20 text-destructive">
            <AlertCircle className="h-4 w-4" />
            <AlertTitle>Falta el fondo</AlertTitle>
            <AlertDescription>
              Debes subir una imagen de fondo para poder exportar el cartel final.
            </AlertDescription>
          </Alert>
        )}

        <Button 
          onClick={handleExport} 
          disabled={!backgroundImage || !imageLoaded || isExporting}
          className="w-full h-16 text-xl font-bold bg-accent hover:bg-accent/90 shadow-lg transition-all transform hover:scale-[1.02] active:scale-[0.98]"
        >
          {isExporting ? <Loader2 className="mr-2 h-6 w-6 animate-spin" /> : <Download className="mr-2 h-6 w-6" />}
          {isExporting ? 'GENERANDO...' : 'EXPORTAR CARTEL'}
        </Button>
        
        <p className="text-xs text-center text-muted-foreground italic">
          Calidad Profesional - Optimizado para Instagram (1080x1080 px)
        </p>
      </div>
    </div>
  );
}
