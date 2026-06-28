// src/utils/reportGenerator.ts
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import { ApplianceUsage } from '../lib/supabase';

export const generatePDFReport = (data: ApplianceUsage[], aiSummary: string) => {
  const doc = new jsPDF();
  const date = new Date().toLocaleDateString();

  // Header
  doc.setFontSize(22);
  doc.setTextColor(40, 44, 52);
  doc.text('Smart Watt Energy Audit Report', 14, 22);
  
  doc.setFontSize(10);
  doc.setTextColor(100);
  doc.text(`Generated on: ${date}`, 14, 30);

  // AI Insights Section
  doc.setFontSize(14);
  doc.setTextColor(0, 102, 204);
  doc.text('AI Executive Summary', 14, 45);
  
  doc.setFontSize(11);
  doc.setTextColor(0);
  const splitSummary = doc.splitTextToSize(aiSummary, 180);
  doc.text(splitSummary, 14, 52);

  // Table
  const tableRows = data.map(item => [
    item.appliance_name,
    item.status,
    `${item.power}W`,
    `${item.Units_today} kWh`,
    `${item.hours_today}h`
  ]);

  autoTable(doc, {
    startY: 75,
    head: [['Appliance', 'Status', 'Power', 'Energy Today', 'Hours']],
    body: tableRows,
    theme: 'striped',
    headStyles: { fillColor: [41, 128, 185] }
  });

  doc.save(`SmartWatt-Audit-${date.replace(/\//g, '-')}.pdf`);
};