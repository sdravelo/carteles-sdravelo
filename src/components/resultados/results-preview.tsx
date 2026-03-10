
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

const ROWS = [
  { category: "SEGUNDA REGIONAL G.1", yCategory: 150, yData: 205 },
  { category: "JUVENIL PRIMERA G.1", yCategory: 230, yData: 285 },
  { category: "INFANTIL SEGUNDA G.3", yCategory: 310, yData: 365 },
  { category: "INFANTIL SEGUNDA G.2", yCategory: 390, yData: 445 },
  { category: "ALEVIN SEGUNDA G.2", yCategory: 470, yData: 525 },
  { category: "BENJAMIN SEGUNDA G.1", yCategory: 550, yData: 605 },
  { category: "BENJAMIN SEGUNDA G.3", yCategory: 630, yData: 685 },
  { category: "PREBENJAMIN PRIMERA G.1", yCategory: 710, yData: 765 },
];

const BOXES = {
  homeTeam:   { x: 30,  y: 0, w: 410, h: 44 },
  homeGoals:  { x: 470, y: 0, w: 60,  h: 44 },
  awayGoals:  { x: 555, y: 0, w: 60,  h: 44 },
  awayTeam:   { x: 640, y: 0, w: 410, h: 44 },
};

export function ResultsPreview({ data, backgroundImage }: ResultsPreviewProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [isExporting, setIsExporting] = useState(false);
  const [imageLoaded, setImageLoaded] = useState(false);

  const fitText = (ctx: CanvasRenderingContext2D, text: string, maxWidth: number, startSize: number, minSize = 16) => {
    let size = startSize;
    while (size >= minSize) {
      ctx.font = `700 ${size}px "Arial Narrow", Arial, sans-serif`;
      if (ctx.measureText(text).width <= maxWidth) return size;
      size--;
    }
    return minSize;
  };

  const drawCenteredTextInBox = (
    ctx: CanvasRenderingContext2D,
    text: string,
    boxX: number,
    boxY: number,
    boxW: number,
    boxH: number,
    startFontSize = 24
  ) => {
    if (!text || text === "-") return; // No dibujar si está vacío o es un guión por defecto
    const fittedSize = fitText(ctx, text, boxW - 10, startFontSize, 16);
    ctx.font = `700 ${fittedSize}px "Arial Narrow", Arial, sans-serif`;
    ctx.fillStyle = "#ffffff";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(text, boxX + boxW / 2, boxY + boxH / 2);
  };

  const renderTexts = useCallback((ctx: CanvasRenderingContext2D) => {
    ROWS.forEach((row, i) => {
      const match = data.partidos[i];
      if (!match) return;

      // Dibujar Categoría (Solo si hay datos en la fila para no ensuciar el diseño)
      const hasAnyData = match.equipoLocal || match.equipoVisitante || match.resultadoLocal || match.resultadoVisitante;
      if (hasAnyData) {
        ctx.font = `700 18px "Arial Narrow", Arial, sans-serif`;
        ctx.fillStyle = "rgba(255, 255, 255, 0.8)";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(row.category, 540, row.yCategory);

        // Dibujar Datos del Partido
        drawCenteredTextInBox(ctx, match.equipoLocal || "", BOXES.homeTeam.x, row.yData - 22, BOXES.homeTeam.w, BOXES.homeTeam.h, 24);
        drawCenteredTextInBox(ctx, String(match.resultadoLocal || ""), BOXES.homeGoals.x, row.yData - 22, BOXES.homeGoals.w, BOXES.homeGoals.h, 28);
        drawCenteredTextInBox(ctx, String(match.resultadoVisitante || ""), BOXES.awayGoals.x, row.yData - 22, BOXES.awayGoals.w, BOXES.awayGoals.h, 28);
        drawCenteredTextInBox(ctx, match.equipoVisitante || "", BOXES.awayTeam.x, row.yData - 22, BOXES.awayTeam.w, BOXES.awayTeam.h, 24);
      }
    });
  }, [data]);

  const drawCanvas = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // Limpiar canvas completamente
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    // Solo dibujar si existe fondo
    if (backgroundImage) {
      const img = new Image();
      img.crossOrigin = "anonymous";
      img.src = backgroundImage;
      img.onload = () => {
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        renderTexts(ctx);
        setImageLoaded(true);
      };
      img.onerror = () => {
        setImageLoaded(false);
      };
    } else {
      setImageLoaded(false);
    }
  }, [backgroundImage, renderTexts]);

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
      {/* Vista Previa del Canvas o Placeholder */}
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
              Sube un fondo en la <span className="text-primary font-bold">Sección 1</span> para generar la vista previa del cartel
            </p>
          </div>
        )}
      </div>

      {/* Botón Exportar */}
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
          {isExporting ? 'GENERANDO...' : 'EXPORTAR JPG'}
        </Button>
        
        <p className="text-xs text-center text-muted-foreground italic">
          Optimizado para Instagram (1080x1080 px, Alta Calidad)
        </p>
      </div>
    </div>
  );
}
