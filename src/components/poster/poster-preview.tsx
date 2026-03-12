
'use client';

import { useRef, useEffect, useState } from 'react';
import { PosterFormData, PosterType } from './poster-editor';
import { Button } from '@/components/ui/button';
import { Download, Loader2, ImageIcon } from 'lucide-react';

interface PosterPreviewProps {
  data: PosterFormData;
  backgroundImage: string | null;
  posterType: PosterType;
}

const TEMPLATE_WIDTH = 1080;
const TEMPLATE_HEIGHT = 1350;

// RECUADRO BLANCO DE CATEGORÍA
const CATEGORY_BOX = {
  x: 690,
  y: 395,
  width: 240,
  height: 170,
};

// RECUADRO AZUL/HORA
const TIME_BOX = {
  x: 135,
  y: 700,
  width: 250,
  height: 75,
};

// ZONAS DE RENDERIZADO
const ZONES = {
  TOP_BAR: { x: 540, y: 345, maxWidth: 980 },
  LEFT_BADGE: { x: 260, y: 470, size: 150 },
  LEFT_NAME: { x: 260, y: 640 },
  RIGHT_BADGE: { x: 810, y: 520, size: 150 },
  RIGHT_NAME: { x: 810, y: 700 },
};

function splitCategory(category: string) {
  const cleaned = (category || "").trim().toUpperCase();
  const parts = cleaned.split(/\s+/).filter(Boolean);
  if (parts.length >= 2) {
    return [parts[0], parts.slice(1).join(" ")];
  }
  return [cleaned, ""];
}

function fitCategoryFont(ctx: CanvasRenderingContext2D, lines: string[], maxWidth: number, startSize = 64, minSize = 34) {
  let size = startSize;
  while (size >= minSize) {
    ctx.font = `900 ${size}px "Arial Black", Impact, sans-serif`;
    const widest = Math.max(...lines.map(line => ctx.measureText(line).width));
    if (widest <= maxWidth) return size;
    size--;
  }
  return minSize;
}

function drawCategory(ctx: CanvasRenderingContext2D, category: string) {
  if (!category || !category.trim()) return;
  const INNER_MARGIN = 10;
  const innerW = CATEGORY_BOX.width - INNER_MARGIN * 2;
  const innerH = CATEGORY_BOX.height - INNER_MARGIN * 2;
  const lines = splitCategory(category);
  const fontSize = fitCategoryFont(ctx, lines, innerW, 64, 34);
  ctx.fillStyle = "#111111";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.font = `900 ${fontSize}px "Arial Black", Impact, sans-serif`;
  const centerX = CATEGORY_BOX.x + CATEGORY_BOX.width / 2;
  const centerY = CATEGORY_BOX.y + CATEGORY_BOX.height / 2;
  const lineGap = fontSize * 0.95;
  if (lines[1]) {
    ctx.fillText(lines[0], centerX, centerY - lineGap / 2);
    ctx.fillText(lines[1], centerX, centerY + lineGap / 2);
  } else {
    ctx.fillText(lines[0], centerX, centerY);
  }
}

function drawTime(ctx: CanvasRenderingContext2D, time: string) {
  if (!time || !time.trim()) return;
  const innerW = TIME_BOX.width - 16;
  const innerH = TIME_BOX.height - 16;
  const timeText = time.toUpperCase().includes("H") ? time.toUpperCase() : `${time.toUpperCase()} H`;
  let size = 54;
  ctx.font = `900 ${size}px "Arial Black", Impact, sans-serif`;
  while (size > 28 && (ctx.measureText(timeText).width > innerW || size > innerH)) {
    size--;
    ctx.font = `900 ${size}px "Arial Black", Impact, sans-serif`;
  }
  ctx.fillStyle = "#ffffff";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  const centerX = TIME_BOX.x + TIME_BOX.width / 2;
  const centerY = TIME_BOX.y + TIME_BOX.height / 2;
  ctx.fillText(timeText, centerX, centerY + 2);
}

export function PosterPreview({ data, backgroundImage, posterType }: PosterPreviewProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [isExporting, setIsExporting] = useState(false);
  const [imageLoaded, setImageLoaded] = useState(false);

  useEffect(() => {
    let isMounted = true;
    const canvas = canvasRef.current;
    if (!canvas || !backgroundImage) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const loadImage = (src: string | null | undefined): Promise<HTMLImageElement> => {
      return new Promise((resolve, reject) => {
        if (!src) {
          reject(new Error("Image source is empty"));
          return;
        }
        const img = new Image();
        img.crossOrigin = "anonymous";
        img.src = src;
        img.onload = () => resolve(img);
        img.onerror = () => reject(new Error(`Failed to load image: ${src}`));
      });
    };

    const render = async () => {
      try {
        const bgImg = await loadImage(backgroundImage);
        if (!isMounted) return;

        ctx.clearRect(0, 0, TEMPLATE_WIDTH, TEMPLATE_HEIGHT);
        ctx.drawImage(bgImg, 0, 0, TEMPLATE_WIDTH, TEMPLATE_HEIGHT);

        // TOP BAR
        const topParts = [];
        if (data.day && data.day.trim()) topParts.push(data.day.trim());
        if (data.date && data.date.trim()) topParts.push(data.date.trim());
        if (data.field && data.field.trim()) topParts.push(data.field.trim());
        if (data.matchday && data.matchday.trim()) topParts.push(data.matchday.trim());
        
        if (topParts.length > 0) {
          const topLine = topParts.join("   ").toUpperCase();
          ctx.font = "900 32px 'PT Sans', sans-serif";
          ctx.fillStyle = "#000000";
          ctx.textAlign = "center";
          ctx.textBaseline = "middle";
          ctx.fillText(topLine, ZONES.TOP_BAR.x, ZONES.TOP_BAR.y);
        }

        drawCategory(ctx, data.category);
        drawTime(ctx, data.time);

        // LOGOS Y NOMBRES
        const leftLogoSrc = data.isAway ? data.rivalLogo : data.raveloLogo;
        const rightLogoSrc = data.isAway ? data.raveloLogo : data.rivalLogo;
        const raveloName = "S.D. RAVELO";
        const leftName = data.isAway ? data.rivalName : (data.rivalName ? raveloName : "");
        const rightName = data.isAway ? (data.rivalName ? raveloName : "") : data.rivalName;

        // Cargar logos de forma independiente para evitar bloqueos totales
        if (leftLogoSrc) {
          try {
            const img = await loadImage(leftLogoSrc);
            ctx.drawImage(img, ZONES.LEFT_BADGE.x - ZONES.LEFT_BADGE.size/2, ZONES.LEFT_BADGE.y - ZONES.LEFT_BADGE.size/2, ZONES.LEFT_BADGE.size, ZONES.LEFT_BADGE.size);
          } catch (e) {
            console.warn("Failed to load left logo:", e);
          }
        }
        
        if (rightLogoSrc) {
          try {
            const img = await loadImage(rightLogoSrc);
            ctx.drawImage(img, ZONES.RIGHT_BADGE.x - ZONES.RIGHT_BADGE.size/2, ZONES.RIGHT_BADGE.y - ZONES.RIGHT_BADGE.size/2, ZONES.RIGHT_BADGE.size, ZONES.RIGHT_BADGE.size);
          } catch (e) {
            console.warn("Failed to load right logo:", e);
          }
        }

        ctx.font = "900 28px 'PT Sans', sans-serif";
        ctx.fillStyle = "#000000";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        if (leftName) ctx.fillText(leftName.toUpperCase(), ZONES.LEFT_NAME.x, ZONES.LEFT_NAME.y);
        if (rightName) ctx.fillText(rightName.toUpperCase(), ZONES.RIGHT_NAME.x, ZONES.RIGHT_NAME.y);

        if (isMounted) setImageLoaded(true);
      } catch (e: any) {
        console.error("Render error detail:", e?.message || e);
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
      link.download = `cartel-${posterType}-${Date.now()}.jpg`;
      link.href = dataUrl;
      link.click();
    } catch (e) {
      console.error("Export error:", e);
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
            <p className="text-sm text-muted-foreground">Sube o elige un fondo para la vista previa</p>
          </div>
        )}
      </div>
      <Button onClick={handleExport} disabled={!backgroundImage || !imageLoaded || isExporting} className="w-full h-16 text-xl font-bold bg-accent hover:bg-accent/90">
        {isExporting ? <Loader2 className="mr-2 animate-spin" /> : <Download className="mr-2" />}
        EXPORTAR CARTEL
      </Button>
    </div>
  );
}
