'use server';
/**
 * @fileOverview Extrae partidos de fútbol base desde un PDF
 * - Intenta extraer texto del PDF
 * - Si el PDF no tiene texto seleccionable, lo procesa como imagen
 * - Reutiliza el esquema y estructura de extracción existente
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';

const ExtractFutbolBasePDFInputSchema = z.object({
  pdfText: z.string().optional().describe("El texto extraído del PDF si está disponible."),
  imageDataUri: z.string().optional().describe("Data URI de la imagen PNG o PDF original si no hay texto seleccionable."),
});

const FutbolBaseMatchSchema = z.object({
  teamName: z.string().describe("Nombre del equipo base del club (ej. INFANTIL CUMANA, BENJAMIN A, etc.)"),
  rival: z.string().describe("Nombre del equipo rival detectado"),
  day: z.string().describe("Día de la semana (ej. SABADO)"),
  date: z.string().describe("Fecha (ej. 07/02)"),
  time: z.string().describe("Hora (ej. 12:45)"),
  field: z.string().describe("Campo de juego (ej. RAVELO)"),
  rest: z.boolean().describe("Si el equipo descansa esa jornada"),
});

const ExtractFutbolBasePDFOutputSchema = z.object({
  matches: z.array(FutbolBaseMatchSchema).describe("Lista de partidos de categorías base extraídos del PDF."),
});

export type FutbolBasePDFMatch = z.infer<typeof FutbolBaseMatchSchema>;
export type ExtractFutbolBasePDFOutput = z.infer<typeof ExtractFutbolBasePDFOutputSchema>;

export async function extractFutbolBaseMatchesFromPDF(input: {
  pdfText?: string;
  imageDataUri?: string;
}): Promise<ExtractFutbolBasePDFOutput> {
  return extractFutbolBasePDFFlow(input);
}

// Prompt para extraer desde texto
const extractFromTextPrompt = ai.definePrompt({
  name: 'extractFutbolBaseFromTextPrompt',
  input: { schema: ExtractFutbolBasePDFInputSchema },
  output: { schema: ExtractFutbolBasePDFOutputSchema },
  prompt: `Eres un experto analista deportivo. Tu tarea es extraer EXCLUSIVAMENTE los partidos de fútbol base de la S.D. RAVELO desde el texto de una jornada PDF.

  REGLAS DE FILTRADO:
  1. IGNORA COMPLETAMENTE estas ligas/secciones:
     - LIGA PRIMERA JUVENIL
     - LEYENDAS DE FUTBOL
  
  2. SOLO extrae partidos de estas categorías:
     - LIGA INFANTIL SEGUNDA
     - LIGA ALEVIN SEGUNDA
     - LIGA BENJAMIN SEGUNDA
     - LIGA PREBENJAMIN PRIMERA

  IDENTIFICACIÓN DE EQUIPOS BASE:
  - Si aparece "S.D. RAVELO PASTELERIA GIOBA" -> teamName = "INFANTIL P. GIOBA"
  - Si aparece "S.D. RAVELO CUMANA" -> teamName = "INFANTIL CUMANA"
  - Si aparece "LIGA ALEVIN" -> teamName = "ALEVIN"
  - Si aparece "S.D. RAVELO A" (en liga Benjamin) -> teamName = "BENJAMIN A"
  - Si aparece "S.D. RAVELO B" (en liga Benjamin) -> teamName = "BENJAMIN B"
  - Si aparece "LIGA PREBENJAMIN" -> teamName = "PREBENJAMIN"

  EXTRACCIÓN DE RIVAL:
  Detecta si Ravelo es local o visitante y pon el nombre del OTRO equipo en "rival".
  Si un equipo tiene la palabra DESCANSA al lado, marca rest: true.

  Texto del PDF:
  {{pdfText}}`,
});

// Prompt para extraer desde imagen o PDF visual
const extractFromImagePrompt = ai.definePrompt({
  name: 'extractFutbolBaseFromImagePrompt',
  input: { schema: ExtractFutbolBasePDFInputSchema },
  output: { schema: ExtractFutbolBasePDFOutputSchema },
  prompt: `Eres un experto analista deportivo. Tu tarea es extraer EXCLUSIVAMENTE los partidos de fútbol base de la S.D. RAVELO desde una imagen o PDF sin texto seleccionable.

  REGLAS DE FILTRADO:
  1. IGNORA COMPLETAMENTE estas ligas/secciones:
     - LIGA PRIMERA JUVENIL
     - LEYENDAS DE FUTBOL
  
  2. SOLO extrae partidos de estas categorías:
     - LIGA INFANTIL SEGUNDA
     - LIGA ALEVIN SEGUNDA
     - LIGA BENJAMIN SEGUNDA
     - LIGA PREBENJAMIN PRIMERA

  IDENTIFICACIÓN DE EQUIPOS BASE:
  - Si aparece "S.D. RAVELO PASTELERIA GIOBA" -> teamName = "INFANTIL P. GIOBA"
  - Si aparece "S.D. RAVELO CUMANA" -> teamName = "INFANTIL CUMANA"
  - Si aparece "LIGA ALEVIN" -> teamName = "ALEVIN"
  - Si aparece "S.D. RAVELO A" (en liga Benjamin) -> teamName = "BENJAMIN A"
  - Si aparece "S.D. RAVELO B" (en liga Benjamin) -> teamName = "BENJAMIN B"
  - Si aparece "LIGA PREBENJAMIN" -> teamName = "PREBENJAMIN"

  EXTRACCIÓN DE RIVAL:
  Detecta si Ravelo es local o visitante y pon el nombre del OTRO equipo en "rival".
  Si un equipo tiene la palabra DESCANSA al lado, marca rest: true.

  Archivo a procesar: {{media url=imageDataUri}}`,
});

const extractFutbolBasePDFFlow = ai.defineFlow(
  {
    name: 'extractFutbolBasePDFFlow',
    inputSchema: ExtractFutbolBasePDFInputSchema,
    outputSchema: ExtractFutbolBasePDFOutputSchema,
  },
  async (input) => {
    // Si hay texto, usarlo; si no, usar la imagen/PDF
    const prompt = input.pdfText ? extractFromTextPrompt : extractFromImagePrompt;
    const { output } = await prompt(input);
    return output!;
  }
);
