
'use client';

import { useRef, useEffect, useState, useCallback } from 'react';
import { ResultsFormData } from './results-editor';
import { Button } from '@/components/ui/button';
import { Download, Loader2, AlertCircle, ImageIcon } from 'lucide-react';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';

interface ResultsPreviewProps {
  data: ResultsFormData;
  backgroundImage: string | null;
  detectedBoxes: any[] | null;
  isDetecting: boolean;
}

// COORDENADAS DE SEGURIDAD (Por si falla la detección o como base)
const FALLBACK_ROWS = [
  { yData: 290 },
  { yData: 370 },
  { yData: 450 },
  { yData: 530 },
  { yData: 610 },
  { yData: 690 },
  { yData: 770 },
  { yData: 850 },
];

const FALLBACK_BOXES = {
  homeTeam:   { x: 20,  w: 450, h: 44 },
  homeGoals:  { x: 480, w: 55,  h: 44 },
  awayGoals:  { x: 545, w: 55,  h: 44 },
  awayTeam:   { x: 610, w: 450, h: 44 },
};

export function ResultsPreview({ data, backgroundImage, detectedBoxes, isDetecting }: ResultsPreviewProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [isExporting, setIsExporting] = useState(false);
  const [imageLoaded, setImageLoaded] = useState(false);

  const fitText = (ctx: CanvasRenderingContext2D, text: string, maxWidth: number, startSize: number, minSize = 14) => {
    let size = startSize;
    while (size >= minSize) {
      ctx.font = `700 ${size}px Arial`;
      if (ctx.measureText(text).width <= maxWidth) return size;
      size--;
    }
    return minSize;
  };

  const drawCenteredTextInBox = (
    ctx: CanvasRenderingContext2D,
    text: string,
    box: { x: number, y: number, width: number, height: number },
    startFontSize = 26
  ) => {
    if (!text || String(text).trim() === "") return;
    
    const fittedSize = fitText(ctx, String(text), box.width - 12, startFontSize);
    
    ctx.font = `700 ${fittedSize}px Arial`;
    ctx.fillStyle = "#ffffff";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    
    // Dibujamos en el centro exacto del recuadro
    ctx.fillText(String(text), box.x + box.width / 2, box.y + box.height / 2);
  };

  const renderTexts = useCallback((ctx: CanvasRenderingContext2D) => {
    // Si tenemos recuadros detectados, los usamos. Si no, usamos los fallback.
    const useFallback = !detectedBoxes || detectedBoxes.length === 0;

    for (let i = 0; i < 8; i++) {
      const match = data.partidos[i];
      if (!match) continue;

      if (!useFallback && detectedBoxes![i]) {
        const row = detectedBoxes![i];
        drawCenteredTextInBox(ctx, match.equipoLocal || "", row.localTeam, 32);
        drawCenteredTextInBox(ctx, String(match.resultadoLocal ?? ""), row.localGoals, 38);
        drawCenteredTextInBox(ctx, String(match.resultadoVisitante ?? ""), row.awayGoals, 38);
        drawCenteredTextInBox(ctx, match.equipoVisitante || "", row.awayTeam, 32);
      } else {
        // Lógica de fallback si falla la detección
        const rowY = FALLBACK_ROWS[i].yData - 22;
        drawCenteredTextInBox(ctx, match.equipoLocal || "", { ...FALLBACK_BOXES.homeTeam, y: rowY, width: FALLBACK_BOXES.homeTeam.w, height: FALLBACK_BOXES.homeTeam.h }, 32);
        drawCenteredTextInBox(ctx, String(match.resultadoLocal ?? ""), { ...FALLBACK_BOXES.homeGoals, y: rowY, width: FALLBACK_BOXES.homeGoals.w, height: FALLBACK_BOXES.homeGoals.h }, 38);
        drawCenteredTextInBox(ctx, String(match.resultadoVisitante ?? ""), { ...FALLBACK_BOXES.awayGoals, y: rowY, width: FALLBACK_BOXES.awayGoals.w, height: FALLBACK_BOXES.awayGoals.h }, 38);
        drawCenteredTextInBox(ctx, match.equipoVisitante || "", { ...FALLBACK_BOXES.awayTeam, y: rowY, width: FALLBACK_BOXES.awayTeam.w, height: FALLBACK_BOXES.awayTeam.h }, 32);
      }
    }
  }, [data, detectedBoxes]);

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
  }, [drawCanvas, detectedBoxes, data]); // Redibujar si cambian las cajas o los datos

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
        {isDetecting && (
          <div className="absolute inset-0 z-50 bg-black/40 backdrop-blur-sm flex flex-col items-center justify-center text-white p-4 text-center">
             <Loader2 className="h-10 w-10 animate-spin mb-4 text-primary" />
             <p className="font-bold text-lg">Calibrando recuadros...</p>
             <p className="text-xs text-white/70">Esto solo toma unos segundos</p>
          </div>
        )}
        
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
              Sube un fondo con recuadros en la <span className="text-primary font-bold">Sección 1</span> para generar la vista previa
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
          disabled={!backgroundImage || !imageLoaded || isExporting || isDetecting}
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
