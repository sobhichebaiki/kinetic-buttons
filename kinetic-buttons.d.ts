export type KBSize = 'sm' | 'md' | 'lg' | number;
export type KBVariant = 'solid' | 'outline';

export interface KBOptions {
  type?: string;
  label?: string | null;
  icon?: 'none' | false;
  theme?: string;                 // emerald | ocean | violet | crimson | sunset | graphite | snow | your own
  color?: string;                 // any CSS color — overrides theme
  size?: KBSize;
  variant?: KBVariant;
  speed?: number;                 // 1 = normal, 2 = twice as fast
  sound?: boolean;
  haptics?: boolean;
  duration?: number;              // ms of the simulated progress when no task is given
  // download
  href?: string; filename?: string;
  // upload
  accept?: string; multiple?: boolean;
  // share
  url?: string; title?: string; menu?: boolean;
  // copy
  copy?: string; target?: string;
  onStart?: (ctl: KBController) => unknown | Promise<unknown>;
  onDone?: (ctl: KBController) => void;
  onError?: (error: unknown, ctl: KBController) => void;
  [custom: string]: unknown;
}
export interface KBController {
  button: KBButton;
  progress(percent: number): void;
  files?: File[]; file?: File;
  [k: string]: unknown;
}
export interface KBButton {
  el: HTMLElement;
  set(o: KBOptions): KBButton;
  run(extra?: { task?: (ctl: KBController) => unknown } & Record<string, unknown>): Promise<boolean>;
  destroy(): void;
}
export interface KBTypeDefinition {
  icon: string; vb?: number; label?: string; theme?: string; duration?: number; aria?: boolean;
  defaults?: KBOptions;
  task?(ctl: KBController, b: KBButton): unknown;
  click?(b: KBButton, e: MouseEvent): void;
  build?(b: KBButton, label: string): string;
  play?(b: KBButton, ctl: KBController, p?: Promise<unknown>): Promise<void>;
}
export interface KBConfig { sound: boolean; volume: number; haptics: boolean; speed: number; lang: string; theme: string; size: KBSize; variant: KBVariant; observe: boolean }

declare const KB: {
  version: string;
  types: Record<string, KBTypeDefinition>;
  themes: Record<string, string | { color: string; fg?: string; a?: string; c?: string; ring?: string }>;
  i18n: Record<string, Record<string, string>>;
  share: { targets: Record<string, { label: string; color: string; slug: string; dark?: boolean; url: (url: string, title: string) => string }>; add(id: string, def: object): typeof KB; fbAppId: number | string };
  init(root?: ParentNode): void;
  mount(el: HTMLElement, o?: KBOptions): KBButton;
  create(type: string, o?: KBOptions): HTMLButtonElement;
  register(name: string, def: KBTypeDefinition): typeof KB;
  theme(name: string, spec: string | { color: string; fg?: string; a?: string; c?: string; ring?: string }): typeof KB;
  config(o?: Partial<KBConfig>): KBConfig;
  readonly settings: KBConfig;
};
export default KB;
export { KB };
declare global { interface HTMLElement { kb?: KBButton } interface Window { KB: typeof KB } }
