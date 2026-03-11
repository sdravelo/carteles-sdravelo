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
const TEMPLATE_HEIGHT = 1080;

const POSITIONS = {
  yellowBar: 185,
  whiteBox: 285,
  teamsY: 650,
  vsY: 650,
  timeY: 820,
  logosY: 500,
};

// Funciones de limpieza y transformación
function cleanText(text: string | null | undefined): string {
  if (!text) return "";
  const val = String(text).trim();
  if (val.toUpperCase() === "UNKNOWN" || val.toUpperCase() === "NULL") return "";
  return val;
}

function cleanTeamName(name: string): string {
  let clean = cleanText(name);
  if (!clean) return "";
  // Quitar comillas y letras de grupo al final (A, B, C)
  clean = clean.replace(/["']/g, "");
  clean = clean.replace(/\s+[ABC]$/i, "");
  return clean.toUpperCase().trim();
}

function cleanCategory(cat: string): string {
  let clean = cleanText(cat).toUpperCase();
  if (!clean) return "";
  
  // Reglas específicas de unificación
  if (clean.includes("PRIMERA JUVENIL")) return "JUVENIL PRIMERA";
  if (clean.includes("SEGUNDA REGIONAL")) return "REGIONAL SEGUNDA";
  
  // Limpieza genérica si no encaja en las anteriores
  clean = clean.replace(/^LIGA\s+/, "");
  clean = clean.replace(/,?\s*GRUPO\s+\d+.*$/, "");
  
  return clean.trim();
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
        
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';

        // 1. FRANJA AMARILLA (Limpia y formateada)
        const day = cleanText(data.day);
        const date = cleanText(data.date);
        const field = cleanText(data.field);
        const matchday = formatMatchday(data.matchday);

        const yellowParts = [day, date, field, matchday].filter(p => p !== "");

        if (yellowParts.length > 0) {
          const yellowText = yellowParts.join("   ").toUpperCase();
          ctx.font = `bold 32px Arial`;
          ctx.fillStyle = '#000000';
          ctx.fillText(yellowText, TEMPLATE_WIDTH / 2, POSITIONS.yellowBar);
        }

        // 2. RECUADRO BLANCO (Categoría Unificada)
        const category = cleanCategory(data.category);
        if (category) {
          ctx.font = `bold 36px Arial`;
          ctx.fillStyle = '#0d2a4a';
          ctx.fillText(category, TEMPLATE_WIDTH / 2, POSITIONS.whiteBox);
        }

        // 3. LOGOS Y NOMBRES (Inversión Automática)
        const localLogo = data.isAway ? data.rivalLogo : data.raveloLogo;
        const awayLogo = data.isAway ? data.raveloLogo : data.rivalLogo;
        const localNameRaw = data.isAway ? data.rivalName : 'S.D. RAVELO';
        const awayNameRaw = data.isAway ? 'S.D. RAVELO' : data.rivalName;

        const localName = cleanTeamName(localNameRaw);
        const awayName = cleanTeamName(awayNameRaw);

        // Solo dibujamos si hay contenido real
        const hasContent = localName || awayName || category || date;

        if (hasContent) {
          // Logos
          const drawLogo = (src: string | null, x: number) => {
            if (!src) return;
            const logoImg = new Image();
            logoImg.crossOrigin = "anonymous";
            logoImg.src = src;
            logoImg.onload = () => {
              const size = 280;
              ctx.drawImage(logoImg, x - size/2, POSITIONS.logosY - size/2, size, size);
            };
          };

          if (localLogo) drawLogo(localLogo, 280);
          if (awayLogo) drawLogo(awayLogo, 800);

          // Nombres
          ctx.fillStyle = '#ffffff';
          if (localName) {
            const size = fitText(ctx, localName, 400, 48, 24);
            ctx.font = `bold ${size}px Arial`;
            ctx.fillText(localName, 280, POSITIONS.teamsY);
          }
          if (awayName) {
            const size = fitText(ctx, awayName, 400, 48, 24);
            ctx.font = `bold ${size}px Arial`;
            ctx.fillText(awayName, 800, POSITIONS.teamsY);
          }

          // VS
          ctx.font = `bold 80px Arial`;
          ctx.fillText('VS', TEMPLATE_WIDTH / 2, POSITIONS.vsY);
        }

        // 4. HORA
        const time = cleanText(data.time);
        if (time) {
          ctx.font = `bold 64px Arial`;
          ctx.fillStyle = '#ffffff';
          ctx.fillText(time.includes("H") ? time.toUpperCase() : `${time} H`, TEMPLATE_WIDTH / 2, POSITIONS.timeY);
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
      <div className="relative border-4 border-muted shadow-2xl bg-neutral-900 overflow-hidden rounded-xl w-full max-w-[400px] aspect-square">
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
