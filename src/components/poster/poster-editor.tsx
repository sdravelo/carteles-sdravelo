'use client';

import { useState } from 'react';
import { useForm, FormProvider } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import { PosterForm } from './poster-form';
import { PosterPreview } from './poster-preview';

const posterSchema = z.object({
  jornada: z.string().optional(),
  teamAName: z.string().min(1, 'Team A name is required'),
  teamBName: z.string().min(1, 'Team B name is required'),
  teamALogo: z.any().optional(),
  teamBLogo: z.any().optional(),
  matchDate: z.string().optional(),
  matchTime: z.string().optional(),
  stadium: z.string().optional(),
});

export type PosterFormData = z.infer<typeof posterSchema>;

export type PosterType = 'Fútbol Base' | 'Juvenil' | 'Regional';

export function PosterEditor({ posterType }: { posterType: PosterType }) {
  const [backgroundImage, setBackgroundImage] = useState<string | null>(null);
  const [sponsors, setSponsors] = useState<string[]>([]);
  
  const form = useForm<PosterFormData>({
    resolver: zodResolver(posterSchema),
    defaultValues: {
      teamAName: 'Home Team',
      teamBName: 'Away Team',
      jornada: 'Matchday 1',
      matchDate: '2024-09-15',
      matchTime: '18:00',
      stadium: 'Main Stadium',
    },
  });

  const formData = form.watch();

  return (
    <FormProvider {...form}>
      <div className="container mx-auto p-4 md:p-8">
        <header className="mb-8">
            <h1 className="text-3xl font-bold font-headline">{posterType} Poster</h1>
            <p className="text-muted-foreground mt-1">Fill in the details below or upload a PDF to generate your match poster.</p>
        </header>
        <div className="grid grid-cols-1 lg:grid-cols-5 gap-8 items-start">
          <div className="lg:col-span-2">
            <PosterForm 
              posterType={posterType} 
              setBackgroundImage={setBackgroundImage}
              setSponsors={setSponsors}
            />
          </div>
          <div className="lg:col-span-3 lg:sticky lg:top-24">
            <h2 className="text-2xl font-bold mb-4 font-headline">Live Preview</h2>
            <PosterPreview 
              data={formData} 
              backgroundImage={backgroundImage} 
              sponsors={sponsors}
            />
          </div>
        </div>
      </div>
    </FormProvider>
  );
}
