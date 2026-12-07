export const PROMPT_BAR_CSS = `
.prompt-bar {
  --pb-bg: #27272a;
  --pb-ink: #f5f5f5;
  --pb-menu: #323236;
  --pb-w: 400px;
  --pb-radius: 16px;
  --pb-press: 0.96;
  --pb-spark: #b39dff;
  --pb-ease-out: cubic-bezier(0.23, 1, 0.32, 1);
  --pb-muted: color-mix(in srgb, var(--pb-ink) 55%, transparent);
  --pb-hover: color-mix(in srgb, var(--pb-ink) 8%, transparent);

  position: relative;
  width: min(var(--pb-w), 100%);
  color: var(--pb-ink);
  font-family: inherit;
  font-size: 14px;
  line-height: 22px;
}

.prompt-bar__menu {
  position: absolute;
  right: 0;
  bottom: calc(100% + 8px);
  left: 0;
  z-index: 2;
  padding: 4px;
  border-radius: 12px;
  background: var(--pb-menu);
  box-shadow: 0 10px 30px -10px rgba(0, 0, 0, 0.35), 0 1px 2px rgba(0, 0, 0, 0.08);
  transform-origin: bottom center;
  animation: prompt-bar-pop 180ms var(--pb-ease-out) both;
}

.prompt-bar__menu[data-kind='model'] {
  right: auto;
  width: 200px;
  transform-origin: bottom left;
}

@keyframes prompt-bar-pop {
  from { opacity: 0; transform: translateY(4px) scale(0.98); }
}

.prompt-bar__glow {
  position: absolute;
  right: 4px;
  left: 4px;
  border-radius: 8px;
  background: var(--pb-hover);
  opacity: 0;
  pointer-events: none;
  transition: top 220ms var(--pb-ease-out), height 220ms var(--pb-ease-out), opacity 150ms ease;
}

.prompt-bar__row {
  position: relative;
  z-index: 1;
  display: flex;
  align-items: center;
  gap: 10px;
  width: 100%;
  height: 36px;
  padding: 0 8px;
  border: 0;
  border-radius: 8px;
  background: transparent;
  color: inherit;
  font: inherit;
  text-align: left;
  cursor: pointer;
  outline: none;
  -webkit-tap-highlight-color: transparent;
}

.prompt-bar__row-icon {
  display: inline-flex;
  flex: none;
  justify-content: center;
  width: 20px;
  color: color-mix(in srgb, var(--pb-ink) 70%, transparent);
}

.prompt-bar__row-name { flex: none; font-size: 13px; font-weight: 500; }

.prompt-bar__row-desc {
  flex: 1 1 auto;
  min-width: 0;
  overflow: hidden;
  color: var(--pb-muted);
  font-size: 12px;
  white-space: nowrap;
  text-overflow: ellipsis;
}

.prompt-bar__row-tag { flex: none; margin-left: auto; color: var(--pb-muted); font-size: 11px; }
.prompt-bar__row-check { display: inline-flex; flex: none; justify-content: center; width: 16px; opacity: 0; }
.prompt-bar__row-check[data-on] { opacity: 1; }

.prompt-bar__empty {
  display: flex;
  align-items: center;
  height: 36px;
  padding: 0 8px;
  color: var(--pb-muted);
  font-size: 12px;
}

.prompt-bar__field {
  position: relative;
  isolation: isolate;
  display: flex;
  flex-direction: column;
  gap: 8px;
  padding: 12px;
  border-radius: var(--pb-radius);
  background: var(--pb-bg);
  cursor: text;
}

.prompt-bar__field::before {
  content: '';
  position: absolute;
  inset: 0;
  z-index: -1;
  border-radius: inherit;
  background: radial-gradient(140% 120% at 0% 100%, color-mix(in srgb, var(--pb-spark) 26%, transparent), transparent 62%);
  opacity: 0;
  pointer-events: none;
  transition: opacity 500ms ease;
}

.prompt-bar__field[data-max]::before { opacity: 1; }

.prompt-bar__sparks {
  position: absolute;
  inset: 0;
  z-index: -1;
  width: 100%;
  height: 100%;
  border-radius: inherit;
  pointer-events: none;
}

.prompt-bar__chips { display: flex; flex-wrap: wrap; gap: 6px; }

.prompt-bar__chip {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  height: 26px;
  padding: 0 4px 0 8px;
  border-radius: 8px;
  background: var(--pb-hover);
  font-size: 12px;
  animation: prompt-bar-pop 200ms var(--pb-ease-out) both;
}

.prompt-bar__chip-name { max-width: 144px; overflow: hidden; white-space: nowrap; text-overflow: ellipsis; }

.prompt-bar__chip-x {
  display: inline-grid;
  place-items: center;
  width: 18px;
  height: 18px;
  padding: 0;
  border: 0;
  border-radius: 5px;
  background: transparent;
  color: inherit;
  opacity: 0.6;
  cursor: pointer;
  outline: none;
  transition: opacity 120ms ease, background-color 120ms ease;
}

.prompt-bar__chip-x:hover { background: color-mix(in srgb, var(--pb-ink) 10%, transparent); opacity: 1; }

.prompt-bar__input {
  display: block;
  width: 100%;
  padding: 0;
  border: 0;
  background: transparent;
  color: inherit;
  font: inherit;
  font-size: 14px;
  line-height: 22px;
  resize: none;
  outline: none;
  overflow-wrap: anywhere;
}

.prompt-bar__input::placeholder { color: color-mix(in srgb, var(--pb-ink) 45%, transparent); }

@media (pointer: coarse) {
  .prompt-bar__input { font-size: 16px; }
}

.prompt-bar__bar { display: flex; align-items: center; gap: 4px; }
.prompt-bar__spacer { flex: 1 1 auto; }

.prompt-bar__tool,
.prompt-bar__pick,
.prompt-bar__send {
  flex: none;
  border: 0;
  font: inherit;
  cursor: pointer;
  outline: none;
  user-select: none;
  -webkit-user-select: none;
  -webkit-tap-highlight-color: transparent;
  touch-action: manipulation;
}

.prompt-bar__tool {
  display: inline-grid;
  place-items: center;
  width: 28px;
  height: 28px;
  padding: 0;
  border-radius: 8px;
  background: transparent;
  color: color-mix(in srgb, var(--pb-ink) 60%, transparent);
  transition: background-color 150ms ease, color 150ms ease, transform 160ms var(--pb-ease-out);
}

.prompt-bar__tool:active { transform: scale(0.94); }

.prompt-bar__pick {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  height: 28px;
  padding: 0 8px;
  border-radius: 8px;
  background: transparent;
  color: color-mix(in srgb, var(--pb-ink) 70%, transparent);
  font-size: 12px;
  font-weight: 500;
  transition: background-color 150ms ease, color 150ms ease;
}

.prompt-bar__tool[data-on],
.prompt-bar__pick[data-on] { background: var(--pb-hover); color: var(--pb-ink); }

@media (hover: hover) and (pointer: fine) {
  .prompt-bar__tool:hover,
  .prompt-bar__pick:hover { background: var(--pb-hover); color: var(--pb-ink); }
}

.prompt-bar__pick[data-max] { color: var(--pb-spark); }

.prompt-bar__menu[data-kind='effort'] {
  right: auto;
  width: 248px;
  padding: 12px 14px 14px;
  transform-origin: bottom left;
}

.prompt-bar__effort-head { display: flex; align-items: center; gap: 8px; font-size: 13px; line-height: 18px; }
.prompt-bar__effort-title { color: var(--pb-muted); }
.prompt-bar__effort-level { font-weight: 500; }
.prompt-bar__effort-help { display: inline-flex; margin-left: auto; color: var(--pb-muted); }
.prompt-bar__effort-ends {
  display: flex;
  justify-content: space-between;
  margin-top: 12px;
  color: var(--pb-muted);
  font-size: 12px;
  line-height: 16px;
}

.prompt-bar__effort-track {
  position: relative;
  height: 22px;
  margin-top: 8px;
  border-radius: 11px;
  background: var(--pb-hover);
  cursor: pointer;
  outline: none;
  touch-action: none;
  user-select: none;
  -webkit-user-select: none;
}

.prompt-bar__effort-fill {
  position: absolute;
  top: 0;
  bottom: 0;
  left: 0;
  width: var(--pb-effort-fill);
  border-radius: 11px;
  background: color-mix(in srgb, var(--pb-ink) 18%, transparent);
  transition: width 220ms var(--pb-ease-out), background-color 300ms ease;
}

.prompt-bar__effort-dot {
  position: absolute;
  top: 50%;
  width: 4px;
  height: 4px;
  margin: -2px 0 0 -2px;
  border-radius: 50%;
  background: color-mix(in srgb, var(--pb-ink) 30%, transparent);
}

.prompt-bar__effort-thumb {
  position: absolute;
  top: -3px;
  left: var(--pb-effort-x);
  width: 14px;
  height: 28px;
  margin-left: -7px;
  border-radius: 7px;
  background: var(--pb-ink);
  box-shadow: 0 2px 6px rgba(0, 0, 0, 0.25);
  transition: left 220ms var(--pb-ease-out), background-color 300ms ease;
}

.prompt-bar[data-max] .prompt-bar__effort-fill { background: color-mix(in srgb, var(--pb-spark) 35%, transparent); }
.prompt-bar[data-max] .prompt-bar__effort-thumb { background: var(--pb-spark); }

.prompt-bar__eq { display: flex; align-items: center; gap: 2.5px; height: 14px; }

.prompt-bar__eq i {
  display: block;
  width: 2.5px;
  height: 100%;
  border-radius: 999px;
  background: currentColor;
  transform-origin: center;
  animation: prompt-bar-eq 900ms ease-in-out infinite;
}

.prompt-bar__eq i:nth-child(2) { animation-delay: 150ms; }
.prompt-bar__eq i:nth-child(3) { animation-delay: 300ms; }

@keyframes prompt-bar-eq {
  0%, 100% { transform: scaleY(0.35); }
  50% { transform: scaleY(1); }
}

.prompt-bar__send {
  position: relative;
  display: inline-grid;
  place-items: center;
  width: 28px;
  height: 28px;
  padding: 0;
  border-radius: 8px;
  background: color-mix(in srgb, var(--pb-ink) 12%, var(--pb-bg));
  color: color-mix(in srgb, var(--pb-ink) 55%, var(--pb-bg));
  transition: background-color 200ms ease, color 200ms ease, transform 160ms var(--pb-ease-out);
}

.prompt-bar__send:disabled { cursor: default; }
.prompt-bar__send[data-armed] { background: var(--pb-ink); color: var(--pb-bg); }
.prompt-bar__send[data-pressed] { transform: scale(var(--pb-press)); }

.prompt-bar__glyph { display: block; width: 16px; height: 16px; transform-origin: 50% 50%; }

@media (prefers-reduced-motion: reduce) {
  .prompt-bar__menu,
  .prompt-bar__chip { animation: none; }
  .prompt-bar__glow { transition: opacity 150ms ease; }
  .prompt-bar__effort-fill,
  .prompt-bar__effort-thumb { transition: background-color 300ms ease; }
  .prompt-bar__tool:active,
  .prompt-bar__send[data-pressed] { transform: none; }
}
`

export const SEARCH_CSS = `
.sb { display: flex; flex-direction: column; gap: 14px; width: 100%; }
.sb-msg { margin: 0; font-size: 12.5px; letter-spacing: .02em; color: color-mix(in srgb, currentColor 62%, transparent); }
.sb-list { display: flex; flex-direction: column; gap: 10px; margin: 0; padding: 0; list-style: none; }
.sb-item {
  display: flex; flex-direction: column; gap: 6px;
  padding: 14px 16px; border-radius: 16px; text-decoration: none;
  background: rgba(255,255,255,.72);
  border: 1px solid rgba(255,255,255,.34);
  backdrop-filter: blur(14px) saturate(1.1);
  -webkit-backdrop-filter: blur(14px) saturate(1.1);
  box-shadow: 0 8px 24px rgba(6,10,18,.14);
  transition: transform .22s cubic-bezier(.23,1,.32,1), box-shadow .22s ease, border-color .22s ease;
}
.sb[data-dark] .sb-item { background: rgba(20,23,31,.62); border-color: rgba(255,255,255,.08); }
.sb-item:hover { transform: translateY(-2px); box-shadow: 0 14px 30px rgba(6,10,18,.22); }
.sb-title { font-size: 15px; font-weight: 600; }
.sb-excerpt { font-size: 13px; line-height: 1.65; opacity: .72; }
.sb-meta { display: flex; flex-wrap: wrap; gap: 10px; font-size: 11.5px; opacity: .5; }
.sb-meta em { font-style: normal; }
`

export const OVERLAY_CSS = `
#nav .nav-search-li, #nav #nav-search { display: inline-flex; align-items: center; }
#nav #nav-search {
  padding: 0; margin: 0 2px; border: 0; background: transparent;
  color: inherit; cursor: pointer; line-height: 1;
  opacity: .9; transition: opacity .2s ease, transform .2s ease;
}
#nav #nav-search:hover { opacity: 1; transform: scale(1.06); }

.so {
  position: fixed; inset: 0; z-index: 90;
  display: flex; align-items: flex-start; justify-content: center;
  padding: 12vh 20px 24px;
}
.so-backdrop {
  position: absolute; inset: 0;
  background: rgba(8, 10, 16, .42);
  backdrop-filter: blur(10px) saturate(1.05);
  -webkit-backdrop-filter: blur(10px) saturate(1.05);
  animation: so-fade .22s ease both;
}
.so[data-dark] .so-backdrop { background: rgba(4, 5, 9, .58); }
@keyframes so-fade { from { opacity: 0; } }

.so-panel {
  position: relative; z-index: 1;
  display: flex; flex-direction: column; gap: 14px;
  width: min(660px, 100%);
  max-height: 72vh; overflow-y: auto;
  padding: 20px;
  border-radius: 22px;
  background: rgba(255, 255, 255, .93);
  border: 1px solid rgba(255, 255, 255, .4);
  box-shadow: 0 24px 60px -18px rgba(4, 8, 16, .5);
  backdrop-filter: blur(22px) saturate(1.12);
  -webkit-backdrop-filter: blur(22px) saturate(1.12);
  animation: so-rise .26s cubic-bezier(.23, 1, .32, 1) both;
}
.so[data-dark] .so-panel {
  background: rgba(16, 19, 26, .9);
  border-color: rgba(255, 255, 255, .08);
}
@keyframes so-rise { from { opacity: 0; transform: translateY(-10px) scale(.985); } }

.so-msg { margin: 0; font-size: 12.5px; opacity: .62; }
.so-list { display: flex; flex-direction: column; gap: 8px; margin: 0; padding: 0; list-style: none; }
.so-item {
  display: flex; flex-direction: column; gap: 5px;
  padding: 12px 14px; border-radius: 14px; text-decoration: none;
  background: rgba(248, 249, 252, .95);
  border: 1px solid rgba(20, 24, 32, .07);
  transition: transform .18s ease, background-color .18s ease, box-shadow .18s ease;
}
.so[data-dark] .so-item { background: rgba(31, 35, 45, .92); border-color: rgba(255, 255, 255, .07); }
.so-item:hover { transform: translateY(-1px); box-shadow: 0 10px 24px rgba(6, 10, 18, .18); }
.so-title { font-size: 14.5px; font-weight: 600; }
.so-excerpt { font-size: 12.5px; line-height: 1.6; opacity: .7; }
.so-meta { display: flex; flex-wrap: wrap; gap: 10px; font-size: 11px; opacity: .5; }
.so-meta em { font-style: normal; }
.so-hint { margin: 2px 0 0; text-align: center; font-size: 11px; opacity: .45; }
.so-hint kbd {
  padding: 1px 5px; border-radius: 5px; font-family: inherit; font-size: 10.5px;
  background: rgba(127, 131, 141, .18);
}
`
