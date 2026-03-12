'use client';

import { useRef, useEffect, useState } from 'react';
import { SeniorFormData } from './senior-editor';
import { Button } from '@/components/ui/button';
import { Download, Loader2, ImageIcon } from 'lucide-react';

interface SeniorPreviewProps {
  data: SeniorFormData;
  backgroundImage: string | null;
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

// SISTEMA DE ZONAS (Coordenadas para una plantilla 1080x1350)
const ZONES = {
  TOP_BAR: { x: 540, y: 345, maxWidth: 980 },
  LEFT_BADGE: { x: 260, y: 470, size: 150 },
  LEFT_NAME: { x: 260, y: 640 },
  RIGHT_BADGE: { x: 810, y: 520, size: 150 },
  RIGHT_NAME: { x: 810, y: 700 },
};

function cleanText(text: string | null | undefined): string {
  if (!text) return "";
  const val = String(text).trim();
  const forbidden = ["UNKNOWN", "NULL", "UNDEFINED", "NaN"];
  if (forbidden.includes(val.toUpperCase())) return "";
  return val;
}

function cleanTeamName(name: string): string {
  let clean = cleanText(name);
  if (!clean) return "";
  clean = clean.replace(/["']/g, "");
  clean = clean.replace(/\s+[ABC]$/i, "");
  clean = clean.replace(/\s+"[ABC]"$/i, "");
  return clean.toUpperCase().trim();
}

function splitCategory(category: string) {
  const cleaned = (category || "").trim().toUpperCase();
  if (cleaned === "JUVENIL PRIMERA") return ["JUVENIL", "PRIMERA"];
  if (cleaned === "REGIONAL SEGUNDA") return ["REGIONAL", "SEGUNDA"];
  const parts = cleaned.split(/\s+/).filter(Boolean);
  if (parts.length >= 2) {
    return [parts[0], parts.slice(1).join(" ")];
  }
  return [cleaned, ""];
}

function fitFontToBox(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
  maxHeight: number,
  startSize = 64,
  minSize = 24
) {
  let size = startSize;
  ctx.font = `900 ${size}px "Arial Black", Impact, sans-serif`;
  while (size > minSize && (ctx.measureText(text).width > maxWidth || size > maxHeight)) {
    size--;
    ctx.font = `900 ${size}px "Arial Black", Impact, sans-serif`;
  }
  return size;
}

function drawCategory(
  ctx: CanvasRenderingContext2D,
  category: string
) {
  if (!category || !category.trim()) return;

  const INNER_MARGIN = 10;
  const innerX = CATEGORY_BOX.x + INNER_MARGIN;
  const innerY = CATEGORY_BOX.y + INNER_MARGIN;
  const innerW = CATEGORY_BOX.width - INNER_MARGIN * 2;
  const innerH = CATEGORY_BOX.height - INNER_MARGIN * 2;

  const lines = splitCategory(category);
  
  // Para categorías de 2 líneas, usamos una lógica de ajuste para el bloque
  let size = 64;
  ctx.font = `900 ${size}px "Arial Black", Impact, sans-serif`;
  const widest = Math.max(...lines.map(line => ctx.measureText(line).width));
  while (size > 34 && (widest > innerW || (size * 2) > innerH)) {
    size--;
    ctx.font = `900 ${size}px "Arial Black", Impact, sans-serif`;
  }
  const fontSize = size;

  ctx.fillStyle = "#111111";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.font = `900 ${fontSize}px "Arial Black", Impact, sans-serif`;

  const centerX = innerX + innerW / 2;
  const centerY = innerY + innerH / 2;

  const lineGap = Math.max(44, fontSize * 0.95);

  if (lines[1]) {
    ctx.fillText(lines[0], centerX, centerY - lineGap / 2);
    ctx.fillText(lines[1], centerX, centerY + lineGap / 2);
  } else {
    ctx.fillText(lines[0], centerX, centerY);
  }
}

function drawTime(
  ctx: CanvasRenderingContext2D,
  time: string
) {
  if (!time || !time.trim()) return;

  const INNER_MARGIN = 8;
  const innerX = TIME_BOX.x + INNER_MARGIN;
  const innerY = TIME_BOX.y + INNER_MARGIN;
  const innerW = TIME_BOX.width - INNER_MARGIN * 2;
  const innerH = TIME_BOX.height - INNER_MARGIN * 2;

  const timeText = time.toUpperCase().includes("H") ? time.toUpperCase() : `${time.toUpperCase()} H`;
  
  const fontSize = fitFontToBox(ctx, timeText, innerW, innerH, 54, 28);

  ctx.fillStyle = "#ffffff";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.font = `900 ${fontSize}px "Arial Black", Impact, sans-serif`;

  const centerX = innerX + innerW / 2;
  const centerY = innerY + innerH / 2;

  ctx.fillText(timeText, centerX, centerY + 2); // Un pequeño ajuste de +2 para centrado visual
}

function fitText(ctx: CanvasRenderingContext2D, text: string, maxWidth: number, startSize: number, minSize = 18, fontFamily = "Arial Black, Impact, sans-serif") {
  let size = startSize;
  ctx.font = `bold ${size}px ${fontFamily}`;
  while (size > minSize && ctx.measureText(String(text)).width > maxWidth) {
    size--;
    ctx.font = `bold ${size}px ${fontFamily}`;
  }
  return size;
}

export function SeniorPreview({ data, backgroundImage }: SeniorPreviewProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [isExporting, setIsExporting] = useState(false);
  const [imageLoaded, setImageLoaded] = useState(false);

  useEffect(() => {
    let isMounted = true;
    const canvas = canvasRef.current;
    if (!canvas || !backgroundImage) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const drawCenteredText = (text: string, x: number, y: number, font: string, color: string) => {
      if (!text) return;
      ctx.font = font;
      ctx.fillStyle = color;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(text.toUpperCase(), x, y);
    };

    const drawCenteredImage = (img: HTMLImageElement, x: number, y: number, w: number, h: number) => {
      ctx.drawImage(img, x - w / 2, y - h / 2, w, h);
    };

    const loadImage = (src: string): Promise<HTMLImageElement> => {
      return new Promise((resolve, reject) => {
        const img = new Image();
        img.crossOrigin = "anonymous";
        img.src = src;
        img.onload = () => resolve(img);
        img.onerror = (err) => {
          console.error("Error cargando imagen:", src, err);
          reject(err);
        };
      });
    };

    const render = async () => {
      try {
        const bgImg = await loadImage(backgroundImage);
        if (!isMounted) return;

        ctx.clearRect(0, 0, TEMPLATE_WIDTH, TEMPLATE_HEIGHT);
        ctx.drawImage(bgImg, 0, 0, TEMPLATE_WIDTH, TEMPLATE_HEIGHT);

        // 1. FRANJA AMARILLA (TOP BAR)
        const topParts = [];
        const day = cleanText(data.day);
        const date = cleanText(data.date);
        const field = cleanText(data.field);
        const matchday = cleanText(data.matchday);

        if (day && date) topParts.push(`${day} ${date}`);
        else if (day) topParts.push(day);
        else if (date) topParts.push(date);
        if (field) topParts.push(field);
        if (matchday) topParts.push(matchday);

        if (topParts.length > 0) {
          const topLine = topParts.join("   ");
          const topFontSize = fitText(ctx, topLine.toUpperCase(), ZONES.TOP_BAR.maxWidth, 42, 18, "'PT Sans', sans-serif");
          drawCenteredText(topLine, ZONES.TOP_BAR.x, ZONES.TOP_BAR.y, `900 ${topFontSize}px 'PT Sans', sans-serif`, "#000000");
        }

        // 2. CATEGORÍA (RECUADRO BLANCO)
        drawCategory(ctx, data.category);

        // 3. HORA (RECUADRO AZUL)
        drawTime(ctx, data.time);

        // 4. LOGOS Y NOMBRES
        const leftLogoSrc = data.isAway ? data.rivalLogo : data.raveloLogo;
        const rightLogoSrc = data.isAway ? data.raveloLogo : data.rivalLogo;
        
        const raveloBaseName = "S.D. RAVELO";
        const rivalName = cleanTeamName(data.rivalName);

        const leftName = data.isAway ? rivalName : (rivalName ? raveloBaseName : "");
        const rightName = data.isAway ? (rivalName ? raveloBaseName : "") : rivalName;

        if (leftLogoSrc) {
          try {
            const img = await loadImage(leftLogoSrc);
            drawCenteredImage(img, ZONES.LEFT_BADGE.x, ZONES.LEFT_BADGE.y, ZONES.LEFT_BADGE.size, ZONES.LEFT_BADGE.size);
          } catch (e) {}
        }
        if (rightLogoSrc) {
          try {
            const img = await loadImage(rightLogoSrc);
            drawCenteredImage(img, ZONES.RIGHT_BADGE.x, ZONES.RIGHT_BADGE.y, ZONES.RIGHT_BADGE.size, ZONES.RIGHT_BADGE.size);
          } catch (e) {}
        }

        if (leftName) drawCenteredText(leftName, ZONES.LEFT_NAME.x, ZONES.LEFT_NAME.y, "900 28px 'PT Sans', sans-serif", "#000000");
        if (rightName) drawCenteredText(rightName, ZONES.RIGHT_NAME.x, ZONES.RIGHT_NAME.y, "900 28px 'PT Sans', sans-serif", "#000000");

        if (isMounted) setImageLoaded(true);
      } catch (err) {
        console.error("Error renderizando cartel:", err);
        if (isMounted) setImageLoaded(false);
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
          <canvas 
            ref={canvasRef} 
            width={TEMPLATE_WIDTH} 
            height={TEMPLATE_HEIGHT} 
            className="w-full h-full object-contain" 
          />
        ) : (
          <div className="flex flex-col items-center justify-center h-full p-8 text-center space-y-4">
            <ImageIcon className="w-16 h-16 text-muted-foreground/20" />
            <p className="text-sm text-muted-foreground font-medium">Sube la plantilla de fondo para ver la previa</p>
          </div>
        )}
      </div>

      <Button 
        onClick={handleExport} 
        disabled={!backgroundImage || !imageLoaded || isExporting} 
        className="w-full h-16 text-xl font-bold bg-accent hover:bg-accent/90 shadow-lg"
      >
        {isExporting ? <Loader2 className="mr-2 animate-spin" /> : <Download className="mr-2" />}
        {isExporting ? 'EXPORTANDO...' : 'EXPORTAR CARTEL'}
      </Button>
    </div>
  );
}