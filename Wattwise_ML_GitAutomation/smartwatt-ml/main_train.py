"""
Main entry point for SmartWatt ML training pipeline.

Usage:
    python main_train.py

This script:
1. Loads environment variables from .env
2. Pulls 6 months of data from Supabase
3. Cleans and prepares features
4. Trains ensemble models
5. Stores predictions back to Supabase
"""

import os
import sys
from dotenv import load_dotenv

# Load environment variables
load_dotenv()

from training.train_pipeline import SmartWattV2
from config.settings import validate_config


def main():
    """Execute the main training pipeline."""
    try:
        print("\n" + "="*60)
        print("🚀 Smart Watt ML Training Pipeline V2.0.0")
        print("="*60 + "\n")
        
        # Validate configuration
        validate_config()
        
        # Get credentials from environment
        URL = os.getenv("SUPABASE_URL")
        KEY = os.getenv("SUPABASE_KEY")
        
        if not URL or not KEY:
            raise ValueError("❌ Missing SUPABASE_URL or SUPABASE_KEY in .env")
        
        # Run training pipeline
        print("\n📋 Starting pipeline steps...\n")
        pipeline = SmartWattV2(URL, KEY)
        pipeline.run()
        
        print("\n" + "="*60)
        print("✅ PIPELINE COMPLETE - All steps successful!")
        print("="*60 + "\n")
        
    except Exception as e:
        print(f"\n❌ Pipeline failed: {e}\n")
        sys.exit(1)


if __name__ == "__main__":
    main()
