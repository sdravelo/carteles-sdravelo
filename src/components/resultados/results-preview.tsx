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

// COORDENADAS FIJAS EXACTAS (CENTROS)
const ROWS_Y = [316, 396, 476, 556, 636, 716, 796, 876];

const COLS_X = {
  homeTeam: 245,
  homeGoals: 501,
  awayGoals: 584,
  awayTeam: 833,
};

const MAX_WIDTHS = {
  homeTeam: 420,
  homeGoals: 56,
  awayGoals: 56,
  awayTeam: 420,
};

export function ResultsPreview({ data, backgroundImage }: ResultsPreviewProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [isExporting, setIsExporting] = useState(false);
  const [imageLoaded, setImageLoaded] = useState(false);

  // Función de ajuste de texto para que quepa en el recuadro
  const fitText = (ctx: CanvasRenderingContext2D, text: string, maxWidth: number, startSize: number, minSize = 16) => {
    let size = startSize;
    while (size >= minSize) {
      ctx.font = `700 ${size}px Arial`;
      if (ctx.measureText(String(text)).width <= maxWidth) return size;
      size--;
    }
    return minSize;
  };

  // Función para dibujar texto centrado
  const drawText = (ctx: CanvasRenderingContext2D, text: any, x: number, y: number, maxWidth: number, startSize: number) => {
    if (text === null || text === undefined || text === "") return;
    
    const value = String(text).trim();
    if (!value) return;

    const fontSize = fitText(ctx, value, maxWidth, startSize, 16);

    ctx.font = `700 ${fontSize}px Arial`;
    ctx.fillStyle = "#ffffff";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(value, x, y);
  };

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
        // 1. Dibujar fondo completo
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        
        // 2. Dibujar solo equipos y resultados (SIN CATEGORÍAS)
        data.partidos.forEach((match, i) => {
          const y = ROWS_Y[i];
          if (!y) return;

          // Dibujar Equipo Local
          drawText(ctx, match.equipoLocal, COLS_X.homeTeam, y, MAX_WIDTHS.homeTeam, 28);
          
          // Dibujar Goles
          drawText(ctx, match.resultadoLocal, COLS_X.homeGoals, y, MAX_WIDTHS.homeGoals, 30);
          drawText(ctx, match.resultadoVisitante, COLS_X.awayGoals, y, MAX_WIDTHS.awayGoals, 30);
          
          // Dibujar Equipo Visitante
          drawText(ctx, match.equipoVisitante, COLS_X.awayTeam, y, MAX_WIDTHS.awayTeam, 28);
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
      // Exportar en alta calidad (0.95)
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
          Plantilla Fija 1080x1080 - Optimizada para Instagram
        </p>
      </div>
    </div>
  );
}
