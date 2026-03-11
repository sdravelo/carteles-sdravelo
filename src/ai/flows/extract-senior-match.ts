'use server';
/**
 * @fileOverview Extrae datos de un partido Senior (Regional/Juvenil) desde una imagen.
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';

const ExtractSeniorMatchInputSchema = z.object({
  imageDataUri: z.string().describe("La imagen como data URI (base64)."),
});

const ExtractSeniorMatchOutputSchema = z.object({
  category: z.string().describe("Categoría del partido (ej. JUVENIL PRIMERA, REGIONAL SEGUNDA)"),
  rival: z.string().describe("Nombre del equipo rival"),
  isAway: z.boolean().describe("True si S.D. Ravelo juega como visitante"),
  day: z.string().describe("Día de la semana"),
  date: z.string().describe("Fecha (ej. 06/02)"),
  time: z.string().describe("Hora (ej. 21:00)"),
  field: z.string().describe("Campo de juego"),
  matchday: z.string().describe("Jornada (ej. J.18 o Jor.18)"),
});

export type SeniorMatchData = z.infer<typeof ExtractSeniorMatchOutputSchema>;

export async function extractSeniorMatch(input: { imageDataUri: string }): Promise<SeniorMatchData> {
  const { output } = await ai.generate({
    model: 'googleai/gemini-2.5-flash',
    prompt: [
      { media: { url: input.imageDataUri, contentType: 'image/jpeg' } },
      { text: `Eres un experto analista deportivo. Extrae los datos del partido de S.D. RAVELO de la imagen.
      
      Reglas:
      1. Identifica si S.D. RAVELO es LOCAL o VISITANTE. Si es visitante, isAway = true.
      2. Extrae el nombre del RIVAL.
      3. Extrae la CATEGORÍA (Regional, Juvenil, etc).
      4. Extrae día, fecha, hora, campo y jornada.
      5. Devuelve solo el JSON.` }
    ],
    output: { schema: ExtractSeniorMatchOutputSchema }
  });
  return output!;
}
