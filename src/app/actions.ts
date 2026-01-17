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
        return { success: false, error: "No se pudieron extraer los datos del PDF. Por favor, comprueba el formato y el contenido del archivo." };
    }
}
