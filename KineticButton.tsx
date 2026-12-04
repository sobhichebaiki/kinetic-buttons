// React wrapper — copy next to kinetic-buttons.js (and kinetic-buttons.d.ts).
// Usage: <KineticButton type="upload" theme="violet" onStart={async ({ files, progress }) => { ... }} />
import { useEffect, useRef } from "react";
import KB, { type KBOptions } from "./kinetic-buttons.js";

export type KineticButtonProps = KBOptions & { type?: string; className?: string; style?: React.CSSProperties };

export default function KineticButton({ type = "download", className, style, ...opts }: KineticButtonProps) {
  const ref = useRef<HTMLButtonElement>(null);
  const latest = useRef(opts);
  latest.current = opts;

  // mount once per type; callbacks always read the latest props (no stale closures)
  useEffect(() => {
    const b = KB.mount(ref.current!, {
      ...latest.current, type,
      onStart: (c) => latest.current.onStart?.(c),
      onDone: (c) => latest.current.onDone?.(c),
      onError: (e, c) => latest.current.onError?.(e, c),
    });
    return () => b.destroy();
  }, [type]);

  // live-update visual props
  const { label, theme, color, size, variant, speed, sound, href, filename, copy, url, title } = opts;
  useEffect(() => {
    ref.current?.kb?.set({ label, theme, color, size, variant, speed, sound, href, filename, copy, url, title });
  }, [label, theme, color, size, variant, speed, sound, href, filename, copy, url, title]);

  return <button ref={ref} className={className} style={style} />;
}
