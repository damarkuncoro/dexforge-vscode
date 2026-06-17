import * as cp from 'child_process';
import * as vscode from 'vscode';

import type {
  DexForgeDevice,
  DexForgeError,
  DexForgePackage,
  DexForgePullResult,
  PackageFilter,
} from './types';

const DEFAULT_MAX_BUFFER = 1024 * 1024 * 32;

export class DexForgeEngineClient {
  async listDevices(): Promise<DexForgeDevice[]> {
    return this.runJson<DexForgeDevice[]>(['device-explorer', 'list-devices', '--format', 'json']);
  }

  async listPackages(serial: string, userId: string, filter: PackageFilter): Promise<DexForgePackage[]> {
    return this.runJson<DexForgePackage[]>([
      'device-explorer',
      'list-packages',
      serial,
      userId,
      filter,
      '--format',
      'json',
    ]);
  }

  async pullAndDecompile(
    serial: string,
    packageName: string,
    outDir: string,
    userId: string,
  ): Promise<DexForgePullResult> {
    return this.runJson<DexForgePullResult>([
      'device-explorer',
      'pull-and-decompile',
      serial,
      packageName,
      outDir,
      userId,
      '--format',
      'json',
    ]);
  }

  private async runJson<T>(args: string[]): Promise<T> {
    const output = await this.exec(args);
    let parsed: unknown;
    try {
      parsed = JSON.parse(output);
    } catch {
      throw new Error(`DexForge returned non-JSON output:\n${output}`);
    }
    if (isDexForgeError(parsed)) {
      throw new Error(parsed.message);
    }
    return parsed as T;
  }

  private exec(args: string[]): Promise<string> {
    const config = vscode.workspace.getConfiguration('dexforge');
    const enginePath = config.get<string>('enginePath') || 'dexforge';
    const maxBuffer = config.get<number>('maxBuffer') || DEFAULT_MAX_BUFFER;
    return new Promise((resolve, reject) => {
      cp.execFile(enginePath, args, { maxBuffer }, (error, stdout, stderr) => {
        const parsedError = parseDexForgeError(stdout);
        if (parsedError) {
          reject(new Error(parsedError.message));
          return;
        }
        if (error) {
          reject(new Error(stderr.trim() || stdout.trim() || error.message));
          return;
        }
        resolve(stdout);
      });
    });
  }
}

function isDexForgeError(value: unknown): value is DexForgeError {
  if (!value || typeof value !== 'object') {
    return false;
  }
  const candidate = value as Record<string, unknown>;
  return candidate.status === 'ERROR'
    && typeof candidate.command === 'string'
    && typeof candidate.message === 'string';
}

function parseDexForgeError(output: string): DexForgeError | undefined {
  if (!output.trim()) {
    return undefined;
  }
  try {
    const parsed = JSON.parse(output);
    return isDexForgeError(parsed) ? parsed : undefined;
  } catch {
    return undefined;
  }
}
