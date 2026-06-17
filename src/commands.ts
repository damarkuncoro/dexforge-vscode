import * as vscode from 'vscode';

import { DexForgeEngineClient } from './engineClient';
import type { DexForgeDevice, DexForgePackage, PackageFilter } from './types';

export class DexForgeCommands {
  constructor(private readonly client: DexForgeEngineClient) {}

  async listDevices() {
    await withDexForgeErrors(async () => {
      const devices = await this.client.listDevices();
      await showJson('DexForge Devices', devices);
    });
  }

  async listPackages() {
    await withDexForgeErrors(async () => {
      const device = await this.pickDevice();
      if (!device) {
        return;
      }
      const userId = await prompt('Android user ID', '0');
      if (!userId) {
        return;
      }
      const filter = await pickPackageFilter();
      if (!filter) {
        return;
      }
      const packages = await this.client.listPackages(device.serial, userId, filter);
      await showJson('DexForge Packages', packages);
    });
  }

  async pullAndDecompile() {
    await withDexForgeErrors(async () => {
      const device = await this.pickDevice();
      if (!device) {
        return;
      }
      const packageName = await this.pickPackageName(device.serial);
      if (!packageName) {
        return;
      }
      const outDir = await prompt('Workspace output directory', '${workspaceFolder}/dexforge-workspace');
      if (!outDir) {
        return;
      }
      const userId = await prompt('Android user ID', '0');
      if (!userId) {
        return;
      }
      const result = await this.client.pullAndDecompile(
        device.serial,
        packageName,
        resolveWorkspacePath(outDir),
        userId,
      );
      await showJson('DexForge Pull Result', result);
    });
  }

  async pullAndDecompilePackage(serial: string, packageName: string) {
    await withDexForgeErrors(async () => {
      const config = vscode.workspace.getConfiguration('dexforge');
      const defaultOutDir = config.get<string>('workspaceOutputDir') || '${workspaceFolder}/dexforge-workspace';
      const defaultUserId = config.get<string>('defaultUserId') || '0';
      const outDir = await prompt('Workspace output directory', defaultOutDir);
      if (!outDir) {
        return;
      }
      const userId = await prompt('Android user ID', defaultUserId);
      if (!userId) {
        return;
      }
      const result = await this.client.pullAndDecompile(
        serial,
        packageName,
        resolveWorkspacePath(outDir),
        userId,
      );
      await showJson('DexForge Pull Result', result);
    });
  }

  private async pickDevice(): Promise<DexForgeDevice | undefined> {
    const devices = await this.client.listDevices();
    if (devices.length === 0) {
      vscode.window.showInformationMessage('DexForge did not find any connected Android devices.');
      return undefined;
    }
    const selected = await vscode.window.showQuickPick(
      devices.map((device) => ({
        label: device.model || device.serial,
        description: device.serial,
        detail: `Android ${device.androidVersion || 'unknown'} - ${device.status}`,
        device,
      })),
      { title: 'Select Android device' },
    );
    return selected?.device;
  }

  private async pickPackageName(serial: string): Promise<string | undefined> {
    const usePackageList = await vscode.window.showQuickPick(['Pick from user apps', 'Type package name'], {
      title: 'Package source',
    });
    if (usePackageList === 'Pick from user apps') {
      const defaultUserId = vscode.workspace.getConfiguration('dexforge').get<string>('defaultUserId') || '0';
      const packages = await this.client.listPackages(serial, defaultUserId, 'user');
      return pickPackage(packages);
    }
    return prompt('Package name');
  }
}

async function pickPackage(packages: DexForgePackage[]): Promise<string | undefined> {
  const selected = await vscode.window.showQuickPick(
    packages.map((pkg) => ({
      label: pkg.label || pkg.packageName,
      description: pkg.packageName,
      detail: pkg.type,
      packageName: pkg.packageName,
    })),
    { title: 'Select package' },
  );
  return selected?.packageName;
}

function pickPackageFilter(): Promise<PackageFilter | undefined> {
  return vscode.window.showQuickPick(['user', 'system', 'all'], {
    title: 'Package filter',
  }) as Promise<PackageFilter | undefined>;
}

async function showJson(title: string, value: unknown) {
  const document = await vscode.workspace.openTextDocument({
    language: 'json',
    content: JSON.stringify(value, null, 2),
  });
  await vscode.window.showTextDocument(document, { preview: false });
  vscode.window.setStatusBarMessage(title, 3000);
}

async function prompt(placeHolder: string, value?: string): Promise<string | undefined> {
  return vscode.window.showInputBox({
    placeHolder,
    value,
    ignoreFocusOut: true,
  });
}

function resolveWorkspacePath(pathValue: string): string {
  const workspaceFolder = vscode.workspace.workspaceFolders?.[0]?.uri.fsPath;
  if (!workspaceFolder) {
    return pathValue.replace('${workspaceFolder}', process.cwd());
  }
  return pathValue.replace('${workspaceFolder}', workspaceFolder);
}

async function withDexForgeErrors(action: () => Promise<void>) {
  try {
    await action();
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    vscode.window.showErrorMessage(`DexForge: ${message}`);
  }
}
