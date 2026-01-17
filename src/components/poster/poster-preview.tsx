'use client';

import Image from 'next/image';
import { PosterFormData } from './poster-editor';
import { PlaceHolderImages } from '@/lib/placeholder-images';
import { Card } from '../ui/card';
import { Calendar, Clock, MapPin } from 'lucide-react';

interface PosterPreviewProps {
  data: PosterFormData;
  backgroundImage: string | null;
  sponsors: string[];
}

export function PosterPreview({ data, backgroundImage, sponsors }: PosterPreviewProps) {
  const teamAPlaceholder = PlaceHolderImages.find(p => p.id === 'team-crest-placeholder');
  const teamBPlaceholder = PlaceHolderImages.find(p => p.id === 'team-crest-placeholder');
  const backgroundPlaceholder = PlaceHolderImages.find(p => p.id === 'background-placeholder');

  const teamALogo = data.teamALogo || teamAPlaceholder?.imageUrl;
  const teamBLogo = data.teamBLogo || teamBPlaceholder?.imageUrl;
  const bgImage = backgroundImage || backgroundPlaceholder?.imageUrl;

  const formatDate = (dateString?: string) => {
    if (!dateString) return 'Por confirmar';
    const date = new Date(dateString);
    // add timezone offset to prevent off-by-one day errors
    date.setMinutes(date.getMinutes() + date.getTimezoneOffset());
    return new Intl.DateTimeFormat('es-ES', {
      weekday: 'long',
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    }).format(date);
  };
  
  return (
    <Card className="aspect-[9/16] w-full max-w-[450px] mx-auto overflow-hidden relative shadow-2xl">
      {/* Background Image and Overlay */}
      <Image
        src={bgImage || ''}
        alt="Fondo del póster"
        fill
        className="object-cover z-0"
        data-ai-hint="stadium football"
        unoptimized
      />
      <div className="absolute inset-0 bg-black/60 z-10"></div>
      
      {/* Content */}
      <div className="relative z-20 flex flex-col h-full p-6 md:p-8 text-white">
        {/* Header */}
        <header className="text-center">
            <h2 className="text-2xl md:text-3xl font-bold tracking-tight uppercase font-headline">
                {data.jornada || 'Jornada'}
            </h2>
        </header>

        {/* Main Content: Teams */}
        <main className="flex-1 flex flex-col justify-center items-center my-6">
            <div className="grid grid-cols-3 items-center w-full gap-4">
                <div className="flex flex-col items-center gap-3 text-center">
                    <div className="relative w-24 h-24 md:w-32 md:h-32 bg-white/10 rounded-full flex items-center justify-center p-2">
                        {teamALogo && <Image src={teamALogo} alt={`Logo de ${data.teamAName}`} width={128} height={128} className="object-contain" unoptimized />}
                    </div>
                    <h3 className="text-lg md:text-xl font-bold font-headline text-balance">{data.teamAName}</h3>
                </div>

                <div className="text-center">
                    <span className="text-5xl md:text-6xl font-thin font-headline">VS</span>
                </div>

                <div className="flex flex-col items-center gap-3 text-center">
                     <div className="relative w-24 h-24 md:w-32 md:h-32 bg-white/10 rounded-full flex items-center justify-center p-2">
                        {teamBLogo && <Image src={teamBLogo} alt={`Logo de ${data.teamBName}`} width={128} height={128} className="object-contain" unoptimized />}
                    </div>
                    <h3 className="text-lg md:text-xl font-bold font-headline text-balance">{data.teamBName}</h3>
                </div>
            </div>
        </main>

        {/* Footer: Match Info and Sponsors */}
        <footer className="space-y-6">
            <div className="bg-black/40 backdrop-blur-sm rounded-lg p-4 space-y-3 text-sm md:text-base">
                <div className="flex items-center gap-3">
                    <Calendar className="w-5 h-5 text-primary shrink-0" /> <span>{formatDate(data.matchDate)}</span>
                </div>
                <div className="flex items-center gap-3">
                    <Clock className="w-5 h-5 text-primary shrink-0" /> <span>{data.matchTime || 'Por confirmar'}</span>
                </div>
                 <div className="flex items-center gap-3">
                    <MapPin className="w-5 h-5 text-primary shrink-0" /> <span>{data.stadium || 'Ubicación por confirmar'}</span>
                </div>
            </div>
            
            {sponsors.length > 0 && (
                <div className="pt-4 border-t border-white/20">
                    <h4 className="text-center text-xs uppercase tracking-widest text-muted-foreground mb-3">Patrocinadores</h4>
                    <div className="flex justify-center items-center gap-4 flex-wrap">
                        {sponsors.map((sponsor, index) => (
                            <div key={index} className="relative h-8 w-20">
                                <Image src={sponsor} alt={`Patrocinador ${index + 1}`} fill className="object-contain" unoptimized />
                            </div>
                        ))}
                    </div>
                </div>
            )}
        </footer>
      </div>
    </Card>
  );
}
