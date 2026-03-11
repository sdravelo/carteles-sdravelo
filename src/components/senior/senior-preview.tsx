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
const TEMPLATE_HEIGHT = 1350;

// POSICIONES PROPORCIONADAS POR EL USUARIO (SOLO PARA TEXTO)
const TEXT_POSITIONS = {
  yellowBar: { x: 540, y: 347 },
  category: { x: 800, y: 505 },
  hour: { x: 220, y: 735 },
  leftTeam: { x: 190, y: 635 },
  rightTeam: { x: 850, y: 765 },
  leftLogo: { x: 190, y: 460 },
  rightLogo: { x: 850, y: 590 },
};

function cleanText(text: string | null | undefined): string {
  if (!text) return "";
  const val = String(text).trim();
  const forbidden = ["UNKNOWN", "NULL", "UNDEFINED"];
  if (forbidden.includes(val.toUpperCase())) return "";
  return val;
}

function cleanTeamName(name: string): string {
  let clean = cleanText(name);
  if (!clean) return "";
  clean = clean.replace(/["']/g, "");
  // Quitar letras de grupo/equipo al final (ej. "A", "B") si están separadas
  clean = clean.replace(/\s+[ABC]$/i, "");
  return clean.toUpperCase().trim();
}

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
        
        const rivalNameClean = cleanTeamName(data.rivalName);
        if (!rivalNameClean) {
          setImageLoaded(true);
          return;
        }

        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';

        // 1. FRANJA AMARILLA (TEXTO SOBRE FONDO EXISTENTE)
        const day = cleanText(data.day).toUpperCase();
        const date = cleanText(data.date).toUpperCase();
        const field = cleanText(data.field).toUpperCase();
        const matchday = cleanText(data.matchday).toUpperCase();

        const topLine = [day, date, field, matchday].filter(Boolean).join("   ");
        if (topLine) {
          ctx.font = `bold 38px Arial`;
          ctx.fillStyle = '#000000';
          ctx.fillText(topLine, TEXT_POSITIONS.yellowBar.x, TEXT_POSITIONS.yellowBar.y);
        }

        // 2. RECUADRO BLANCO (TEXTO CATEGORÍA)
        const category = cleanText(data.category).toUpperCase();
        if (category) {
          ctx.font = `bold 54px Arial`;
          ctx.fillStyle = '#000000';
          // Dibujar en dos líneas si es necesario o ajustar tamaño
          const size = fitText(ctx, category, 320, 54, 30);
          ctx.font = `bold ${size}px Arial`;
          ctx.fillText(category, TEXT_POSITIONS.category.x, TEXT_POSITIONS.category.y);
        }

        // 3. CAJA AZUL (TEXTO HORA)
        const time = cleanText(data.time).toUpperCase();
        if (time) {
          ctx.font = `bold 42px Arial`;
          ctx.fillStyle = '#ffffff';
          const timeText = time.includes("H") ? time : `${time} H`;
          ctx.fillText(timeText, TEXT_POSITIONS.hour.x, TEXT_POSITIONS.hour.y);
        }

        // 4. LOGOS Y NOMBRES (Inversión si es Away)
        const localLogo = data.isAway ? data.rivalLogo : data.raveloLogo;
        const awayLogo = data.isAway ? data.raveloLogo : data.rivalLogo;
        const localName = cleanTeamName(data.isAway ? data.rivalName : 'S.D. RAVELO');
        const awayName = cleanTeamName(data.isAway ? 'S.D. RAVELO' : data.rivalName);

        // Renderizado de Logos
        const renderLogo = (src: string | null, x: number, y: number) => {
          if (!src) return;
          const logoImg = new Image();
          logoImg.crossOrigin = "anonymous";
          logoImg.src = src;
          logoImg.onload = () => {
            const size = 280;
            ctx.drawImage(logoImg, x - size/2, y - size/2, size, size);
          };
        };

        renderLogo(localLogo, TEXT_POSITIONS.leftLogo.x, TEXT_POSITIONS.leftLogo.y);
        renderLogo(awayLogo, TEXT_POSITIONS.rightLogo.x, TEXT_POSITIONS.rightLogo.y);

        // Renderizado de Nombres (Sin fondo, solo texto sobre césped)
        ctx.fillStyle = '#000000';
        if (localName) {
          const size = fitText(ctx, localName, 450, 48, 24);
          ctx.font = `bold ${size}px Arial`;
          ctx.fillText(localName, TEXT_POSITIONS.leftTeam.x, TEXT_POSITIONS.leftTeam.y);
        }
        if (awayName) {
          const size = fitText(ctx, awayName, 450, 48, 24);
          ctx.font = `bold ${size}px Arial`;
          ctx.fillText(awayName, TEXT_POSITIONS.rightTeam.x, TEXT_POSITIONS.rightTeam.y);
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
      <div className="relative border-4 border-muted shadow-2xl bg-neutral-900 overflow-hidden rounded-xl w-full max-w-[400px] aspect-[1080/1350]">
        {backgroundImage ? (
          <canvas ref={canvasRef} width={TEMPLATE_WIDTH} height={TEMPLATE_HEIGHT} className="w-full h-full object-contain" />
        ) : (
          <div className="flex flex-col items-center justify-center h-full p-8 text-center space-y-4">
            <ImageIcon className="w-16 h-16 text-muted-foreground/20" />
            <p className="text-sm text-muted-foreground">Sube la plantilla de fondo para Senior</p>
          </div>
        )}
      </div>

      <Button onClick={handleExport} disabled={!backgroundImage || !imageLoaded || isExporting} className="w-full h-16 text-xl font-bold bg-accent hover:bg-accent/90 shadow-lg">
        {isExporting ? <Loader2 className="mr-2 animate-spin" /> : <Download className="mr-2" />}
        {isExporting ? 'EXPORTANDO...' : 'EXPORTAR CARTEL'}
      </Button>
    </div>
  );
}
