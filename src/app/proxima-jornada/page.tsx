
'use client';

import { ProximaJornadaEditor } from '@/components/proxima-jornada/proxima-jornada-editor';
import { BackButton } from '@/components/back-button';

export default function ProximaJornadaPage() {
  return (
    <div className="min-h-screen bg-background">
      <BackButton />
      <ProximaJornadaEditor />
    </div>
  );
}
