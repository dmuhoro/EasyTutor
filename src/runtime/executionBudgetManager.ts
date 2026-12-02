/**
 * EXECUTION BUDGET MANAGER
 *
 * Manages execution budgets for memory, battery, latency, and other resources.
 * Ensures device-aware execution and prevents resource exhaustion.
 */

import { RuntimeRequest } from './types';
import { ExecutionPolicy } from './inferencePolicyEngine';
import { DeviceProfiler, type DeviceProfile } from './device/deviceProfiler';
import { Telemetry } from '../observability/telemetry';

export interface BudgetCheck {
  approved: boolean;
  reason?: string;
  warnings?: string[];
  adjusted_limits?: {
    memory_budget?: number;
    battery_budget?: number;
    latency_budget?: number;
  };
}

export interface ResourceUsage {
  memory_used: number | null;
  battery_used: number | null;
  active_executions: number | null;
  queue_depth: number | null;
}

export class ExecutionBudgetManager {
  constructor(private readonly deviceProfiler = new DeviceProfiler()) {}
  async checkBudgets(request: RuntimeRequest, policy: ExecutionPolicy): Promise<BudgetCheck> {
    const deviceProfile = await this.deviceProfiler.getProfile();
    const currentUsage = await this.getCurrentResourceUsage();

    const warnings: string[] = [];
    const adjustedLimits: BudgetCheck['adjusted_limits'] = {};

    if (deviceProfile.memoryTotal === undefined || currentUsage.memory_used === null) {
      warnings.push('Device memory usage is unavailable; applying a 20 MB operation budget.');
    }
    if (deviceProfile.batteryLevel === undefined || currentUsage.battery_used === null) {
      warnings.push('Device battery usage is unavailable; applying a 1% operation budget.');
    }

    // 1. MEMORY BUDGET CHECK
    const memoryCheck = this.checkMemoryBudget(policy, deviceProfile, currentUsage);
    if (!memoryCheck.approved) {
      return {
        approved: false,
        reason: memoryCheck.reason,
      };
    }
    if (memoryCheck.adjusted) {
      adjustedLimits.memory_budget = memoryCheck.adjusted;
    }

    // 2. BATTERY BUDGET CHECK
    const batteryCheck = this.checkBatteryBudget(policy, deviceProfile, currentUsage);
    if (!batteryCheck.approved) {
      return {
        approved: false,
        reason: batteryCheck.reason,
      };
    }
    if (batteryCheck.adjusted) {
      adjustedLimits.battery_budget = batteryCheck.adjusted;
    }

    // 3. LATENCY BUDGET CHECK
    const latencyCheck = this.checkLatencyBudget(policy, deviceProfile);
    if (!latencyCheck.approved && latencyCheck.warning) {
      warnings.push(latencyCheck.warning);
    }

    // Scheduler owns the real active-execution map and enforces concurrency.
    const deviceAdjustments = this.applyDeviceAdjustments(policy, deviceProfile);
    Object.assign(adjustedLimits, deviceAdjustments);

    Telemetry.emit({
      event: 'RUNTIME_BUDGET_CHECKED',
      source: 'runtime',
      portalType: request.portal_type,
      canonicalId: request.canonical_id,
      payload: {
        operation: request.operation,
        approved: true,
        warning_count: warnings.length,
        memory_pressure: this.calculateMemoryPressure(deviceProfile, currentUsage),
        battery_level: deviceProfile.batteryLevel ?? null,
        resource_metrics_available: deviceProfile.memoryTotal !== undefined && currentUsage.memory_used !== null,
        warnings,
      },
    });

    return {
      approved: true,
      warnings: warnings.length > 0 ? warnings : undefined,
      adjusted_limits: Object.keys(adjustedLimits).length > 0 ? adjustedLimits : undefined,
    };
  }

  private checkMemoryBudget(
    policy: ExecutionPolicy,
    device: DeviceProfile,
    usage: ResourceUsage
  ): { approved: boolean; reason?: string; adjusted?: number } {
    // Device reports memory in MB, normalize to bytes
    if (device.memoryTotal === undefined || usage.memory_used === null) {
      return { approved: true, adjusted: Math.min(policy.memory_budget, 20 * 1024 * 1024) };
    }
    const totalMemoryBytes = device.memoryTotal * 1024 * 1024;
    const availableMemory = totalMemoryBytes - usage.memory_used;
    const requestedMemory = policy.memory_budget;

    if (availableMemory < requestedMemory * 0.5) { // Require 50% of requested memory available
      return {
        approved: false,
        reason: `Insufficient memory: ${availableMemory} available, ${requestedMemory} requested`,
      };
    }

    // Adjust budget for low memory devices
    if (device.memoryClass === 'low' && requestedMemory > 30 * 1024 * 1024) {
      return {
        approved: true,
        adjusted: 30 * 1024 * 1024,
      };
    }

    return { approved: true };
  }

  private checkBatteryBudget(
    policy: ExecutionPolicy,
    device: DeviceProfile,
    usage: ResourceUsage
  ): { approved: boolean; reason?: string; adjusted?: number } {
    if (device.batteryLevel === undefined || usage.battery_used === null) {
      return { approved: true, adjusted: Math.min(policy.battery_budget, 1) };
    }
    const batteryLevel = device.batteryLevel;
    const requestedBattery = policy.battery_budget;

    if (batteryLevel < requestedBattery * 2) { // Require 2x battery buffer
      return {
        approved: false,
        reason: `Insufficient battery: ${batteryLevel}% available, ${requestedBattery}% requested`,
      };
    }

    // Reduce battery usage on low battery
    if (batteryLevel < 30 && requestedBattery > 2) {
      return {
        approved: true,
        adjusted: Math.min(requestedBattery, 2),
      };
    }

    return { approved: true };
  }

  private checkLatencyBudget(policy: ExecutionPolicy, device: DeviceProfile): { approved: boolean; warning?: string } {
    // Check if latency budget is realistic for device
    if (device.processorClass === 'low' && policy.latency_budget < 1000) {
      return {
        approved: false,
        warning: 'Latency budget too aggressive for low-end device',
      };
    }

    return { approved: true };
  }

  private applyDeviceAdjustments(policy: ExecutionPolicy, device: DeviceProfile): Partial<ExecutionPolicy> {
    const adjustments: Partial<ExecutionPolicy> = {};

    // Low-end device adjustments
    if (device.processorClass === 'low') {
      adjustments.latency_budget = Math.max(policy.latency_budget, 2000);
    }

    if (device.memoryClass === 'low') {
      adjustments.memory_budget = Math.min(policy.memory_budget, 50 * 1024 * 1024);
    }

    return adjustments;
  }

  async getCurrentResourceUsage(): Promise<ResourceUsage> {
    return {
      memory_used: null,
      battery_used: null,
      active_executions: null,
      queue_depth: null,
    };
  }

  private calculateMemoryPressure(device: DeviceProfile, usage: ResourceUsage): number | null {
    if (device.memoryTotal === undefined || usage.memory_used === null) return null;
    const totalBytes = device.memoryTotal * 1024 * 1024;
    if (totalBytes <= 0) return null;
    return Math.min(1, usage.memory_used / totalBytes);
  }

  async getMemoryPressure(): Promise<number | null> {
    const device = await this.deviceProfiler.getProfile();
    const usage = await this.getCurrentResourceUsage();
    return this.calculateMemoryPressure(device, usage);
  }

  async getBatteryLevel(): Promise<number | null> {
    const device = await this.deviceProfiler.getProfile();
    return device.batteryLevel ?? null;
  }
}
