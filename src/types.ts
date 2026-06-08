export type RelayState = {
  relay1: boolean;
  relay2: boolean;
  relay3: boolean;
  relay4: boolean;
};

export type VariasiMode = 0 | 1 | 2; // 0 = STOP, 1 = Mode 1, 2 = Mode 2

export type SensorData = {
  suhu: string;
  kelembaban: string;
};

export type BrokerId = 0 | 1 | 2;
