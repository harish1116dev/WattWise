import {
  ApplianceConfig,
  ApplianceState,
  ApplianceType,
  PowerParams,
  LogEntry,
} from '../types/appliance';

// Helper to generate a random number within a range (inclusive)
const randomBetween = (min: number, max: number): number => {
  return min + Math.random() * (max - min);
};

// --- Power Calculation Core Logic ---

// Determines the new power and the next internal state based on appliance type
export const calculateNewStateAndPower = (
  config: ApplianceConfig,
  prevState: ApplianceState,
  intervalSeconds: number
): {
  newPower: number;
  newInternalState: Pick<ApplianceState, 'internalCycleState' | 'internalIntermittentState'>;
  logEntry?: Partial<LogEntry>;
} => {
  const { type, powerParams } = config;
  const now = Date.now();
  let newPower = 0;
  let newInternalState: Pick<
    ApplianceState,
    'internalCycleState' | 'internalIntermittentState'
  > = {};
  let logEntry: Partial<LogEntry> | undefined = undefined;

  switch (type) {
    case 'SIMPLE': {
      const params = powerParams as { minPower: number; maxPower: number };
      newPower = Math.round(randomBetween(params.minPower, params.maxPower));
      break;
    }

    case 'INTERMITTENT': {
      const params = powerParams as {
        onPower: number;
        offPower: number;
        coolingCycleMinDuration: number;
        coolingCycleMaxDuration: number;
        idleCycleMinDuration: number;
        idleCycleMaxDuration: number;
      };

      const currentState = prevState.internalIntermittentState || {
        isOn: false,
        cycleStartTime: now,
        cycleDuration: randomBetween(
          params.idleCycleMinDuration,
          params.idleCycleMaxDuration
        ) * 1000, // Duration in milliseconds
      };

      let { isOn, cycleStartTime, cycleDuration } = currentState;

      // Check if the current cycle has completed
      if (now - cycleStartTime >= cycleDuration) {
        // Toggle the state (ON -> OFF or OFF -> ON)
        isOn = !isOn;
        cycleStartTime = now;

        if (isOn) {
          // Starting a cooling cycle (high power)
          cycleDuration =
            randomBetween(params.coolingCycleMinDuration, params.coolingCycleMaxDuration) *
            1000;
        } else {
          // Starting an idle cycle (low power)
          cycleDuration =
            randomBetween(params.idleCycleMinDuration, params.idleCycleMaxDuration) *
            1000;
        }

        logEntry = { status: 'CYCLE_CHANGE', cycleName: isOn ? 'Cooling ON' : 'Idle OFF' };
      }

      newPower = isOn ? params.onPower : params.offPower;
      newInternalState.internalIntermittentState = { isOn, cycleStartTime, cycleDuration };
      break;
    }

    case 'CYCLICAL': {
      const params = powerParams as {
        cycles: { name: string; power: number; duration: number }[];
      };
      const { cycles } = params;

      // Initialize or get current cycle state
      const currentState = prevState.internalCycleState || {
        currentCycleIndex: 0,
        currentCycleStartTime: now,
        isCompleted: false,
      };

      let { currentCycleIndex, currentCycleStartTime, isCompleted } = currentState;
      let currentCycle = cycles[currentCycleIndex];

      if (isCompleted) {
        // Appliance is done, stick to the lowest power (last cycle's power)
        newPower = currentCycle.power;
      } else if (now - currentCycleStartTime >= currentCycle.duration * 1000) {
        // Move to the next cycle
        currentCycleIndex++;
        
        if (currentCycleIndex < cycles.length) {
            currentCycleStartTime = now; // Reset timer for the new cycle
            currentCycle = cycles[currentCycleIndex];
            logEntry = { status: 'CYCLE_CHANGE', cycleName: currentCycle.name };
        } else {
          // Cycle completed
          isCompleted = true;
          // The last cycle in the list is the 'Finished' state power
          currentCycle = cycles[cycles.length - 1]; 
          logEntry = { status: 'CYCLE_CHANGE', cycleName: 'Cycle Completed' };
        }
        
        newPower = currentCycle.power;
      } else {
        // Still in the current cycle
        newPower = currentCycle.power;
      }

      // Add a slight random fluctuation to the power within the cycle
      newPower = Math.round(newPower + randomBetween(-0.05 * newPower, 0.05 * newPower));
      newInternalState.internalCycleState = {
        currentCycleIndex,
        currentCycleStartTime,
        isCompleted,
      };
      break;
    }
  }

  // Ensure power is not negative due to random fluctuation in CYCLICAL logic
  newPower = Math.max(0, newPower);

  // Add a small fluctuation to all power readings for realism
  newPower = Math.round(newPower + randomBetween(-1, 1));
  
  return { newPower, newInternalState, logEntry };
};

// --- Utility Functions ---

export const calculateCurrent = (power: number, voltage: number): number => {
  return parseFloat((power / voltage).toFixed(2));
};

// power is in Watts (W)
// intervalSeconds is in seconds (s)
// Unit increment is in Kilowatt-hours (kWh)
export const calculateUnitIncrement = (power: number, intervalSeconds: number): number => {
  // W * s / (3600 s/h * 1000 W/kW) = kWh
  // 3600 * 1000 = 3600000
  return parseFloat(((power * intervalSeconds) / 3600000).toFixed(6));
};

// intervalSeconds is in seconds (s)
// Hours increment is in hours (h)
export const calculateHoursIncrement = (intervalSeconds: number): number => {
  return parseFloat((intervalSeconds / 3600).toFixed(6));
};