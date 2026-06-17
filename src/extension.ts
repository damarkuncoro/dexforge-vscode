import * as vscode from 'vscode';

import { DexForgeCommands } from './commands';
import { DexForgeEngineClient } from './engineClient';
import { DexForgeDeviceTreeProvider } from './treeDataProvider';

export function activate(context: vscode.ExtensionContext) {
  const client = new DexForgeEngineClient();
  const commands = new DexForgeCommands(client);
  const deviceTreeProvider = new DexForgeDeviceTreeProvider(client);
  context.subscriptions.push(
    vscode.window.registerTreeDataProvider('dexforge.deviceExplorer', deviceTreeProvider),
    vscode.commands.registerCommand('dexforge.listDevices', () => commands.listDevices()),
    vscode.commands.registerCommand('dexforge.listPackages', () => commands.listPackages()),
    vscode.commands.registerCommand('dexforge.pullAndDecompile', () => commands.pullAndDecompile()),
    vscode.commands.registerCommand('dexforge.pullAndDecompilePackage', (serial: string, packageName: string) =>
      commands.pullAndDecompilePackage(serial, packageName)),
    vscode.commands.registerCommand('dexforge.refreshDevices', () => deviceTreeProvider.refresh()),
  );
}

export function deactivate() {
  // no-op
}
