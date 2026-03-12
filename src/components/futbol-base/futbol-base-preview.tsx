'use client';

import { useRef, useEffect, useState } from 'react';
import { FutbolBaseFormData } from './futbol-base-editor';
import { Button } from '@/components/ui/button';
import { Download, Loader2, ImageIcon } from 'lucide-react';

interface FutbolBasePreviewProps {
  data: FutbolBaseFormData;
  backgroundImage: string | null;
}

const TEMPLATE_WIDTH = 1080;
const TEMPLATE_HEIGHT = 1350;

const MATCH_ROWS = [100, 260, 420, 580, 740, 900];
const DATA_OFFSET = 55;
const MAX_LINE_WIDTH = 980;

function fitText(ctx: CanvasRenderingContext2D, text: string, maxWidth: number, startSize: number, minSize = 20) {
  let size = startSize;
  ctx.font = `bold ${size}px Arial`;
  while (size > minSize && ctx.measureText(String(text)).width > maxWidth) {
    size--;
    ctx.font = `bold ${size}px Arial`;
  }
  return size;
}

export function FutbolBasePreview({ data, backgroundImage }: FutbolBasePreviewProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [isExporting, setIsExporting] = useState(false);
  const [imageLoaded, setImageLoaded] = useState(false);

  useEffect(() => {
    let isMounted = true;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.clearRect(0, 0, TEMPLATE_WIDTH, TEMPLATE_HEIGHT);

    if (!backgroundImage) {
      setImageLoaded(false);
      return;
    }

    const loadImage = (src: string): Promise<HTMLImageElement | null> => {
      return new Promise((resolve) => {
        const img = new Image();
        img.crossOrigin = "anonymous";
        img.src = src;
        img.onload = () => resolve(img);
        img.onerror = () => {
          console.warn("Fallo carga con CORS en Fútbol Base, reintentando sin crossOrigin...");
          const fallbackImg = new Image();
          fallbackImg.src = src;
          fallbackImg.onload = () => resolve(fallbackImg);
          fallbackImg.onerror = (e) => {
            console.error("Fallo total al cargar fondo base:", src, e);
            resolve(null);
          };
        };
      });
    };

    const render = async () => {
      try {
        const bgImg = await loadImage(backgroundImage);
        if (!isMounted) return;

        if (bgImg) {
          ctx.drawImage(bgImg, 0, 0, TEMPLATE_WIDTH, TEMPLATE_HEIGHT);
          
          data.matches.forEach((match, i) => {
            if (!match || !match.teamName) return;
            
            const y = MATCH_ROWS[i];
            let line1 = match.teamName;
            if (!match.rest && match.rival) {
              line1 = `${match.teamName} & ${match.rival}`;
            }
            
            const teamFontSize = fitText(ctx, line1.toUpperCase(), MAX_LINE_WIDTH, 54, 24);
            ctx.font = `bold ${teamFontSize}px Arial`;
            ctx.fillStyle = '#0d2a4a';
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText(line1.toUpperCase(), TEMPLATE_WIDTH / 2, y);

            let line2 = match.rest 
              ? 'DESCANSA' 
              : `${match.day || ''} ${match.date || ''} ${match.time || ''} ${match.field || ''}`.trim();
            
            const dataFontSize = fitText(ctx, line2.toUpperCase(), MAX_LINE_WIDTH, 42, 20);
            ctx.font = `bold ${dataFontSize}px Arial`;
            ctx.fillStyle = '#ffffff';
            ctx.fillText(line2.toUpperCase(), TEMPLATE_WIDTH / 2, y + DATA_OFFSET);
          });

          setImageLoaded(true);
        } else {
          setImageLoaded(false);
        }
      } catch (err) {
        console.error("Error renderizando Futbol Base:", err);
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
      link.download = `cartel-futbol-base-${Date.now()}.jpg`;
      link.href = dataUrl;
      link.click();
    } catch (err) {
      console.error('Error al exportar base (posible CORS):', err);
      alert("Error de seguridad: La imagen del servidor no permite exportación directa. Por favor, sube el fondo manualmente desde tu ordenador en lugar de usar la galería para este cartel.");
    } finally {
      setIsExporting(false);
    }
  };

  return (
    <div className="flex flex-col items-center gap-8 w-full">
      <div className="relative border shadow-2xl bg-neutral-900 overflow-hidden rounded-xl w-full max-w-[400px] aspect-[1080/1350]">
        {backgroundImage ? (
          <canvas
            ref={canvasRef}
            width={TEMPLATE_WIDTH}
            height={TEMPLATE_HEIGHT}
            className="absolute top-0 left-0 w-full h-full object-contain"
          />
        ) : (
          <div className="flex flex-col items-center justify-center h-full p-8 text-center space-y-4">
            <ImageIcon className="w-16 h-16 text-muted-foreground/20" />
            <p className="text-sm text-muted-foreground">Sube el fondo de Fútbol Base</p>
          </div>
        )}
      </div>

      <Button 
        onClick={handleExport} 
        disabled={!backgroundImage || !imageLoaded || isExporting}
        className="w-full h-16 text-xl font-bold bg-accent hover:bg-accent/90"
      >
        {isExporting ? <Loader2 className="mr-2 animate-spin" /> : <Download className="mr-2" />}
        {isExporting ? 'EXPORTANDO...' : 'EXPORTAR CARTEL'}
      </Button>
    </div>
  );
}