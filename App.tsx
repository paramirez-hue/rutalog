import React, { useState, useEffect, useCallback } from 'react';
import { LogEntry, ActivityType, TripStatus } from './types';
import { Scanner } from './components/Scanner';
import { LogList } from './components/LogList';
import { syncLogToSheet } from './services/sheetService';
import { QrCode, Plus, Truck, MapPin, Settings, Cloud, CloudOff } from 'lucide-react';

export default function App() {
  const [logs, setLogs] = useState<LogEntry[]>([]);
  const [isScanning, setIsScanning] = useState(false);
  
  // Configuración de la URL del Script de Google
  const [sheetUrl, setSheetUrl] = useState<string>('');
  const [showSettings, setShowSettings] = useState(false);
  
  // Cargar logs y configuración al iniciar
  useEffect(() => {
    const savedLogs = localStorage.getItem('rutaLog_entries');
    if (savedLogs) {
      try {
        setLogs(JSON.parse(savedLogs));
      } catch (e) {
        console.error("Error al cargar registros", e);
      }
    }

    const savedUrl = localStorage.getItem('rutaLog_sheetUrl');
    if (savedUrl) {
      setSheetUrl(savedUrl);
    }
  }, []);

  // Guardar logs cuando cambien
  useEffect(() => {
    localStorage.setItem('rutaLog_entries', JSON.stringify(logs));
  }, [logs]);

  // Guardar URL cuando cambie
  const handleSaveUrl = (url: string) => {
    setSheetUrl(url);
    localStorage.setItem('rutaLog_sheetUrl', url);
    setShowSettings(false);
  };

  const handleScanSuccess = useCallback(async (decodedText: string) => {
    setIsScanning(false);
    const now = new Date();
    
    // Verificar si hay un viaje activo (solo debe haber uno o ninguno)
    const activeLog = logs.length > 0 ? logs[0] : null;

    if (activeLog && activeLog.status === TripStatus.EN_RUTA) {
      // --- LÓGICA DE CIERRE DE VIAJE (LLEGADA) ---
      
      const completionLog: LogEntry = {
        id: crypto.randomUUID(),
        timestamp: now.getTime(),
        dateString: now.toLocaleDateString(),
        timeString: now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        location: decodedText, // Lugar de llegada escaneado
        activity: ActivityType.LLEGADA,
        status: TripStatus.COMPLETADO,
        synced: false
      };

      // 1. Notificar al usuario inmediatamente
      if (navigator.vibrate) navigator.vibrate([100, 50, 100]);
      
      let syncSuccess = false;

      // 2. Enviar a Google Sheet
      if (sheetUrl) {
          syncSuccess = await syncLogToSheet(completionLog, sheetUrl);
      }

      // 3. Mostrar confirmación y LIMPIAR LA APP
      if (sheetUrl && !syncSuccess) {
          alert("¡Viaje Completado!\n\nNota: No se pudo conectar con el Sheet. Verifique su internet.");
      } else {
          alert("¡Viaje Completado y Sincronizado!\n\nLa aplicación quedará lista para el siguiente servicio.");
      }

      // Limpiar estado para dejar la app vacía para el siguiente conductor/viaje
      setLogs([]); 

    } else {
      // --- LÓGICA DE INICIO DE VIAJE (SALIDA) ---
      
      const newLog: LogEntry = {
        id: crypto.randomUUID(),
        timestamp: now.getTime(),
        dateString: now.toLocaleDateString(),
        timeString: now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        location: decodedText,
        activity: ActivityType.SALIDA,
        status: TripStatus.EN_RUTA,
        synced: false
      };

      // Establecer como el único log activo
      setLogs([newLog]);
      
      if (navigator.vibrate) navigator.vibrate(200);

      // Intentar sincronizar
      if (sheetUrl) {
          const success = await syncLogToSheet(newLog, sheetUrl);
          // Actualizar el estado de sincronización visualmente sin borrar el log
          setLogs(prev => prev.map(l => l.id === newLog.id ? { ...l, synced: success } : l));
          
          if (!success) {
            alert("Salida registrada en celular. Falló el envío al Sheet (revise conexión).");
          }
      } else {
          alert("Salida registrada localmente. Configure la URL para sincronizar.");
      }
    }

  }, [logs, sheetUrl]);

  const currentStatus = logs.length > 0 && logs[0].status === TripStatus.EN_RUTA 
    ? TripStatus.EN_RUTA 
    : TripStatus.PENDIENTE;

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col max-w-md mx-auto shadow-2xl overflow-hidden relative font-sans">
      
      {/* Settings Modal */}
      {showSettings && (
        <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4 backdrop-blur-sm animate-in fade-in">
            <div className="bg-white rounded-2xl p-6 w-full max-w-sm shadow-2xl">
                <h3 className="text-lg font-bold text-slate-900 mb-2">Conexión Google Sheet</h3>
                <p className="text-xs text-slate-500 mb-4">
                    Pegue la URL de la Web App de Google Apps Script:
                </p>
                <input 
                    type="url" 
                    placeholder="https://script.google.com/..."
                    className="w-full p-3 border border-slate-300 rounded-xl text-sm mb-4 focus:ring-2 focus:ring-blue-600 outline-none"
                    defaultValue={sheetUrl}
                    id="urlInput"
                />
                <div className="flex gap-2">
                    <button 
                        onClick={() => setShowSettings(false)}
                        className="flex-1 py-3 text-slate-600 font-medium text-sm hover:bg-slate-100 rounded-xl"
                    >
                        Cancelar
                    </button>
                    <button 
                        onClick={() => {
                            const input = document.getElementById('urlInput') as HTMLInputElement;
                            handleSaveUrl(input.value);
                        }}
                        className="flex-1 py-3 bg-blue-900 text-white font-medium text-sm hover:bg-blue-800 rounded-xl"
                    >
                        Guardar
                    </button>
                </div>
            </div>
        </div>
      )}

      {/* Header Corporativo Azul */}
      <header className="bg-blue-900 text-white pt-8 pb-12 px-6 rounded-b-[3rem] shadow-xl z-10 relative overflow-hidden">
        
        {/* Decoración de fondo */}
        <div className="absolute -top-20 -right-20 w-64 h-64 bg-blue-600/20 rounded-full blur-3xl pointer-events-none"></div>
        <div className="absolute top-10 -left-10 w-32 h-32 bg-indigo-500/20 rounded-full blur-2xl pointer-events-none"></div>

        {/* LOGO AREA - Actualizado */}
        <div className="relative z-10 flex justify-center mb-6">
            <div className="bg-white p-3 rounded-2xl shadow-lg w-full max-w-[240px] flex items-center justify-center">
                <img 
                    src="https://chocolates.com.co/wp-content/themes/nacional-de-chocolates/assets/images/Logo_CNCH.png" 
                    alt="Logo Nacional de Chocolates" 
                    className="h-12 w-auto object-contain" 
                />
            </div>
        </div>

        <div className="flex justify-between items-center mb-6 relative z-10">
          <div className="flex items-center gap-3">
            <div className="bg-blue-800/50 p-2 rounded-lg backdrop-blur-sm border border-blue-700/50">
              <Truck size={20} className="text-blue-200" />
            </div>
            <div>
              <h1 className="text-lg font-bold tracking-tight text-white">Logística de Transporte</h1>
              <p className="text-blue-200 text-xs flex items-center gap-1.5">
                {sheetUrl ? (
                    <span className="text-green-400 flex items-center gap-1 bg-green-900/30 px-2 py-0.5 rounded-full"><Cloud size={10} /> En línea</span>
                ) : (
                    <span className="text-amber-400 flex items-center gap-1 bg-amber-900/30 px-2 py-0.5 rounded-full"><CloudOff size={10} /> Local</span>
                )}
              </p>
            </div>
          </div>
          <button 
            onClick={() => setShowSettings(true)}
            className="p-2.5 bg-blue-800/40 rounded-full hover:bg-blue-700 transition-all text-blue-200 hover:text-white backdrop-blur-md"
          >
            <Settings size={18} />
          </button>
        </div>
        
        {/* Indicador de Estado Principal */}
        <div className="relative z-10 mt-2">
          {currentStatus === TripStatus.EN_RUTA ? (
            <div className="flex flex-col items-center animate-in zoom-in duration-300">
                <span className="text-[10px] font-bold tracking-widest text-blue-300 uppercase mb-2">Estado Actual</span>
                <div className="flex items-center gap-3 px-6 py-3 bg-amber-500 text-white rounded-2xl shadow-lg shadow-amber-900/20 w-full justify-center">
                    <span className="relative flex h-3 w-3">
                        <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-white opacity-75"></span>
                        <span className="relative inline-flex rounded-full h-3 w-3 bg-white"></span>
                    </span>
                    <span className="font-bold text-lg tracking-wide">EN RUTA</span>
                </div>
            </div>
          ) : (
            <div className="flex flex-col items-center animate-in zoom-in duration-300">
                 <span className="text-[10px] font-bold tracking-widest text-blue-300 uppercase mb-2">Estado Actual</span>
                 <div className="flex items-center gap-2 px-6 py-3 bg-white/10 border border-white/10 text-blue-100 rounded-2xl w-full justify-center backdrop-blur-sm">
                    <div className="w-2 h-2 bg-green-400 rounded-full shadow-[0_0_10px_rgba(74,222,128,0.5)]"></div>
                    <span className="font-medium tracking-wide">Unidad Disponible</span>
                </div>
            </div>
          )}
        </div>
      </header>

      {/* Contenido Principal */}
      <main className="flex-1 px-6 -mt-6 z-20 pb-24 overflow-y-auto">
        
        {/* Botón de Acción Principal */}
        <button 
          onClick={() => setIsScanning(true)}
          className="w-full bg-white rounded-2xl p-6 shadow-xl mb-8 flex items-center justify-between group active:scale-[0.98] transition-all border-2 border-transparent hover:border-blue-100 relative overflow-hidden"
        >
          <div className="text-left relative z-10">
            <h2 className={`text-2xl font-black transition-colors ${
                currentStatus === TripStatus.EN_RUTA ? 'text-green-600' : 'text-blue-900'
            }`}>
              {currentStatus === TripStatus.EN_RUTA ? 'Cerrar Viaje' : 'Iniciar Ruta'}
            </h2>
            <p className="text-slate-400 text-sm mt-1 font-medium flex items-center gap-2">
              <QrCode size={16} className="text-slate-300" /> 
              {currentStatus === TripStatus.EN_RUTA ? 'Escanear LLEGADA' : 'Escanear SALIDA'}
            </p>
          </div>
          <div className={`h-16 w-16 rounded-2xl flex items-center justify-center shadow-lg transition-all relative z-10 ${
            currentStatus === TripStatus.EN_RUTA 
                ? 'bg-green-500 shadow-green-200 rotate-0 group-hover:rotate-90' 
                : 'bg-blue-600 shadow-blue-200 group-hover:scale-110'
          }`}>
            <Plus size={32} className="text-white" />
          </div>
        </button>

        {/* Panel de Información del Viaje Activo */}
        {logs.length > 0 ? (
            <div className="animate-in slide-in-from-bottom-4 duration-500">
                <div className="flex items-center justify-between mb-3 px-1">
                    <h3 className="text-xs font-bold text-slate-400 uppercase tracking-wider">Detalle del Servicio</h3>
                    <span className="text-[10px] bg-blue-100 text-blue-800 px-2 py-1 rounded font-bold">ACTIVO</span>
                </div>
                <LogList logs={logs} />
                
                <p className="text-center text-xs text-slate-400 mt-6 max-w-[200px] mx-auto leading-relaxed">
                    Escanee el código de llegada para completar este servicio y limpiar la pantalla.
                </p>
            </div>
        ) : (
            <div className="text-center py-12 px-8">
                <div className="inline-flex items-center justify-center w-20 h-20 rounded-full bg-slate-100 mb-6 text-slate-300">
                    <MapPin size={32} />
                </div>
                <h3 className="text-lg font-bold text-slate-700">Listo para iniciar</h3>
                <p className="text-slate-400 text-sm mt-2 leading-relaxed">
                    Presione el botón superior y escanee el código QR en el punto de salida (CEDI) para registrar un nuevo despacho.
                </p>
            </div>
        )}
      </main>

      {/* Scanner Overlay */}
      {isScanning && (
        <Scanner 
          onScanSuccess={handleScanSuccess} 
          onClose={() => setIsScanning(false)} 
        />
      )}

      {/* Bottom Bar simple */}
      <div className="bg-white border-t border-slate-100 p-4 fixed bottom-0 w-full max-w-md z-30 pb-safe text-center text-[10px] text-slate-300">
         RutaLog System v1.2
      </div>

    </div>
  );
}