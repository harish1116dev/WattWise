// src/utils/prediction.ts

/**
 * Predicts the next usage value using a simple linear extrapolation
 * based on the average change of the last N data points.
 *
 * @param historicalValues An array of numbers representing historical usage (e.g., kWh).
 * @param periodsToConsider The number of most recent periods (weeks/months) to use for trend calculation.
 * @returns The predicted next value (number).
 */
export function predictNextUsage(historicalValues: number[], periodsToConsider: number = 3): number {
    if (historicalValues.length === 0) {
        return 0; // Cannot predict without data
    }
    
    // 1. Get the slice of data to analyze (the last N periods)
    // Use Math.max to ensure we don't slice more than available data
    const startIndex = Math.max(0, historicalValues.length - periodsToConsider);
    const trendData = historicalValues.slice(startIndex);

    // If there's only one data point, we can't calculate a change/trend, 
    // so the best prediction is the last value itself.
    if (trendData.length <= 1) {
        return historicalValues[historicalValues.length - 1];
    }

    // 2. Calculate the total change across the trend data
    let totalChange = 0;
    for (let i = 1; i < trendData.length; i++) {
        totalChange += trendData[i] - trendData[i - 1];
    }

    // 3. Calculate the average change per period
    // The divisor is (number of periods - 1) because the change is calculated between points.
    const averageChange = totalChange / (trendData.length - 1);

    // 4. Extrapolate the next value
    const lastValue = historicalValues[historicalValues.length - 1];
    const predictedValue = lastValue + averageChange;

    // Ensure the prediction is not negative (usage cannot be less than 0)
    return Math.max(0, predictedValue);
}