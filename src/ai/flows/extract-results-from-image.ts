'use server';
/**
 * @fileOverview Extrae resultados de partidos de una imagen para el cartel de la jornada.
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
});

const ExtractResultsFromImageOutputSchema = z.object({
  partidos: z.array(MatchResultSchema).describe('Lista de partidos extraídos (máximo 8).'),
});
export type ExtractResultsFromImageOutput = z.infer<typeof ExtractResultsFromImageOutputSchema>;

export async function extractResultsFromImage(input: ExtractResultsFromImageInput): Promise<ExtractResultsFromImageOutput> {
  return extractResultsFromImageFlow(input);
}

const extractResultsPrompt = ai.definePrompt({
  name: 'extractResultsPrompt',
  input: {schema: ExtractResultsFromImageInputSchema},
  output: {schema: ExtractResultsFromImageOutputSchema},
  prompt: `Eres un experto analista deportivo. Tu tarea es extraer EXCLUSIVAMENTE los resultados de los partidos de fútbol de la imagen.

  Busca nombres de equipos y marcadores.
  
  REGLAS CRÍTICAS:
  1. Devuelve un array con exactamente los partidos detectados (máximo 8).
  2. NO incluyas NINGÚN texto adicional fuera del JSON.
  3. NO incluyas frases como "Aquí tienes...", "Si quieres analizar más...", ni explicaciones.
  4. Si no detectas un campo, deja el string vacío.

  Formato de salida esperado:
  {
    "partidos": [
      { "equipoLocal": "Nombre", "resultadoLocal": "Goles", "resultadoVisitante": "Goles", "equipoVisitante": "Nombre" }
    ]
  }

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
