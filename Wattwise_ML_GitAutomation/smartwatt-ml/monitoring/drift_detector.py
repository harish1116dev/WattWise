"""
Smart Watt Drift Detection Module
==================================
Detects distribution drift between:
• Training dataset
• New incoming dataset

Uses:
• PSI (Population Stability Index)
• KS Test (Kolmogorov Smirnov)
• Mean difference %
"""

import numpy as np
from scipy.stats import ks_2samp


class DriftDetector:
    """
    Production drift detection for time-series data.

    Detects when incoming data distribution differs significantly
    from training distribution, indicating model retraining is needed.
    """

    def __init__(self, psi_threshold=0.2, ks_threshold=0.05, mean_shift_threshold=0.15):
        """
        Initialize drift detector with thresholds.

        Args:
            psi_threshold: Population Stability Index threshold (default 0.2)
            ks_threshold: KS test p-value threshold (default 0.05)
            mean_shift_threshold: Mean shift percentage threshold (default 0.15)
        """
        self.psi_threshold = psi_threshold
        self.ks_threshold = ks_threshold
        self.mean_shift_threshold = mean_shift_threshold

    # =============================
    # PSI CALCULATION
    # =============================
    def calculate_psi(self, expected, actual, bins=10):
        """
        Calculate Population Stability Index.

        PSI measures how much a variable's distribution has shifted.
        PSI > 0.2 indicates significant drift.

        Args:
            expected: Training distribution (reference)
            actual: New distribution
            bins: Number of bins for histogram (default 10)

        Returns:
            float: PSI value
        """
        expected_perc, bin_edges = np.histogram(expected, bins=bins)
        actual_perc, _ = np.histogram(actual, bins=bin_edges)

        expected_perc = expected_perc / len(expected)
        actual_perc = actual_perc / len(actual)

        psi = np.sum(
            (actual_perc - expected_perc) *
            np.log((actual_perc + 1e-6) / (expected_perc + 1e-6))
        )

        return psi

    # =============================
    # KS TEST
    # =============================
    def ks_test(self, expected, actual):
        """
        Kolmogorov-Smirnov test for distribution difference.

        Tests if two distributions are significantly different.
        p-value < 0.05 indicates significant difference.

        Args:
            expected: Training distribution
            actual: New distribution

        Returns:
            float: p-value of KS test
        """
        stat, pvalue = ks_2samp(expected, actual)
        return pvalue

    # =============================
    # MEAN SHIFT
    # =============================
    def mean_shift(self, expected, actual):
        """
        Calculate percentage shift in mean.

        Args:
            expected: Training distribution
            actual: New distribution

        Returns:
            float: Percentage shift in mean (0-1)
        """
        mean_old = np.mean(expected)
        mean_new = np.mean(actual)

        shift = abs(mean_new - mean_old) / (abs(mean_old) + 1e-6)

        return shift

    # =============================
    # MAIN DRIFT CHECK
    # =============================
    def check_drift(self, train_series, new_series):
        """
        Check for drift in new data against training data.

        Combines three statistical tests:
        1. PSI (distribution shift)
        2. KS test (distribution difference)
        3. Mean shift (expected value change)

        Args:
            train_series: Training data (reference)
            new_series: New incoming data

        Returns:
            dict: {
                'drift': bool (True if drift detected),
                'psi': float (PSI value),
                'ks_pvalue': float (KS test p-value),
                'mean_shift': float (mean shift percentage)
            }
        """
        psi = self.calculate_psi(train_series, new_series)
        ks_p = self.ks_test(train_series, new_series)
        mean_shift = self.mean_shift(train_series, new_series)

        drift_detected = (
            psi > self.psi_threshold or
            ks_p < self.ks_threshold or
            mean_shift > self.mean_shift_threshold
        )

        return {
            "drift": drift_detected,
            "psi": psi,
            "ks_pvalue": ks_p,
            "mean_shift": mean_shift
        }

    def check_drift_report(self, train_series, new_series):
        """
        Check drift and return human-readable report.

        Args:
            train_series: Training data
            new_series: New data

        Returns:
            dict: Drift results with interpretation
        """
        result = self.check_drift(train_series, new_series)

        report = {
            "drift_detected": result["drift"],
            "metrics": {
                "psi": round(result["psi"], 4),
                "ks_pvalue": round(result["ks_pvalue"], 4),
                "mean_shift_percent": round(result["mean_shift"] * 100, 2)
            },
            "thresholds": {
                "psi_threshold": self.psi_threshold,
                "ks_threshold": self.ks_threshold,
                "mean_shift_threshold": round(self.mean_shift_threshold * 100, 2)
            },
            "interpretation": self._interpret_drift(result)
        }

        return report

    def _interpret_drift(self, result):
        """Generate interpretation of drift metrics."""
        reasons = []

        if result["psi"] > self.psi_threshold:
            reasons.append(f"PSI {result['psi']:.4f} exceeds threshold {self.psi_threshold}")

        if result["ks_pvalue"] < self.ks_threshold:
            reasons.append(f"KS test p-value {result['ks_pvalue']:.4f} indicates distribution shift")

        if result["mean_shift"] > self.mean_shift_threshold:
            reasons.append(f"Mean shifted {result['mean_shift']*100:.2f}%")

        if not reasons:
            return "No significant drift detected - model still valid"

        return " | ".join(reasons)


# =============================
# USAGE EXAMPLE
# =============================

if __name__ == "__main__":
    """Example usage of drift detector."""

    # Create sample data
    np.random.seed(42)
    train_data = np.random.normal(100, 15, 1000)  # Training distribution
    new_data_stable = np.random.normal(100, 15, 100)  # Stable
    new_data_drift = np.random.normal(120, 20, 100)  # Drifted

    detector = DriftDetector()

    # Test 1: No drift
    result_stable = detector.check_drift_report(train_data, new_data_stable)
    print("Test 1 - Stable Data:")
    print(f"  Drift: {result_stable['drift_detected']}")
    print(f"  Metrics: {result_stable['metrics']}")
    print(f"  Interpretation: {result_stable['interpretation']}\n")

    # Test 2: Drift detected
    result_drift = detector.check_drift_report(train_data, new_data_drift)
    print("Test 2 - Drifted Data:")
    print(f"  Drift: {result_drift['drift_detected']}")
    print(f"  Metrics: {result_drift['metrics']}")
    print(f"  Interpretation: {result_drift['interpretation']}")
