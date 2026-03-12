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

// Coordenadas fijas exactas según especificaciones
const COORDS = {
  TOP: { x: 540, y: 345 },       // Franja amarilla
  TIME: { x: 310, y: 805 },      // Recuadro azul (bajado para centrar)
  LEFT: {
    BADGE: { x: 245, y: 500, size: 170 },
    NAME: { x: 245, y: 640 },
  },
  RIGHT: {
    BADGE: { x: 835, y: 650, size: 170 },
    NAME: { x: 835, y: 885 },
  }
};

const FONTS = {
  TOP: '900 44px "Arial Black", Impact, sans-serif',
  TIME: '900 52px "Arial Black", Impact, sans-serif',
  NAME: '900 38px "Arial Black", Impact, sans-serif',
};

function hasValue(value: unknown): value is string {
  return typeof value === "string" && value.trim() !== "";
}

function drawCenteredText(ctx: CanvasRenderingContext2D, text: string, x: number, y: number, font: string, color: string) {
  if (!hasValue(text)) return;
  ctx.font = font;
  ctx.fillStyle = color;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(text.trim().toUpperCase(), x, y);
}

function drawCenteredImage(ctx: CanvasRenderingContext2D, img: HTMLImageElement, x: number, y: number, size: number) {
  ctx.drawImage(img, x - size / 2, y - size / 2, size, size);
}

export function ProximaJornadaPreview({ data, backgroundImage }: ProximaJornadaPreviewProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const bgImageRef = useRef<HTMLImageElement | null>(null);
  const lastUrlRef = useRef<string | null>(null);
  const [isExporting, setIsExporting] = useState(false);
  const [imageLoaded, setImageLoaded] = useState(false);

  useEffect(() => {
    let isMounted = true;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    if (!backgroundImage) {
      ctx.clearRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
      setImageLoaded(false);
      bgImageRef.current = null;
      lastUrlRef.current = null;
      return;
    }

    const loadImage = (src: string): Promise<HTMLImageElement | null> => {
      if (bgImageRef.current && lastUrlRef.current === src) {
        return Promise.resolve(bgImageRef.current);
      }

      return new Promise((resolve) => {
        const img = new Image();
        img.crossOrigin = "anonymous";
        img.src = src;
        img.onload = () => {
          bgImageRef.current = img;
          lastUrlRef.current = src;
          resolve(img);
        };
        img.onerror = () => {
          // Fallback sin CORS
          const fallbackImg = new Image();
          fallbackImg.src = src;
          fallbackImg.onload = () => {
            bgImageRef.current = fallbackImg;
            lastUrlRef.current = src;
            resolve(fallbackImg);
          };
          fallbackImg.onerror = () => resolve(null);
        };
      });
    };

    const render = async () => {
      const bgImg = await loadImage(backgroundImage);
      if (!isMounted) return;

      if (!bgImg) {
        setImageLoaded(false);
        return;
      }

      ctx.clearRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
      ctx.drawImage(bgImg, 0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);

      // 1. FRANJA AMARILLA
      const topParts = [];
      const day = (data.day || "").trim();
      const date = (data.date || "").trim();
      const field = (data.field || "").trim();
      const matchday = (data.matchday || "").trim();

      if (hasValue(day) && hasValue(date)) topParts.push(`${day} ${date}`);
      else if (hasValue(day)) topParts.push(day);
      else if (hasValue(date)) topParts.push(date);
      
      if (hasValue(field)) topParts.push(field);
      if (hasValue(matchday)) topParts.push(matchday);
      
      const topLine = topParts.join("   ");

      if (topLine.trim()) {
        drawCenteredText(ctx, topLine, COORDS.TOP.x, COORDS.TOP.y, FONTS.TOP, "#111111");
      }

      // 2. LÓGICA DE POSICIONES SEGÚN LOCAL / VISITANTE
      const leftBadgeSrc = data.isAway ? data.rivalLogo : data.raveloLogo;
      const rightBadgeSrc = data.isAway ? data.raveloLogo : data.rivalLogo;

      const leftName = data.isAway ? data.rivalName : data.raveloName;
      const rightName = data.isAway ? data.raveloName : data.rivalName;

      // Dibujar Escudo Izquierdo
      if (leftBadgeSrc) {
        try {
          const img = await loadImage(leftBadgeSrc);
          if (img) drawCenteredImage(ctx, img, COORDS.LEFT.BADGE.x, COORDS.LEFT.BADGE.y, COORDS.LEFT.BADGE.size);
        } catch (e) {}
      }

      // Nombre Izquierdo
      if (hasValue(leftName)) {
        drawCenteredText(ctx, leftName, COORDS.LEFT.NAME.x, COORDS.LEFT.NAME.y, FONTS.NAME, "#111111");
      }

      // Dibujar Escudo Derecho
      if (rightBadgeSrc) {
        try {
          const img = await loadImage(rightBadgeSrc);
          if (img) drawCenteredImage(ctx, img, COORDS.RIGHT.BADGE.x, COORDS.RIGHT.BADGE.y, COORDS.RIGHT.BADGE.size);
        } catch (e) {}
      }

      // Nombre Derecho
      if (hasValue(rightName)) {
        drawCenteredText(ctx, rightName, COORDS.RIGHT.NAME.x, COORDS.RIGHT.NAME.y, FONTS.NAME, "#111111");
      }

      // 3. HORA EN EL RECUADRO AZUL
      if (hasValue(data.time)) {
        drawCenteredText(ctx, data.time, COORDS.TIME.x, COORDS.TIME.y, FONTS.TIME, "#FFFFFF");
      }

      setImageLoaded(true);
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
    } catch (e) {
      console.error("Export error:", e);
      alert("Error de seguridad: Sube el fondo manualmente para poder exportar.");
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