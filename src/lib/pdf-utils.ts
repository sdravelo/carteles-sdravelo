'use client';

/**
 * @fileOverview Utilidades para procesar archivos PDF (SOLO CLIENTE)
 * - Extracción de texto desde navegador
 * - Validación de archivos
 * - Manejo de errores específicos
 * 
 * NOTA: Este módulo solo funciona en cliente. No se puede importar en acciones del servidor.
 */

import * as pdfjsLib from 'pdfjs-dist';

// Configurar el worker de PDF.js
pdfjsLib.GlobalWorkerOptions.workerSrc = `//cdnjs.cloudflare.com/ajax/libs/pdf.js/${pdfjsLib.version}/pdf.worker.min.js`;

export interface PDFProcessResult {
  type: 'text' | 'image';
  content: string; // Texto extraído o data URI de imagen
  textExtracted: string; // El texto extraído (si fue imagen, será vacío)
  pagesToProcess: number;
  hasSelectableText: boolean;
  logs: string[];
}

/**
 * Extrae el contenido de un PDF (texto si está disponible, o usa el data URI directamente)
 */
export async function processPDFContent(pdfDataUri: string): Promise<PDFProcessResult> {
  const logs: string[] = [];
  
  try {
    logs.push('[PDF] Iniciando procesamiento de archivo PDF (data URI)');

    const base64Data = pdfDataUri.split(',')[1];
    if (!base64Data) {
      logs.push('[PDF] ERROR: Data URI inválido');
      throw new Error('Data URI inválido');
    }

    const binaryString = atob(base64Data);
    const bytes = new Uint8Array(binaryString.length);
    for (let i = 0; i < binaryString.length; i++) {
      bytes[i] = binaryString.charCodeAt(i);
    }

    const pdf = await pdfjsLib.getDocument({ data: bytes }).promise;
    logs.push(`[PDF] PDF cargado correctamente. Total de páginas: ${pdf.numPages}`);

    const firstPage = await pdf.getPage(1);
    const textContent = await firstPage.getTextContent();
    const extractedText = textContent.items
      .map((item: any) => item.str)
      .join(' ')
      .trim();

    const hasSelectableText = extractedText.length > 20;
    logs.push(`[PDF] Texto seleccionable detectado: ${hasSelectableText ? 'SÍ' : 'NO'}`);

    if (hasSelectableText) {
      logs.push(`[PDF] Texto extraído (primeros 200 caracteres): ${extractedText.substring(0, 200)}`);
      return {
        type: 'text',
        content: extractedText,
        textExtracted: extractedText,
        pagesToProcess: pdf.numPages,
        hasSelectableText: true,
        logs,
      };
    }

    logs.push('[PDF] Sin texto seleccionable. Enviando PDF data URI para procesar como imagen.');

    const canvas = document.createElement('canvas');
    const viewport = firstPage.getViewport({ scale: 2 });
    canvas.width = viewport.width;
    canvas.height = viewport.height;

    const context = canvas.getContext('2d');
    if (!context) {
      throw new Error('No se pudo obtener el contexto de canvas para renderizar PDF');
    }

    await firstPage.render({ canvasContext: context, viewport, canvas }).promise;
    const imageDataUri = canvas.toDataURL('image/png');

    return {
      type: 'image',
      content: imageDataUri,
      textExtracted: '',
      pagesToProcess: pdf.numPages,
      hasSelectableText: false,
      logs,
    };
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : 'Error desconocido';
    logs.push(`[PDF] ERROR al procesar PDF: ${errorMessage}`);
    throw new Error(`No se pudo procesar el PDF: ${errorMessage}`);
  }
}

export async function processPDFFile(file: File): Promise<PDFProcessResult> {
  const logs: string[] = [];

  try {
    logs.push('[PDF] Iniciando procesamiento de archivo PDF desde File');
    logs.push(`[PDF] Nombre: ${file.name}`);
    logs.push(`[PDF] Tipo MIME: ${file.type || 'desconocido'}`);
    logs.push(`[PDF] Tamaño: ${file.size} bytes`);

    let arrayBuffer: ArrayBuffer;
    try {
      arrayBuffer = await file.arrayBuffer();
      logs.push('[PDF] arrayBuffer() funcionó');
    } catch (e) {
      logs.push('[PDF] ERROR: arrayBuffer() falló');
      throw new Error('No se pudo abrir el PDF');
    }

    const pdfjs = await import('pdfjs-dist');
    pdfjs.GlobalWorkerOptions.workerSrc = `//cdnjs.cloudflare.com/ajax/libs/pdf.js/${pdfjs.version}/pdf.worker.min.js`;

    let loadingTask;
    try {
      loadingTask = pdfjs.getDocument({ data: arrayBuffer });
      logs.push('[PDF] pdfjsLib.getDocument() llamado');
    } catch (e) {
      logs.push('[PDF] ERROR: pdfjsLib.getDocument() falló');
      throw new Error('No se pudo abrir el PDF');
    }

    let pdf;
    try {
      pdf = await loadingTask.promise;
      logs.push(`[PDF] PDF cargado correctamente. Total de páginas: ${pdf.numPages}`);
    } catch (e) {
      logs.push('[PDF] ERROR: No se pudo cargar el documento PDF');
      throw new Error('No se pudo abrir el PDF');
    }

    if (!pdf || !pdf.numPages || pdf.numPages < 1) {
      logs.push('[PDF] ERROR: El PDF se abrió pero no devolvió páginas');
      throw new Error('El PDF se abrió pero no devolvió páginas');
    }

    let page;
    try {
      page = await pdf.getPage(1);
      logs.push('[PDF] getPage(1) funcionó');
    } catch (e) {
      logs.push('[PDF] ERROR: getPage(1) falló');
      throw new Error('El PDF se abrió pero no devolvió páginas');
    }

    let textContent;
    try {
      textContent = await page.getTextContent();
      logs.push('[PDF] getTextContent() funcionó');
    } catch (e) {
      logs.push('[PDF] ERROR: getTextContent() falló');
      throw new Error('El PDF no contiene texto utilizable');
    }

    const text = textContent.items
      .map((item: any) => item.str)
      .join(' ')
      .trim();

    logs.push(`[PDF] Texto extraído (primeros 300 caracteres): ${text.substring(0, 300)}`);

    const hasSelectableText = text.length > 20;
    logs.push(`[PDF] Texto seleccionable detectado: ${hasSelectableText ? 'SÍ' : 'NO'}`);

    if (hasSelectableText) {
      return {
        type: 'text',
        content: text,
        textExtracted: text,
        pagesToProcess: pdf.numPages,
        hasSelectableText: true,
        logs,
      };
    }

    logs.push('[PDF] El PDF no contiene texto utilizable; intenta convertir página a imagen');

    try {
      const canvas = document.createElement('canvas');
      const viewport = page.getViewport({ scale: 2 });
      canvas.width = viewport.width;
      canvas.height = viewport.height;

      const context = canvas.getContext('2d');
      if (!context) {
        logs.push('[PDF] ERROR: no se pudo obtener contexto de canvas');
        throw new Error('Falló la conversión de PDF a imagen');
      }

      const renderTask = page.render({ canvasContext: context, viewport, canvas });
      await renderTask.promise;
      logs.push('[PDF] page.render() completado');

      const imageDataUri = canvas.toDataURL('image/png');
      logs.push('[PDF] Conversión de PDF a imagen completada');

      return {
        type: 'image',
        content: imageDataUri,
        textExtracted: '',
        pagesToProcess: pdf.numPages,
        hasSelectableText: false,
        logs,
      };
    } catch (e) {
      logs.push('[PDF] ERROR: Falló la conversión de PDF a imagen');
      throw new Error('Falló la conversión de PDF a imagen');
    }
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : 'Error desconocido';
    logs.push(`[PDF] ERROR al procesar PDF: ${errorMessage}`);
    throw new Error(errorMessage);
  }
}

async function fileToDataURI(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result as string);
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

/**
 * Valida si un data URI es un PDF válido
 */
export function isPDFDataUri(dataUri: string): boolean {
  return dataUri.startsWith('data:application/pdf;base64,');
}

/**
 * Valida si un data URI es una imagen válida
 */
export function isImageDataUri(dataUri: string): boolean {
  return /^data:image\/(png|jpeg|jpg|gif|webp);base64,/.test(dataUri);
}
