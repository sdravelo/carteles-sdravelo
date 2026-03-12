'use client';

import { ResultsEditor } from '@/components/resultados/results-editor';
import { BackButton } from '@/components/back-button';

export default function ResultadosPage() {
  return (
    <div className="min-h-screen bg-background">
      <BackButton />
      <ResultsEditor />
    </div>
  );
}
