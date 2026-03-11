'use server';
/**
 * @fileOverview Extrae partidos de fútbol base desde una imagen.
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';

const ExtractFutbolBaseInputSchema = z.object({
  imageDataUri: z.string().describe("La imagen como data URI (base64)."),
});

const FutbolBaseMatchSchema = z.object({
  category: z.string().describe("Categoría del equipo (ej. INFANTIL CUMANA)"),
  homeTeam: z.string().describe("Nombre del equipo local"),
  awayTeam: z.string().describe("Nombre del equipo visitante (Rival)"),
  day: z.string().describe("Día de la semana (ej. SABADO)"),
  date: z.string().describe("Fecha (ej. 07/02)"),
  time: z.string().describe("Hora (ej. 12:45)"),
  field: z.string().describe("Campo de juego (ej. RAVELO)"),
  rest: z.boolean().describe("Si el equipo descansa esa jornada"),
});

const ExtractFutbolBaseOutputSchema = z.object({
  matches: z.array(FutbolBaseMatchSchema).describe("Lista de hasta 6 partidos extraídos."),
});

export type FutbolBaseMatch = z.infer<typeof FutbolBaseMatchSchema>;
export type ExtractFutbolBaseOutput = z.infer<typeof ExtractFutbolBaseOutputSchema>;

export async function extractFutbolBaseMatches(input: { imageDataUri: string }): Promise<ExtractFutbolBaseOutput> {
  return extractFutbolBaseFlow(input);
}

const extractPrompt = ai.definePrompt({
  name: 'extractFutbolBasePrompt',
  input: { schema: ExtractFutbolBaseInputSchema },
  output: { schema: ExtractFutbolBaseOutputSchema },
  prompt: `Eres un experto analista deportivo. Tu tarea es extraer los partidos de fútbol base de la imagen.
  
  Para cada partido busca:
  - Categoría del equipo principal (nuestro equipo).
  - Nombre del rival.
  - Día, fecha y hora.
  - Campo de juego.
  - Si el equipo DESCANSA.

  REGLAS:
  1. Si un equipo descansa, marca rest: true y pon el nombre del equipo en category.
  2. Devuelve un máximo de 6 partidos.
  3. Si no encuentras un dato, deja el campo como string vacío.
  
  Imagen: {{media url=imageDataUri}}`,
});

const extractFutbolBaseFlow = ai.defineFlow(
  {
    name: 'extractFutbolBaseFlow',
    inputSchema: ExtractFutbolBaseInputSchema,
    outputSchema: ExtractFutbolBaseOutputSchema,
  },
  async (input) => {
    const { output } = await extractPrompt(input);
    return output!;
  }
);
