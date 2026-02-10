
import React, { useState, useEffect, useCallback, useRef } from 'react';
import { fetchWeather } from './services/weatherService';
import { generateAlertMessage } from './services/geminiService';
import { sendWhatsAppMessage } from './services/whatsappService';
import { WeatherData, LogEntry, ApiSettings } from './types';
import { 
  Thermometer, 
  AlertTriangle, 
  Send, 
  History, 
  RefreshCcw,
  FlameKindling,
  Sparkles,
  Settings2,
  X,
  Clock,
  Zap,
  Cloud
} from 'lucide-react';

const DAYS_OF_WEEK = [
  { label: 'Dom', value: 0 },
  { label: 'Seg', value: 1 },
  { label: 'Ter', value: 2 },
  { label: 'Qua', value: 3 },
  { label: 'Qui', value: 4 },
  { label: 'Sex', value: 5 },
  { label: 'Sáb', value: 6 }
];

const App: React.FC = () => {
  const [weather, setWeather] = useState<WeatherData | null>(null);
  const [logs, setLogs] = useState<LogEntry[]>([]);
  const [generatedMessage, setGeneratedMessage] = useState<string>("");
  const [isProcessing, setIsProcessing] = useState<boolean>(false);
  const [showSettings, setShowSettings] = useState(false);
  const [activeTab, setActiveTab] = useState<'local' | 'cloud'>('local');
  
  const [settings, setSettings] = useState<ApiSettings>(() => {
    const saved = localStorage.getItem('firecheck_settings_v2');
    return saved ? JSON.parse(saved) : {
      token: 'fb010907-9651-4cac-90a8-479c87d345cb',
      number: '5573998102223',
      scheduleEnabled: false,
      scheduleTime: '08:00',
      scheduleDays: [1, 2, 3, 4, 5],
      lastSentDate: null
    };
  });

  const settingsRef = useRef(settings);
  useEffect(() => {
    settingsRef.current = settings;
    localStorage.setItem('firecheck_settings_v2', JSON.stringify(settings));
  }, [settings]);

  const addLog = useCallback((message: string, type: 'success' | 'error' | 'info' = 'info') => {
    const newLog: LogEntry = {
      timestamp: new Date().toLocaleTimeString(),
      message,
      type
    };
    setLogs(prev => [newLog, ...prev].slice(0, 15));
  }, []);

  const handleRunProcess = useCallback(async (isAuto = false) => {
    if (isProcessing) return;
    setIsProcessing(true);
    try {
      const modeText = isAuto ? "[AUTOMÁTICO]" : "[MANUAL]";
      addLog(`${modeText} Iniciando rotina...`, 'info');
      
      const data = await fetchWeather();
      setWeather(data);
      
      const message = await generateAlertMessage(data);
      setGeneratedMessage(message);
      
      await sendWhatsAppMessage(message, settingsRef.current.token, settingsRef.current.number);
      
      addLog(`${modeText} Alerta enviado com sucesso!`, 'success');
      
      if (isAuto) {
        setSettings(prev => ({
          ...prev,
          lastSentDate: new Date().toISOString().split('T')[0]
        }));
      }
    } catch (error: any) {
      addLog(`Erro: ${error.message}`, 'error');
    } finally {
      setIsProcessing(false);
    }
  }, [isProcessing, addLog]);

  useEffect(() => {
    const checkSchedule = () => {
      const { scheduleEnabled, scheduleTime, scheduleDays, lastSentDate } = settingsRef.current;
      if (!scheduleEnabled) return;
      const now = new Date();
      const currentDay = now.getDay();
      const currentTime = now.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit', hour12: false });
      const todayDate = now.toISOString().split('T')[0];
      if (scheduleDays.includes(currentDay) && currentTime === scheduleTime && lastSentDate !== todayDate && !isProcessing) {
        handleRunProcess(true);
      }
    };
    const interval = setInterval(checkSchedule, 30000);
    return () => clearInterval(interval);
  }, [handleRunProcess, isProcessing]);

  const risk = weather ? (weather.max >= 32 ? { label: 'RISCO CRÍTICO', color: 'text-red-600', bg: 'bg-red-50', border: 'border-red-100' } : weather.max >= 28 ? { label: 'RISCO ALTO', color: 'text-orange-600', bg: 'bg-orange-50', border: 'border-orange-100' } : { label: 'RISCO NORMAL', color: 'text-green-600', bg: 'bg-green-50', border: 'border-green-100' }) : null;

  return (
    <div className="min-h-screen bg-[#F8FAFC] pb-12 antialiased">
      <header className="bg-white border-b border-slate-200 sticky top-0 z-20">
        <div className="max-w-4xl mx-auto px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="bg-orange-600 p-2 rounded-xl shadow-lg shadow-orange-100">
              <FlameKindling className="text-white w-5 h-5" />
            </div>
            <div>
              <h1 className="text-lg font-black text-slate-800 leading-tight">FireCheck <span className="text-orange-600">Forestry</span></h1>
              <p className="text-[9px] font-bold text-slate-400 uppercase tracking-widest">Monitoramento Profissional</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button onClick={() => setShowSettings(true)} className="p-3 rounded-2xl bg-slate-50 text-slate-400 hover:bg-slate-100 transition-all border border-slate-200">
              <Settings2 className="w-5 h-5" />
            </button>
            <button onClick={() => handleRunProcess(false)} disabled={isProcessing} className={`flex items-center gap-2 px-6 py-3 rounded-2xl font-bold transition-all shadow-xl active:scale-95 ${isProcessing ? 'bg-slate-100 text-slate-400' : 'bg-slate-900 text-white hover:bg-black shadow-slate-200'}`}>
              {isProcessing ? <RefreshCcw className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
              {isProcessing ? 'Enviando...' : 'Testar Agora'}
            </button>
          </div>
        </div>
      </header>

      {/* Modal de Configurações */}
      {showSettings && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-md z-50 flex items-center justify-center p-4">
          <div className="bg-white w-full max-w-2xl rounded-[2.5rem] shadow-2xl p-8 border border-slate-100 overflow-hidden flex flex-col max-h-[90vh]">
            <div className="flex justify-between items-center mb-6">
              <h2 className="text-xl font-black text-slate-800">Configurações do Sistema</h2>
              <button onClick={() => setShowSettings(false)} className="p-2 hover:bg-slate-100 rounded-full">
                <X className="w-6 h-6 text-slate-400" />
              </button>
            </div>

            <div className="flex gap-2 mb-8 bg-slate-50 p-1.5 rounded-2xl">
              <button 
                onClick={() => setActiveTab('local')}
                className={`flex-1 py-3 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all ${activeTab === 'local' ? 'bg-white shadow-sm text-slate-900' : 'text-slate-400 hover:text-slate-600'}`}
              >
                <div className="flex items-center justify-center gap-2">
                  <Zap className="w-3 h-3" /> Automação Local
                </div>
              </button>
              <button 
                onClick={() => setActiveTab('cloud')}
                className={`flex-1 py-3 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all ${activeTab === 'cloud' ? 'bg-white shadow-sm text-slate-900' : 'text-slate-400 hover:text-slate-600'}`}
              >
                <div className="flex items-center justify-center gap-2">
                  <Cloud className="w-3 h-3" /> Automação em Nuvem (24h)
                </div>
              </button>
            </div>

            <div className="flex-1 overflow-y-auto pr-2 custom-scrollbar space-y-8">
              {activeTab === 'local' ? (
                <>
                  <section className="space-y-4">
                    <h3 className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Credenciais Ativas</h3>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div className="space-y-1.5">
                        <label className="text-[9px] font-bold text-slate-500 uppercase ml-1">Token UAZAPI</label>
                        <input type="text" value={settings.token} onChange={(e) => setSettings({...settings, token: e.target.value})} className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 text-sm font-bold focus:ring-2 focus:ring-orange-500/20 outline-none" />
                      </div>
                      <div className="space-y-1.5">
                        <label className="text-[9px] font-bold text-slate-500 uppercase ml-1">Número Destino</label>
                        <input type="text" value={settings.number} onChange={(e) => setSettings({...settings, number: e.target.value})} className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 text-sm font-bold focus:ring-2 focus:ring-orange-500/20 outline-none" />
                      </div>
                    </div>
                  </section>

                  <section className="space-y-4">
                    <div className="flex items-center justify-between">
                      <h3 className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Agendamento no Navegador</h3>
                      <button onClick={() => setSettings({...settings, scheduleEnabled: !settings.scheduleEnabled})} className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${settings.scheduleEnabled ? 'bg-orange-600' : 'bg-slate-200'}`}>
                        <span className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${settings.scheduleEnabled ? 'translate-x-6' : 'translate-x-1'}`} />
                      </button>
                    </div>
                    <div className={`space-y-4 ${!settings.scheduleEnabled && 'opacity-30 pointer-events-none'}`}>
                      <div>
                        <label className="text-[9px] font-bold text-slate-500 uppercase mb-2 block">Dias da Semana</label>
                        <div className="flex flex-wrap gap-2">
                          {DAYS_OF_WEEK.map(d => (
                            <button key={d.value} onClick={() => {
                              const days = settings.scheduleDays.includes(d.value) ? settings.scheduleDays.filter(x => x !== d.value) : [...settings.scheduleDays, d.value];
                              setSettings({...settings, scheduleDays: days});
                            }} className={`px-3 py-2 rounded-lg text-[9px] font-black border transition-all ${settings.scheduleDays.includes(d.value) ? 'bg-slate-900 text-white' : 'bg-white text-slate-400'}`}>{d.label}</button>
                          ))}
                        </div>
                      </div>
                      <div className="max-w-[120px]">
                        <label className="text-[9px] font-bold text-slate-500 uppercase mb-2 block">Hora do Envio</label>
                        <input type="time" value={settings.scheduleTime} onChange={(e) => setSettings({...settings, scheduleTime: e.target.value})} className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 text-sm font-black" />
                      </div>
                    </div>
                  </section>
                </>
              ) : (
                <div className="space-y-6">
                  <div className="p-6 bg-blue-50 rounded-[2rem] border border-blue-100">
                    <h3 className="text-blue-900 font-black text-sm mb-2 flex items-center gap-2">
                      <Cloud className="w-5 h-5" /> Automação em Nuvem Gratuita
                    </h3>
                    <p className="text-blue-800/70 text-xs leading-relaxed font-medium">
                      Para que os alertas funcionem **sem que você precise deixar esta aba aberta**, utilize o GitHub Actions. 
                      Isso rodará o script nos servidores do GitHub todos os dias automaticamente.
                    </p>
                  </div>
                  
                  <div className="space-y-4">
                    <h4 className="text-[10px] font-black text-slate-500 uppercase tracking-widest">Como configurar (3 passos):</h4>
                    <ol className="space-y-3 text-xs font-bold text-slate-600">
                      <li className="flex gap-3 items-start">
                        <span className="w-5 h-5 bg-slate-900 text-white flex items-center justify-center rounded-full shrink-0 text-[10px]">1</span>
                        <span>Crie um repositório no **GitHub** e envie os arquivos deste projeto.</span>
                      </li>
                      <li className="flex gap-3 items-start">
                        <span className="w-5 h-5 bg-slate-900 text-white flex items-center justify-center rounded-full shrink-0 text-[10px]">2</span>
                        <span>No GitHub, vá em **Settings > Secrets > Actions** e adicione as chaves: 
                          <code className="block mt-1 p-2 bg-slate-100 rounded text-[10px] text-orange-600">
                            GEMINI_API_KEY, UAZAPI_TOKEN, DEST_NUMBER
                          </code>
                        </span>
                      </li>
                      <li className="flex gap-3 items-start">
                        <span className="w-5 h-5 bg-slate-900 text-white flex items-center justify-center rounded-full shrink-0 text-[10px]">3</span>
                        <span>O arquivo <code className="text-orange-600">.github/workflows/fire_alert.yml</code> já está pronto e cuidará de agendar o envio todos os dias às 08:00.</span>
                      </li>
                    </ol>
                  </div>
                </div>
              )}
            </div>

            <button onClick={() => setShowSettings(false)} className="w-full mt-8 bg-slate-900 text-white font-black py-4 rounded-2xl hover:bg-black transition-all shadow-xl shadow-slate-200 uppercase tracking-widest text-[11px]">
              Confirmar e Fechar
            </button>
          </div>
        </div>
      )}

      <main className="max-w-4xl mx-auto px-6 mt-10 grid grid-cols-1 md:grid-cols-2 gap-8">
        <section className="space-y-6">
          <div className="bg-white p-8 rounded-[2.5rem] shadow-sm border border-slate-100 relative overflow-hidden group">
             <div className="absolute -top-12 -right-12 w-48 h-48 bg-orange-500/5 rounded-full blur-3xl group-hover:bg-orange-500/10 transition-all" />
            
            <div className="flex justify-between items-start mb-10 relative z-10">
              <div>
                <h2 className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] mb-1">LOCALIZAÇÃO OPERACIONAL</h2>
                <p className="text-2xl font-black text-slate-800 tracking-tight">Teixeira de Freitas, BA</p>
              </div>
              {risk && (
                <div className={`px-4 py-2 rounded-xl text-[10px] font-black border ${risk.bg} ${risk.color} ${risk.border} shadow-sm`}>
                  {risk.label}
                </div>
              )}
            </div>

            {weather && (
              <div className="grid grid-cols-2 gap-4 relative z-10">
                <div className="bg-slate-50 p-6 rounded-[2rem] border border-slate-100">
                  <div className="flex items-center gap-2 text-blue-500 mb-2">
                    <Thermometer className="w-4 h-4" />
                    <span className="text-[10px] font-black uppercase tracking-widest">Mínima</span>
                  </div>
                  <p className="text-3xl font-black text-slate-800 tracking-tighter">{weather.min.toFixed(1)}°C</p>
                </div>
                <div className="bg-slate-50 p-6 rounded-[2rem] border border-slate-100">
                  <div className="flex items-center gap-2 text-orange-500 mb-2">
                    <Thermometer className="w-4 h-4" />
                    <span className="text-[10px] font-black uppercase tracking-widest">Máxima</span>
                  </div>
                  <p className="text-3xl font-black text-slate-800 tracking-tighter">{weather.max.toFixed(1)}°C</p>
                </div>
              </div>
            )}
            
            <div className="mt-8 p-5 bg-amber-50 rounded-2xl border border-amber-100 flex items-start gap-4">
              <AlertTriangle className="w-5 h-5 text-amber-500 shrink-0 mt-0.5" />
              <p className="text-[11px] font-bold text-amber-800 leading-relaxed">
                RECOMENDAÇÃO: Com temperaturas superiores a 28°C, a limpeza técnica de palha e resíduos deve ser realizada em cada troca de turno.
              </p>
            </div>
          </div>

          <div className="bg-white rounded-[2rem] shadow-sm border border-slate-100 overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-50 bg-slate-50/50">
              <h3 className="font-black text-slate-500 text-[10px] uppercase tracking-widest flex items-center gap-2">
                <History className="w-3 h-3" /> Histórico de Monitoramento
              </h3>
            </div>
            <div className="max-h-[300px] overflow-y-auto">
              {logs.length === 0 ? (
                <div className="p-12 text-center">
                  <p className="text-[10px] font-black text-slate-300 uppercase">Aguardando primeira execução...</p>
                </div>
              ) : (
                logs.map((log, i) => (
                  <div key={i} className="px-6 py-4 flex gap-4 items-start border-b border-slate-50 last:border-0 hover:bg-slate-50/50 transition-colors">
                    <div className={`mt-1.5 w-2 h-2 rounded-full shrink-0 ${log.type === 'success' ? 'bg-green-500 shadow-[0_0_10px_rgba(34,197,94,0.4)]' : log.type === 'error' ? 'bg-red-500' : 'bg-slate-300'}`} />
                    <div className="flex-1">
                      <p className="text-[11px] font-bold text-slate-700 leading-tight mb-1">{log.message}</p>
                      <span className="text-[9px] font-black text-slate-300 uppercase">{log.timestamp}</span>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </section>

        <section className="flex flex-col min-h-[500px]">
          <div className="bg-slate-900 p-8 rounded-[3rem] shadow-2xl flex-1 flex flex-col relative border-4 border-slate-800 overflow-hidden">
            <div className="absolute top-0 right-0 p-8 opacity-10">
              <Sparkles className="w-16 h-16 text-white" />
            </div>

            <div className="flex items-center gap-3 mb-8">
              <div className="p-2 bg-blue-500 rounded-xl">
                <Sparkles className="w-4 h-4 text-white" />
              </div>
              <h3 className="font-black text-white text-[10px] uppercase tracking-widest">Visualização do Boletim</h3>
            </div>
            
            <div className="flex-1 overflow-y-auto custom-scrollbar pr-3">
              {isProcessing && !generatedMessage ? (
                <div className="h-full flex flex-col items-center justify-center gap-6 text-center animate-pulse">
                  <div className="w-16 h-16 border-4 border-white/5 border-t-orange-500 rounded-full animate-spin" />
                  <p className="text-[10px] font-black text-white uppercase tracking-[0.3em]">IA Processando Alertas...</p>
                </div>
              ) : generatedMessage ? (
                <div className="text-slate-300 font-medium text-[13px] leading-relaxed whitespace-pre-wrap font-sans selection:bg-orange-500/30">
                  {generatedMessage}
                </div>
              ) : (
                <div className="h-full flex flex-col items-center justify-center text-center p-8 opacity-20">
                  <Send className="w-12 h-12 text-white mb-6" />
                  <p className="text-[10px] font-black text-white uppercase tracking-widest leading-relaxed">Clique em "Enviar Agora" para gerar o boletim via IA.</p>
                </div>
              )}
            </div>

            <div className="mt-8 pt-8 border-t border-white/5 space-y-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse" />
                  <span className="text-[9px] font-black text-slate-500 uppercase tracking-widest tracking-[0.2em]">Monitor Online</span>
                </div>
                <div className="px-3 py-1 bg-white/5 rounded-lg border border-white/5 text-[9px] font-black text-slate-400">GEMINI-3.0-FLASH</div>
              </div>
            </div>
          </div>
        </section>
      </main>

      <footer className="max-w-4xl mx-auto px-6 mt-16 text-center space-y-3">
        <div className="flex items-center justify-center gap-4 opacity-30">
          <div className="h-px w-12 bg-slate-400" />
          <p className="text-[10px] font-black text-slate-400 uppercase tracking-[0.5em]">TEIXEIRA DE FREITAS • BA</p>
          <div className="h-px w-12 bg-slate-400" />
        </div>
        <p className="text-[8px] font-bold text-slate-300 uppercase tracking-widest">
          Sistema Inteligente de Prevenção de Incêndios Florestais
        </p>
      </footer>
    </div>
  );
};

export default App;
