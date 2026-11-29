export interface CapacityParams {
  learners: number;
  callsPerUserDay: number;
  outputTokensPerCall: number;
  dailyTokens: number;
}

export interface CapacityResult {
  needed: number;
  available: number;
  shortfall: number;
  pass: boolean;
}

export declare function computeDemand(params: Omit<CapacityParams, 'dailyTokens'>): number;
export declare function evaluateCapacity(params: CapacityParams): CapacityResult;
