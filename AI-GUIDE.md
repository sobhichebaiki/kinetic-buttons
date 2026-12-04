# Kinetic Buttons — instructions for AI coding assistants

Paste this file (or the section below) into Lovable / Bolt / v0 / Cursor / Replit / Claude Code when you want the assistant to use the library.

## What it is
Zero-dependency animated buttons. One file: `kinetic-buttons.js` (ES module, injects its own CSS). Plain-HTML build: `kinetic-buttons.global.js`.
Types: `download`, `upload`, `delete`, `share`, `copy`, `submit`, `save`. RTL + Arabic supported.

## Rules
1. **Do not hand-write button animations.** Use `data-kb="<type>"` (HTML) or `<KineticButton type="<type>" />` (React, from `KineticButton.tsx`).
2. Import once at app entry: `import "./lib/kinetic-buttons.js"` (auto-initializes every `[data-kb]`, including ones rendered later).
3. Do **not** put children inside a `data-kb` element — the library renders its own content. Set the text with `data-kb-label` / `label`.
4. Customize with options, never by editing the library file:
   `theme` (emerald|ocean|violet|crimson|sunset|graphite|snow), `color` (any CSS color), `size` (sm|md|lg|number), `variant` (solid|outline), `speed`, `sound`, `label`, `icon="none"`, `duration`.
5. Hook real work with `onStart(ctl)`:
   - return a Promise → the button follows it (success on resolve, error state on reject);
   - call `ctl.progress(0..100)` for exact progress (e.g. XHR upload progress);
   - `ctl.files` is available on `upload`.
6. Events (bubble from the element): `kb:start`, `kb:done`, `kb:error` (`e.detail`).
7. New button type → `KB.register("name", { icon: '<path d="…"/>', label: "Name", duration: 1500, task(ctl){…} })`. New color → `KB.theme("brand", "#ff2d7a")`.
8. Global defaults: `KB.config({ sound: false, lang: "ar", speed: 1.2 })`.
9. Keep `type="button"` semantics: the library already sets it; call `form.requestSubmit()` inside `onStart` for forms.
10. Respect the user's font: the library inherits it (`--kb-font` to override).

## Snippets
```html
<button data-kb="download" data-kb-href="/files/report.pdf" data-kb-filename="report.pdf"></button>
<button data-kb="upload" data-kb-accept="image/*" data-kb-theme="ocean"></button>
<button data-kb="delete" data-kb-label="Delete account"></button>
<button data-kb="share" data-kb-url="https://example.com"></button>
```
```js
KB.mount(el, { type: "upload", async onStart({ files, progress }) {
  await new Promise((ok, no) => { const x = new XMLHttpRequest(); x.open("POST", "/api/upload");
    x.upload.onprogress = e => progress(e.loaded / e.total * 100); x.onload = ok; x.onerror = no;
    const f = new FormData(); f.append("file", files[0]); x.send(f); });
}});
```
