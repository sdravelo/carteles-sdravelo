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
      'The PDF document as a data URI that must include a MIME type and use Base64 encoding. Expected format: \'data:<mimetype>;base64,<encoded_data>\'.' 
    ),
  posterType: z.enum(['Regional', 'Juvenil', 'Fútbol Base']).describe('The type of poster to generate.'),
});
export type ExtractMatchDataFromPDFInput = z.infer<typeof ExtractMatchDataFromPDFInputSchema>;

const ExtractMatchDataFromPDFOutputSchema = z.object({
  matchDetails: z.record(z.string(), z.any()).describe('Extracted match details for the specified poster type.'),
});
export type ExtractMatchDataFromPDFOutput = z.infer<typeof ExtractMatchDataFromPDFOutputSchema>;

export async function extractMatchDataFromPDF(input: ExtractMatchDataFromPDFInput): Promise<ExtractMatchDataFromPDFOutput> {
  return extractMatchDataFromPDFlow(input);
}

const extractMatchDataPrompt = ai.definePrompt({
  name: 'extractMatchDataPrompt',
  input: {schema: ExtractMatchDataFromPDFInputSchema},
  output: {schema: ExtractMatchDataFromPDFOutputSchema},
  prompt: `You are an expert data extractor specializing in extracting football match details from PDF documents.

  The user will upload a PDF document containing match data. Your task is to extract the relevant information and return it as a JSON object.

  The type of poster to generate is: {{{posterType}}}.

  Based on the poster type, extract the following information:
  - For Regional posters: [List specific fields to extract].
  - For Juvenil posters: [List specific fields to extract].
  - For Fútbol Base posters: [List specific fields to extract].

  Ensure that the extracted information is accurate and well-formatted.

  PDF Content: {{media url=pdfDataUri}}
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
