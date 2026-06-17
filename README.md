# DexForge VS Code

VS Code extension shell for DexForge Engine.

This repository is intentionally separate from `jadx-projects`, which remains the DexForge Engine fork based on JADX.

## Engine Contract

The extension talks to the engine through the `dexforge` binary:

```bash
dexforge device-explorer list-devices --format json
dexforge device-explorer list-packages SERIAL 0 user --format json
dexforge device-explorer pull-and-decompile SERIAL id.net.cakramedia.attendance ./workspace 0 --format json
```

Set `dexforge.enginePath` in VS Code settings if `dexforge` is not on `PATH`.

For local development beside the engine repo, point it to:

```json
{
  "dexforge.enginePath": "../jadx-projects/build/jadx/bin/dexforge"
}
```

## Development

```bash
npm install
npm run compile
```

Run the extension from VS Code with the `Run Extension` launch config.

## Publish Prep

Create the GitHub repository, then push this repo:

```bash
git remote add origin https://github.com/damarkuncoro/dexforge-vscode.git
git push -u origin main
```

Package locally after installing `@vscode/vsce`:

```bash
npm run compile
npx @vscode/vsce package
```

## Commands

- `DexForge: List Devices`
- `DexForge: List Packages`
- `DexForge: Pull and Decompile Package`
- `DexForge: Refresh Devices`

## Device Explorer View

The DexForge Activity Bar view loads connected Android devices through:

```bash
dexforge device-explorer list-devices --format json
```

Expanding a device loads user packages through:

```bash
dexforge device-explorer list-packages <serial> 0 user --format json
```

Clicking a package starts the pull/decompile flow.
