// pi's settings-selector.ts: `new ToggleSettingsSubmenu(WARNING_TOGGLES, currentWarnings, SETTINGS_DEFAULTS.warnings, …)`, a generic
// class (erased to one copy, because another generic class is) whose constructor takes Partial<Record<K, boolean>> and Record<K, boolean>,
// given settings structs that are written elsewhere (pointer-stored). The struct -> dictionary conversion failed and the arguments were
// passed unconverted (gcc: passing argument 3/4 of ctor_ToggleSettingsSubmenu_e from incompatible pointer type). The constructor only
// reads them, so they are copied into dictionaries (codegen/snapnew.rs).
interface WarningSettings {
  anthropicExtraUsage?: boolean;
}
interface NoticeSettings {
  cacheMisses?: boolean;
  cacheWarming?: boolean;
}
interface ToggleSetting<K extends string> {
  key: K;
  label: string;
}
const WARNING_TOGGLES: readonly ToggleSetting<keyof WarningSettings>[] = [{ key: "anthropicExtraUsage", label: "Anthropic extra usage" }];
const NOTICE_TOGGLES: readonly ToggleSetting<keyof NoticeSettings>[] = [
  { key: "cacheMisses", label: "Cache misses" },
  { key: "cacheWarming", label: "Cache warming" },
];
interface Defaults {
  warnings: Required<WarningSettings>;
  notices: Required<NoticeSettings>;
}
const SETTINGS_DEFAULTS: Defaults = {
  warnings: { anthropicExtraUsage: true },
  notices: { cacheMisses: true, cacheWarming: false },
};
class Container {
  children: string[] = [];
  add(s: string): void {
    this.children.push(s);
  }
}
class ToggleSettingsSubmenu<K extends string> extends Container {
  private onChange: (key: K, value: boolean) => void;
  constructor(
    toggles: readonly ToggleSetting<K>[],
    values: Partial<Record<K, boolean>>,
    defaults: Record<K, boolean>,
    onChange: (key: K, value: boolean) => void,
    onCancel: () => void,
  ) {
    super();
    for (const toggle of toggles) {
      this.add(`${toggle.label}=${(values[toggle.key] ?? defaults[toggle.key]) ? "true" : "false"}`);
    }
    this.onChange = onChange;
    onCancel();
  }
  toggle(id: string, v: boolean): void {
    this.onChange(id as K, v);
  }
}
interface Config {
  warnings: WarningSettings;
  notices: NoticeSettings;
}
interface Callbacks {
  onWarningsChange: (w: WarningSettings) => void;
  onNoticeChange: (k: keyof NoticeSettings, v: boolean) => void;
}
interface SettingItem {
  id: string;
  submenu?: (cur: string, done: () => void) => Container;
}
class SettingsSelectorComponent {
  items: SettingItem[];
  constructor(config: Config, callbacks: Callbacks) {
    let currentWarnings = { ...config.warnings };
    let currentNotices = { ...config.notices };
    this.items = [
      {
        id: "warnings",
        submenu: (_currentValue, done) =>
          new ToggleSettingsSubmenu(
            WARNING_TOGGLES,
            currentWarnings,
            SETTINGS_DEFAULTS.warnings,
            (key, value) => {
              currentWarnings = { ...currentWarnings, anthropicExtraUsage: key === "anthropicExtraUsage" ? value : undefined };
              callbacks.onWarningsChange(currentWarnings);
            },
            () => done(),
          ),
      },
      {
        id: "notices",
        submenu: (_currentValue, done) =>
          new ToggleSettingsSubmenu(
            NOTICE_TOGGLES,
            currentNotices,
            SETTINGS_DEFAULTS.notices,
            (key, shown) => {
              currentNotices = { ...currentNotices, cacheMisses: key === "cacheMisses" ? shown : currentNotices.cacheMisses };
              callbacks.onNoticeChange(key, shown);
            },
            () => done(),
          ),
      },
    ];
  }
}
const s = new SettingsSelectorComponent(
  { warnings: {}, notices: { cacheWarming: true } },
  { onWarningsChange: (w) => console.log("w", JSON.stringify(w)), onNoticeChange: (k, v) => console.log("n", k, v) },
);
for (const it of s.items) {
  const sub = it.submenu?.("x", () => console.log("done", it.id));
  if (sub instanceof ToggleSettingsSubmenu) {
    console.log(sub.children.join(" | "));
    sub.toggle(it.id === "warnings" ? "anthropicExtraUsage" : "cacheMisses", false);
  }
}
// any erased generic class makes every generic class with several instances erased too (gerase.rs erase_check_dyn)
class Box<T> {
  v: T;
  constructor(v: T) {
    this.v = v;
  }
}
function unbox(b: Box<number | string>): number | string {
  return b.v;
}
console.log(unbox(new Box<number>(1)), unbox(new Box<string>("s")));
// pi writes these settings objects elsewhere (settings-manager), so their structs are pointer-stored and written
function resetWarnings(c: Config): void {
  c.warnings.anthropicExtraUsage = undefined;
  c.notices.cacheMisses = undefined;
}
resetWarnings({ warnings: {}, notices: {} });
