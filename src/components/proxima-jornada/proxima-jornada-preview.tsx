
'use client';

import { useRef, useEffect, useState } from 'react';
import { ProximaJornadaFormData } from './proxima-jornada-editor';
import { Button } from '@/components/ui/button';
import { Download, Loader2, ImageIcon } from 'lucide-react';

interface ProximaJornadaPreviewProps {
  data: ProximaJornadaFormData;
  backgroundImage: string | null;
}

const TEMPLATE_WIDTH = 1080;
const TEMPLATE_HEIGHT = 1350;

const CATEGORY_BOX = { x: 690, y: 395, width: 240, height: 170 };
const TIME_BOX = { x: 135, y: 700, width: 250, height: 75 };

const ZONES = {
  TOP_BAR: { x: 540, y: 345, maxWidth: 980 },
  LEFT_BADGE: { x: 260, y: 470, size: 160 },
  LEFT_NAME: { x: 260, y: 640 },
  RIGHT_BADGE: { x: 810, y: 520, size: 160 },
  RIGHT_NAME: { x: 810, y: 700 },
};

function splitCategory(category: string) {
  const cleaned = (category || "").trim().toUpperCase();
  const parts = cleaned.split(/\s+/).filter(Boolean);
  if (parts.length >= 2) return [parts[0], parts.slice(1).join(" ")];
  return [cleaned, ""];
}

export function ProximaJornadaPreview({ data, backgroundImage }: ProximaJornadaPreviewProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [isExporting, setIsExporting] = useState(false);
  const [imageLoaded, setImageLoaded] = useState(false);

  useEffect(() => {
    let isMounted = true;
    const canvas = canvasRef.current;
    if (!canvas || !backgroundImage) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const loadImage = (src: string | null): Promise<HTMLImageElement> => {
      return new Promise((resolve, reject) => {
        if (!src) return reject();
        const img = new Image();
        img.crossOrigin = "anonymous";
        img.src = src;
        img.onload = () => resolve(img);
        img.onerror = () => reject();
      });
    };

    const render = async () => {
      try {
        const bgImg = await loadImage(backgroundImage);
        if (!isMounted) return;

        ctx.clearRect(0, 0, TEMPLATE_WIDTH, TEMPLATE_HEIGHT);
        ctx.drawImage(bgImg, 0, 0, TEMPLATE_WIDTH, TEMPLATE_HEIGHT);

        // TOP BAR
        const parts = [data.day, data.date, data.field, data.matchday].filter(p => !!p && p.trim() !== "");
        if (parts.length > 0) {
          const text = parts.join("   ").toUpperCase();
          ctx.font = "900 32px 'Arial Black', Impact, sans-serif";
          ctx.fillStyle = "#000000";
          ctx.textAlign = "center";
          ctx.textBaseline = "middle";
          ctx.fillText(text, ZONES.TOP_BAR.x, ZONES.TOP_BAR.y);
        }

        // CATEGORY
        if (data.category) {
          const lines = splitCategory(data.category);
          ctx.fillStyle = "#111111";
          ctx.textAlign = "center";
          ctx.textBaseline = "middle";
          ctx.font = `900 48px "Arial Black", Impact, sans-serif`;
          const centerX = CATEGORY_BOX.x + CATEGORY_BOX.width / 2;
          const centerY = CATEGORY_BOX.y + CATEGORY_BOX.height / 2;
          if (lines[1]) {
            ctx.fillText(lines[0], centerX, centerY - 30);
            ctx.fillText(lines[1], centerX, centerY + 30);
          } else {
            ctx.fillText(lines[0], centerX, centerY);
          }
        }

        // TIME
        if (data.time) {
          const timeText = data.time.toUpperCase().includes("H") ? data.time.toUpperCase() : `${data.time.toUpperCase()} H`;
          ctx.fillStyle = "#ffffff";
          ctx.textAlign = "center";
          ctx.textBaseline = "middle";
          ctx.font = `900 42px "Arial Black", Impact, sans-serif`;
          ctx.fillText(timeText, TIME_BOX.x + TIME_BOX.width / 2, TIME_BOX.y + TIME_BOX.height / 2 + 2);
        }

        // LOGOS Y NOMBRES
        const leftLogo = data.isAway ? data.rivalLogo : data.raveloLogo;
        const rightLogo = data.isAway ? data.raveloLogo : data.rivalLogo;
        const leftName = data.isAway ? data.rivalName : (data.rivalName ? "S.D. RAVELO" : "");
        const rightName = data.isAway ? (data.rivalName ? "S.D. RAVELO" : "") : data.rivalName;

        if (leftLogo) {
          try {
            const img = await loadImage(leftLogo);
            ctx.drawImage(img, ZONES.LEFT_BADGE.x - ZONES.LEFT_BADGE.size/2, ZONES.LEFT_BADGE.y - ZONES.LEFT_BADGE.size/2, ZONES.LEFT_BADGE.size, ZONES.LEFT_BADGE.size);
          } catch (e) {}
        }
        if (rightLogo) {
          try {
            const img = await loadImage(rightLogo);
            ctx.drawImage(img, ZONES.RIGHT_BADGE.x - ZONES.RIGHT_BADGE.size/2, ZONES.RIGHT_BADGE.y - ZONES.RIGHT_BADGE.size/2, ZONES.RIGHT_BADGE.size, ZONES.RIGHT_BADGE.size);
          } catch (e) {}
        }

        ctx.font = "900 26px 'Arial Black', Impact, sans-serif";
        ctx.fillStyle = "#000000";
        ctx.textAlign = "center";
        if (leftName) ctx.fillText(leftName.toUpperCase(), ZONES.LEFT_NAME.x, ZONES.LEFT_NAME.y);
        if (rightName) ctx.fillText(rightName.toUpperCase(), ZONES.RIGHT_NAME.x, ZONES.RIGHT_NAME.y);

        if (isMounted) setImageLoaded(true);
      } catch (e) {}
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
    } finally {
      setIsExporting(false);
    }
  };

  return (
    <div className="flex flex-col items-center gap-6 w-full">
      <div className="relative border-8 border-muted shadow-2xl bg-neutral-900 overflow-hidden rounded-xl w-full max-w-[400px] aspect-[1080/1350]">
        {backgroundImage ? (
          <canvas ref={canvasRef} width={TEMPLATE_WIDTH} height={TEMPLATE_HEIGHT} className="w-full h-full object-contain" />
        ) : (
          <div className="flex flex-col items-center justify-center h-full p-12 text-center space-y-4">
            <ImageIcon className="w-20 h-20 text-muted-foreground/10" />
            <p className="text-sm text-muted-foreground uppercase font-black italic tracking-tighter">Sube un fondo o elige uno de la galería</p>
          </div>
        )}
      </div>
      <Button onClick={handleExport} disabled={!backgroundImage || !imageLoaded || isExporting} className="w-full h-16 text-xl font-black bg-accent hover:bg-accent/90 shadow-xl uppercase italic tracking-tighter">
        {isExporting ? <Loader2 className="mr-2 animate-spin" /> : <Download className="mr-2" />}
        EXPORTAR CARTEL
      </Button>
    </div>
  );
}
