'use server';
/**
 * @fileOverview Extracts match data from a PDF document.
 *
 * - extractMatchDataFromPDF - A function that extracts match data from a PDF.
 * - ExtractMatchDataFromPDFInput - The input type for the extractMatchDataFromPDF function.
 * - ExtractMatchDataFromPDFOutput - The return type for the extractMatchDataFromPDF function.
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';

const ExtractMatchDataFromPDFInputSchema = z.object({
  pdfDataUri: z
    .string()
    .describe(
      "El documento PDF como un data URI que debe incluir un tipo MIME y usar codificación Base64. Formato esperado: 'data:<mimetype>;base64,<encoded_data>'." 
    ),
  posterType: z.enum(['Regional', 'Juvenil', 'Fútbol Base']).describe('El tipo de póster a generar.'),
});
export type ExtractMatchDataFromPDFInput = z.infer<typeof ExtractMatchDataFromPDFInputSchema>;

const ExtractMatchDataFromPDFOutputSchema = z.object({
  matchDetails: z.record(z.string(), z.any()).describe('Detalles del partido extraídos para el tipo de póster especificado.'),
});
export type ExtractMatchDataFromPDFOutput = z.infer<typeof ExtractMatchDataFromPDFOutputSchema>;

export async function extractMatchDataFromPDF(input: ExtractMatchDataFromPDFInput): Promise<ExtractMatchDataFromPDFOutput> {
  return extractMatchDataFromPDFlow(input);
}

const extractMatchDataPrompt = ai.definePrompt({
  name: 'extractMatchDataPrompt',
  input: {schema: ExtractMatchDataFromPDFInputSchema},
  output: {schema: ExtractMatchDataFromPDFOutputSchema},
  prompt: `Eres un experto extractor de datos especializado en extraer detalles de partidos de fútbol de documentos PDF.

  El usuario subirá un documento PDF que contiene datos del partido. Tu tarea es extraer la información relevante y devolverla como un objeto JSON.

  El tipo de póster a generar es: {{{posterType}}}.

  Basado en el tipo de póster, extrae la siguiente información:
  - Para pósters Regionales: [Lista de campos específicos a extraer].
  - Para pósters Juveniles: [Lista de campos específicos a extraer].
  - Para pósters de Fútbol Base: [Lista de campos específicos a extraer].

  Asegúrate de que la información extraída sea precisa y esté bien formateada.

  Contenido del PDF: {{media url=pdfDataUri}}
  `,
});

const extractMatchDataFromPDFlow = ai.defineFlow(
  {
    name: 'extractMatchDataFromPDFlow',
    inputSchema: ExtractMatchDataFromPDFInputSchema,
    outputSchema: ExtractMatchDataFromPDFOutputSchema,
  },
  async input => {
    const {output} = await extractMatchDataPrompt(input);
    return output!;
  }
);
