
'use server';
/**
 * @fileOverview Detecta recuadros de entrada en una plantilla de cartel.
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';

const BoxSchema = z.object({
  x: z.number().describe('Coordenada X (0-1080)'),
  y: z.number().describe('Coordenada Y (0-1080)'),
  width: z.number().describe('Ancho del recuadro'),
  height: z.number().describe('Alto del recuadro'),
});

const RowBoxesSchema = z.object({
  rowNumber: z.number(),
  localTeam: BoxSchema,
  localGoals: BoxSchema,
  awayGoals: BoxSchema,
  awayTeam: BoxSchema,
});

const DetectBackgroundBoxesOutputSchema = z.object({
  rows: z.array(RowBoxesSchema).describe('Lista de 8 filas con sus respectivos 4 recuadros detectados.'),
});

export type DetectBackgroundBoxesOutput = z.infer<typeof DetectBackgroundBoxesOutputSchema>;

export async function detectBackgroundBoxes(input: { imageDataUri: string }): Promise<DetectBackgroundBoxesOutput> {
  return detectBackgroundBoxesFlow(input);
}

const detectBoxesPrompt = ai.definePrompt({
  name: 'detectBoxesPrompt',
  input: { schema: z.object({ imageDataUri: z.string() }) },
  output: { schema: DetectBackgroundBoxesOutputSchema },
  prompt: `Eres un experto en análisis de imágenes y visión artificial. 
  Tu tarea es detectar los recuadros (cajas) de entrada en la plantilla de un cartel de resultados de fútbol.
  
  La imagen tiene 8 filas de resultados. Cada fila tiene 4 recuadros claros:
  1. Un recuadro largo a la izquierda para el Equipo Local.
  2. Un recuadro pequeño central para los Goles Locales.
  3. Un recuadro pequeño central para los Goles Visitantes.
  4. Un recuadro largo a la derecha para el Equipo Visitante.
  
  Debes devolver las coordenadas exactas (x, y, width, height) para cada uno de los 32 recuadros (8 filas * 4 recuadros).
  Las coordenadas deben basarse en un lienzo de 1080x1080 píxeles.
  
  Asegúrate de agruparlos correctamente por filas de arriba hacia abajo.
  
  Imagen: {{media url=imageDataUri}}`,
});

const detectBackgroundBoxesFlow = ai.defineFlow(
  {
    name: 'detectBackgroundBoxesFlow',
    inputSchema: z.object({ imageDataUri: z.string() }),
    outputSchema: DetectBackgroundBoxesOutputSchema,
  },
  async (input) => {
    const { output } = await detectBoxesPrompt(input);
    return output!;
  }
);
