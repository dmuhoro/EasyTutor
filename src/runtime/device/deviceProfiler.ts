/**
 * Reports device facts that the current Expo platform can actually observe.
 * Hardware and process-resource metrics are unavailable without a native
 * device-info adapter; absence is represented as null, never a sample value.
 */

import { Dimensions, Platform } from 'react-native';

interface NetInfoState {
  isConnected: boolean | null;
  isInternetReachable: boolean | null;
  type: string;
  details?: { isConnectionExpensive?: boolean } | null;
}

type KnownOrUnknown<T> = T | 'unknown';

export interface DeviceCapabilities {
  platform: 'ios' | 'android' | 'web' | 'other';
  memory: {
    total: number | null;
    available: number | null;
    low_memory: boolean | null;
  };
  storage: {
    total: number | null;
    available: number | null;
    low_storage: boolean | null;
  };
  battery: {
    level: number | null;
    charging: boolean | null;
    low_power: boolean | null;
  };
  network: {
    status: 'online' | 'offline' | 'unknown';
    type: KnownOrUnknown<'wifi' | 'cellular' | 'none'>;
    speed: 'unknown';
    metered: boolean | null;
  };
  screen: {
    width: number;
    height: number;
    density: number;
    orientation: 'portrait' | 'landscape';
  };
  performance: {
    cpu_cores: number | null;
    gpu_available: boolean | null;
    inference_capable: boolean | null;
  };
}

export interface DeviceProfile {
  capabilities: DeviceCapabilities;
  optimization_hints: {
    prefer_offline: boolean;
    reduce_quality: boolean;
    limit_concurrency: boolean;
    cache_aggressively: boolean;
    prefetch_limited: boolean;
  };
  last_updated: string;
  memoryTotal?: number;
  batteryLevel?: number;
  memoryClass?: 'low' | 'medium' | 'high' | 'unknown';
  processorClass?: 'low' | 'medium' | 'high' | 'unknown';
}

export class DeviceProfiler {
  private profile: DeviceProfile | null = null;
  private readonly profileCacheMs = 30_000;

  constructor(
    private readonly readNetworkState: () => Promise<NetInfoState> = async () => {
      const { default: netInfo } = await import('@react-native-community/netinfo');
      return netInfo.fetch();
    },
  ) {}

  async getDeviceProfile(): Promise<DeviceProfile> {
    if (this.profile && Date.now() - Date.parse(this.profile.last_updated) < this.profileCacheMs) {
      return this.profile;
    }

    const capabilities = await this.assessCapabilities();
    const memoryTotal = capabilities.memory.total;
    const batteryLevel = capabilities.battery.level;
    const cpuCores = capabilities.performance.cpu_cores;

    this.profile = {
      capabilities,
      optimization_hints: {
        // Unknown capacity is not evidence that the device is healthy.
        prefer_offline: memoryTotal === null || capabilities.battery.low_power !== false || capabilities.network.status !== 'online',
        reduce_quality: memoryTotal === null || memoryTotal < 4096,
        limit_concurrency: cpuCores === null || cpuCores < 4,
        cache_aggressively: capabilities.storage.available !== null && capabilities.storage.available > 2048,
        prefetch_limited: capabilities.battery.low_power !== false || capabilities.network.metered !== false || capabilities.network.status !== 'online',
      },
      last_updated: new Date().toISOString(),
      ...(memoryTotal === null ? {} : { memoryTotal }),
      ...(batteryLevel === null ? {} : { batteryLevel: Math.round(batteryLevel * 100) }),
      memoryClass: memoryTotal === null ? 'unknown' : memoryTotal < 2048 ? 'low' : memoryTotal < 4096 ? 'medium' : 'high',
      processorClass: cpuCores === null ? 'unknown' : cpuCores <= 2 ? 'low' : cpuCores <= 4 ? 'medium' : 'high',
    };

    return this.profile;
  }

  async getProfile(): Promise<DeviceProfile> {
    return this.getDeviceProfile();
  }

  private async assessCapabilities(): Promise<DeviceCapabilities> {
    const { width, height, scale } = Dimensions.get('window');
    let networkState: NetInfoState | null = null;
    try {
      networkState = await this.readNetworkState();
    } catch {
      // Connectivity is unavailable. Policy consumers treat this as unknown.
    }

    const isDisconnected = networkState?.isConnected === false || networkState?.isInternetReachable === false;
    const isConnected = networkState?.isConnected === true && networkState?.isInternetReachable === true;
    const networkType = networkState?.type;
    const metered = networkState?.details && 'isConnectionExpensive' in networkState.details
      ? networkState.details.isConnectionExpensive
      : null;
    const platform = Platform.OS === 'ios' || Platform.OS === 'android' || Platform.OS === 'web'
      ? Platform.OS
      : 'other';

    return {
      platform,
      memory: { total: null, available: null, low_memory: null },
      storage: { total: null, available: null, low_storage: null },
      battery: { level: null, charging: null, low_power: null },
      network: {
        status: isDisconnected ? 'offline' : isConnected ? 'online' : 'unknown',
        type: networkType === 'wifi' || networkType === 'cellular' || networkType === 'none' ? networkType : 'unknown',
        // NetInfo does not report throughput. Do not infer it from transport type.
        speed: 'unknown',
        metered: typeof metered === 'boolean' ? metered : null,
      },
      screen: { width, height, density: scale, orientation: height > width ? 'portrait' : 'landscape' },
      performance: { cpu_cores: null, gpu_available: null, inference_capable: null },
    };
  }

  async getResourceLimits(): Promise<{
    max_concurrent_operations: number;
    max_cache_size: number;
    max_prefetch_size: number;
    inference_timeout: number;
  }> {
    // These are conservative policy ceilings, not measured device capacity.
    return {
      max_concurrent_operations: 1,
      max_cache_size: 0,
      max_prefetch_size: 0,
      inference_timeout: 12_000,
    };
  }

  async shouldUseOfflineMode(): Promise<boolean> {
    const { capabilities } = await this.getDeviceProfile();
    return capabilities.network.status !== 'online';
  }

  async getOptimalSettings(): Promise<{
    cache_strategy: 'aggressive' | 'conservative' | 'balanced';
    prefetch_strategy: 'eager' | 'lazy' | 'disabled';
    quality_level: 'high' | 'medium' | 'low';
    concurrency_level: 'high' | 'medium' | 'low';
  }> {
    return {
      cache_strategy: 'conservative',
      prefetch_strategy: 'disabled',
      quality_level: 'medium',
      concurrency_level: 'low',
    };
  }

  async getDeviceHealth(): Promise<{
    overall_health: 'good' | 'fair' | 'poor' | 'unknown';
    issues: string[];
    recommendations: string[];
  }> {
    await this.getDeviceProfile();
    return {
      overall_health: 'unknown',
      issues: ['Memory, storage, battery, and process usage metrics are unavailable.'],
      recommendations: ['Runtime is using conservative limits because device capacity is unknown.'],
    };
  }
}
