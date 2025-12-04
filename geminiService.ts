import { GoogleGenAI } from "@google/genai";
import { LogEntry } from '../types';

export const generateShiftReport = async (logs: LogEntry[]): Promise<string> => {
  if (!process.env.API_KEY) {
    throw new Error("API Key no configurada.");
  }

  const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

  // Filter for logs from the current day to be relevant
  const today = new Date().toLocaleDateString();
  const recentLogs = logs.filter(log => new Date(log.timestamp).toLocaleDateString() === today);

  if (recentLogs.length === 0) {
    return "No hay registros recientes para generar un reporte.";
  }

  const logsText = JSON.stringify(recentLogs, null, 2);

  const prompt = `
    Actúa como un supervisor de logística inteligente.
    Analiza los siguientes registros de ruta de conductores (Logs) en formato JSON.
    
    Genera un resumen ejecutivo breve y profesional en texto plano (Markdown) que incluya:
    1. Total de viajes iniciados (SALIDA) y completados (LLEGADA).
    2. Tiempos promedio de duración si es posible calcularlo.
    3. Una observación sobre la eficiencia o alertas de seguridad basadas en las horas (ej. viajes nocturnos).
    4. Un tono motivacional para el conductor.

    Logs:
    ${logsText}
  `;

  try {
    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: prompt,
    });

    return response.text || "No se pudo generar el reporte.";
  } catch (error) {
    console.error("Error generating report:", error);
    return "Hubo un error al conectar con el asistente inteligente.";
  }
};