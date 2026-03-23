/**
 * Simple Haar Discrete Wavelet Transform (DWT) implementation.
 * Decomposes a signal into approximation (trend) and detail (fluctuation) coefficients.
 */

export function haarDWT(signal: number[]): { approx: number[]; detail: number[] } {
  const n = signal.length;
  const approx: number[] = [];
  const detail: number[] = [];

  for (let i = 0; i < n - 1; i += 2) {
    const a = signal[i];
    const b = signal[i + 1];
    approx.push((a + b) / Math.sqrt(2));
    detail.push((a - b) / Math.sqrt(2));
  }

  return { approx, detail };
}

/**
 * Multi-level decomposition using Haar Wavelets.
 */
export function multiScaleDecomposition(signal: number[], levels: number = 3) {
  let currentApprox = signal;
  const scales: number[][] = [];

  for (let i = 0; i < levels; i++) {
    if (currentApprox.length < 2) break;
    const { approx, detail } = haarDWT(currentApprox);
    scales.push(detail); // Store the detail (fluctuations) at this scale
    currentApprox = approx;
  }
  
  scales.push(currentApprox); // Store the final approximation (trend)
  return scales.reverse(); // [Trend, Scale 1, Scale 2, ...]
}

/**
 * Upsample a signal back to original length for visualization.
 */
export function upsample(signal: number[], targetLength: number): number[] {
  const result: number[] = [];
  const factor = targetLength / signal.length;
  
  for (let i = 0; i < targetLength; i++) {
    const index = Math.floor(i / factor);
    result.push(signal[Math.min(index, signal.length - 1)]);
  }
  
  return result;
}
