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

// POSICIONES FIJAS SEGÚN PLANTILLA
const TEXT_POSITIONS = {
  yellowBar: { x: 540, y: 346 },
  category: { x: 797, y: 506 }, // Centro del recuadro, usado para lógica de 2 líneas
  categoryLine1: { x: 797, y: 470 },
  categoryLine2: { x: 797, y: 540 },
  hour: { x: 218, y: 735 },
  leftTeam: { x: 168, y: 637 },
  rightTeam: { x: 824, y: 734 },
  leftLogo: { x: 168, y: 460 },
  rightLogo: { x: 824, y: 560 }, // Ajustado para estar sobre el nombre derecho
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
  // Eliminar comillas y sufijos A, B, C si están aislados al final
  clean = clean.replace(/["']/g, "");
  clean = clean.replace(/\s+[ABC]$/i, "");
  return clean.toUpperCase().trim();
}

function splitCategory(category: string): string[] {
  const cleaned = cleanText(category).toUpperCase();
  if (!cleaned) return [];
  
  if (cleaned === "JUVENIL PRIMERA") return ["JUVENIL", "PRIMERA"];
  if (cleaned === "REGIONAL SEGUNDA") return ["REGIONAL", "SEGUNDA"];
  
  const words = cleaned.split(" ");
  if (words.length > 2) {
    return [words[0], words.slice(1).join(" ")];
  }
  return words;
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
        
        // No pintar nada si no hay rival (cartel vacío)
        if (!cleanText(data.rivalName)) {
          setImageLoaded(true);
          return;
        }

        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';

        // 1. FRANJA AMARILLA (Solo si hay día, fecha y campo)
        const day = cleanText(data.day);
        const date = cleanText(data.date);
        const field = cleanText(data.field);
        const matchday = cleanText(data.matchday);

        if (day && date && field) {
          const topParts = [`${day} ${date}`, field];
          if (matchday) topParts.push(matchday);
          
          const topLine = topParts.join("   ");
          ctx.font = `bold 24px Arial`;
          ctx.fillStyle = '#000000';
          ctx.fillText(topLine, TEXT_POSITIONS.yellowBar.x, TEXT_POSITIONS.yellowBar.y);
        }

        // 2. CATEGORÍA (Dos líneas en recuadro blanco)
        const catLines = splitCategory(data.category);
        if (catLines.length > 0) {
          ctx.fillStyle = '#000000';
          ctx.font = `bold 30px Arial`;
          if (catLines.length === 1) {
            ctx.fillText(catLines[0], TEXT_POSITIONS.category.x, TEXT_POSITIONS.category.y);
          } else {
            ctx.fillText(catLines[0], TEXT_POSITIONS.categoryLine1.x, TEXT_POSITIONS.categoryLine1.y);
            ctx.fillText(catLines[1], TEXT_POSITIONS.categoryLine2.x, TEXT_POSITIONS.categoryLine2.y);
          }
        }

        // 3. HORA (En caja azul)
        const time = cleanText(data.time);
        if (time) {
          ctx.font = `bold 28px Arial`;
          ctx.fillStyle = '#ffffff';
          const timeText = time.toUpperCase().includes("H") ? time.toUpperCase() : `${time.toUpperCase()} H`;
          ctx.fillText(timeText, TEXT_POSITIONS.hour.x, TEXT_POSITIONS.hour.y);
        }

        // 4. LOGOS Y NOMBRES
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
            const size = 260;
            ctx.drawImage(logoImg, x - size/2, y - size/2, size, size);
          };
        };

        renderLogo(localLogo, TEXT_POSITIONS.leftLogo.x, TEXT_POSITIONS.leftLogo.y);
        renderLogo(awayLogo, TEXT_POSITIONS.rightLogo.x, TEXT_POSITIONS.rightLogo.y);

        // Renderizado de Nombres (Texto negro sobre fondo)
        ctx.fillStyle = '#000000';
        ctx.font = `bold 24px Arial`;
        if (localName) {
          ctx.fillText(localName, TEXT_POSITIONS.leftTeam.x, TEXT_POSITIONS.leftTeam.y);
        }
        if (awayName) {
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
