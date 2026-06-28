# Wattwise ML Git Automation

This folder contains the SmartWatt ML pipeline prepared for GitHub-based automation.

## Contents

- smartwatt-ml/: Python training, prediction, and monitoring pipeline
- GitHub Actions workflow for scheduled daily prediction and weekly training

## Setup

1. Copy `.env.example` to `.env` in the project folder.
2. Fill in your Supabase credentials.
3. Add these repository secrets in GitHub:
   - `SUPABASE_URL`
   - `SUPABASE_KEY`
   - `PROJECT_ID`

## Run locally

```bash
cd smartwatt-ml
pip install -r requirements.txt
python test_pipeline.py
```
