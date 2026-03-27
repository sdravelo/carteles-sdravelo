'use server';

import { extractMatchDataFromPDF } from '@/ai/flows/extract-match-data-from-pdf';
import { extractResultsFromImage } from '@/ai/flows/extract-results-from-image';
import { extractFutbolBaseMatches } from '@/ai/flows/extract-futbol-base-matches';
import { extractFutbolBaseMatchesFromPDF } from '@/ai/flows/extract-futbol-base-pdf';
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
        console.log('[FUTBOL-BASE] Iniciando procesamiento de imagen');
        const result = await extractFutbolBaseMatches({
            imageDataUri: data.imageDataUri,
        });
        console.log('[FUTBOL-BASE] Extracción completada. Partidos encontrados:', result.matches.length);
        return { success: true, data: result.matches };
    } catch (error) {
        const errorMsg = error instanceof Error ? error.message : 'Error desconocido';
        console.error("[FUTBOL-BASE] Error processing futbol base image:", errorMsg);
        return { success: false, error: "No se pudieron extraer los partidos de la imagen de fútbol base." };
    }
}

/**
 * Procesa PDF ya extraído en el cliente.
 * El cliente envía el contenido procesado (texto o data URI de imagen).
 */
export async function processFutbolBasePDFFromClient(data: {
  type: 'text' | 'image';
  content: string;
  pdfText?: string;
  logs?: string[];
}) {
    try {
        console.log('[FUTBOL-BASE-PDF] Procesando PDF desde cliente');
        if (data.logs) {
            data.logs.forEach((log: string) => console.log(log));
        }
        
        console.log(`[FUTBOL-BASE-PDF] Tipo de procesamiento: ${data.type === 'text' ? 'Texto seleccionable' : 'PDF visual'}`);
        
        // Preparar input según el tipo
        const extractionInput = 
            data.type === 'text'
                ? { pdfText: data.pdfText || data.content }
                : { imageDataUri: data.content };
        
        console.log('[FUTBOL-BASE-PDF] Iniciando extracción de partidos');
        
        try {
            const result = await extractFutbolBaseMatchesFromPDF(extractionInput);
            console.log('[FUTBOL-BASE-PDF] Extracción completada. Partidos encontrados:', result.matches.length);
            return { success: true, data: result.matches };
        } catch (extractError) {
            const errorMsg = extractError instanceof Error ? extractError.message : 'Error desconocido';
            console.error('[FUTBOL-BASE-PDF] Error en extracción de partidos:', errorMsg);
            
            if (data.type === 'text') {
                return { success: false, error: "No se pudieron extraer los partidos del texto del PDF." };
            } else {
                return { success: false, error: "Falló el extractor visual sobre la página del PDF." };
            }
        }
    } catch (error) {
        const errorMsg = error instanceof Error ? error.message : 'Error desconocido';
        console.error('[FUTBOL-BASE-PDF] Error inesperado:', errorMsg);
        return { success: false, error: "Error al procesar el archivo de fútbol base." };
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
