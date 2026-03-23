import { multiScaleDecomposition, upsample } from './wavelets';

export interface SentimentData {
  score: number; // -1 to 1
  label: 'positive' | 'negative' | 'neutral';
  headline: string;
  source: string;
}

export interface EconomicIndicators {
  inflation: number;
  interestRate: number;
  gdpGrowth: number;
  dxy: number; // US Dollar Index
}

export interface ValidationMetric {
  fold: number;
  rmse: number;
  mae: number;
}

export interface ForecastResult {
  historical: { timestamp: string; price: number }[];
  forecast: { timestamp: string; price: number; confidence: [number, number] }[];
  decomposition: {
    name: string;
    data: number[];
    forecast: number[];
  }[];
  attentionWeights: number[];
  sentimentImpact: number;
  macroImpact: number;
  validation: {
    avgRmse: number;
    avgMae: number;
    folds: ValidationMetric[];
  };
}

/**
 * Performs time-series cross-validation using a sliding window approach.
 */
export function crossValidate(
  data: number[],
  sentiment: SentimentData[],
  indicators: EconomicIndicators,
  windowSize: number = 30,
  forecastHorizon: number = 7
): { avgRmse: number; avgMae: number; folds: ValidationMetric[] } {
  const folds: ValidationMetric[] = [];
  const step = 7;
  
  for (let i = 0; i <= data.length - windowSize - forecastHorizon; i += step) {
    const trainData = data.slice(i, i + windowSize);
    const testData = data.slice(i + windowSize, i + windowSize + forecastHorizon);
    
    // Generate forecast for this fold
    const result = generateForecast(trainData, sentiment, indicators);
    const predicted = result.forecast.map(f => f.price);
    
    // Calculate metrics
    let squaredErrorSum = 0;
    let absoluteErrorSum = 0;
    
    for (let j = 0; j < forecastHorizon; j++) {
      const error = predicted[j] - testData[j];
      squaredErrorSum += error * error;
      absoluteErrorSum += Math.abs(error);
    }
    
    folds.push({
      fold: folds.length + 1,
      rmse: Math.sqrt(squaredErrorSum / forecastHorizon),
      mae: absoluteErrorSum / forecastHorizon
    });
  }
  
  const avgRmse = folds.reduce((acc, f) => acc + f.rmse, 0) / folds.length;
  const avgMae = folds.reduce((acc, f) => acc + f.mae, 0) / folds.length;
  
  return { avgRmse, avgMae, folds };
}

/**
 * Simulates an Attention-based LSTM forecasting engine with multi-feature integration.
 */
export function generateForecast(
  historicalData: number[], 
  sentiment: SentimentData[], 
  indicators: EconomicIndicators,
  includeValidation: boolean = false
): ForecastResult {
  const n = historicalData.length;
  const levels = 3;
  const decomposed = multiScaleDecomposition(historicalData, levels);
  
  // Calculate impacts
  const avgSentiment = sentiment.reduce((acc, s) => acc + s.score, 0) / (sentiment.length || 1);
  const sentimentImpact = avgSentiment * 15; // Sentiment can swing price by ~$15

  // Macro impacts: 
  // Inflation + (Gold is hedge), Rates - (Gold is non-yielding), DXY - (Inverse correlation)
  const macroImpact = (indicators.inflation * 2) - (indicators.interestRate * 5) - ((indicators.dxy - 100) * 2);

  const lastPrice = historicalData[n - 1];
  const trend = (historicalData[n - 1] - historicalData[0]) / n;
  
  // Project each scale separately
  const decomposition = decomposed.map((scale, i) => {
    const scaleLastVal = scale[scale.length - 1];
    const scaleTrend = (scale[scale.length - 1] - scale[0]) / scale.length;
    
    const scaleForecast = Array.from({ length: 7 }).map((_, j) => {
      const day = j + 1;
      // Higher scales (trend) are more stable, lower scales (noise) are more volatile
      const volatility = (levels - i + 1) * 2;
      const noise = (Math.random() - 0.5) * volatility;
      return scaleLastVal + (scaleTrend * day) + noise;
    });

    return {
      name: i === 0 ? 'Trend (Yearly/Monthly)' : `Scale ${i} (Weekly/Daily)`,
      data: upsample(scale, n),
      forecast: scaleForecast
    };
  });

  // Reconstruct forecast from scales + impacts
  const forecast = Array.from({ length: 7 }).map((_, i) => {
    const day = i + 1;
    
    // Sum up the projected scales
    let projectedPrice = decomposition.reduce((acc, s) => acc + s.forecast[i], 0);
    
    // Add external feature impacts
    projectedPrice += (sentimentImpact * (day / 7)) + (macroImpact * (day / 7));
    
    const uncertainty = day * (5 + Math.abs(avgSentiment) * 2);
    
    const date = new Date();
    date.setDate(date.getDate() + day);
    
    return {
      timestamp: date.toLocaleDateString(),
      price: projectedPrice,
      confidence: [projectedPrice - uncertainty, projectedPrice + uncertainty] as [number, number]
    };
  });

  // Simulate Attention Weights influenced by sentiment spikes
  const attentionWeights = historicalData.map((_, i) => {
    const recency = Math.exp(i / n);
    const volatility = i > 0 ? Math.abs(historicalData[i] - historicalData[i-1]) : 0;
    // Model "attends" more to periods of high volatility or recent sentiment shifts
    return recency * (1 + volatility * 0.15);
  });
  
  const sumWeights = attentionWeights.reduce((a, b) => a + b, 0);
  const normalizedWeights = attentionWeights.map(w => w / sumWeights);

  const historical = historicalData.map((price, i) => {
    const date = new Date();
    date.setDate(date.getDate() - (n - i));
    return { timestamp: date.toLocaleDateString(), price };
  });

  let validation = { avgRmse: 0, avgMae: 0, folds: [] as ValidationMetric[] };
  if (includeValidation) {
    validation = crossValidate(historicalData, sentiment, indicators);
  }

  return {
    historical,
    forecast,
    decomposition,
    attentionWeights: normalizedWeights,
    sentimentImpact,
    macroImpact,
    validation
  };
}

export function generateMockGoldData(days: number = 60): number[] {
  let price = 2150;
  const data: number[] = [];
  for (let i = 0; i < days; i++) {
    const change = (Math.random() - 0.47) * 12; 
    price += change;
    data.push(price);
  }
  return data;
}
