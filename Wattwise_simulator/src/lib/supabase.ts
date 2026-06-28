import { createClient } from '@supabase/supabase-js';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

export const supabase = createClient(supabaseUrl, supabaseAnonKey);

export interface ApplianceUsage {
  id?: string;
  appliance_name: string;
  status: 'ON' | 'OFF';
  voltage: number;
  current: number;
  power: number;
  Units_today: number;
  hours_today: number;
  log_date: string;
  created_at?: string;
}