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

// POSICIONES ESTRICTAS SEGÚN PLANTILLA
const POSITIONS = {
  yellowBar: { x: 540, y: 345 },
  leftLogo: { x: 260, y: 470, size: 150 },
  leftName: { x: 260, y: 640 },
  blueBoxHour: { x: 260, y: 735 },
  rightLogo: { x: 810, y: 520, size: 150 },
  rightName: { x: 810, y: 700 },
  categoryLine1: { x: 810, y: 430 },
  categoryLine2: { x: 810, y: 500 },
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
  // Eliminar comillas y sufijos A, B, C aislados al final
  clean = clean.replace(/["']/g, "");
  clean = clean.replace(/\s+[ABC]$/i, "");
  clean = clean.replace(/\s+"[ABC]"$/i, "");
  return clean.toUpperCase().trim();
}

function splitCategory(category: string): string[] {
  const cleaned = cleanText(category).toUpperCase();
  if (!cleaned) return [];
  
  // Transformaciones específicas
  let transformed = cleaned;
  if (cleaned.includes("LIGA PRIMERA JUVENIL")) transformed = "JUVENIL PRIMERA";
  if (cleaned.includes("SEGUNDA REGIONAL")) transformed = "REGIONAL SEGUNDA";
  transformed = transformed.replace(/, GRUPO \d+/g, "");

  if (transformed === "JUVENIL PRIMERA") return ["JUVENIL", "PRIMERA"];
  if (transformed === "REGIONAL SEGUNDA") return ["REGIONAL", "SEGUNDA"];
  
  const words = transformed.split(" ");
  if (words.length > 1) {
    return [words[0], words.slice(1).join(" ")];
  }
  return [transformed];
}

export function SeniorPreview({ data, backgroundImage }: SeniorPreviewProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [isExporting, setIsExporting] = useState(false);
  const [imageLoaded, setImageLoaded] = useState(false);

  const loadImage = (src: string): Promise<HTMLImageElement> => {
    return new Promise((resolve, reject) => {
      const img = new Image();
      img.crossOrigin = "anonymous";
      img.src = src;
      img.onload = () => resolve(img);
      img.onerror = reject;
    });
  };

  const drawCanvas = useCallback(async () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.clearRect(0, 0, TEMPLATE_WIDTH, TEMPLATE_HEIGHT);

    if (!backgroundImage) {
      setImageLoaded(false);
      return;
    }

    try {
      const bgImg = await loadImage(backgroundImage);
      ctx.drawImage(bgImg, 0, 0, TEMPLATE_WIDTH, TEMPLATE_HEIGHT);

      // No pintar nada si no hay rival (cartel vacío)
      if (!cleanText(data.rivalName)) {
        setImageLoaded(true);
        return;
      }

      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';

      // 1. FRANJA AMARILLA (DIA FECHA CAMPO JORNADA)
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
        ctx.fillText(topLine.toUpperCase(), POSITIONS.yellowBar.x, POSITIONS.yellowBar.y);
      }

      // 2. CATEGORÍA (Dos líneas en recuadro blanco)
      const catLines = splitCategory(data.category);
      if (catLines.length > 0) {
        ctx.fillStyle = '#000000';
        ctx.font = `bold 30px Arial`;
        if (catLines.length === 1) {
          ctx.fillText(catLines[0], POSITIONS.categoryLine1.x, (POSITIONS.categoryLine1.y + POSITIONS.categoryLine2.y) / 2);
        } else {
          ctx.fillText(catLines[0], POSITIONS.categoryLine1.x, POSITIONS.categoryLine1.y);
          ctx.fillText(catLines[1], POSITIONS.categoryLine2.x, POSITIONS.categoryLine2.y);
        }
      }

      // 3. HORA (En caja azul)
      const time = cleanText(data.time);
      if (time) {
        ctx.font = `bold 28px Arial`;
        ctx.fillStyle = '#ffffff';
        const timeText = time.toUpperCase().includes("H") ? time.toUpperCase() : `${time.toUpperCase()} H`;
        ctx.fillText(timeText, POSITIONS.blueBoxHour.x, POSITIONS.blueBoxHour.y);
      }

      // 4. LOGOS Y NOMBRES
      const localLogoSrc = data.isAway ? data.rivalLogo : data.raveloLogo;
      const awayLogoSrc = data.isAway ? data.raveloLogo : data.rivalLogo;
      const localName = cleanTeamName(data.isAway ? data.rivalName : 'S.D. RAVELO');
      const awayName = cleanTeamName(data.isAway ? 'S.D. RAVELO' : data.rivalName);

      // Render de Logos (Asíncrono pero secuencial para el canvas)
      if (localLogoSrc) {
        try {
          const logo = await loadImage(localLogoSrc);
          ctx.drawImage(logo, POSITIONS.leftLogo.x - POSITIONS.leftLogo.size/2, POSITIONS.leftLogo.y - POSITIONS.leftLogo.size/2, POSITIONS.leftLogo.size, POSITIONS.leftLogo.size);
        } catch (e) { console.error("Error cargando logo local", e); }
      }

      if (awayLogoSrc) {
        try {
          const logo = await loadImage(awayLogoSrc);
          ctx.drawImage(logo, POSITIONS.rightLogo.x - POSITIONS.rightLogo.size/2, POSITIONS.rightLogo.y - POSITIONS.rightLogo.size/2, POSITIONS.rightLogo.size, POSITIONS.rightLogo.size);
        } catch (e) { console.error("Error cargando logo visitante", e); }
      }

      // Render de Nombres
      ctx.fillStyle = '#000000';
      ctx.font = `bold 24px Arial`;
      if (localName) ctx.fillText(localName, POSITIONS.leftName.x, POSITIONS.leftName.y);
      if (awayName) ctx.fillText(awayName, POSITIONS.rightName.x, POSITIONS.rightName.y);

      setImageLoaded(true);
    } catch (err) {
      console.error("Error dibujando canvas:", err);
      setImageLoaded(false);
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
