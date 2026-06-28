# Wattwise

This workspace contains two Vite + React + TypeScript apps:

- Wattwise_dashboard: a real-time energy monitoring dashboard with charts and AI insights.
- Wattwise_simulator: an appliance simulator that sends usage data to Supabase.

## Structure

- [Wattwise_dashboard](Wattwise_dashboard)
- [Wattwise_simulator](Wattwise_simulator)

## Getting started

1. Install dependencies in each app:
   - `cd Wattwise_dashboard && npm install`
   - `cd Wattwise_simulator && npm install`
2. Create environment files based on the example files if needed.
3. Run each app locally:
   - `cd Wattwise_dashboard && npm run dev`
   - `cd Wattwise_simulator && npm run dev`

## Notes

- Both apps use Vite and expect environment variables for Supabase and Gemini where applicable.
- Build output and local secrets are ignored by Git.
