'use server';
/**
 * @fileOverview Extrae resultados de partidos y metadatos (fecha, hora, jornada) de una imagen.
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';

const ExtractResultsFromImageInputSchema = z.object({
  imageDataUri: z
    .string()
    .describe(
      "La imagen como un data URI que debe incluir un tipo MIME y usar codificación Base64. Formato esperado: 'data:<mimetype>;base64,<encoded_data>'." 
    ),
});
export type ExtractResultsFromImageInput = z.infer<typeof ExtractResultsFromImageInputSchema>;

const MatchResultSchema = z.object({
  equipoLocal: z.string(),
  resultadoLocal: z.string(),
  resultadoVisitante: z.string(),
  equipoVisitante: z.string(),
  fecha: z.string().optional().describe('Fecha del partido (ej. 06-03-2026)'),
  hora: z.string().optional().describe('Hora del partido (ej. 21:00)'),
  categoria: z.string().optional().describe('Nombre de la categoría o liga'),
  jornada: z.string().optional().describe('Número de jornada (ej. Jor.20)'),
});

const ExtractResultsFromImageOutputSchema = z.object({
  partidos: z.array(MatchResultSchema).describe('Lista de partidos extraídos con sus detalles (máximo 8).'),
});
export type ExtractResultsFromImageOutput = z.infer<typeof ExtractResultsFromImageOutputSchema>;

export async function extractResultsFromImage(input: ExtractResultsFromImageInput): Promise<ExtractResultsFromImageOutput> {
  return extractResultsFromImageFlow(input);
}

const extractResultsPrompt = ai.definePrompt({
  name: 'extractResultsPrompt',
  input: {schema: ExtractResultsFromImageInputSchema},
  output: {schema: ExtractResultsFromImageOutputSchema},
  prompt: `Eres un experto analista deportivo. Tu tarea es extraer EXCLUSIVAMENTE los detalles de los partidos de fútbol de la imagen.

  Para cada partido, busca:
  1. Equipo Local y Equipo Visitante.
  2. Marcador (Goles local y visitante).
  3. Fecha y Hora.
  4. Categoría/Liga y Jornada.
  
  REGLAS CRÍTICAS:
  1. Devuelve un array con los partidos detectados (máximo 8).
  2. NO incluyas NINGÚN texto adicional fuera del JSON (como "Aquí tienes...", "Espero que...").
  3. Si no detectas un campo específico (como la hora o jornada), deja el campo como un string vacío.
  4. La jornada debe tener el formato "Jor.X" si es posible.

  Imagen: {{media url=imageDataUri}}
  `,
});

const extractResultsFromImageFlow = ai.defineFlow(
  {
    name: 'extractResultsFromImageFlow',
    inputSchema: ExtractResultsFromImageInputSchema,
    outputSchema: ExtractResultsFromImageOutputSchema,
  },
  async input => {
    const {output} = await extractResultsPrompt(input);
    return output!;
  }
);
