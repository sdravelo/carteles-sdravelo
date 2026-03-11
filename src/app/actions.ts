'use server';

import { extractMatchDataFromPDF } from '@/ai/flows/extract-match-data-from-pdf';
import { extractResultsFromImage } from '@/ai/flows/extract-results-from-image';
import { extractFutbolBaseMatches } from '@/ai/flows/extract-futbol-base-matches';
import { extractSeniorMatch } from '@/ai/flows/extract-senior-match';

export async function processPdf(data: { pdfDataUri: string; posterType: 'Regional' | 'Juvenil' | 'Fútbol Base' }) {
    try {
        const result = await extractMatchDataFromPDF({
            pdfDataUri: data.pdfDataUri,
            posterType: data.posterType,
        });
        return { success: true, data: result.matchDetails };
    } catch (error) {
        console.error("Error processing PDF:", error);
        return { success: false, error: "No se pudieron extraer los datos del PDF." };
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
        return { success: false, error: "No se pudieron extraer los resultados." };
    }
}

export async function processFutbolBaseImage(data: { imageDataUri: string }) {
    try {
        const result = await extractFutbolBaseMatches({
            imageDataUri: data.imageDataUri,
        });
        return { success: true, data: result.matches };
    } catch (error) {
        console.error("Error processing futbol base image:", error);
        return { success: false, error: "No se pudieron extraer los partidos de fútbol base." };
    }
}

export async function processSeniorImage(data: { imageDataUri: string }) {
    try {
        const result = await extractSeniorMatch({
            imageDataUri: data.imageDataUri,
        });
        return { success: true, data: result };
    } catch (error) {
        console.error("Error processing senior image:", error);
        return { success: false, error: "No se pudieron extraer los datos del partido senior." };
    }
}
