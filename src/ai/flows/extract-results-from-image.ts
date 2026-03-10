
'use server';
/**
 * @fileOverview Extrae resultados de partidos de una imagen.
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
  partidos: z.array(MatchResultSchema).describe('Lista de partidos extraídos con sus resultados.'),
});
export type ExtractResultsFromImageOutput = z.infer<typeof ExtractResultsFromImageOutputSchema>;

export async function extractResultsFromImage(input: ExtractResultsFromImageInput): Promise<ExtractResultsFromImageOutput> {
  return extractResultsFromImageFlow(input);
}

const extractResultsPrompt = ai.definePrompt({
  name: 'extractResultsPrompt',
  input: {schema: ExtractResultsFromImageInputSchema},
  output: {schema: ExtractResultsFromImageOutputSchema},
  prompt: `Eres un experto analista deportivo. Tu tarea es mirar la imagen proporcionada y extraer los resultados de los partidos de fútbol que aparecen en ella.

  Busca nombres de equipos y sus respectivos marcadores. Devuelve una lista de objetos, cada uno con el nombre del equipo local, su resultado, el resultado del visitante y el nombre del equipo visitante.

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
