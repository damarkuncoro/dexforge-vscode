export type PackageFilter = 'user' | 'system' | 'all';

export interface DexForgeError {
  status: 'ERROR';
  command: string;
  message: string;
}

export interface DexForgeDevice {
  serial: string;
  status: string;
  model: string;
  androidVersion: string;
}

export interface DexForgePackage {
  packageName: string;
  label: string;
  userId: number;
  type: 'user' | 'system';
  path?: string;
}

export interface DexForgePullResult {
  packageName: string;
  deviceSerial?: string;
  androidUser?: number;
  workspace: string;
  apks: string[];
  decompiledDir?: string;
  decompiledPath?: string;
  durationMs?: number;
  reports: Record<string, string>;
}
