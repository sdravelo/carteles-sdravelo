'use client';

import { useRef, useEffect, useState, useCallback } from 'react';
import { SeniorFormData } from './senior-editor';
import { Button } from '@/components/ui/button';
import { Download, Loader2, ImageIcon } from 'lucide-react';

interface SeniorPreviewProps {
  data: SeniorFormData;
  backgroundImage: string | null;
}

const TEMPLATE_WIDTH = 1080;
const TEMPLATE_HEIGHT = 1080;

// COORDENADAS ESTIMADAS
const POSITIONS = {
  yellowBar: 185, // Y para datos en franja amarilla
  whiteBox: 285,  // Y para categoría en recuadro blanco
  teamsY: 650,    // Y para nombres y logos de equipos
  vsY: 650,       // Y para el VS
  timeY: 820,     // Y para la hora
  logosY: 500,    // Y para el centro de los logos
};

function fitText(ctx: CanvasRenderingContext2D, text: string, maxWidth: number, startSize: number, minSize = 20) {
  let size = startSize;
  ctx.font = `bold ${size}px Arial`;
  while (size > minSize && ctx.measureText(String(text)).width > maxWidth) {
    size--;
    ctx.font = `bold ${size}px Arial`;
  }
  return size;
}

export function SeniorPreview({ data, backgroundImage }: SeniorPreviewProps) {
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
        
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';

        // 1. FRANJA AMARILLA (Día Fecha Campo Jornada)
        const yellowParts = [
          data.day,
          data.date,
          data.field,
          data.matchday
        ].filter(p => p && p.trim() !== "");

        if (yellowParts.length > 0) {
          const yellowText = yellowParts.join("   ").toUpperCase();
          ctx.font = `bold 32px Arial`;
          ctx.fillStyle = '#000000';
          ctx.fillText(yellowText, TEMPLATE_WIDTH / 2, POSITIONS.yellowBar);
        }

        // 2. RECUADRO BLANCO (Categoría)
        if (data.category && data.category.trim() !== "") {
          ctx.font = `bold 36px Arial`;
          ctx.fillStyle = '#0d2a4a';
          ctx.fillText(data.category.toUpperCase(), TEMPLATE_WIDTH / 2, POSITIONS.whiteBox);
        }

        // 3. LOGOS Y NOMBRES (Lógica de Inversión)
        const localLogo = data.isAway ? data.rivalLogo : data.raveloLogo;
        const awayLogo = data.isAway ? data.raveloLogo : data.rivalLogo;
        const localName = data.isAway ? data.rivalName : 'S.D. RAVELO';
        const awayName = data.isAway ? 'S.D. RAVELO' : data.rivalName;

        // Solo dibujamos si hay contenido o si es el nombre fijo de Ravelo y el usuario ha interactuado
        const hasInteraction = data.rivalName || data.category || data.date;

        // Dibujar logos si existen
        const drawLogo = (src: string | null, x: number) => {
          if (!src) return;
          const logoImg = new Image();
          logoImg.crossOrigin = "anonymous";
          logoImg.src = src;
          logoImg.onload = () => {
            const size = 280;
            ctx.drawImage(logoImg, x - size/2, POSITIONS.logosY - size/2, size, size);
          };
        };

        if (localLogo) drawLogo(localLogo, 280);
        if (awayLogo) drawLogo(awayLogo, 800);

        // Nombres de equipos - Solo si hay un rival definido o alguna interacción
        if (hasInteraction) {
          ctx.fillStyle = '#ffffff';
          
          if (localName && localName.trim() !== "") {
            const nameFontSize = fitText(ctx, localName.toUpperCase(), 400, 48, 24);
            ctx.font = `bold ${nameFontSize}px Arial`;
            ctx.fillText(localName.toUpperCase(), 280, POSITIONS.teamsY);
          }
          
          if (awayName && awayName.trim() !== "") {
            const nameFontSize2 = fitText(ctx, awayName.toUpperCase(), 400, 48, 24);
            ctx.font = `bold ${nameFontSize2}px Arial`;
            ctx.fillText(awayName.toUpperCase(), 800, POSITIONS.teamsY);
          }

          // VS Central
          ctx.font = `bold 80px Arial`;
          ctx.fillStyle = '#ffffff';
          ctx.fillText('VS', TEMPLATE_WIDTH / 2, POSITIONS.vsY);
        }

        // HORA
        if (data.time && data.time.trim() !== "") {
          ctx.font = `bold 64px Arial`;
          ctx.fillStyle = '#ffffff';
          ctx.fillText(data.time, TEMPLATE_WIDTH / 2, POSITIONS.timeY);
        }

        setImageLoaded(true);
      };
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
      link.download = `cartel-senior-${Date.now()}.jpg`;
      link.href = dataUrl;
      link.click();
    } finally {
      setIsExporting(false);
    }
  };

  return (
    <div className="flex flex-col items-center gap-6 w-full">
      <div className="relative border-4 border-muted shadow-2xl bg-neutral-900 overflow-hidden rounded-xl w-full max-w-[400px] aspect-square">
        {backgroundImage ? (
          <canvas ref={canvasRef} width={TEMPLATE_WIDTH} height={TEMPLATE_HEIGHT} className="w-full h-full object-contain" />
        ) : (
          <div className="flex flex-col items-center justify-center h-full p-8 text-center space-y-4">
            <ImageIcon className="w-16 h-16 text-muted-foreground/20" />
            <p className="text-sm text-muted-foreground">Sube la plantilla de fondo para Senior</p>
          </div>
        )}
      </div>

      <Button onClick={handleExport} disabled={!backgroundImage || isExporting} className="w-full h-16 text-xl font-bold bg-accent hover:bg-accent/90 shadow-lg">
        {isExporting ? <Loader2 className="mr-2 animate-spin" /> : <Download className="mr-2" />}
        {isExporting ? 'EXPORTANDO...' : 'EXPORTAR CARTEL'}
      </Button>
    </div>
  );
}
