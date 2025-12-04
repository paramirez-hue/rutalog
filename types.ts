export enum ActivityType {
  SALIDA = 'SALIDA',
  LLEGADA = 'LLEGADA'
}

export enum TripStatus {
  EN_RUTA = 'EN RUTA',
  COMPLETADO = 'COMPLETADO',
  PENDIENTE = 'PENDIENTE'
}

export interface LogEntry {
  id: string;
  timestamp: number; // Unix timestamp
  dateString: string;
  timeString: string;
  location: string; // The content of the QR (e.g., CEDI SALIDA)
  activity: ActivityType;
  status: TripStatus;
  notes?: string;
  synced?: boolean; // Nuevo campo para saber si se envió al sheet
}

export interface ScanResult {
  decodedText: string;
  decodedResult: any;
}