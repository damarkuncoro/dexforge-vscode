import * as vscode from 'vscode';

import { DexForgeEngineClient } from './engineClient';
import type { DexForgeDevice, DexForgePackage } from './types';

type DexForgeTreeNode = DeviceNode | PackageNode | MessageNode;

interface DeviceNode {
  type: 'device';
  device: DexForgeDevice;
}

interface PackageNode {
  type: 'package';
  device: DexForgeDevice;
  pkg: DexForgePackage;
}

interface MessageNode {
  type: 'message';
  label: string;
  detail?: string;
}

export class DexForgeDeviceTreeProvider implements vscode.TreeDataProvider<DexForgeTreeNode> {
  private readonly changeEmitter = new vscode.EventEmitter<DexForgeTreeNode | undefined | null | void>();

  readonly onDidChangeTreeData = this.changeEmitter.event;

  constructor(private readonly client: DexForgeEngineClient) {}

  refresh() {
    this.changeEmitter.fire();
  }

  getTreeItem(element: DexForgeTreeNode): vscode.TreeItem {
    if (element.type === 'message') {
      const item = new vscode.TreeItem(element.label, vscode.TreeItemCollapsibleState.None);
      item.description = element.detail;
      item.iconPath = new vscode.ThemeIcon('info');
      return item;
    }
    if (element.type === 'device') {
      const label = element.device.model || element.device.serial;
      const item = new vscode.TreeItem(label, vscode.TreeItemCollapsibleState.Collapsed);
      item.description = element.device.serial;
      item.tooltip = `Android ${element.device.androidVersion || 'unknown'} - ${element.device.status}`;
      item.iconPath = new vscode.ThemeIcon('device-mobile');
      return item;
    }
    const item = new vscode.TreeItem(element.pkg.label || element.pkg.packageName, vscode.TreeItemCollapsibleState.None);
    item.description = element.pkg.packageName;
    item.tooltip = element.pkg.path || element.pkg.type;
    item.iconPath = new vscode.ThemeIcon(element.pkg.type === 'system' ? 'package' : 'symbol-method');
    item.command = {
      command: 'dexforge.pullAndDecompilePackage',
      title: 'Pull and Decompile Package',
      arguments: [element.device.serial, element.pkg.packageName],
    };
    return item;
  }

  async getChildren(element?: DexForgeTreeNode): Promise<DexForgeTreeNode[]> {
    try {
      if (!element) {
        const devices = await this.client.listDevices();
        if (devices.length === 0) {
          return [{ type: 'message', label: 'No connected Android devices' }];
        }
        return devices.map((device) => ({ type: 'device', device }));
      }
      if (element.type === 'device') {
        const userId = vscode.workspace.getConfiguration('dexforge').get<string>('defaultUserId') || '0';
        const packages = await this.client.listPackages(element.device.serial, userId, 'user');
        if (packages.length === 0) {
          return [{ type: 'message', label: 'No user packages found', detail: element.device.serial }];
        }
        return packages.map((pkg) => ({ type: 'package', device: element.device, pkg }));
      }
      return [];
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      return [{ type: 'message', label: 'DexForge error', detail: message }];
    }
  }
}
