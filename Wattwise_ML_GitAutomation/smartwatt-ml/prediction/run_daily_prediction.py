"""
Smart Watt Daily Prediction Module
===================================
Loads saved models and generates predictions on latest data.

Runs daily (11 PM IST via GitHub Actions).

Fast inference using pre-trained ensemble.
"""

import os
import joblib
import warnings
warnings.filterwarnings("ignore")

import numpy as np
import pandas as pd

from datetime import datetime, timedelta
from supabase import create_client


# =============================
# CONFIG
# =============================

MODEL_DIR = "saved_models"
MODEL_VERSION = "v2.0.0"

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


# =============================
# PREDICTOR CLASS
# =============================

class SmartWattPredictor:
    """
    Daily prediction engine.

    Loads pre-trained ensemble models and generates predictions
    on the latest available data.
    """

    def __init__(self, url, key, sensor_id="main"):
        """
        Initialize predictor.

        Args:
            url: Supabase URL
            key: Supabase API key
            sensor_id: Sensor identifier (default "main")
        """
        self.supabase = create_client(url, key)
        self.sensor_id = sensor_id
        self.models = None

    # =============================
    # LOAD MODELS
    # =============================
    def load_models(self):
        """Load pre-trained models from disk."""
        print("📦 Loading models...")

        try:
            self.models = {
                "sarima": joblib.load(f"{MODEL_DIR}/sarima_{MODEL_VERSION}.pkl"),
                "xgb": joblib.load(f"{MODEL_DIR}/xgb_{MODEL_VERSION}.pkl"),
                "linear": joblib.load(f"{MODEL_DIR}/linear_{MODEL_VERSION}.pkl"),
                "meta": joblib.load(f"{MODEL_DIR}/meta_{MODEL_VERSION}.pkl"),
            }
            print("✅ Models loaded")
        except FileNotFoundError as e:
            raise Exception(f"❌ Model files not found: {e}. Run training first.")

    # =============================
    # PULL LATEST DATA
    # =============================
    def pull_latest_data(self, days=7):
        """
        Pull last N days of data for features.

        Args:
            days: Days of history to pull (default 7 for lags)

        Returns:
            pd.DataFrame: Cleaned and featured data
        """
        print(f"📥 Pulling last {days} days of data...")

        start_date = datetime.now() - timedelta(days=days)

        res = (
            self.supabase
            .table("appliance_usage")
            .select("*")
            .gte("created_at", start_date.isoformat())
            .execute()
        )

        if not res.data:
            raise Exception("No recent data found")

        df = pd.DataFrame(res.data)
        print(f"✅ Pulled {len(df)} rows")

        return df

    # =============================
    # PREPARE FEATURES
    # =============================
    def prepare_features(self, df):
        """
        Prepare features from latest data.

        Args:
            df: Raw data

        Returns:
            pd.DataFrame: Featured data
        """
        print("⚙️ Preparing features...")

        # Keep only timestamp and power columns
        df["timestamp"] = pd.to_datetime(df["created_at"])
        df = df[["timestamp", "power"]].copy()
        df = df.sort_values("timestamp")

        # Clean
        df = df[df["power"] >= 0]
        df = df.drop_duplicates(subset=["timestamp"])

        # Resample to hourly
        df = df.set_index("timestamp").resample("1H").mean()
        df = df.fillna(method="ffill").fillna(method="bfill")
        df = df.reset_index()

        # Features
        df["hour"] = df["timestamp"].dt.hour
        df["day_of_week"] = df["timestamp"].dt.dayofweek
        df["is_weekend"] = df["day_of_week"].isin([5, 6]).astype(int)
        df["month"] = df["timestamp"].dt.month

        # Use smaller lags for small datasets
        data_size = len(df)
        
        if data_size >= 168:
            df["lag_24h"] = df["power"].shift(24)
            df["lag_7d"] = df["power"].shift(168)
        elif data_size >= 24:
            df["lag_24h"] = df["power"].shift(min(24, data_size // 2))
            df["lag_7d"] = df["power"].shift(min(12, data_size // 3))
        else:
            df["lag_24h"] = df["power"].shift(1)
            df["lag_7d"] = df["power"].shift(1)

        if data_size >= 72:
            df["rolling_mean_3d"] = df["power"].rolling(72).mean()
        elif data_size >= 24:
            df["rolling_mean_3d"] = df["power"].rolling(12).mean()
        else:
            df["rolling_mean_3d"] = df["power"].rolling(3).mean()
        
        if data_size >= 168:
            df["rolling_mean_7d"] = df["power"].rolling(168).mean()
        elif data_size >= 48:
            df["rolling_mean_7d"] = df["power"].rolling(24).mean()
        else:
            df["rolling_mean_7d"] = df["power"].rolling(6).mean()

        df = df.fillna(method="bfill").fillna(method="ffill")
        df = df.dropna(subset=FEATURE_COLS)

        print("✅ Features ready")

        return df

    # =============================
    # PREDICT
    # =============================
    def predict(self, df):
        """
        Generate predictions using ensemble.

        Args:
            df: Featured data

        Returns:
            dict: Predictions (day, week, month)
        """
        print("🔮 Generating predictions...")

        sarima = self.models["sarima"]
        xgb = self.models["xgb"]
        lin = self.models["linear"]
        meta = self.models["meta"]

        # Get latest features
        latest = df[FEATURE_COLS].tail(1).values

        def ensemble_step(sar, xg, li):
            return meta.predict(np.array([[sar, xg, li]]))[0]

        # ---- Next Day ----
        if sarima is not None:
            sar_day = sarima.forecast(24).sum()
        else:
            sar_day = lin.predict(latest)[0] * 24
        
        xgb_day = xgb.predict(latest)[0] * 24
        lin_day = lin.predict(latest)[0] * 24

        day_pred = ensemble_step(sar_day, xgb_day, lin_day)

        # ---- Next Week ----
        if sarima is not None:
            sar_week = sarima.forecast(168).sum()
        else:
            sar_week = lin_day * 7
        
        xgb_week = xgb_day * 7
        lin_week = lin_day * 7

        week_pred = ensemble_step(sar_week, xgb_week, lin_week)

        # ---- Next Month ----
        if sarima is not None:
            sar_month = sarima.forecast(720).sum()
        else:
            sar_month = lin_day * 30
        
        xgb_month = xgb_day * 30
        lin_month = lin_day * 30

        month_pred = ensemble_step(sar_month, xgb_month, lin_month)

        print("✅ Predictions generated")

        return dict(
            day={
                "ensemble": day_pred,
                "prophet": sar_day,
                "xgboost": xgb_day,
                "linear": lin_day
            },
            week={
                "ensemble": week_pred,
                "prophet": sar_week,
                "xgboost": xgb_week,
                "linear": lin_week
            },
            month={
                "ensemble": month_pred,
                "prophet": sar_month,
                "xgboost": xgb_month,
                "linear": lin_month
            }
        )

    # =============================
    # STORE PREDICTIONS
    # =============================
    def push_predictions(self, preds):
        """
        Store predictions in Supabase.

        Args:
            preds: Prediction dict
        """
        print("📤 Pushing predictions...")

        now = datetime.now()
        today = now.date()

        for pred_type, pred_dict in preds.items():
            payload = dict(
                sensor_id=self.sensor_id,
                prediction_date=today.isoformat(),
                prediction_type=pred_type,
                predicted_kwh=float(max(0, pred_dict["ensemble"])),
                prophet_prediction=float(max(0, pred_dict["prophet"])),
                xgboost_prediction=float(max(0, pred_dict["xgboost"])),
                linear_prediction=float(max(0, pred_dict["linear"])),
                confidence_score=0.85,
                model_version=MODEL_VERSION,
                training_date=now.isoformat(),
                created_at=now.isoformat()
            )

            self.supabase.table("predictions").insert(payload).execute()

        print("✅ Predictions stored")

    # =============================
    # RUN PREDICTION
    # =============================
    def run(self):
        """Execute daily prediction pipeline."""
        try:
            self.load_models()
            df = self.pull_latest_data()
            df = self.prepare_features(df)
            preds = self.predict(df)
            self.push_predictions(preds)
            print("✅ Daily prediction complete")
        except Exception as e:
            print(f"❌ Prediction failed: {e}")
            raise


# =============================
# ENTRY POINT
# =============================

def main():
    """Run daily prediction pipeline."""
    URL = os.getenv("SUPABASE_URL")
    KEY = os.getenv("SUPABASE_KEY")

    if not URL or not KEY:
        raise Exception("❌ Missing Supabase credentials")

    SmartWattPredictor(URL, KEY).run()


if __name__ == "__main__":
    main()
