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

// Coordenadas verticales EXACTAS para los datos de los 8 partidos
const ROWS = [
  { yData: 250 },
  { yData: 330 },
  { yData: 410 },
  { yData: 490 },
  { yData: 570 },
  { yData: 650 },
  { yData: 730 },
  { yData: 810 },
];

// Zonas de dibujo (cajas) para cada columna
const BOXES = {
  homeTeam:   { x: 40,  w: 380, h: 40 },
  homeGoals:  { x: 470, w: 60,  h: 40 },
  awayGoals:  { x: 550, w: 60,  h: 40 },
  awayTeam:   { x: 650, w: 380, h: 40 },
};

export function ResultsPreview({ data, backgroundImage }: ResultsPreviewProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [isExporting, setIsExporting] = useState(false);
  const [imageLoaded, setImageLoaded] = useState(false);

  // Función para ajustar el tamaño de la fuente si el texto es muy largo
  const fitText = (ctx: CanvasRenderingContext2D, text: string, maxWidth: number, startSize: number, minSize = 16) => {
    let size = startSize;
    while (size >= minSize) {
      ctx.font = `700 ${size}px Arial`;
      if (ctx.measureText(text).width <= maxWidth) return size;
      size--;
    }
    return minSize;
  };

  // Función para dibujar texto centrado en una caja específica
  const drawCenteredText = (
    ctx: CanvasRenderingContext2D,
    text: string,
    boxX: number,
    boxY: number,
    boxW: number,
    boxH: number,
    startFontSize = 26
  ) => {
    if (!text || String(text).trim() === "") return;
    
    const fontSize = fitText(ctx, String(text), boxW - 10, startFontSize);
    
    ctx.font = `700 ${fontSize}px Arial`;
    ctx.fillStyle = "#ffffff";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    
    // Dibujamos en el centro de la caja
    ctx.fillText(String(text), boxX + boxW / 2, boxY + boxH / 2);
  };

  const renderTexts = useCallback((ctx: CanvasRenderingContext2D) => {
    // IMPORTANTE: SOLO DIBUJAMOS DATOS, NO CATEGORÍAS
    ROWS.forEach((row, i) => {
      const match = data.partidos[i];
      if (!match) return;

      // Calculamos la posición Y de la caja basándonos en yData
      const boxY = row.yData - 20;

      // 1. Equipo Local (Centrado en su caja, 26px)
      drawCenteredText(
        ctx, 
        match.equipoLocal || "", 
        BOXES.homeTeam.x, 
        boxY, 
        BOXES.homeTeam.w, 
        BOXES.homeTeam.h, 
        26
      );

      // 2. Goles Local (Centrado en su caja, 30px)
      drawCenteredText(
        ctx, 
        String(match.resultadoLocal ?? ""), 
        BOXES.homeGoals.x, 
        boxY, 
        BOXES.homeGoals.w, 
        BOXES.homeGoals.h, 
        30
      );

      // 3. Goles Visitante (Centrado en su caja, 30px)
      drawCenteredText(
        ctx, 
        String(match.resultadoVisitante ?? ""), 
        BOXES.awayGoals.x, 
        boxY, 
        BOXES.awayGoals.w, 
        BOXES.awayGoals.h, 
        30
      );

      // 4. Equipo Visitante (Centrado en su caja, 26px)
      drawCenteredText(
        ctx, 
        match.equipoVisitante || "", 
        BOXES.awayTeam.x, 
        boxY, 
        BOXES.awayTeam.w, 
        BOXES.awayTeam.h, 
        26
      );
    });
  }, [data]);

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
          Optimizado para Instagram (1080x1080 px, Alta Calidad)
        </p>
      </div>
    </div>
  );
}
