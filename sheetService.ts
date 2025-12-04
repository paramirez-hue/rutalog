import { LogEntry } from '../types';

export const syncLogToSheet = async (log: LogEntry, scriptUrl: string): Promise<boolean> => {
  if (!scriptUrl) return false;

  try {
    // IMPORTANTE: Enviamos como 'text/plain' aunque sea un string JSON.
    // Esto evita que el navegador envíe una petición "OPTIONS" (Preflight)
    // que Google Apps Script a menudo rechaza por problemas de CORS.
    // Google Apps Script recibirá el string y lo parseará igualmente con JSON.parse()
    await fetch(scriptUrl, {
      method: 'POST',
      mode: 'no-cors', 
      headers: {
        'Content-Type': 'text/plain;charset=utf-8',
      },
      body: JSON.stringify(log),
    });
    
    // Con mode 'no-cors', no podemos leer la respuesta (será opaca),
    // pero si el fetch no lanza error, asumimos que la red funcionó.
    return true;
  } catch (error) {
    console.error("Error enviando datos a Google Sheet:", error);
    return false;
  }
};