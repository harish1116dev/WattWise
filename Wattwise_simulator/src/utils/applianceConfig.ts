import { ApplianceConfig, ApplianceType } from '../types/appliance';

export const applianceConfigs: ApplianceConfig[] = [
  {
    name: 'Light',
    icon: '💡',
    voltage: 230,
    type: 'SIMPLE' as ApplianceType,
    powerParams: {
      minPower: 98,
      maxPower: 102,
    },
  },
  {
    name: 'Fan',
    icon: '🌀',
    voltage: 230,
    type: 'SIMPLE' as ApplianceType,
    powerParams: {
      minPower: 55,
      maxPower: 65,
    },
  },
  {
    name: 'Washing Machine',
    icon: '🧺',
    voltage: 230,
    type: 'CYCLICAL' as ApplianceType,
    powerParams: {
      cycles: [
        { name: 'Fill & Soak', power: 50, duration: 60 },
        { name: 'Wash', power: 800, duration: 180 },
        { name: 'Rinse', power: 150, duration: 120 },
        { name: 'Spin', power: 300, duration: 120 },
        { name: 'Finished', power: 5, duration: 0 },
      ],
    },
  },
  {
    name: 'Refrigerator',
    icon: '🧊',
    voltage: 230,
    type: 'INTERMITTENT' as ApplianceType,
    powerParams: {
      minPower: 0,
      maxPower: 0,
      onPower: 150,
      offPower: 5,
      coolingCycleMinDuration: 300,
      coolingCycleMaxDuration: 600,
      idleCycleMinDuration: 900,
      idleCycleMaxDuration: 1800,
    },
  },
  {
    name: 'Toaster',
    icon: '🍞',
    voltage: 230,
    type: 'SIMPLE' as ApplianceType,
    powerParams: {
      minPower: 800,
      maxPower: 1000,
    },
  },
  {
    name: 'TV',
    icon: '📺',
    voltage: 230,
    type: 'SIMPLE' as ApplianceType,
    powerParams: {
      minPower: 80,
      maxPower: 150,
    },
  },
  {
    name: 'Air Conditioner',
    icon: '❄️',
    voltage: 230,
    type: 'INTERMITTENT' as ApplianceType,
    powerParams: {
      minPower: 0,
      maxPower: 0,
      onPower: 1500,
      offPower: 50,
      coolingCycleMinDuration: 480,
      coolingCycleMaxDuration: 900,
      idleCycleMinDuration: 600,
      idleCycleMaxDuration: 1200,
    },
  },
  {
    name: 'Water Heater',
    icon: '🔥', // Icon changed
    voltage: 230,
    type: 'INTERMITTENT' as ApplianceType,
    powerParams: {
      minPower: 0,
      maxPower: 0,
      onPower: 2500,
      offPower: 0,
      coolingCycleMinDuration: 1800,
      coolingCycleMaxDuration: 3600,
      idleCycleMinDuration: 7200,
      idleCycleMaxDuration: 14400,
    },
  },
  {
    name: 'Dishwasher',
    icon: '🍽️',
    voltage: 230,
    type: 'CYCLICAL' as ApplianceType,
    powerParams: {
      cycles: [
        { name: 'Pre-Rinse', power: 100, duration: 300 },
        { name: 'Wash (Heated)', power: 1800, duration: 1800 },
        { name: 'Rinse', power: 150, duration: 600 },
        { name: 'Dry (Heated)', power: 500, duration: 1200 },
        { name: 'Finished', power: 5, duration: 0 },
      ],
    },
  },
  {
    name: 'Tumble Dryer',
    icon: '💨',
    voltage: 230,
    type: 'CYCLICAL' as ApplianceType,
    powerParams: {
      cycles: [
        { name: 'Tumble', power: 300, duration: 600 },
        { name: 'Heat', power: 2000, duration: 1800 },
        { name: 'Cool Down', power: 100, duration: 300 },
        { name: 'Finished', power: 5, duration: 0 },
      ],
    },
  },
  // --- START OF 2 NEW APPLIANCES (Total 12) ---
  {
    name: 'Microwave',
    icon: '🍿',
    voltage: 230,
    type: 'SIMPLE' as ApplianceType,
    powerParams: {
      minPower: 1000,
      maxPower: 1100,
    },
  },
  {
    name: 'Coffee Maker',
    icon: '☕',
    voltage: 230,
    type: 'INTERMITTENT' as ApplianceType,
    powerParams: {
      minPower: 0, 
      maxPower: 0,
      onPower: 800, // Heating water
      offPower: 20, // Keep-warm plate idle
      coolingCycleMinDuration: 180, // 3 minutes (ON - initial brew/heat)
      coolingCycleMaxDuration: 300, // 5 minutes (ON - initial brew/heat)
      idleCycleMinDuration: 600, // 10 minutes (OFF/low power warming plate)
      idleCycleMaxDuration: 1200, // 20 minutes (OFF/low power warming plate)
    },
  },
];