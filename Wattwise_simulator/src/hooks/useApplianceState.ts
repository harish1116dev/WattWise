// src/hooks/useApplianceState.ts

import { useState, useEffect, useRef } from 'react';
import { ApplianceState, LogEntry, ApplianceType } from '../types/appliance';
import { ApplianceConfig } from '../types/appliance';
import {
  calculateNewStateAndPower,
  calculateCurrent,
  calculateUnitIncrement,
  calculateHoursIncrement,
} from '../utils/powerCalculations';
import { supabase, ApplianceUsage } from '../lib/supabase';

const UPDATE_INTERVAL = 5000; // 5 seconds

// FIX: Updated return type to include status
type InitialUsage = Pick<ApplianceState, 'units_today' | 'hours_today' | 'status'>;

const fetchInitialUsage = async (applianceName: string): Promise<InitialUsage> => {
    const today = new Date().toISOString().split('T')[0];
    
    // Selects the saved status, usage, and hours for the current appliance
    const { data, error } = await supabase
        .from('appliance_usage')
        // FIX: Select the status field along with the usage fields
        .select(`status, "Units_today", hours_today`)
        .eq('appliance_name', applianceName)
        .eq('log_date', today)
        .single(); 

    // PGRST116 means 'No rows found', which is expected if the appliance hasn't run today.
    if (error && error.code !== 'PGRST116') { 
        console.error('Error fetching initial usage:', error);
    }
    
    if (data) {
        // Map the DB field "Units_today" to the internal state field "units_today"
        return {
            status: data.status, // FIX: Return the fetched status
            units_today: data.Units_today || 0,
            hours_today: data.hours_today || 0,
        };
    }

    // Default return status is 'OFF' if no data is found for today
    return { status: 'OFF', units_today: 0, hours_today: 0 };
};


export const useApplianceState = (config: ApplianceConfig) => {
  // Initialize internal state based on appliance type
  const getInitialInternalState = () => {
    const now = Date.now();
    switch (config.type) {
      case 'CYCLICAL':
        return {
          internalCycleState: {
            currentCycleIndex: 0,
            currentCycleStartTime: now,
            isCompleted: false,
          },
        };
      case 'INTERMITTENT':
        return {
          internalIntermittentState: {
            isOn: false,
            cycleStartTime: now,
            cycleDuration: 0, 
          },
        };
      default:
        return {};
    }
  };

  // State to track if initial data has loaded
  const [isInitialLoading, setIsInitialLoading] = useState(true);
  
  // Initial state base (status, units, and hours are set to default/0 initially, updated in useEffect)
  const initialBaseState: ApplianceState = {
    name: config.name,
    status: 'OFF', // Default status, overwritten by DB status in the useEffect below
    voltage: 0,
    current: 0,
    power: 0,
    units_today: 0,
    hours_today: 0,
    ...getInitialInternalState(), 
  };
    
  const [state, setState] = useState<ApplianceState>(initialBaseState);

  const [logs, setLogs] = useState<LogEntry[]>([]);
  const intervalRef = useRef<number | null>(null);

  // *** New useEffect to fetch and initialize state from DB on mount ***
  useEffect(() => {
    fetchInitialUsage(config.name).then(initialUsage => {
        // Merges fetched usage data AND STATUS with the current state values
        setState(prevState => ({
            ...prevState,
            status: initialUsage.status, // FIX: Set the status from the database
            units_today: initialUsage.units_today,
            hours_today: initialUsage.hours_today,
        }));
        setIsInitialLoading(false);
    });
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [config.name]); // Runs only once when the component mounts

  // Updated addLog to handle new log types
  const addLog = (
    status: 'ON' | 'OFF' | 'CYCLE_CHANGE',
    power: number,
    cycleName?: string
  ) => {
    const newLog: LogEntry = {
      status,
      power,
      timestamp: new Date().toLocaleTimeString(),
      cycleName,
    };
    setLogs((prev) => [newLog, ...prev].slice(0, 5));
  };

  const saveToSupabase = async (updatedState: ApplianceState) => {
    try {
      // Destructure and omit internal state before saving
      const { internalCycleState, internalIntermittentState, ...dataToSave } =
        updatedState;

      // Ensure units and hours are saved with the precision specified by the DB schema
      const unitsForDB = parseFloat(dataToSave.units_today.toFixed(3)); // DB schema is numeric(10, 3)
      const hoursForDB = parseFloat(dataToSave.hours_today.toFixed(2)); // DB schema is numeric(6, 2)
      const logDate = new Date().toISOString().split('T')[0]; // YYYY-MM-DD

      const recordData = {
        appliance_name: dataToSave.name,
        status: dataToSave.status,
        voltage: dataToSave.voltage,
        current: dataToSave.current,
        power: dataToSave.power,
        "Units_today": unitsForDB, // Uses quoted PascalCase name
        hours_today: hoursForDB, // Uses 2 decimal places
        log_date: logDate,
      };

      // Insert new record
      const { error: insertError } = await supabase
        .from('appliance_usage')
        .insert([recordData]);

      if (insertError) {
        console.error('Supabase insert error:', insertError);
        console.error('Error details:', JSON.stringify(insertError, null, 2));
      } else {
        console.log(`✓ Logged ${dataToSave.name} - Status: ${dataToSave.status}, Power: ${dataToSave.power}W, Units: ${unitsForDB} kWh`);
      }
    } catch (err) {
      console.error('Failed to save to Supabase:', err);
    }
  };

  const updateReadings = () => {
    setState((prevState) => {
      // This is now based on the potentially loaded status from the DB
      if (prevState.status === 'OFF') return prevState; 

      const { newPower, newInternalState, logEntry } = calculateNewStateAndPower(
        config,
        prevState,
        UPDATE_INTERVAL / 1000
      ); // Pass previous state for complex logic

      const newCurrent = calculateCurrent(newPower, config.voltage);
      const unitIncrement = calculateUnitIncrement(
        newPower,
        UPDATE_INTERVAL / 1000
      );
      const hoursIncrement = calculateHoursIncrement(UPDATE_INTERVAL / 1000);

      const updatedState: ApplianceState = {
        ...prevState,
        ...newInternalState, // Merge new internal state
        voltage: config.voltage,
        current: newCurrent,
        power: newPower,
        units_today: parseFloat( // Retains high internal precision (6)
          (prevState.units_today + unitIncrement).toFixed(6)
        ),
        hours_today: parseFloat(
          (prevState.hours_today + hoursIncrement).toFixed(6) // Retains high internal precision (6)
        ),
      };

      if (logEntry) {
        // Log cycle changes for complex appliances
        addLog(
          logEntry.status || 'CYCLE_CHANGE',
          newPower,
          logEntry.cycleName
        );
      } else {
        // Log regular ON status update
        addLog('ON', newPower);
      }

      saveToSupabase(updatedState);

      return updatedState;
    });
  };

  const toggleStatus = () => {
    setState((prevState) => {
      const newStatus = prevState.status === 'OFF' ? 'ON' : 'OFF';

      let updatedState: ApplianceState;
      let powerAtToggle = 0;

      if (newStatus === 'ON') {
        // When turning ON, units_today and hours_today are preserved from prevState
        const initialInternalState = getInitialInternalState();
        const { newPower, newInternalState } = calculateNewStateAndPower(
          config,
          { ...prevState, ...initialInternalState, status: 'ON' }, // Pass the state with new internal vars
          0 // Interval is 0 at toggle
        );

        powerAtToggle = newPower;
        const newCurrent = calculateCurrent(powerAtToggle, config.voltage);

        updatedState = {
          ...prevState,
          ...newInternalState, // Use the calculated initial internal state
          status: 'ON',
          voltage: config.voltage,
          current: newCurrent,
          power: powerAtToggle,
          // units_today and hours_today are implicitly preserved from prevState here.
        };

        // For cyclical appliances, log the start of the first cycle
        if (config.type === 'CYCLICAL') {
          const params = config.powerParams as {
            cycles: { name: string; power: number; duration: number }[];
          };
          addLog('CYCLE_CHANGE', powerAtToggle, params.cycles[0].name);
        } else {
          addLog('ON', powerAtToggle);
        }

      } else {
        // When turning OFF, units_today and hours_today are preserved from prevState
        powerAtToggle = 0;
        updatedState = {
          ...prevState,
          ...getInitialInternalState(), // Reset internal state
          status: 'OFF',
          voltage: 0,
          current: 0,
          power: 0,
        };
        addLog('OFF', powerAtToggle);
      }

      saveToSupabase(updatedState);

      return updatedState;
    });
  };

  useEffect(() => {
    // Only start the simulation interval if the initial data has loaded AND the status is ON
    if (!isInitialLoading && state.status === 'ON') {
      // Run updateReadings immediately to start the simulation with the correct initial power and state
      updateReadings();
      intervalRef.current = window.setInterval(updateReadings, UPDATE_INTERVAL);
    } else {
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
        intervalRef.current = null;
      }
    }

    // Dependency array includes state.status and isInitialLoading
    return () => {
      if (intervalRef.current) {
        clearInterval(intervalRef.current); 
      }
    };
  }, [state.status, isInitialLoading]); // Added isInitialLoading here

  return { state, logs, toggleStatus, isInitialLoading };
};