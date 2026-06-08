import React, { useCallback } from 'react';
import { useMqtt, BROKERS } from '../hooks/useMqtt';
import { useVoice } from '../hooks/useVoice';
import { BrokerId } from '../types';
import { Power, Thermometer, Droplets, Mic, MicOff, Settings, Activity, Wifi, WifiOff, Server } from 'lucide-react';

// Standalone speak utility for cleaner cyclic dependencies
const speakText = (text: string) => {
  if ('speechSynthesis' in window) {
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = 'id-ID';
    const voices = window.speechSynthesis.getVoices();
    const idVoice = voices.find(v => v.lang.includes('id'));
    if (idVoice) utterance.voice = idVoice;
    window.speechSynthesis.speak(utterance);
  }
};

export default function Dashboard() {
  const {
    isConnected,
    activeBrokerId,
    sensors,
    relays,
    variasi,
    switchBroker,
    toggleRelay,
    setVariasiMode
  } = useMqtt();

  const handleVoiceCommand = useCallback((command: string) => {
    let handled = false;
    
    // Relay Control
    const relayMatch = command.match(/(nyala|hidup|mati).*relay\s*([1-4])/i);
    if (relayMatch) {
      const action = relayMatch[1].toLowerCase();
      const relayNum = parseInt(relayMatch[2]) as 1 | 2 | 3 | 4;
      const turnOn = action === 'nyala' || action === 'hidup';
      toggleRelay(relayNum, turnOn);
      handled = true;
    }

    if (command.includes('semua relay')) {
      const turnOn = command.includes('nyala') || command.includes('hidup');
      toggleRelay(1, turnOn);
      toggleRelay(2, turnOn);
      toggleRelay(3, turnOn);
      toggleRelay(4, turnOn);
      handled = true;
    }

    // Variasi Control
    if (command.includes('variasi satu') || command.includes('variasi 1')) {
      setVariasiMode(1);
      handled = true;
    } else if (command.includes('variasi dua') || command.includes('variasi 2')) {
      setVariasiMode(2);
      handled = true;
    } else if (command.includes('stop variasi') || command.includes('berhenti')) {
      setVariasiMode(0);
      handled = true;
    }

    // Sensors Info Voice
    if (command.includes('suhu') || command.includes('temperatur')) {
      speakText(`Suhu saat ini adalah ${sensors.suhu} derajat celcius.`);
      handled = true;
    }
    
    if (command.includes('kelembaban') || command.includes('lembab')) {
      speakText(`Kelembaban saat ini adalah ${sensors.kelembaban} persen.`);
      handled = true;
    }

    if (!handled && command !== '' && command !== 'mendengarkan...') {
      console.log('Command not recognized:', command);
    }
  }, [toggleRelay, setVariasiMode, sensors]);

  const { isListening, transcript, toggleListen, isSupported } = useVoice({
    onCommand: handleVoiceCommand
  });

  return (
    <div className="min-h-screen bg-[#09090b] text-zinc-100 p-4 md:p-6 font-sans flex flex-col items-center overflow-x-hidden">
      <div className="w-full max-w-[1024px] flex flex-col gap-6 flex-1">
        
        {/* Header Section */}
        <header className="flex flex-col sm:flex-row justify-between items-start sm:items-center bg-zinc-900/50 border border-zinc-800 p-4 rounded-2xl gap-4">
          <div className="flex items-center gap-4">
            <div className={`w-3 h-3 rounded-full ${isConnected ? 'bg-green-500 animate-pulse' : 'bg-red-500'}`}></div>
            <h1 className="text-xl font-bold tracking-tight text-zinc-100">
              ESP32 MQTT NODE
              <span className="text-zinc-500 font-mono text-sm ml-2 hidden sm:inline-block">#esp32-relay-01</span>
            </h1>
          </div>
          <div className="flex gap-4 sm:gap-8 text-sm font-mono overflow-x-auto w-full sm:w-auto pb-2 sm:pb-0">
            <div className="flex flex-col sm:items-end flex-shrink-0">
              <span className="text-zinc-500 text-[10px] sm:text-xs uppercase">Network</span>
              <span className="text-zinc-200">WiFi / MQTT</span>
            </div>
            <div className="flex flex-col sm:items-end flex-shrink-0">
              <span className="text-zinc-500 text-[10px] sm:text-xs">BROKER_STATUS</span>
              <span className={isConnected ? "text-blue-400" : "text-red-400"}>
                {isConnected ? `CONNECTED: ${BROKERS.find(b => b.id === activeBrokerId)?.name.toUpperCase()}` : 'DISCONNECTED'}
              </span>
            </div>
          </div>
        </header>

        {/* Main Content Grid */}
        <div className="flex-1 grid grid-cols-1 md:grid-cols-12 md:grid-rows-6 gap-4">
          
          {/* Sensor Data: Temperature */}
          <div className="col-span-1 md:col-span-4 md:row-span-3 bg-zinc-900 border border-zinc-800 rounded-3xl p-6 flex flex-col justify-between">
            <div className="flex justify-between items-start">
              <span className="text-zinc-500 font-medium uppercase text-xs tracking-widest">Atmospheric: Temp</span>
              <Thermometer className="w-6 h-6 text-orange-500" />
            </div>
            <div className="mt-6 md:mt-0">
              <div className="text-6xl lg:text-7xl font-light font-mono leading-none">{sensors.suhu}<span className="text-3xl text-zinc-600">°C</span></div>
              <p className="text-zinc-500 text-[11px] sm:text-sm mt-4">Realtime reading</p>
            </div>
          </div>

          {/* Sensor Data: Humidity */}
          <div className="col-span-1 md:col-span-4 md:row-span-3 bg-zinc-900 border border-zinc-800 rounded-3xl p-6 flex flex-col justify-between">
            <div className="flex justify-between items-start">
              <span className="text-zinc-500 font-medium uppercase text-xs tracking-widest">Atmospheric: Hum</span>
              <Droplets className="w-6 h-6 text-blue-500" />
            </div>
            <div className="mt-6 md:mt-0">
              <div className="text-6xl lg:text-7xl font-light font-mono leading-none">{sensors.kelembaban}<span className="text-3xl text-zinc-600">%</span></div>
              <p className="text-zinc-500 text-[11px] sm:text-sm mt-4">Environment monitored</p>
            </div>
          </div>

          {/* Relay Controls */}
          <div className="col-span-1 md:col-span-4 md:row-span-6 bg-zinc-900 border border-zinc-800 rounded-3xl p-6 flex flex-col">
            <span className="text-zinc-500 font-medium uppercase text-xs tracking-widest mb-6">Hardware: Channels</span>
            
            <div className="flex-1 grid grid-cols-1 gap-3">
              {[1, 2, 3, 4].map((num) => {
                const isRelayOn = relays[`relay${num}` as keyof typeof relays];
                return (
                  <button
                    key={num}
                    disabled={variasi !== 0}
                    onClick={() => toggleRelay(num as 1|2|3|4, !isRelayOn)}
                    className={`rounded-2xl p-4 flex items-center justify-between border transition-all duration-300 text-left ${
                      variasi !== 0 ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer hover:border-zinc-700'
                    } ${
                      isRelayOn 
                        ? 'bg-blue-500/10 border-blue-500/50' 
                        : 'bg-zinc-800/40 border-transparent'
                    }`}
                  >
                    <div>
                      <p className={`text-[10px] xl:text-xs font-mono uppercase tracking-widest ${isRelayOn ? 'text-blue-400' : 'text-zinc-500'}`}>Relay {num}</p>
                      <p className={`font-bold text-sm xl:text-base ${isRelayOn ? 'text-blue-50' : 'text-zinc-100'}`}>Channel {['Alpha', 'Beta', 'Gamma', 'Delta'][num - 1]}</p>
                    </div>
                    {/* Visual Pill */}
                    <div className={`w-12 h-6 rounded-full relative transition-colors duration-300 ${isRelayOn ? 'bg-blue-600' : 'bg-zinc-700'}`}>
                      <div className={`absolute top-1 w-4 h-4 rounded-full transition-all duration-300 ${isRelayOn ? 'right-1 bg-white shadow-[0_0_8px_rgba(255,255,255,0.8)]' : 'left-1 bg-zinc-400'}`}></div>
                    </div>
                  </button>
                );
              })}
            </div>

            {/* Variation Modes */}
            <div className="mt-6 p-4 bg-zinc-950 rounded-xl border border-zinc-800">
              <div className="flex justify-between items-center mb-3">
                <p className="text-[10px] text-zinc-600 uppercase tracking-tighter">Variation Modes</p>
                {variasi !== 0 && <span className="w-2 h-2 rounded-full bg-blue-500 animate-pulse"></span>}
              </div>
              <div className="flex gap-2">
                <button 
                  onClick={() => setVariasiMode(1)}
                  className={`flex-1 py-1.5 lg:py-2 rounded-lg text-[10px] lg:text-xs font-bold transition-colors ${
                    variasi === 1 ? 'bg-zinc-800 text-zinc-100' : 'bg-zinc-900 text-zinc-500 hover:bg-zinc-800'
                  }`}
                >
                  MODE 1
                </button>
                <button 
                  onClick={() => setVariasiMode(2)}
                  className={`flex-1 py-1.5 lg:py-2 rounded-lg text-[10px] lg:text-xs font-bold transition-colors ${
                    variasi === 2 ? 'bg-zinc-800 text-zinc-100' : 'bg-zinc-900 text-zinc-500 hover:bg-zinc-800'
                  }`}
                >
                  MODE 2
                </button>
                <button 
                  onClick={() => setVariasiMode(0)}
                  className={`flex-1 py-1.5 lg:py-2 rounded-lg text-[10px] lg:text-xs font-bold transition-colors border ${
                    variasi === 0 ? 'bg-red-900/20 text-red-500 border-red-900/50' : 'bg-zinc-900 text-red-900 border-transparent hover:bg-red-900/10'
                  }`}
                >
                  STOP
                </button>
              </div>
            </div>
          </div>

          {/* Voice Interface Card */}
          <div className="col-span-1 md:col-span-5 md:row-span-3 bg-zinc-900 border border-zinc-800 rounded-3xl p-6 flex flex-col sm:flex-row items-center gap-6">
            <button
              onClick={toggleListen}
              disabled={!isSupported}
              className={`w-20 h-20 sm:w-24 sm:h-24 rounded-full border-4 flex items-center justify-center relative shrink-0 transition-colors ${
                !isSupported ? 'bg-zinc-800 border-zinc-700 cursor-not-allowed opacity-50' :
                isListening ? 'bg-blue-500/20 border-blue-500/40 cursor-pointer' : 'bg-zinc-800/50 border-zinc-700/50 cursor-pointer hover:bg-blue-500/10 hover:border-blue-500/20'
              }`}
            >
              {isListening && <div className="absolute inset-0 bg-blue-500/20 rounded-full animate-ping"></div>}
              {isListening ? <Mic className="w-8 h-8 sm:w-10 sm:h-10 text-blue-400 relative z-10" /> : <MicOff className={`w-8 h-8 sm:w-10 sm:h-10 ${isSupported ? 'text-zinc-500' : 'text-zinc-700'} relative z-10`} />}
            </button>
            <div className="flex-1 w-full flex flex-col text-center sm:text-left">
              <h3 className="text-lg font-bold text-zinc-100">Voice Command</h3>
              <p className="text-zinc-500 text-xs sm:text-sm mb-4">
                {!isSupported ? 'Browser not supported' : isListening ? 'Listening...' : 'Try saying "Nyala relay 2" or "Suhu"'}
              </p>
              <div className="bg-black/40 rounded-lg p-3 border border-zinc-800 font-mono text-[10px] sm:text-xs">
                <p className="text-zinc-600">Last CMD: <span className="text-blue-400">"{transcript || 'Waiting...'}"</span></p>
              </div>
            </div>
          </div>

          {/* Broker Config Card */}
          <div className="col-span-1 md:col-span-3 md:row-span-3 bg-zinc-900 border border-zinc-800 rounded-3xl p-6 flex flex-col">
            <span className="text-zinc-500 font-medium uppercase text-xs tracking-widest mb-4">Active Broker</span>
            <div className="space-y-2 flex-1">
              {BROKERS.map(b => (
                <button
                  key={b.id}
                  onClick={() => switchBroker(b.id as BrokerId)}
                  className={`w-full flex items-center justify-between p-2 lg:p-3 rounded-lg text-left transition-all ${
                    activeBrokerId === b.id 
                      ? 'bg-zinc-800 border-l-4 border-blue-500' 
                      : 'bg-zinc-950 border border-zinc-800 opacity-50 hover:opacity-100'
                  }`}
                >
                  <div className="flex items-center gap-2">
                    <Server className="w-3 h-3 sm:w-4 sm:h-4 text-zinc-400" />
                    <span className="text-xs lg:text-sm">{b.name}</span>
                  </div>
                  {activeBrokerId === b.id && (
                    <span className="text-[9px] lg:text-[10px] bg-blue-500/20 text-blue-400 px-2 py-1 rounded font-bold">ACTIVE</span>
                  )}
                </button>
              ))}
            </div>
          </div>

        </div>
      </div>
    </div>
  );
}
