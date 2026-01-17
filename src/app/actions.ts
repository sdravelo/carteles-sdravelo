'use server';

import { extractMatchDataFromPDF } from '@/ai/flows/extract-match-data-from-pdf';

export async function processPdf(data: { pdfDataUri: string; posterType: 'Regional' | 'Juvenil' | 'Fútbol Base' }) {
    try {
        const result = await extractMatchDataFromPDF({
            pdfDataUri: data.pdfDataUri,
            posterType: data.posterType,
        });
        return { success: true, data: result.matchDetails };
    } catch (error) {
        console.error("Error processing PDF:", error);
        return { success: false, error: "Failed to extract data from the PDF. Please check the file format and content." };
    }
}
