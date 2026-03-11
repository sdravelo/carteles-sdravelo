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
const TEMPLATE_HEIGHT = 1350; // Ajustado a proporción similar a la imagen

const POSITIONS = {
  yellowBar: 245,
  whiteBox: { x: 670, y: 285, w: 340, h: 220 },
  localLogo: { x: 235, y: 400 },
  localName: { x: 235, y: 570 },
  timeBox: { x: 135, y: 645, w: 265, h: 105 },
  vs: { x: 540, y: 645 },
  visitorLogo: { x: 815, y: 605 },
  visitorName: { x: 815, y: 775 },
};

function cleanText(text: string | null | undefined): string {
  if (!text) return "";
  const val = String(text).trim();
  if (val.toUpperCase() === "UNKNOWN" || val.toUpperCase() === "NULL") return "";
  return val;
}

function cleanTeamName(name: string): string {
  let clean = cleanText(name);
  if (!clean) return "";
  clean = clean.replace(/["']/g, "");
  clean = clean.replace(/\s+[ABC]$/i, "");
  return clean.toUpperCase().trim();
}

function cleanCategory(cat: string): string {
  let clean = cleanText(cat).toUpperCase();
  if (!clean) return "";
  if (clean.includes("PRIMERA JUVENIL")) return "JUVENIL\nPRIMERA";
  if (clean.includes("SEGUNDA REGIONAL")) return "REGIONAL\nSEGUNDA";
  clean = clean.replace(/^LIGA\s+/, "");
  clean = clean.replace(/,?\s*GRUPO\s+\d+.*$/, "");
  return clean.trim().replace(/\s+/, "\n");
}

function formatMatchday(val: string): string {
  let clean = cleanText(val).toUpperCase().replace(/\s/g, "");
  if (!clean) return "";
  if (clean.startsWith("JOR.")) clean = clean.replace("JOR.", "J.");
  if (!clean.startsWith("J.")) clean = "J." + clean;
  return clean;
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
        
        // No dibujar nada si no hay rival (indicador de que no hay datos subidos)
        const rivalNameClean = cleanTeamName(data.rivalName);
        if (!rivalNameClean) {
          setImageLoaded(true);
          return;
        }

        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';

        // 1. FRANJA AMARILLA
        const day = cleanText(data.day);
        const date = cleanText(data.date);
        const field = cleanText(data.field);
        const matchday = formatMatchday(data.matchday);

        const yellowParts = [day, date, field, matchday].filter(p => p !== "");
        if (yellowParts.length > 0) {
          const yellowText = yellowParts.join("   ").toUpperCase();
          ctx.font = `bold 38px Arial`;
          ctx.fillStyle = '#000000';
          ctx.fillText(yellowText, TEMPLATE_WIDTH / 2, POSITIONS.yellowBar);
        }

        // 2. RECUADRO BLANCO (CATEGORÍA)
        const category = cleanCategory(data.category);
        if (category) {
          ctx.fillStyle = '#e8e6e1'; // Color hueso/blanco sucio de la imagen
          ctx.fillRect(POSITIONS.whiteBox.x, POSITIONS.whiteBox.y, POSITIONS.whiteBox.w, POSITIONS.whiteBox.h);
          
          ctx.fillStyle = '#000000';
          const lines = category.split('\n');
          const lineHeight = 60;
          lines.forEach((line, idx) => {
            const y = POSITIONS.whiteBox.y + (POSITIONS.whiteBox.h / 2) - ((lines.length - 1) * lineHeight / 2) + (idx * lineHeight);
            ctx.font = `bold 54px Arial`;
            ctx.fillText(line, POSITIONS.whiteBox.x + POSITIONS.whiteBox.w / 2, y);
          });
        }

        // 3. LOGOS Y NOMBRES (Inversión si es Away)
        const localLogo = data.isAway ? data.rivalLogo : data.raveloLogo;
        const awayLogo = data.isAway ? data.raveloLogo : data.rivalLogo;
        const localName = cleanTeamName(data.isAway ? data.rivalName : 'S.D. RAVELO');
        const awayName = cleanTeamName(data.isAway ? 'S.D. RAVELO' : data.rivalName);

        // Logos
        const renderLogo = (src: string | null, x: number, y: number) => {
          if (!src) return;
          const logoImg = new Image();
          logoImg.crossOrigin = "anonymous";
          logoImg.src = src;
          logoImg.onload = () => {
            const size = 300;
            ctx.drawImage(logoImg, x - size/2, y - size/2, size, size);
          };
        };

        renderLogo(localLogo, POSITIONS.localLogo.x, POSITIONS.localLogo.y);
        renderLogo(awayLogo, POSITIONS.visitorLogo.x, POSITIONS.visitorLogo.y);

        // Nombres
        ctx.fillStyle = '#000000';
        if (localName) {
          const size = fitText(ctx, localName, 400, 48, 24);
          ctx.font = `bold ${size}px Arial`;
          ctx.fillText(localName, POSITIONS.localName.x, POSITIONS.localName.y);
        }
        if (awayName) {
          const size = fitText(ctx, awayName, 400, 48, 24);
          ctx.font = `bold ${size}px Arial`;
          ctx.fillText(awayName, POSITIONS.visitorName.x, POSITIONS.visitorName.y);
        }

        // VS
        ctx.font = `bold 80px Arial`;
        ctx.fillStyle = '#0d2a4a';
        ctx.fillText('VS', POSITIONS.vs.x, POSITIONS.vs.y);

        // 4. HORA CON CAJA AZUL
        const time = cleanText(data.time);
        if (time) {
          ctx.fillStyle = '#0d2a4a';
          ctx.fillRect(POSITIONS.timeBox.x, POSITIONS.timeBox.y, POSITIONS.timeBox.w, POSITIONS.timeBox.h);
          
          ctx.font = `bold 42px Arial`;
          ctx.fillStyle = '#ffffff';
          const timeText = time.includes("H") ? time.toUpperCase() : `${time} H`;
          ctx.fillText(timeText, POSITIONS.timeBox.x + POSITIONS.timeBox.w / 2, POSITIONS.timeBox.y + POSITIONS.timeBox.h / 2);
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
