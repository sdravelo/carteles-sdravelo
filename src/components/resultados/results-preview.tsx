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

// RESOLUCIÓN REAL DE LA NUEVA PLANTILLA 1080x1280
const TEMPLATE_WIDTH = 1080;
const TEMPLATE_HEIGHT = 1280;

// FILAS (CENTRO VERTICAL DE LOS DATOS) - Ajustado -10px para centrado visual
const ROWS_Y = [290, 400, 510, 620, 730, 840, 950, 1060];

// COLUMNAS (CENTRO DE CADA ZONA)
const COLS_X = {
  homeTeam: 165,
  homeGoals: 505,
  awayGoals: 585,
  awayTeam: 915,
};

// ANCHOS MÁXIMOS POR ZONA
const MAX_WIDTHS = {
  homeTeam: 340,
  homeGoals: 52,
  awayGoals: 52,
  awayTeam: 340,
};

// TAMAÑOS DE TEXTO
const FONT_SIZES = {
  teams: 24,
  goals: 30,
};

/**
 * Normaliza los nombres de los equipos (capitalización, siglas, etc.)
 */
function cleanTeamName(name: any): string {
  if (!name) return "";
  let text = String(name).replace(/_/g, " ").trim();
  text = text.replace(/\s+/g, " ");
  
  // Normalizar siglas comunes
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

/**
 * Ajusta el tamaño del texto para que quepa en el ancho máximo
 */
function fitText(ctx: CanvasRenderingContext2D, text: string, maxWidth: number, startSize: number, minSize = 16) {
  let size = startSize;
  while (size >= minSize) {
    ctx.font = `700 ${size}px Arial`;
    if (ctx.measureText(String(text)).width <= maxWidth) return size;
    size--;
  }
  return minSize;
}

/**
 * Dibuja texto centrado en una posición (x, y)
 */
function drawText(ctx: CanvasRenderingContext2D, text: any, x: number, y: number, maxWidth: number, startSize: number) {
  if (text === null || text === undefined || text === "") return;

  const value = String(text).trim();
  if (!value) return;

  const fontSize = fitText(ctx, value, maxWidth, startSize, 16);

  ctx.font = `700 ${fontSize}px Arial`;
  ctx.fillStyle = "#ffffff";
  ctx.textAlign = "center";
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

    // Limpiar canvas con el tamaño real 1080x1280
    ctx.clearRect(0, 0, TEMPLATE_WIDTH, TEMPLATE_HEIGHT);

    if (backgroundImage) {
      const img = new Image();
      img.crossOrigin = "anonymous";
      img.src = backgroundImage;
      img.onload = () => {
        // 1. Dibujar fondo completo respetando tamaño real (1080x1280)
        ctx.drawImage(img, 0, 0, TEMPLATE_WIDTH, TEMPLATE_HEIGHT);
        
        // 2. Dibujar solo datos de los partidos usando las coordenadas fijas
        ROWS_Y.forEach((y, i) => {
          const match = data.partidos[i];
          if (!match) return;

          // Equipo Local
          drawText(ctx, cleanTeamName(match.equipoLocal), COLS_X.homeTeam, y, MAX_WIDTHS.homeTeam, FONT_SIZES.teams);
          
          // Goles
          drawText(ctx, String(match.resultadoLocal ?? ""), COLS_X.homeGoals, y, MAX_WIDTHS.homeGoals, FONT_SIZES.goals);
          drawText(ctx, String(match.resultadoVisitante ?? ""), COLS_X.awayGoals, y, MAX_WIDTHS.awayGoals, FONT_SIZES.goals);
          
          // Equipo Visitante
          drawText(ctx, cleanTeamName(match.equipoVisitante), COLS_X.awayTeam, y, MAX_WIDTHS.awayTeam, FONT_SIZES.teams);
        });

        setImageLoaded(true);
      };
      img.onerror = () => {
        setImageLoaded(false);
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
      // Exportar en alta calidad (0.95) y resolución real (1080x1280)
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
      {/* Contenedor de vista previa escalado visualmente manteniendo proporción 1080:1280 */}
      <div className="relative border-8 border-muted shadow-2xl bg-neutral-900 overflow-hidden rounded-xl w-full max-w-[350px] aspect-[1080/1280]">
        {backgroundImage ? (
          <canvas
            ref={canvasRef}
            width={TEMPLATE_WIDTH}
            height={TEMPLATE_HEIGHT}
            className="absolute top-0 left-0 origin-top-left w-full h-full"
            style={{ 
              objectFit: 'contain'
            }}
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
          Plantilla Vertical 1080x1280 - Optimizada para Instagram
        </p>
      </div>
    </div>
  );
}
