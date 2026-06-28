// src/utils/exportCSV.ts

import { ApplianceUsage } from '../lib/supabase';

// NEW FUNCTION: Generates the CSV content string without downloading
export function generateCSVString(data: ApplianceUsage[]): string {
  if (data.length === 0) {
    return 'No data available to export.';
  }

  const headers = [
    'Appliance Name',
    'Status',
    'Voltage (V)',
    'Current (A)',
    'Power (W)',
    'Energy Today (kWh)', 
    'Hours Today',
    'Log Date',
    'Timestamp'
  ];

  const csvContent = [
    headers.join(','),
    ...data.map(row => [
      row.appliance_name,
      row.status,
      row.voltage.toFixed(2),
      row.current.toFixed(2),
      row.power.toFixed(2),
      row.Units_today.toFixed(4), 
      row.hours_today.toFixed(2),
      row.log_date,
      row.created_at
    ].join(','))
  ].join('\n');

  return csvContent;
}

export function exportToCSV(data: ApplianceUsage[], filename: string = 'smart-watt-report.csv') {
  const csvContent = generateCSVString(data); // Use the new function
  
  if (csvContent === 'No data available to export.') {
    alert(csvContent);
    return;
  }

  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const link = document.createElement('a');
  const url = URL.createObjectURL(blob);

  link.setAttribute('href', url);
  link.setAttribute('download', filename);
  link.style.visibility = 'hidden';

  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}