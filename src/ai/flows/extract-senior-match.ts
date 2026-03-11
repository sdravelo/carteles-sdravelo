'use server';
/**
 * @fileOverview Extrae y limpia datos de un partido Senior (Regional/Juvenil) desde una imagen.
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';

const ExtractSeniorMatchOutputSchema = z.object({
  category: z.string().describe("Categoría limpia (ej. JUVENIL PRIMERA, REGIONAL SEGUNDA)"),
  rival: z.string().describe("Nombre del equipo rival sin comillas ni letras de grupo"),
  isAway: z.boolean().describe("True si S.D. Ravelo juega como visitante"),
  day: z.string().describe("Día de la semana en mayúsculas (ej. VIERNES)"),
  date: z.string().describe("Fecha formateada (ej. 13 DE MARZO)"),
  time: z.string().describe("Hora (ej. 20:30)"),
  field: z.string().describe("Campo de juego en mayúsculas"),
  matchday: z.string().describe("Jornada formateada (ej. J.24)"),
});

export type SeniorMatchData = z.infer<typeof ExtractSeniorMatchOutputSchema>;

export async function extractSeniorMatch(input: { imageDataUri: string }): Promise<SeniorMatchData> {
  const { output } = await ai.generate({
    model: 'googleai/gemini-2.5-flash',
    prompt: [
      { media: { url: input.imageDataUri, contentType: 'image/jpeg' } },
      { text: `Eres un experto analista deportivo. Extrae los datos del partido de S.D. RAVELO de la imagen y TRANSFÓRMALOS estrictamente según estas reglas:

      1. CATEGORÍA: 
         - "LIGA PRIMERA JUVENIL..." -> "JUVENIL PRIMERA"
         - "SEGUNDA REGIONAL..." -> "REGIONAL SEGUNDA"
         - Elimina "GRUPO X" o cualquier texto adicional. Solo usa el formato "NOMBRE NIVEL".
      
      2. EQUIPO RIVAL:
         - Limpia el nombre: quita comillas, quita "A", "B", "C" o números romanos al final si indican equipo.
         - Ejemplo: "C.D. SAUZAL SABATER 'B'" -> "C.D. SAUZAL SABATER"
         - Ejemplo: "U.D. COROMOTO A" -> "U.D. COROMOTO"
      
      3. FECHA Y DÍA:
         - Día: "Viernes" -> "VIERNES" (siempre en mayúsculas).
         - Fecha: "13-03-2026" -> "13 DE MARZO" (usa el nombre del mes en español: ENERO, FEBRERO, MARZO, ABRIL, MAYO, JUNIO, JULIO, AGOSTO, SEPTIEMBRE, OCTUBRE, NOVIEMBRE, DICIEMBRE).
      
      4. JORNADA:
         - "24" o "Jor. 24" -> "J.24"
      
      5. LOCAL/VISITANTE:
         - Identifica si S.D. RAVELO es el equipo local o visitante.
         - Si S.D. RAVELO aparece a la derecha o como visitante, isAway = true.
      
      6. IMPORTANTE: 
         - Si no detectas un campo, devuélvelo vacío "". 
         - NUNCA uses la palabra "UNKNOWN", "NULL" o texto técnico.
         - Si falta día o fecha, deja ambos vacíos para no pintar línea incompleta.` }
    ],
    output: { schema: ExtractSeniorMatchOutputSchema }
  });
  return output!;
}
