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
  prompt: `Eres un experto analista deportivo. Tu tarea es mirar la imagen proporcionada y extraer los resultados de los partidos de fútbol.

  Busca nombres de equipos y sus marcadores (goles). 
  Ejemplo de formato que podrías ver en la imagen: "S.D. Ravelo 6 - 4 C.D. Verdellada".

  Necesitamos extraer los datos para rellenar un cartel de hasta 8 partidos.
  
  Devuelve EXCLUSIVAMENTE el objeto JSON con la lista de partidos. 
  NO incluyas texto conversacional, ni frases como "If you want to", "analyze more matches" o "let me know". 
  Si no encuentras partidos, devuelve una lista vacía.

  Cada objeto debe tener:
  - equipoLocal: Nombre del primer equipo.
  - resultadoLocal: Sus goles (solo el número).
  - resultadoVisitante: Los goles del segundo equipo (solo el número).
  - equipoVisitante: Nombre del segundo equipo.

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
