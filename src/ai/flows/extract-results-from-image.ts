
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
  partidos: z.array(MatchResultSchema).describe('Lista de exactamente 8 partidos extraídos con sus resultados.'),
});
export type ExtractResultsFromImageOutput = z.infer<typeof ExtractResultsFromImageOutputSchema>;

export async function extractResultsFromImage(input: ExtractResultsFromImageInput): Promise<ExtractResultsFromImageOutput> {
  return extractResultsFromImageFlow(input);
}

const extractResultsPrompt = ai.definePrompt({
  name: 'extractResultsPrompt',
  input: {schema: ExtractResultsFromImageInputSchema},
  output: {schema: ExtractResultsFromImageOutputSchema},
  prompt: `Eres un experto analista deportivo. Tu tarea es mirar la imagen proporcionada y extraer los resultados de los partidos de fútbol.

  Necesitamos extraer exactamente 8 partidos para completar el cartel de la jornada.
  Busca nombres de equipos y sus marcadores (goles). 

  Devuelve una lista de 8 objetos, cada uno con:
  - equipoLocal
  - resultadoLocal
  - resultadoVisitante
  - equipoVisitante

  Si hay menos de 8 partidos, deja los campos de los sobrantes vacíos o con "-". 
  Intenta seguir el orden de arriba a abajo tal como aparecen en la imagen.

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
