'use server';
/**
 * @fileOverview Extrae partidos de fútbol base desde una imagen filtrando por categorías específicas.
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';

const ExtractFutbolBaseInputSchema = z.object({
  imageDataUri: z.string().describe("La imagen como data URI (base64)."),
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

const ExtractFutbolBaseOutputSchema = z.object({
  matches: z.array(FutbolBaseMatchSchema).describe("Lista de partidos de categorías base extraídos."),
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
  prompt: `Eres un experto analista deportivo. Tu tarea es extraer EXCLUSIVAMENTE los partidos de fútbol base de la S.D. RAVELO desde una captura de pantalla de la federación.

  REGLAS DE FILTRADO:
  1. IGNORA COMPLETAMENTE estas ligas/secciones:
     - LIGA PRIMERA JUVENIL
     - LEYENDAS DE FUTBOL
  
  2. SOLO extrae partidos de estas categorías:
     - LIGA INFANTIL SEGUNDA
     - LIGA ALEVIN SEGUNDA
     - LIGA BENJAMIN SEGUNDA
     - LIGA PREBENJAMIN PRIMERA

  IDENTIFICACIÓN DE EQUIPOS BASE (Asigna teamName basándote en el nombre de Ravelo en el partido):
  - Si aparece "S.D. RAVELO PASTELERIA GIOBA" -> teamName = "INFANTIL P. GIOBA"
  - Si aparece "S.D. RAVELO CUMANA" -> teamName = "INFANTIL CUMANA"
  - Si aparece "LIGA ALEVIN" -> teamName = "ALEVIN"
  - Si aparece "S.D. RAVELO A" (en liga Benjamin) -> teamName = "BENJAMIN A"
  - Si aparece "S.D. RAVELO B" (en liga Benjamin) -> teamName = "BENJAMIN B"
  - Si aparece "LIGA PREBENJAMIN" -> teamName = "PREBENJAMIN"

  EXTRACCIÓN DE RIVAL:
  Detecta si Ravelo es local o visitante y pon el nombre del OTRO equipo en "rival".
  Ejemplo: "U.D. COROMOTO A - S.D. RAVELO CUMANA" -> rival = "U.D. COROMOTO A"
  Ejemplo: "S.D. RAVELO A - U.D. COROMOTO B" -> rival = "U.D. COROMOTO B"

  Si un equipo tiene la palabra DESCANSA al lado, marca rest: true.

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
