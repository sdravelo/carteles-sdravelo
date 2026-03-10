
'use server';

import { extractMatchDataFromPDF } from '@/ai/flows/extract-match-data-from-pdf';
import { extractResultsFromImage } from '@/ai/flows/extract-results-from-image';
import { detectBackgroundBoxes } from '@/ai/flows/detect-background-boxes';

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

export async function processResultsImage(data: { imageDataUri: string }) {
    try {
        const result = await extractResultsFromImage({
            imageDataUri: data.imageDataUri,
        });
        return { success: true, data: result.partidos };
    } catch (error) {
        console.error("Error processing results image:", error);
        return { success: false, error: "No se pudieron extraer los resultados de la imagen. Por favor, inténtalo de nuevo con una imagen más clara." };
    }
}

export async function detectBoxesAction(data: { imageDataUri: string }) {
    try {
        const result = await detectBackgroundBoxes({
            imageDataUri: data.imageDataUri,
        });
        return { success: true, data: result.rows };
    } catch (error) {
        console.error("Error detecting boxes:", error);
        return { success: false, error: "No se pudieron detectar los recuadros del fondo automáticamente." };
    }
}
