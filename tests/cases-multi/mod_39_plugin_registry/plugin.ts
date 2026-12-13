// Plugin interface module: defines the plugin contract, context and registry; the registry applies plugins in registration order and records each contribution.
export interface PluginContext {
  input: string;
}

export interface Plugin {
  name: string;
  version: string;
  apply(ctx: PluginContext): string;
}

export interface PluginRecord {
  name: string;
  version: string;
  contribution: string;
  output: string;
}

export interface RegistryResult {
  records: PluginRecord[];
  output: string;
}

export class PluginRegistry {
  plugins: Plugin[];

  constructor() {
    this.plugins = [];
  }

  register(plugin: Plugin): void {
    this.plugins.push(plugin);
  }

  size(): number {
    return this.plugins.length;
  }

  names(): string[] {
    const names: string[] = [];
    for (const plugin of this.plugins) {
      names.push(plugin.name + "@" + plugin.version);
    }
    return names;
  }

  applyAll(input: string): RegistryResult {
    const records: PluginRecord[] = [];
    let current = input;
    for (const plugin of this.plugins) {
      const ctx: PluginContext = { input: current };
      const contribution = plugin.apply(ctx);
      current = ctx.input;
      records.push({
        name: plugin.name,
        version: plugin.version,
        contribution,
        output: current,
      });
    }
    return { records, output: current };
  }

  find(name: string): Plugin | null {
    for (const plugin of this.plugins) {
      if (plugin.name === name) return plugin;
    }
    return null;
  }
}
