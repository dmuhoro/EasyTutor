import { describe, expect, it, vi } from 'vitest';
import { NetInfoStateType, type NetInfoState } from '@react-native-community/netinfo';
import { DeviceProfiler } from '../../src/runtime/device/deviceProfiler';
import { ExecutionBudgetManager } from '../../src/runtime/executionBudgetManager';
import { InferencePolicyEngine } from '../../src/runtime/inferencePolicyEngine';
import type { RuntimeRequest } from '../../src/runtime/types';

vi.mock('@react-native-community/netinfo', () => ({
  default: { fetch: vi.fn() },
  NetInfoStateType: { wifi: 'wifi', none: 'none' },
}));

const connectedWifi: NetInfoState = {
  type: NetInfoStateType.wifi,
  isConnected: true,
  isInternetReachable: true,
  details: {
    ssid: null,
    bssid: null,
    strength: null,
    ipAddress: null,
    subnet: null,
    frequency: null,
    linkSpeed: null,
    rxLinkSpeed: null,
    txLinkSpeed: null,
    isConnectionExpensive: false,
  },
};

const offline: NetInfoState = {
  type: NetInfoStateType.none,
  isConnected: false,
  isInternetReachable: false,
  details: null,
};

const request: RuntimeRequest = {
  portal_type: 'high_school',
  canonical_id: 'math-linear-equations',
  operation: 'inference',
  payload: {},
};

describe('truthful runtime device metrics', () => {
  it('reports available connectivity and leaves unsupported capacity metrics unavailable', async () => {
    const profiler = new DeviceProfiler(async () => connectedWifi);
    const profile = await profiler.getProfile();

    expect(profile.capabilities.network).toEqual({
      status: 'online',
      type: 'wifi',
      speed: 'unknown',
      metered: false,
    });
    expect(profile.capabilities.memory).toEqual({ total: null, available: null, low_memory: null });
    expect(profile.capabilities.storage).toEqual({ total: null, available: null, low_storage: null });
    expect(profile.capabilities.battery).toEqual({ level: null, charging: null, low_power: null });
    expect(profile.capabilities.performance).toEqual({ cpu_cores: null, gpu_available: null, inference_capable: null });
    expect(profile.memoryClass).toBe('unknown');
    expect(profile.batteryLevel).toBeUndefined();
    expect(profile.optimization_hints.prefetch_limited).toBe(true);
    await expect(profiler.getResourceLimits()).resolves.toEqual({
      max_concurrent_operations: 1,
      max_cache_size: 0,
      max_prefetch_size: 0,
      inference_timeout: 12_000,
    });
  });

  it('distinguishes confirmed offline from unavailable connectivity', async () => {
    const offlineProfile = await new DeviceProfiler(async () => offline).getProfile();
    const unknownProfile = await new DeviceProfiler(async () => { throw new Error('NetInfo unavailable'); }).getProfile();
    const offlinePolicy = await new InferencePolicyEngine(new DeviceProfiler(async () => offline)).determinePolicy(request);

    expect(offlineProfile.capabilities.network.status).toBe('offline');
    expect(unknownProfile.capabilities.network.status).toBe('unknown');
    expect(offlinePolicy.mode).toBe('offline');
    expect(offlinePolicy.fallback_strategy).toBe('offline_only');
    expect(offlinePolicy.network_required).toBe(false);
  });

  it('routes unknown network conditions as degraded without invented link metrics', async () => {
    const profiler = new DeviceProfiler(async () => { throw new Error('NetInfo unavailable'); });
    const engine = new InferencePolicyEngine(profiler);
    const policy = await engine.determinePolicy(request);
    const status = await engine.getNetworkStatus();

    expect(status).toEqual({ status: 'degraded', latency: null, bandwidth: null, reliability: null });
    expect(policy.memory_budget).toBeLessThanOrEqual(20 * 1024 * 1024);
    expect(policy.battery_budget).toBeLessThanOrEqual(1);
    expect(policy.prefetch_allowed).toBe(false);
  });

  it('uses conservative policy limits and keeps unmeasured usage null', async () => {
    const profiler = new DeviceProfiler(async () => { throw new Error('NetInfo unavailable'); });
    const budget = new ExecutionBudgetManager(profiler);
    const policy = await new InferencePolicyEngine(profiler).determinePolicy(request);
    const result = await budget.checkBudgets(request, policy);

    expect(result.approved).toBe(true);
    expect(result.adjusted_limits).toMatchObject({ memory_budget: 20 * 1024 * 1024, battery_budget: 1 });
    expect(result.warnings).toEqual(expect.arrayContaining([
      expect.stringContaining('memory usage is unavailable'),
      expect.stringContaining('battery usage is unavailable'),
    ]));
    expect(await budget.getCurrentResourceUsage()).toEqual({
      memory_used: null,
      battery_used: null,
      active_executions: null,
      queue_depth: null,
    });
    expect(await budget.getMemoryPressure()).toBeNull();
    expect(await budget.getBatteryLevel()).toBeNull();
  });
});
