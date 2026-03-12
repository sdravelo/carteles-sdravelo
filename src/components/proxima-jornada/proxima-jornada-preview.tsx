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

// COORDENADAS FIJAS FASE 1
const COORDS = {
  TOP: { x: 540, y: 360 },
  TIME: { x: 310, y: 790 },
  LEFT_NAME: { x: 245, y: 640 },
  RIGHT_NAME: { x: 835, y: 885 },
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

    const loadImage = (src: string): Promise<HTMLImageElement | null> => {
      return new Promise((resolve) => {
        const img = new Image();
        img.crossOrigin = "anonymous";
        img.src = src;
        img.onload = () => resolve(img);
        img.onerror = () => resolve(null);
      });
    };

    const render = async () => {
      try {
        const bgImg = await loadImage(backgroundImage);
        if (!isMounted || !bgImg) return;

        // 1. DIBUJAR FONDO (PLANTILLA)
        ctx.clearRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
        ctx.drawImage(bgImg, 0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);

        // 2. CONSTRUIR FRANJA AMARILLA
        const topParts = [];
        const day = (data.day || "").trim();
        const date = (data.date || "").trim();
        const field = (data.field || "").trim();
        const matchday = (data.matchday || "").trim();

        if (day && date) topParts.push(`${day} ${date}`);
        else if (day) topParts.push(day);
        else if (date) topParts.push(date);
        
        if (field) topParts.push(field);
        if (matchday) topParts.push(matchday);
        
        const topLine = topParts.join("   ");

        // 3. RENDERIZADO DE TEXTOS FASE 1
        
        // Franja Amarilla
        if (topLine.trim()) {
          drawCenteredText(ctx, topLine, COORDS.TOP.x, COORDS.TOP.y, FONTS.TOP, "#111111");
        }

        // Nombre Ravelo (Fijo Izquierda Fase 1)
        drawCenteredText(ctx, "S.D. RAVELO", COORDS.LEFT_NAME.x, COORDS.LEFT_NAME.y, FONTS.NAME, "#111111");

        // Hora (Caja Azul)
        if (data.time && data.time.trim()) {
          drawCenteredText(ctx, data.time, COORDS.TIME.x, COORDS.TIME.y, FONTS.TIME, "#FFFFFF");
        }

        // Nombre Rival (Fijo Derecha Fase 1)
        if (data.rivalName && data.rivalName.trim()) {
          drawCenteredText(ctx, data.rivalName, COORDS.RIGHT_NAME.x, COORDS.RIGHT_NAME.y, FONTS.NAME, "#111111");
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
