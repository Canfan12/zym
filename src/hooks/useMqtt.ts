import mqtt, { MqttClient } from 'mqtt';
import { useState, useEffect, useCallback, useRef } from 'react';
import { SensorData, BrokerId } from '../types';

export const BROKERS = [
  {
    id: 0,
    name: "Ably",
    url: "wss://mqtt.ably.io:443", // WSS port
    options: {
      username: "8L-ACg.rmAq2w",
      password: "jV_2ZWFPPBYzVJbqCkDhqf-VzaNMRIXoAdie4u1N5pg",
    }
  },
  {
    id: 1,
    name: "CloudAMQP",
    url: "wss://kingfisher.lmq.cloudamqp.com:443/mqtt", // Common endpoint for Web MQTT on AMQP
    options: {
      username: "ragkazny:ragkazny",
      password: "BBo6dOCdNAfHw16ttzevwO0BgbeAp-ck",
    }
  },
  {
    id: 2,
    name: "Cedalo",
    url: "wss://pf-ibsgd28puwdn8l7vi5y5.cedalo.cloud:443",
    options: {
      username: "Esp",
      password: "a",
    }
  }
];

export function useMqtt() {
  const [client, setClient] = useState<MqttClient | null>(null);
  const [isConnected, setIsConnected] = useState(false);
  const [activeBrokerId, setActiveBrokerId] = useState<BrokerId>(0);
  
  const [sensors, setSensors] = useState<SensorData>({ suhu: '--', kelembaban: '--' });
  // We assume default state is OFF since we don't have a way to poll the ESP32 state right now
  const [relays, setRelays] = useState({ relay1: false, relay2: false, relay3: false, relay4: false });
  const [variasi, setVariasi] = useState<number>(0);

  const clientRef = useRef<MqttClient | null>(null);
  const activeBrokerIdRef = useRef<BrokerId>(0);

  const connect = useCallback((brokerId: BrokerId) => {
    if (clientRef.current) {
      clientRef.current.end();
    }

    const broker = BROKERS[brokerId];
    activeBrokerIdRef.current = brokerId;
    setActiveBrokerId(brokerId);
    setIsConnected(false);

    const clientId = `web-client-${Math.random().toString(16).substr(2, 8)}`;
    
    console.log(`Connecting to MQTT broker ${broker.name}...`);
    const mqttClient = mqtt.connect(broker.url, {
      clientId,
      username: broker.options.username,
      password: broker.options.password,
      reconnectPeriod: 5000, 
      connectTimeout: 10 * 1000,
    });

    mqttClient.on('connect', () => {
      console.log(`Connected to ${broker.name}`);
      setIsConnected(true);
      
      // Subscribe to topics
      mqttClient.subscribe('sensor:suhu');
      mqttClient.subscribe('sensor:kelembaban');
      // Actually, standard ESP32 code doesn't publish relay states back. 
      // But we can subscribe just in case someone else publishes.
      mqttClient.subscribe('kontrol:relay1');
      mqttClient.subscribe('kontrol:relay2');
      mqttClient.subscribe('kontrol:relay3');
      mqttClient.subscribe('kontrol:relay4');
      mqttClient.subscribe('kontrol:variasi');
    });

    mqttClient.on('message', (topic, payload) => {
      const msg = payload.toString();
      if (topic === 'sensor:suhu') {
        setSensors(s => ({ ...s, suhu: msg }));
      } else if (topic === 'sensor:kelembaban') {
        setSensors(s => ({ ...s, kelembaban: msg }));
      } else if (topic.startsWith('kontrol:relay')) {
         const relayNum = topic.replace('kontrol:relay', '');
         setRelays(r => ({ ...r, [`relay${relayNum}`]: msg === 'ON' }));
      } else if (topic === 'kontrol:variasi') {
         if (msg === 'STOP') setVariasi(0);
         else if (msg === '1') setVariasi(1);
         else if (msg === '2') setVariasi(2);
      }
    });

    mqttClient.on('offline', () => {
      console.log('MQTT offline');
      setIsConnected(false);
    });

    mqttClient.on('error', (err) => {
      console.error('MQTT error:', err);
      setIsConnected(false);
    });

    clientRef.current = mqttClient;
    setClient(mqttClient);
  }, []);

  useEffect(() => {
    // Initial connect
    connect(0);
    return () => {
      if (clientRef.current) {
        clientRef.current.end();
      }
    };
  }, [connect]);

  const publish = useCallback((topic: string, message: string) => {
    if (clientRef.current && clientRef.current.connected) {
      clientRef.current.publish(topic, message, { qos: 0, retain: false });
    } else {
      console.warn('Cannot publish, client not connected');
    }
  }, []);

  const switchBroker = useCallback((targetBrokerId: BrokerId) => {
    // 1. Tell ESP over current broker to switch
    publish('kontrol:broker', targetBrokerId.toString());
    
    // 2. Switch our own broker after a short delay
    setTimeout(() => {
      connect(targetBrokerId);
    }, 1000);
  }, [publish, connect]);

  const toggleRelay = useCallback((relayIdx: 1|2|3|4, state: boolean) => {
    // Optimistic update
    setRelays(r => ({ ...r, [`relay${relayIdx}`]: state }));
    publish(`kontrol:relay${relayIdx}`, state ? 'ON' : 'OFF');
  }, [publish]);

  const setVariasiMode = useCallback((mode: 0|1|2) => {
    setVariasi(mode);
    if (mode === 0) publish('kontrol:variasi', 'STOP');
    else publish('kontrol:variasi', mode.toString());
  }, [publish]);

  return {
    isConnected,
    activeBrokerId,
    sensors,
    relays,
    variasi,
    switchBroker,
    toggleRelay,
    setVariasiMode,
    publish
  };
}
