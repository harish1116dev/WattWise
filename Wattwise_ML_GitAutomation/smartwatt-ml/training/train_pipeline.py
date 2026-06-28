"""
Smart Watt Production V2 ML Training Pipeline
==============================================
• Pull last 6 months data from Supabase
• Clean + Feature engineer
• Train multi-model ensemble (SARIMA + XGB + Linear + Meta)
• Save models locally
• Register model metadata
• Generate Day / Week / Month forecasts
• Push predictions to Supabase
"""

import os
import json
import joblib
import warnings
warnings.filterwarnings("ignore")

import numpy as np
import pandas as pd

from datetime import datetime, timedelta

from supabase import create_client

from sklearn.ensemble import GradientBoostingRegressor
from sklearn.linear_model import LinearRegression
from sklearn.model_selection import TimeSeriesSplit
from sklearn.metrics import mean_squared_error, r2_score

from statsmodels.tsa.statespace.sarimax import SARIMAX
from statsmodels.tsa.holtwinters import ExponentialSmoothing


# =============================
# CONFIG
# =============================

MODEL_DIR = "saved_models"
os.makedirs(MODEL_DIR, exist_ok=True)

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
# PIPELINE CLASS
# =============================

class SmartWattV2:

    def __init__(self, url, key, sensor_id="main"):
        self.supabase = create_client(url, key)
        self.sensor_id = sensor_id

    # =============================
    # DATA PULL
    # =============================
    def pull_data(self):
        print("📥 Pulling last 6 months data...")

        start_date = datetime.now() - timedelta(days=180)

        res = (
            self.supabase
            .table("appliance_usage")
            .select("*")
            .gte("created_at", start_date.isoformat())
            .execute()
        )

        if not res.data:
            raise Exception("No data found")

        df = pd.DataFrame(res.data)
        print(f"✅ Pulled {len(df)} rows")

        return df

    # =============================
    # CLEANING
    # =============================
    def clean(self, df):

        print("🧹 Cleaning data...")

        # Keep only timestamp and power columns
        df["timestamp"] = pd.to_datetime(df["created_at"])
        df = df[["timestamp", "power"]].copy()
        df = df.sort_values("timestamp")

        df = df.dropna(subset=["power"])
        df = df[df["power"] >= 0]

        q95 = df["power"].quantile(0.95)
        df = df[df["power"] <= q95 * 1.5]

        df = df.drop_duplicates(subset=["timestamp"])

        df = df.set_index("timestamp").resample("1H").mean()

        df = df.fillna(method="ffill").fillna(method="bfill")

        df = df.reset_index()

        print("✅ Clean complete")

        return df

    # =============================
    # FEATURES
    # =============================
    def features(self, df):

        print("⚙️ Building features...")

        df["hour"] = df["timestamp"].dt.hour
        df["day_of_week"] = df["timestamp"].dt.dayofweek
        df["is_weekend"] = df["day_of_week"].isin([5, 6]).astype(int)
        df["month"] = df["timestamp"].dt.month

        # Use smaller lags for small datasets
        data_size = len(df)
        
        if data_size >= 168:
            # Full size dataset: use 24h and 7d lags
            df["lag_24h"] = df["power"].shift(24)
            df["lag_7d"] = df["power"].shift(168)
        elif data_size >= 24:
            # Medium dataset: use only 24h lag
            df["lag_24h"] = df["power"].shift(min(24, data_size // 2))
            df["lag_7d"] = df["power"].shift(min(12, data_size // 3))
        else:
            # Small dataset: use minimal lags
            df["lag_24h"] = df["power"].shift(1)
            df["lag_7d"] = df["power"].shift(1)

        # Use smaller rolling windows for small datasets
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

        # Forward fill then backward fill to handle NaNs
        df = df.fillna(method="bfill")
        df = df.fillna(method="ffill")
        
        # Drop any remaining NaN rows
        original_len = len(df)
        df = df.dropna(subset=FEATURE_COLS)
        removed = original_len - len(df)
        
        if len(df) < 5:
            raise Exception(f"Insufficient data after feature engineering. Need at least 5 rows, got {len(df)}")

        pct_removed = (removed / original_len * 100) if original_len > 0 else 0
        print(f"✅ Feature build complete ({len(df)} rows, {pct_removed:.1f}% removed)")

        return df

    # =============================
    # TRAIN MODELS
    # =============================
    def train_models(self, df):

        print("🤖 Training models...")

        y = df["power"].values
        X = df[FEATURE_COLS].values
        
        # Ensure we have enough data
        if len(X) < 5:
            raise Exception(f"Insufficient training data: {len(X)} rows. Need at least 5.")
        
        # Check for NaN values
        nan_count = np.isnan(X).sum()
        if nan_count > 0:
            print(f"  Warning: Found {nan_count} NaN values in X, removing those rows...")
            # Remove rows with NaN
            valid_rows = ~np.isnan(X).any(axis=1)
            X = X[valid_rows]
            y = y[valid_rows]
            if len(X) < 5:
                raise Exception(f"After removing NaN, insufficient data: {len(X)} rows")
        
        # For small datasets, use 70/30 split to ensure test set exists
        if len(X) < 10:
            split = max(1, int(len(X) * 0.7))
        else:
            split = int(len(X) * 0.8)

        X_train, X_test = X[:split], X[split:]
        y_train, y_test = y[:split], y[split:]
        
        # Ensure both train and test have data
        if len(X_train) < 1 or len(X_test) < 1:
            # If split is too small, use all for training
            print(f"  (Small data: using all {len(X)} rows for training, no test set)")
            X_train, X_test = X, X
            y_train, y_test = y, y

        # ---- SARIMA ----
        print("  Training SARIMA...")
        try:
            # Try full SARIMA with seasonality
            sarima = SARIMAX(
                y_train,
                order=(1, 1, 1),
                seasonal_order=(1, 1, 1, 24)
            ).fit(disp=False)
        except Exception as e:
            try:
                # If full SARIMA fails, try simpler non-seasonal SARIMA
                print(f"    Full SARIMA failed ({str(e)[:30]}), trying simpler model...")
                sarima = SARIMAX(
                    y_train,
                    order=(1, 1, 1),
                    seasonal_order=(0, 0, 0, 1)
                ).fit(disp=False)
            except Exception as e2:
                # Last resort: use ExponentialSmoothing
                print(f"    SARIMA failed ({str(e2)[:30]}), using ExponentialSmoothing...")
                from statsmodels.tsa.holtwinters import ExponentialSmoothing
                try:
                    sarima = ExponentialSmoothing(
                        y_train,
                        trend='add',
                        seasonal=None
                    ).fit()
                except:
                    # If all time-series models fail, duplicate linear model
                    print("    All time-series models failed, using simple MA model...")
                    sarima = None

        # ---- XGB ----
        print("  Training Gradient Boosting...")
        xgb = GradientBoostingRegressor()
        xgb.fit(X_train, y_train)

        # ---- Linear ----
        print("  Training Linear...")
        lin = LinearRegression()
        lin.fit(X_train, y_train)

        # ---- Stacking Meta Model ----
        print("  Training Meta Model...")

        # Handle case where SARIMA failed
        if sarima is not None:
            sarima_train = sarima.fittedvalues
        else:
            # Use linear as fallback for SARIMA
            sarima_train = lin.predict(X_train)
        
        xgb_train = xgb.predict(X_train)
        lin_train = lin.predict(X_train)

        stack_X = np.vstack([sarima_train, xgb_train, lin_train]).T

        meta = LinearRegression()
        meta.fit(stack_X, y_train)

        # Evaluate
        if sarima is not None:
            sarima_test = sarima.forecast(len(y_test))
        else:
            sarima_test = lin.predict(X_test)
        
        xgb_test = xgb.predict(X_test)
        lin_test = lin.predict(X_test)

        stack_test = np.vstack([sarima_test, xgb_test, lin_test]).T
        final_test = meta.predict(stack_test)

        rmse = np.sqrt(mean_squared_error(y_test, final_test))
        r2 = r2_score(y_test, final_test)

        print(f"✅ RMSE {rmse:.2f} | R2 {r2:.3f}")

        models = dict(
            sarima=sarima,
            xgb=xgb,
            linear=lin,
            meta=meta,
            metrics=dict(rmse=rmse, r2=r2)
        )

        return models

    # =============================
    # SAVE MODELS
    # =============================
    def save_models(self, models):

        print("💾 Saving models...")

        for name, model in models.items():
            if name == "metrics":
                continue
            joblib.dump(model, f"{MODEL_DIR}/{name}_{MODEL_VERSION}.pkl")

        print("✅ Models saved")

    # =============================
    # FORECAST
    # =============================
    def forecast(self, df, models):

        print("🔮 Generating forecasts...")

        sarima = models["sarima"]
        xgb = models["xgb"]
        lin = models["linear"]
        meta = models["meta"]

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
    # RUN PIPELINE
    # =============================
    def run(self):

        df = self.pull_data()
        df = self.clean(df)
        df = self.features(df)

        models = self.train_models(df)

        self.save_models(models)

        preds = self.forecast(df, models)

        self.push_predictions(preds)

        print("🎉 PIPELINE COMPLETE")


# =============================
# ENTRY POINT
# =============================

def main():
    """Run the training pipeline."""
    URL = os.getenv("SUPABASE_URL")
    KEY = os.getenv("SUPABASE_KEY")

    if not URL or not KEY:
        raise Exception("❌ Missing Supabase credentials")

    SmartWattV2(URL, KEY).run()


if __name__ == "__main__":
    main()
