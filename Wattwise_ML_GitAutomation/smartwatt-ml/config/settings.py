"""
Configuration settings for Smart Watt ML pipeline.
"""

import os
from dotenv import load_dotenv

load_dotenv()

# Database configuration
SUPABASE_URL = os.getenv("SUPABASE_URL", "")
SUPABASE_KEY = os.getenv("SUPABASE_KEY", "")
PROJECT_ID = os.getenv("PROJECT_ID", "")

# Model configuration
MODEL_VERSION = os.getenv("MODEL_VERSION", "v2.0.0")
MODEL_DIR = "saved_models"
SENSOR_ID = os.getenv("SENSOR_ID", "main")

# Feature configuration
FEATURE_COLS = [
    "hour",
    "day_of_week",
    "is_weekend",
    "month",
    "lag_24h",
    "lag_7d",
    "rolling_mean_3d",
    "rolling_mean_7d"
]

# Training configuration
TRAIN_TEST_SPLIT = 0.8
RANDOM_STATE = 42
DATA_LOOKBACK_DAYS = 180  # 6 months

# Time-series configuration
TIME_SERIES_FREQUENCY = "1H"  # Hourly resampling

# Prediction configuration
PREDICTION_HORIZON_DAY = 24  # Hours
PREDICTION_HORIZON_WEEK = 168  # Hours
PREDICTION_HORIZON_MONTH = 720  # Hours

# SARIMA parameters
SARIMA_ORDER = (1, 1, 1)
SARIMA_SEASONAL_ORDER = (1, 1, 1, 24)

# XGBoost parameters
XGB_PARAMS = {
    "n_estimators": 100,
    "learning_rate": 0.1,
    "max_depth": 7,
    "random_state": RANDOM_STATE
}

# Data cleaning thresholds
POWER_QUANTILE_FILTER = 0.95
POWER_SPIKE_MULTIPLIER = 1.5

# Validation
def validate_config():
    """Validate configuration."""
    if not SUPABASE_URL or not SUPABASE_KEY:
        raise ValueError("❌ Missing Supabase credentials. Check .env file.")
    print("✅ Configuration validated")

if __name__ == "__main__":
    validate_config()
