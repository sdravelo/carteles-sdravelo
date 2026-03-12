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

const TEMPLATE_WIDTH = 1080;
const TEMPLATE_HEIGHT = 1280;

const ROWS_Y = [290, 400, 510, 620, 730, 840, 950, 1060];
const HEADER_ROWS_Y = [232, 342, 452, 562, 672, 782, 892, 1002];

const HEADER_X = {
  left: 120,
  right: 955,
};

const COLS_X = {
  homeTeam: 165,
  homeGoals: 496, 
  awayGoals: 576, 
  awayTeam: 915,
};

const MAX_WIDTHS = {
  homeTeam: 340,
  homeGoals: 52,
  awayGoals: 52,
  awayTeam: 340,
  headerSides: 200,
};

function cleanTeamName(name: any): string {
  if (!name) return "";
  let text = String(name).replace(/_/g, " ").trim();
  text = text.replace(/\s+/g, " ");
  
  text = text.replace(/\bs\.d\.\b/gi, "S.D.");
  text = text.replace(/\bc\.d\.\b/gi, "C.D.");
  text = text.replace(/\bu\.d\.\b/gi, "U.D.");
  text = text.replace(/\ba\.d\.\b/gi, "A.D.");
  text = text.replace(/\bemf\b/gi, "EMF");
  
  return text
    .split(" ")
    .map(word => {
      const upper = word.toUpperCase();
      const acronyms = ["S.D.", "C.D.", "U.D.", "A.D.", "EMF", "FC", "F.C.", "B", "A", "C"];
      if (acronyms.includes(upper)) {
        return upper;
      }
      return word.charAt(0).toUpperCase() + word.slice(1).toLowerCase();
    })
    .join(" ");
}

function cleanMatchday(text: any): string {
  if (!text) return "";
  let val = String(text).trim();
  if (val.toUpperCase().startsWith("J.") && !val.toUpperCase().startsWith("JOR.")) {
    return val.replace(/J\./i, "Jor.");
  }
  return val;
}

function fitText(ctx: CanvasRenderingContext2D, text: string, maxWidth: number, startSize: number, minSize = 12) {
  let size = startSize;
  ctx.font = `700 ${size}px Arial`;
  while (size > minSize && ctx.measureText(String(text)).width > maxWidth) {
    size--;
    ctx.font = `700 ${size}px Arial`;
  }
  return size;
}

function drawText(ctx: CanvasRenderingContext2D, text: any, x: number, y: number, maxWidth: number, startSize: number, align: CanvasTextAlign = "center") {
  if (text === null || text === undefined || text === "") return;

  const value = String(text).trim();
  if (!value) return;

  const fontSize = fitText(ctx, value, maxWidth, startSize, 12);

  ctx.font = `700 ${fontSize}px Arial`;
  ctx.fillStyle = "#ffffff";
  ctx.textAlign = align;
  ctx.textBaseline = "middle";
  ctx.fillText(value, x, y);
}

export function ResultsPreview({ data, backgroundImage }: ResultsPreviewProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [isExporting, setIsExporting] = useState(false);
  const [imageLoaded, setImageLoaded] = useState(false);

  const drawCanvas = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.clearRect(0, 0, TEMPLATE_WIDTH, TEMPLATE_HEIGHT);

    if (backgroundImage) {
      const img = new Image();
      img.crossOrigin = "anonymous";
      img.src = backgroundImage;
      img.onload = () => {
        ctx.drawImage(img, 0, 0, TEMPLATE_WIDTH, TEMPLATE_HEIGHT);
        
        data.partidos.forEach((match, i) => {
          if (!match) return;

          const headerY = HEADER_ROWS_Y[i] + 4;
          const dateStr = [match.fecha, match.hora].filter(Boolean).join(" ");
          drawText(ctx, dateStr, HEADER_X.left, headerY, MAX_WIDTHS.headerSides, 18, "left");
          drawText(ctx, cleanMatchday(match.jornada), HEADER_X.right, headerY, MAX_WIDTHS.headerSides, 18, "right");

          const dataY = ROWS_Y[i];
          drawText(ctx, cleanTeamName(match.equipoLocal), COLS_X.homeTeam, dataY, MAX_WIDTHS.homeTeam, 21);
          drawText(ctx, String(match.resultadoLocal ?? ""), COLS_X.homeGoals, dataY + 3, MAX_WIDTHS.homeGoals, 30);
          drawText(ctx, String(match.resultadoVisitante ?? ""), COLS_X.awayGoals, dataY + 3, MAX_WIDTHS.awayGoals, 30);
          drawText(ctx, cleanTeamName(match.equipoVisitante), COLS_X.awayTeam, dataY, MAX_WIDTHS.awayTeam, 21);
        });

        setImageLoaded(true);
      };
      img.onerror = () => {
        console.warn("Fallo carga con CORS en Resultados, reintentando sin crossOrigin...");
        const fallbackImg = new Image();
        fallbackImg.src = backgroundImage;
        fallbackImg.onload = () => {
          ctx.drawImage(fallbackImg, 0, 0, TEMPLATE_WIDTH, TEMPLATE_HEIGHT);
          // Dibujar el resto igual
          data.partidos.forEach((match, i) => {
            if (!match) return;
            const headerY = HEADER_ROWS_Y[i] + 4;
            const dateStr = [match.fecha, match.hora].filter(Boolean).join(" ");
            drawText(ctx, dateStr, HEADER_X.left, headerY, MAX_WIDTHS.headerSides, 18, "left");
            drawText(ctx, cleanMatchday(match.jornada), HEADER_X.right, headerY, MAX_WIDTHS.headerSides, 18, "right");
            const dataY = ROWS_Y[i];
            drawText(ctx, cleanTeamName(match.equipoLocal), COLS_X.homeTeam, dataY, MAX_WIDTHS.homeTeam, 21);
            drawText(ctx, String(match.resultadoLocal ?? ""), COLS_X.homeGoals, dataY + 3, MAX_WIDTHS.homeGoals, 30);
            drawText(ctx, String(match.resultadoVisitante ?? ""), COLS_X.awayGoals, dataY + 3, MAX_WIDTHS.awayGoals, 30);
            drawText(ctx, cleanTeamName(match.equipoVisitante), COLS_X.awayTeam, dataY, MAX_WIDTHS.awayTeam, 21);
          });
          setImageLoaded(true);
        };
        fallbackImg.onerror = () => setImageLoaded(false);
      };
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
      alert("Error de seguridad: La imagen del servidor no permite exportación directa. Por favor, sube el fondo manualmente desde tu ordenador en lugar de usar la galería para este cartel.");
    } finally {
      setIsExporting(false);
    }
  };

  return (
    <div className="flex flex-col items-center gap-8 w-full">
      <div className="relative border-8 border-muted shadow-2xl bg-neutral-900 overflow-hidden rounded-xl w-full max-w-[350px] aspect-[1080/1280]">
        {backgroundImage ? (
          <canvas
            ref={canvasRef}
            width={TEMPLATE_WIDTH}
            height={TEMPLATE_HEIGHT}
            className="absolute top-0 left-0 origin-top-left w-full h-full"
            style={{ objectFit: 'contain' }}
          />
        ) : (
          <div className="flex flex-col items-center justify-center h-full p-8 text-center space-y-4">
            <ImageIcon className="w-16 h-16 text-muted-foreground/20" />
            <p className="text-sm text-muted-foreground font-medium leading-relaxed">
              Sube un fondo para generar la vista previa del cartel
            </p>
          </div>
        )}
      </div>

      <div className="w-full max-sm space-y-4">
        {!backgroundImage && (
          <Alert variant="destructive" className="bg-destructive/10 border-destructive/20 text-destructive">
            <AlertCircle className="h-4 w-4" />
            <AlertTitle>Falta el fondo</AlertTitle>
            <AlertDescription>
              Debes subir una imagen de fondo para poder exportar el cartel.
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
      </div>
    </div>
  );
}