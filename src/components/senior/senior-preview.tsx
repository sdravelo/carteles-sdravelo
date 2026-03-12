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

// SISTEMA DE ZONAS (Coordenadas para una plantilla 1080x1350)
const ZONES = {
  TOP_BAR: { x: 540, y: 345, maxWidth: 980 },
  LEFT_BADGE: { x: 260, y: 470, size: 150 },
  LEFT_NAME: { x: 260, y: 640 },
  TIME_BOX: { x: 260, y: 735 },
  RIGHT_BADGE: { x: 810, y: 520, size: 150 },
  RIGHT_NAME: { x: 810, y: 700 },
};

// RECUADRO BLANCO DE CATEGORÍA
const CATEGORY_BOX = {
  x: 690,
  y: 395,
  width: 240,
  height: 150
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

function splitCategory(category: string): string[] {
  const cleaned = cleanText(category).toUpperCase();
  if (!cleaned) return [];
  
  // Casos especiales comunes
  if (cleaned.includes("JUVENIL PRIMERA")) return ["JUVENIL", "PRIMERA"];
  if (cleaned.includes("REGIONAL SEGUNDA")) return ["REGIONAL", "SEGUNDA"];
  
  const words = cleaned.split(" ");
  if (words.length > 1) {
    return [words[0], words.slice(1).join(" ")];
  }
  return [cleaned];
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

        // 1. FRANJA AMARILLA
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

        // 2. CATEGORÍA (RECUADRO BLANCO) - CENTRADO RELATIVO MAXIMIZADO
        const catLines = splitCategory(data.category);
        if (catLines.length > 0) {
          const centerX = CATEGORY_BOX.x + CATEGORY_BOX.width / 2;
          const categoryFontFamily = "Arial Black, Impact, sans-serif";
          const categoryColor = "#1a1a1a";
          const baseSize = 85; // Aumentado para ocupar más espacio
          const sideMargin = 12; // Margen pequeño a los lados

          if (catLines.length === 1) {
            const fontSize = fitText(ctx, catLines[0], CATEGORY_BOX.width - sideMargin, baseSize, 20, categoryFontFamily);
            // Centrado vertical absoluto en el medio del recuadro
            drawCenteredText(catLines[0], centerX, 475, `bold ${fontSize}px ${categoryFontFamily}`, categoryColor);
          } else {
            // Ajuste individual para cada línea para que ocupen lo máximo posible
            const fontSize1 = fitText(ctx, catLines[0], CATEGORY_BOX.width - sideMargin, baseSize, 20, categoryFontFamily);
            const fontSize2 = fitText(ctx, catLines[1], CATEGORY_BOX.width - sideMargin, baseSize, 20, categoryFontFamily);
            
            // Posicionamiento de las dos líneas para que ocupen la altura del recuadro
            drawCenteredText(catLines[0], centerX, 440, `bold ${fontSize1}px ${categoryFontFamily}`, categoryColor);
            drawCenteredText(catLines[1], centerX, 510, `bold ${fontSize2}px ${categoryFontFamily}`, categoryColor);
          }
        }

        // 3. HORA
        const time = cleanText(data.time);
        if (time) {
          const timeText = time.toUpperCase().includes("H") ? time.toUpperCase() : `${time.toUpperCase()} H`;
          drawCenteredText(timeText, ZONES.TIME_BOX.x, ZONES.TIME_BOX.y, "900 34px 'PT Sans', sans-serif", "#ffffff");
        }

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
