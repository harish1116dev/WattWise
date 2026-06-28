export type ApplianceType = 'SIMPLE' | 'INTERMITTENT' | 'CYCLICAL';

// Define the power parameters for different types of appliances
interface SimplePowerParams {
  minPower: number;
  maxPower: number;
}

interface IntermittentPowerParams extends SimplePowerParams {
  // e.g., for a Refrigerator
  onPower: number; // Power when cooling is ON
  offPower: number; // Power when cooling is OFF/Idle
  coolingCycleMinDuration: number; // Min duration for the cooling cycle (in seconds)
  coolingCycleMaxDuration: number; // Max duration for the cooling cycle (in seconds)
  idleCycleMinDuration: number; // Min duration for the idle cycle (in seconds)
  idleCycleMaxDuration: number; // Max duration for the idle cycle (in seconds)
}

interface CyclicalPowerParams {
  // e.g., for a Washing Machine
  cycles: {
    name: string;
    power: number; // Avg power for the cycle phase
    duration: number; // Duration of the phase (in seconds)
  }[];
}

export type PowerParams = SimplePowerParams | IntermittentPowerParams | CyclicalPowerParams;

export interface ApplianceConfig {
  name: string;
  icon: string;
  voltage: number;
  type: ApplianceType;
  powerParams: PowerParams;
}

// Internal state for complex appliances
type CycleState = {
  currentCycleIndex: number;
  currentCycleStartTime: number;
  isCompleted: boolean;
}

type IntermittentState = {
  isOn: boolean; // Is the cooling/heating element currently on?
  cycleStartTime: number;
  cycleDuration: number;
}

export interface ApplianceState {
  name: string;
  status: 'ON' | 'OFF';
  voltage: number;
  current: number;
  power: number;
  units_today: number; // <-- CHANGED: Now tracks Kilowatt-hours (Units)
  hours_today: number;
  // New state management for realistic simulation
  internalCycleState?: CycleState;
  internalIntermittentState?: IntermittentState;
}

export interface LogEntry {
  status: 'ON' | 'OFF' | 'CYCLE_CHANGE'; // Added CYCLE_CHANGE for better logging
  power: number;
  timestamp: string;
  cycleName?: string; // For cyclical appliances
}