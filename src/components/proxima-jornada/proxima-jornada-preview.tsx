
'use client';

import { useRef, useEffect, useState } from 'react';
import { ProximaJornadaFormData } from './proxima-jornada-editor';
import { Button } from '@/components/ui/button';
import { Download, Loader2, ImageIcon } from 'lucide-react';

interface ProximaJornadaPreviewProps {
  data: ProximaJornadaFormData;
  backgroundImage: string | null;
}

const CANVAS_WIDTH = 1080;
const CANVAS_HEIGHT = 1350;

// COORDENADAS FIJAS EXACTAS
const COORDS = {
  TOP_LINE: { x: 540, y: 360 },
  TIME: { x: 310, y: 690 },
  LEFT_BADGE: { x: 245, y: 500, w: 170, h: 170 },
  LEFT_NAME: { x: 245, y: 650 },
  RIGHT_BADGE: { x: 835, y: 650, w: 170, h: 170 },
  RIGHT_NAME: { x: 835, y: 865 },
};

const FONTS = {
  TOP: '900 44px "Arial Black", Impact, sans-serif',
  TIME: '900 42px "Arial Black", Impact, sans-serif',
  NAME: '900 38px "Arial Black", Impact, sans-serif',
};

function drawCenteredText(ctx: CanvasRenderingContext2D, text: string, x: number, y: number, font: string, color: string) {
  if (!text || !String(text).trim()) return;
  ctx.font = font;
  ctx.fillStyle = color;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(String(text).trim().toUpperCase(), x, y);
}

function drawCenteredImage(ctx: CanvasRenderingContext2D, img: HTMLImageElement | null, x: number, y: number, w: number, h: number) {
  if (!img) return;
  ctx.drawImage(img, x - w / 2, y - h / 2, w, h);
}

export function ProximaJornadaPreview({ data, backgroundImage }: ProximaJornadaPreviewProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [isExporting, setIsExporting] = useState(false);
  const [imageLoaded, setImageLoaded] = useState(false);

  useEffect(() => {
    let isMounted = true;
    const canvas = canvasRef.current;
    if (!canvas || !backgroundImage) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const loadImage = (src: string | null): Promise<HTMLImageElement | null> => {
      return new Promise((resolve) => {
        if (!src) return resolve(null);
        const img = new Image();
        img.crossOrigin = "anonymous";
        img.src = src;
        img.onload = () => resolve(img);
        img.onerror = () => resolve(null);
      });
    };

    const render = async () => {
      try {
        // Carga de todos los recursos necesarios
        const [bgImg, raveloBadge, rivalBadge] = await Promise.all([
          loadImage(backgroundImage),
          loadImage(data.raveloLogo),
          loadImage(data.rivalLogo)
        ]);

        if (!isMounted || !bgImg) return;

        // 1. DIBUJAR FONDO (PLANTILLA)
        ctx.clearRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
        ctx.drawImage(bgImg, 0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);

        // 2. CONSTRUIR FRANJA AMARILLA
        const topParts = [];
        if (data.day && data.date) topParts.push(`${data.day} ${data.date}`);
        else if (data.day) topParts.push(data.day);
        else if (data.date) topParts.push(data.date);
        if (data.field) topParts.push(data.field);
        if (data.matchday) topParts.push(data.matchday);
        
        const topLine = topParts.join("   ");
        if (topLine.trim()) {
          drawCenteredText(ctx, topLine, COORDS.TOP_LINE.x, COORDS.TOP_LINE.y, FONTS.TOP, "#111111");
        }

        // 3. HORA EN RECUADRO AZUL
        if (data.time && data.time.trim()) {
          drawCenteredText(ctx, data.time, COORDS.TIME.x, COORDS.TIME.y, FONTS.TIME, "#FFFFFF");
        }

        // 4. LÓGICA DE LOCAL / VISITANTE
        const raveloName = "S.D. RAVELO";
        const leftBadge = data.isAway ? rivalBadge : raveloBadge;
        const rightBadge = data.isAway ? raveloBadge : rivalBadge;
        const leftName = data.isAway ? data.rivalName : raveloName;
        const rightName = data.isAway ? raveloName : data.rivalName;

        // DIBUJAR LADO IZQUIERDO
        if (leftBadge) {
          drawCenteredImage(ctx, leftBadge, COORDS.LEFT_BADGE.x, COORDS.LEFT_BADGE.y, COORDS.LEFT_BADGE.w, COORDS.LEFT_BADGE.h);
        }
        if (leftName) {
          drawCenteredText(ctx, leftName, COORDS.LEFT_NAME.x, COORDS.LEFT_NAME.y, FONTS.NAME, "#111111");
        }

        // DIBUJAR LADO DERECHO
        if (rightBadge) {
          drawCenteredImage(ctx, rightBadge, COORDS.RIGHT_BADGE.x, COORDS.RIGHT_BADGE.y, COORDS.RIGHT_BADGE.w, COORDS.RIGHT_BADGE.h);
        }
        if (rightName) {
          drawCenteredText(ctx, rightName, COORDS.RIGHT_NAME.x, COORDS.RIGHT_NAME.y, FONTS.NAME, "#111111");
        }

        if (isMounted) setImageLoaded(true);
      } catch (e) {
        console.error("Error renderizando cartel:", e);
      }
    };

    render();
    return () => { isMounted = false; };
  }, [backgroundImage, data]);

  const handleExport = () => {
    const canvas = canvasRef.current;
    if (!canvas || !backgroundImage) return;
    setIsExporting(true);
    try {
      const dataUrl = canvas.toDataURL('image/jpeg', 0.95);
      const link = document.createElement('a');
      link.download = `proxima-jornada-${Date.now()}.jpg`;
      link.href = dataUrl;
      link.click();
    } finally {
      setIsExporting(false);
    }
  };

  return (
    <div className="flex flex-col items-center gap-6 w-full">
      <div className="relative border-8 border-muted shadow-2xl bg-neutral-900 overflow-hidden rounded-xl w-full max-w-[400px] aspect-[1080/1350]">
        {backgroundImage ? (
          <canvas 
            ref={canvasRef} 
            width={CANVAS_WIDTH} 
            height={CANVAS_HEIGHT} 
            className="w-full h-full object-contain" 
          />
        ) : (
          <div className="flex flex-col items-center justify-center h-full p-12 text-center space-y-4">
            <ImageIcon className="w-20 h-20 text-muted-foreground/10" />
            <p className="text-sm text-muted-foreground uppercase font-black italic tracking-tighter">Sube un fondo o elige uno de la galería</p>
          </div>
        )}
      </div>
      <Button 
        onClick={handleExport} 
        disabled={!backgroundImage || !imageLoaded || isExporting} 
        className="w-full h-16 text-xl font-black bg-accent hover:bg-accent/90 shadow-xl uppercase italic tracking-tighter"
      >
        {isExporting ? <Loader2 className="mr-2 animate-spin" /> : <Download className="mr-2" />}
        {isExporting ? 'EXPORTANDO...' : 'EXPORTAR CARTEL'}
      </Button>
    </div>
  );
}
