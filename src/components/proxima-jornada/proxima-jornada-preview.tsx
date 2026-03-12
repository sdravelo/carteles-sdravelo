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

    // Si no hay fondo, limpiamos y salimos
    if (!backgroundImage) {
      ctx.clearRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
      setImageLoaded(false);
      bgImageRef.current = null;
      lastUrlRef.current = null;
      return;
    }

    // Función para cargar o recuperar la imagen de la caché local
    const loadImage = (src: string): Promise<HTMLImageElement | null> => {
      // Si ya tenemos la imagen cargada para esta URL, no volvemos a descargar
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
          console.warn("Fallo carga con CORS en Próxima Jornada, reintentando sin crossOrigin...");
          const fallbackImg = new Image();
          fallbackImg.src = src;
          fallbackImg.onload = () => {
            bgImageRef.current = fallbackImg;
            lastUrlRef.current = src;
            resolve(fallbackImg);
          };
          fallbackImg.onerror = (err) => {
            console.error("Error fatal cargando imagen de fondo:", src, err);
            resolve(null);
          };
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

      // IMPORTANTE: Limpiamos y dibujamos todo de forma atómica para evitar el parpadeo
      ctx.clearRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
      ctx.drawImage(bgImg, 0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);

      // Dibujar textos solo si tienen contenido real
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

      const shouldDrawTopLine = (hasValue(day) && hasValue(date)) || hasValue(field);
      if (shouldDrawTopLine && topLine.trim()) {
        drawCenteredText(ctx, topLine, COORDS.TOP.x, COORDS.TOP.y, FONTS.TOP, "#111111");
      }

      if (hasValue(data.raveloName)) {
         drawCenteredText(ctx, data.raveloName, COORDS.LEFT_NAME.x, COORDS.LEFT_NAME.y, FONTS.NAME, "#111111");
      }

      if (hasValue(data.rivalName)) {
         drawCenteredText(ctx, data.rivalName, COORDS.RIGHT_NAME.x, COORDS.RIGHT_NAME.y, FONTS.NAME, "#111111");
      }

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
      console.error("Fallo al exportar cartel (posible restricción CORS):", e);
      alert("Error de seguridad: La imagen del servidor no permite exportación directa. Por favor, sube el fondo manualmente desde tu ordenador en lugar de usar la galería para este cartel.");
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
