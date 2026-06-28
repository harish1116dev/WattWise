# SmartWatt ML Pipeline

Production-grade IoT + ML electricity consumption forecasting system.

![Version](https://img.shields.io/badge/version-v2.0.0-blue)
![Python](https://img.shields.io/badge/python-3.8+-green)
![Status](https://img.shields.io/badge/status-production-success)

## 🎯 What This Does

Smart Watt predicts electricity usage 24/7 using a hybrid ensemble ML model trained on 6 months of historical data from IoT sensors.

**System predicts:**
- ⏳ Next day consumption
- 📅 Next week consumption  
- 📊 Next month consumption

Stores predictions in Supabase and displays on Flutter dashboard.

## 🏗️ Architecture

```
IoT Sensors (PZEM + ESP32)
        ↓
Supabase (Raw Data)
        ↓
This ML Pipeline
  • Pull 6 months data
  • Clean + Feature engineer
  • Train ensemble (SARIMA + XGB + Linear + Meta)
  • Generate forecasts
  • Store predictions
        ↓
Supabase (Predictions Table)
        ↓
Flutter Dashboard
```

## 📋 Project Structure

```
smartwatt-ml/
├── training/
│   └── train_pipeline.py          # Main training orchestration
├── prediction/
│   └── run_daily_prediction.py    # Daily inference
├── monitoring/
│   └── drift_detector.py          # Data drift detection
├── models/                         # (Auto-saved here)
│   └── (*.pkl files)
├── config/
│   └── settings.py                # Configuration loader
├── saved_models/                  # Trained model storage
│   └── (SARIMA, XGB, Linear, Meta)
├── logs/                          # Pipeline execution logs
├── test_pipeline.py               # Local validation script
├── main_train.py                  # Entry point
├── requirements.txt               # Dependencies
├── .env                          # Credentials (gitignored)
└── .github/workflows/
    └── smartwatt-ml.yml          # GitHub Actions automation
```

## 🚀 Quick Start

### 1. Setup Environment

```bash
# Clone and navigate
cd smartwatt-ml

# Install dependencies
pip install -r requirements.txt

# Add credentials (provided)
# Create .env with:
SUPABASE_URL=your_url
SUPABASE_KEY=your_key
PROJECT_ID=your_project_id
```

### 2. Test Pipeline Locally

```bash
# Run comprehensive validation
python test_pipeline.py
```

This tests:
- ✅ Package imports
- ✅ Config loading
- ✅ Supabase connection
- ✅ Data pulling (6 months)
- ✅ Data cleaning
- ✅ Feature engineering
- ✅ Model training
- ✅ Prediction generation

### 3. Run Full Training

```bash
# Executes complete pipeline:
# 1. Pull 6 months data
# 2. Clean + feature engineer
# 3. Train ensemble
# 4. Save models
# 5. Generate predictions
# 6. Push to Supabase

python main_train.py
```

### 4. Daily Predictions

```bash
# Load saved models + generate forecasts
python prediction/run_daily_prediction.py
```

## 📊 Models

**Hybrid Ensemble Forecasting:**

| Model | Weight | Purpose |
|-------|--------|---------|
| **SARIMA** | 40% | Captures seasonal patterns |
| **XGBoost** | 40% | Learns behavioral patterns |
| **Linear** | 20% | Stabilizes extreme predictions |

Final prediction = 0.4×SARIMA + 0.4×XGB + 0.2×Linear

## 🧹 Data Processing

### Step 1: Data Pulling
- Fetches last 6 months from Supabase
- Removes null/duplicate records
- Resamples to hourly frequency

### Step 2: Data Cleaning
- Removes negative power values
- Filters extreme spikes (>95th percentile × 1.5)
- Fills missing timestamps via forward/backward fill

### Step 3: Feature Engineering
Converts raw time-series → ML features:
- `hour`: Hour of day (0-23)
- `day_of_week`: Day indicator (0-6)
- `is_weekend`: Binary weekend flag
- `month`: Month of year (1-12)
- `lag_24h`: Power 24 hours ago
- `lag_7d`: Power 7 days ago
- `rolling_mean_3d`: 3-day rolling average
- `rolling_mean_7d`: 7-day rolling average

## 🤖 Drift Detection

Monitors for significant distribution shifts using:
- **PSI** (Population Stability Index) > 0.2
- **KS Test** (p-value < 0.05)
- **Mean Shift** (> 15%)

Triggers automatic retraining when drift detected.

## ⏰ Automation (GitHub Actions)

### Daily Prediction (11 PM IST)
- Load saved models
- Pull latest 7 days data
- Generate day/week/month forecasts
- Push to Supabase

### Weekly Training (Sunday 11 PM IST)
- Pull 6 months historical data
- Check drift
- Train ensemble models
- Save model artifacts
- Generate forecasts
- Store predictions table

## 📈 Expected Performance

- **RMSE:** ~100-200 Wh (tuned for your home)
- **R²:** 0.75-0.85 (typical 6-month model)
- **MAE:** ~80-150 Wh

(Metrics depend on data quality and sensor calibration)

## 🔧 Configuration

Edit `config/settings.py` to customize:

```python
DATA_LOOKBACK_DAYS = 180          # Training window
TRAIN_TEST_SPLIT = 0.8            # 80/20 split
SARIMA_ORDER = (1, 1, 1)          # ARIMA parameters
SARIMA_SEASONAL_ORDER = (1,1,1,24) # Seasonal parameters
XGB_PARAMS = {...}                 # Gradient boosting config
```

## 📦 Dependencies

```
pandas >= 1.3.0
numpy >= 1.21.0
scikit-learn >= 1.0.0
xgboost >= 1.5.0
statsmodels >= 0.13.0
scipy >= 1.7.0
supabase >= 1.0.0
python-dotenv >= 0.19.0
joblib >= 1.1.0
```

## 🐛 Troubleshooting

**"Missing Supabase credentials"**
```bash
# Check .env file exists with:
echo $SUPABASE_URL
echo $SUPABASE_KEY
```

**"No data found"**
- Verify `appliance_usage` table exists in Supabase
- Check sensor is sending data
- Ensure table has at least 1 week of data

**"Import Error"**
```bash
pip install --upgrade -r requirements.txt
```

**"SARIMA convergence issues"**
- Check data has sufficient history (6+ months)
- Verify no extreme outliers post-cleaning
- Try different SARIMA parameters in config

## 📝 Logs

Pipeline execution logs saved to `logs/` directory with timestamp:
```
logs/pipeline_2026-02-08_23-30-45.log
```

## 🚢 Production Deployment

See `.github/workflows/smartwatt-ml.yml` for GitHub Actions setup:

1. Push code to GitHub
2. Add `SUPABASE_URL` and `SUPABASE_KEY` as secrets
3. Workflows trigger automatically on schedule

## 📞 Support

For issues:
1. Run `python test_pipeline.py` for diagnostics
2. Check Supabase table structure
3. Verify sensor data quality
4. Review logs in `logs/` directory

## 📄 License

Part of SmartWatt IoT + ML Platform

