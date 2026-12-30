#!/usr/bin/env node
/**
 * Recipe Card Generator
 * Usage: node generate.js src/recipes/my-recipe.json
 *        node generate.js          (builds all recipes in src/recipes/)
 */

import { readFileSync, writeFileSync, readdirSync, mkdirSync, existsSync, statSync } from "fs";
import { join, basename, dirname } from "path";
import { fileURLToPath } from "url";
import { execSync } from "child_process";

const __dirname = dirname(fileURLToPath(import.meta.url));

// ─── CSS ───────────────────────────────────────────────────────────────────────

const CSS = `
:root{
  --background-primary:#18130d;
  --background-secondary:#221c14;
  --foreground-primary:rgba(255,255,255,.93);
  --foreground-secondary:#c2bdb2;
  --foreground-tertiary:#9a9488;
  --accent:#ff8b00;
  --accent-dark:#ff5800;
  --accent-glow:rgba(255,139,0,.18);
  --border:#3a3328;
  --border-strong:#504839;
  --surface-muted:#2a2318;
  --shadow-elevated:0 8px 24px rgba(0,0,0,.45);

  --radius-xl: 26px;
  --radius-lg: 20px;
  --radius-md: 16px;

  --focus: 0 0 0 3px rgba(255,139,0,.24);

  --font: ui-sans-serif, system-ui, -apple-system, Segoe UI, Roboto, Helvetica, Arial, "Apple Color Emoji","Segoe UI Emoji";
  --mono: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, "Liberation Mono", "Courier New", monospace;

  --text-xs: 12px;
  --text-sm: 14px;
  --text-base: 16px;
  --text-lg: 18px;
  --text-xl: 20px;
  --text-2xl: 24px;
  --text-3xl: 30px;

  --chrome-header-bg: rgba(24,19,13,.88);
  --chrome-footer-fill: linear-gradient(to top, rgba(24,19,13,.94), rgba(24,19,13,.65));
}
html[data-theme="light"]{
  --background-primary:#ddd9ce;
  --background-secondary:#ece9e1;
  --foreground-primary:#1a1a17;
  --foreground-secondary:#4a4740;
  --foreground-tertiary:#7a766d;
  --accent:#d47400;
  --accent-dark:#b86200;
  --accent-glow:rgba(212,116,0,.14);
  --border:#c4bfb3;
  --border-strong:#a8a295;
  --surface-muted:#d5d0c5;
  --shadow-elevated:0 4px 12px rgba(0,0,0,.08);
  --focus: 0 0 0 3px rgba(212,116,0,.28);
  --chrome-header-bg: rgba(221,217,206,.88);
  --chrome-footer-fill: linear-gradient(to top, rgba(221,217,206,.94), rgba(221,217,206,.65));
}

*{ box-sizing:border-box; }
html,body{ height:100%; overflow-x:hidden; }
body{
  margin:0;
  font-family: var(--font);
  color: var(--foreground-primary);
  background: var(--background-primary);
  -webkit-font-smoothing: antialiased;
  -moz-osx-font-smoothing: grayscale;
  overflow-x:hidden;
}

@supports (padding: max(0px)) {
  .safe-top{ padding-top: max(14px, env(safe-area-inset-top)); }
  .safe-bot{ padding-bottom: max(14px, env(safe-area-inset-bottom)); }
  .bottombar.safe-bot,
  .expanded-steps-footer.safe-bot{
    padding-bottom: max(8px, calc(env(safe-area-inset-bottom) - 14px));
  }
}

.app{
  max-width: 560px;
  margin: 0 auto;
  min-height: 100%;
  display:flex;
  flex-direction:column;
}

header{
  position: sticky;
  top:0;
  z-index: 10;
  backdrop-filter: blur(12px);
  background: var(--chrome-header-bg);
  border-bottom: 1px solid var(--border);
}
.top-nav{
  display:flex;
  align-items:center;
  justify-content:space-between;
  gap:10px;
  padding: 12px 14px;
}
.top-nav-actions{
  display:flex;
  align-items:center;
  gap:6px;
  flex-shrink:0;
}
.top-nav .btn{
  box-shadow: none;
  min-height: 40px;
  padding: 0 12px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  border-radius: 12px;
}
.top-nav .btn:focus-visible{
  box-shadow: var(--focus);
}
.top-nav .btn:active{
  transform: scale(.98);
}
#openIngredients{
  white-space: nowrap;
}
.prompt-menu{
  position: relative;
}
.prompt-menu > summary{
  list-style: none;
  cursor: pointer;
}
.prompt-menu > summary::-webkit-details-marker{ display: none; }
.prompt-menu-label{
  white-space: nowrap;
}
.prompt-menu-chevron{
  width: 16px;
  height: 16px;
  opacity: .72;
  transition: transform .15s ease;
}
.prompt-menu[open] .prompt-menu-chevron{
  transform: rotate(180deg);
}
.prompt-menu-panel{
  position: absolute;
  top: calc(100% + 6px);
  right: 0;
  z-index: 20;
  min-width: 210px;
  padding: 6px;
  border: 1px solid var(--border);
  border-radius: 14px;
  background: var(--background-secondary);
  box-shadow: var(--shadow-elevated);
}
.prompt-menu-item{
  appearance: none;
  display: block;
  width: 100%;
  border: none;
  background: transparent;
  color: var(--foreground-primary);
  padding: 10px 12px;
  border-radius: 10px;
  font: inherit;
  font-size: var(--text-sm);
  font-weight: 700;
  text-align: left;
  cursor: pointer;
}
.prompt-menu-item:hover{
  background: var(--surface-muted);
}
.prompt-menu-item:focus-visible{
  outline: none;
  box-shadow: var(--focus);
}
.prompt-menu-item[data-copied="true"]{
  color: var(--accent);
}
.topbar{
  padding: 14px 14px 12px;
  display:flex;
  flex-direction:column;
  gap:10px;
}

.brandrow{
  display:flex;
  align-items:flex-start;
  justify-content:space-between;
  gap:10px;
}
.brandrow .btn{
  display:inline-flex;
  align-items:center;
  gap:8px;
}

.titlecluster{
  display:flex;
  align-items:flex-start;
  gap:10px;
  min-width:0;
  flex:1;
}
.titlestack{
  min-width:0;
  flex:1;
}
a.btn{ text-decoration:none; color:inherit; }
.btn-back{
  flex-shrink:0;
  align-self: center;
  width: 40px;
  padding: 0;
}

.title{
  margin:0;
  line-height:1.05;
  letter-spacing:.2px;
  font-weight: 850;
  font-size: 22px;
}

.subtitle{
  margin:6px 0 0;
  color: var(--foreground-secondary);
  font-size: var(--text-sm);
  line-height:1.35;
}

.chiprow{
  overflow-x:auto;
  overflow-y:hidden;
  -webkit-overflow-scrolling:touch;
  scrollbar-width:none;
  -ms-overflow-style:none;
  overscroll-behavior-x:contain;
}
.chiprow::-webkit-scrollbar{ display:none; }

.chips{
  display:flex;
  gap:0;
  flex-wrap:wrap;
  align-items:center;
}

.chip{
  display:inline-flex;
  align-items:center;
  gap:6px;
  padding: 0;
  border: none;
  background: transparent;
  font-size: var(--text-xs);
  color: var(--foreground-secondary);
  white-space:nowrap;
}
.chip + .chip::before{
  content: "·";
  margin: 0 8px;
  color: var(--foreground-tertiary);
  font-weight: 700;
}

.chip b{ color: var(--foreground-primary); font-weight: 800; }
.dot{
  width: 8px; height: 8px; border-radius: 999px;
  background: var(--accent);
  box-shadow: 0 0 0 4px var(--accent-glow);
}

.btn{
  appearance:none;
  border:1px solid var(--border);
  background: var(--surface-muted);
  color: var(--foreground-primary);
  padding: 10px 12px;
  border-radius: 14px;
  font-weight: 800;
  font-size: var(--text-sm);
  letter-spacing:.2px;
  box-shadow: var(--shadow-elevated);
  cursor:pointer;
  transition: transform .08s ease, background .2s ease, border-color .2s ease;
  user-select:none;
  -webkit-tap-highlight-color: transparent;
}
.btn:hover{ border-color: var(--border-strong); }
.btn:active{ transform: scale(.985); }
.btn:focus-visible{ outline:none; box-shadow: var(--shadow-elevated), var(--focus); }
.copy-prompt-btn{
  display:inline-flex;
  align-items:center;
  justify-content:center;
  width:100%;
}
.copy-prompt-label{
  min-width:0;
  overflow:hidden;
  text-overflow:ellipsis;
  white-space:nowrap;
}
.copy-prompt-btn[data-copied="true"]{
  border-color: color-mix(in srgb, var(--accent) 45%, transparent);
}

.icon{
  flex-shrink:0;
  width:20px;
  height:20px;
  display:block;
}
.icon-inline{ width:18px; height:18px; }

.btn.primary{
  background: linear-gradient(180deg, color-mix(in srgb, var(--accent) 22%, transparent), color-mix(in srgb, var(--accent-dark) 12%, transparent));
  border-color: color-mix(in srgb, var(--accent) 35%, transparent);
}


.hero-wrap{
  padding: 0 14px 12px;
}
.hero-img{
  aspect-ratio: 16 / 10;
  width: 100%;
  max-height: 220px;
  overflow: hidden;
  border-radius: var(--radius-xl);
  border: 1px solid var(--border);
  background: var(--surface-muted);
}
.hero-img img{
  width: 100%;
  height: 100%;
  object-fit: cover;
  display: block;
}
.hero-fallback{
  position: relative;
  display: flex;
  align-items: center;
  justify-content: center;
  min-height: 0;
  background: linear-gradient(
    135deg,
    hsl(var(--hero-seed) 55% 38%),
    hsl(calc(var(--hero-seed) + 40) 52% 24%)
  );
}
.hero-fallback::before{
  content: attr(data-initial);
  font-size: clamp(44px, 16vw, 80px);
  font-weight: 900;
  color: rgba(255, 255, 255, 0.22);
  letter-spacing: -0.03em;
  line-height: 1;
  user-select: none;
  pointer-events: none;
}
html[data-theme="light"] .hero-fallback{
  background: linear-gradient(
    135deg,
    hsl(var(--hero-seed) 42% 52%),
    hsl(calc(var(--hero-seed) + 40) 38% 40%)
  );
}
html[data-theme="light"] .hero-fallback::before{
  color: rgba(0, 0, 0, 0.12);
}

main{
  flex:1;
  padding: 14px;
  display:flex;
  flex-direction:column;
  gap: 12px;
}

.swiper{
  width:100%;
  overflow:hidden;
  touch-action: pan-y;
}
.swiper-slide{ height:auto; display:flex; }

.card{
  width:100%;
  border-radius: var(--radius-xl);
  border: 1px solid var(--border);
  background: var(--background-secondary);
  box-shadow: var(--shadow-elevated);
  padding: 16px 16px 18px;
  display:flex;
  flex-direction:column;
  gap: 12px;
  position:relative;
  overflow:hidden;
}

.cardhead{
  display:flex;
  align-items:flex-start;
  justify-content:space-between;
  gap: 12px;
  z-index:1;
}
.kicker{
  margin:0 0 4px;
  text-transform:uppercase;
  letter-spacing:.18em;
  color: var(--foreground-tertiary);
  font-size: 11px;
  font-weight: 900;
}
.h{
  margin:0;
  font-size: var(--text-2xl);
  line-height:1.1;
  font-weight: 900;
  letter-spacing:.2px;
}

.cardbody{ z-index:1; }
.step-actions{
  margin-top: 14px;
  display:flex;
  gap: 10px;
}
.landing-actions{
  display:flex;
  gap: 10px;
}
.landing-actions .btn{
  flex: 1;
}
.p{
  margin:0;
  color: var(--foreground-primary);
  font-size: var(--text-base);
  line-height: 1.55;
}
.muted{
  color: var(--foreground-secondary);
  font-size: var(--text-sm);
  line-height: 1.5;
}

ul{
  margin: 0;
  padding-left: 18px;
  font-size: var(--text-base);
  line-height: 1.55;
  color: var(--foreground-primary);
}
li{ margin: 5px 0; }

.callout{
  margin-top:auto;
  border-radius: var(--radius-lg);
  border:1px solid var(--border);
  background: var(--surface-muted);
  padding: 12px 12px;
  color: var(--foreground-secondary);
  font-size: var(--text-sm);
  line-height: 1.45;
  z-index:1;
}
.callout strong{ color: var(--foreground-primary); }

.checkrow{
  display:flex;
  gap:10px;
  align-items:center;
  padding: 10px 12px;
  border-radius: var(--radius-lg);
  border:1px solid var(--border);
  background: var(--surface-muted);
}
.checkrow input{
  width: 18px; height: 18px;
  accent-color: var(--accent);
  cursor:pointer;
}
.checkrow label{
  cursor:pointer;
  font-weight: 800;
  font-size: var(--text-sm);
  color: var(--foreground-primary);
  line-height: 1.25;
}

.expanded-steps-footer{
  border-top: 1px solid var(--border);
  background: var(--chrome-footer-fill);
}
.bottombar{
  position: sticky;
  bottom:0;
  z-index: 10;
  backdrop-filter: blur(12px);
}

.tabbar{
  display:flex;
  align-items:center;
  gap:6px;
  padding: 8px 12px 0;
  overflow-x:auto;
  overflow-y:hidden;
  -webkit-overflow-scrolling:touch;
  scrollbar-width:none;
  -ms-overflow-style:none;
  overscroll-behavior-x:contain;
}
.tabbar::-webkit-scrollbar{ display:none; }
.tabbar:empty{ display:none; }
.tabbar[data-has-pins="false"] .pin-toggle{ margin-right:0; }
.expanded-steps-footer .tabbar[data-has-pins="false"]{ display:none; }
.pin-toggle{
  appearance:none;
  flex-shrink:0;
  width:34px;
  height:30px;
  border-radius:10px;
  border:1px solid var(--border);
  background: var(--surface-muted);
  color: var(--foreground-secondary);
  display:grid;
  place-items:center;
  cursor:pointer;
  padding:0;
  -webkit-tap-highlight-color: transparent;
  transition: background .15s ease, color .15s ease, border-color .15s ease;
}
.pin-toggle:hover{ color: var(--foreground-primary); border-color: var(--border-strong); }
.pin-toggle:focus-visible{ outline:none; box-shadow: var(--focus); }
.pin-toggle.pinned{
  background: var(--accent);
  border-color: var(--accent);
  color: #1a1200;
}
.pin-toggle .icon-pin{ width:16px; height:16px; }
.tab{
  flex-shrink:0;
  display:inline-flex;
  align-items:center;
  gap:4px;
  padding: 6px 4px 6px 10px;
  border-radius: 10px;
  border:1px solid var(--border);
  background: var(--surface-muted);
  font-size: var(--text-xs);
  font-weight: 700;
  color: var(--foreground-secondary);
  text-decoration:none;
  max-width: 180px;
  white-space:nowrap;
  transition: background .15s ease, color .15s ease, border-color .15s ease;
}
.tab:hover{ color: var(--foreground-primary); border-color: var(--border-strong); }
.tab.tab-active{
  background: linear-gradient(180deg, color-mix(in srgb, var(--accent) 22%, transparent), color-mix(in srgb, var(--accent-dark) 12%, transparent));
  border-color: color-mix(in srgb, var(--accent) 45%, transparent);
  color: var(--foreground-primary);
}
.tab-label{
  overflow:hidden;
  text-overflow:ellipsis;
  white-space:nowrap;
  max-width: 140px;
}
.tab-close{
  appearance:none;
  width:22px;
  height:22px;
  border-radius:7px;
  border:none;
  background:transparent;
  color: var(--foreground-tertiary);
  display:grid;
  place-items:center;
  cursor:pointer;
  padding:0;
  flex-shrink:0;
  -webkit-tap-highlight-color: transparent;
}
.tab-close:hover{ color: var(--foreground-primary); background: var(--border); }
.tab-close:focus-visible{ outline:none; box-shadow: var(--focus); }
.tab-close .icon-tab-close{ width:13px; height:13px; }
.tabbar-divider{
  flex-shrink:0;
  width:1px;
  height:20px;
  background: var(--border);
  margin: 0 2px;
}
.tabbar-divider:last-child{ display:none; }

.expanded-steps-footer{
  flex: 0 0 auto;
  backdrop-filter: blur(14px);
}
.nav{
  padding: 12px 14px;
  display:flex;
  gap:10px;
  align-items:center;
  justify-content:space-between;
}
.nav .btn{
  width: 46%;
  display:flex;
  justify-content:center;
  gap:8px;
  align-items:center;
}


dialog{
  width: min(520px, calc(100vw - 28px));
  border: 1px solid var(--border);
  border-radius: var(--radius-xl);
  background: var(--background-secondary);
  color: var(--foreground-primary);
  box-shadow: var(--shadow-elevated);
  padding: 0;
  overflow:hidden;
}
dialog::backdrop{
  background: rgba(0,0,0,.4);
  backdrop-filter: blur(2px);
}
.copy-fallback-dialog{
  padding: 0;
}
.copy-fallback-dialog .copy-fallback-body{
  padding: 16px;
  display: flex;
  flex-direction: column;
  gap: 12px;
}
.copy-fallback-dialog .copy-fallback-title{
  margin: 0;
  font-size: var(--text-lg);
  font-weight: 900;
}
.copy-fallback-dialog .copy-fallback-note{
  margin: 0;
  color: var(--foreground-secondary);
  font-size: var(--text-sm);
  line-height: 1.45;
}
.copy-fallback-dialog textarea{
  width: 100%;
  min-height: 280px;
  resize: vertical;
  border: 1px solid var(--border);
  border-radius: var(--radius-lg);
  background: var(--surface-muted);
  color: var(--foreground-primary);
  padding: 12px;
  font: 16px/1.45 var(--mono);
}
.copy-fallback-actions{
  display: flex;
  gap: 10px;
}
.copy-fallback-actions .btn{
  flex: 1;
  justify-content: center;
}
.copy-fallback-actions .hidden-view{
  display: none;
}
dialog.expanded-steps-dialog{
  inset: 0;
  margin: 0;
  padding: 0;
  width: 100vw;
  max-width: 100vw;
  height: 100dvh;
  max-height: 100dvh;
  border-radius: 0;
  border: none;
  overflow: hidden;
  display: flex;
  flex-direction: column;
  background: var(--background-primary);
  box-shadow: none;
}
dialog.expanded-steps-dialog:not([open]){ display: none; }
dialog.expanded-steps-dialog::backdrop{ background: rgba(0,0,0,.38); backdrop-filter: none; }
.expanded-steps-header{
  flex: 0 0 auto;
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding-left: 14px;
  padding-right: 14px;
  padding-bottom: 10px;
  border-bottom: 1px solid var(--border);
  background: var(--chrome-header-bg);
  backdrop-filter: blur(14px);
}
#dlg .expanded-steps-header{ justify-content: space-between; }
.expanded-steps-swiper{
  flex: 1;
  min-height: 0;
  overflow: hidden;
  touch-action: pan-y;
}
.expanded-steps-swiper .swiper-slide{
  height: 100%;
  overflow-y: auto;
  -webkit-overflow-scrolling: touch;
}
/* Reading scale on pane only (no universal * — compounds nested lists). */
.expanded-step-pane{
  padding: 16px;
  display: flex;
  flex-direction: column;
  gap: 14px;
  max-width: 560px;
  margin: 0 auto;
  font-size: 110%;
}
.expanded-step-pane .h{
  margin: 0;
  font-size: var(--text-xl);
  font-weight: 900;
  line-height: 1.1;
  letter-spacing: 0.2px;
}
.expanded-step-pane .kicker{
  font-size: var(--text-xs);
}
.expanded-step-pane .p{
  font-size: 1em;
}
.expanded-step-pane ul{
  font-size: 1em;
}
.expanded-step-pane .callout{
  font-size: 0.875em;
}
.expanded-step-pane .printnote{
  margin: 0;
  font-size: 0.875em;
}
.expanded-step-pane .checkrow label{
  font-size: 0.875em;
}
.pane-main{
  display: flex;
  flex-direction: column;
  gap: 14px;
}
.pane-sidebar{
  display: flex;
  flex-direction: column;
  gap: 12px;
}
@media (min-width: 768px) {
  .expanded-step-pane{
    flex-direction: row;
    align-items: flex-start;
    max-width: 1100px;
    gap: clamp(20px, 3vw, 40px);
    padding: clamp(16px, 2.5vw, 32px);
    font-size: clamp(100%, 1.8vw, 135%);
  }
  .expanded-step-pane .h{ font-size: clamp(var(--text-2xl), 3vw, var(--text-3xl)); }
  .expanded-step-pane .kicker{ font-size: var(--text-sm); }
  .pane-main{
    flex: 1;
    min-width: 0;
  }
  .pane-sidebar{
    width: clamp(260px, 32%, 380px);
    flex-shrink: 0;
    position: sticky;
    top: clamp(16px, 2.5vw, 32px);
    align-self: flex-start;
  }
  .pane-sidebar .measures-qty{
    white-space: normal;
  }
}
.pane-sidebar .callout{ margin-top: 0; }
.pane-sidebar .step-actions{ margin-top: 0; }
.pane-sidebar .measures{ margin-top: 0; }
.expanded-steps-body{
  flex: 1;
  min-height: 0;
  overflow-y: auto;
  -webkit-overflow-scrolling: touch;
}
.x{
  width: 40px; height: 40px;
  border-radius: 14px;
  border:1px solid var(--border);
  background: var(--surface-muted);
  color: var(--foreground-primary);
  display:flex;
  align-items:center;
  justify-content:center;
  cursor:pointer;
  padding:0;
}
.x .icon-close{ width:22px; height:22px; }
.x:focus-visible{ outline:none; box-shadow: var(--focus); }

.cook-timer{
  display: flex;
  align-items: center;
  gap: 10px;
}
.cook-timer-display{
  font-size: var(--text-lg);
  font-weight: 700;
  font-variant-numeric: tabular-nums;
  letter-spacing: 0.02em;
  color: var(--foreground-primary);
  min-width: 48px;
}
.cook-timer-btn{
  font-size: var(--text-xs);
  font-weight: 600;
  padding: 0 12px;
  height: 32px;
  border-radius: 10px;
  border: 1px solid var(--border);
  background: var(--surface-muted);
  color: var(--foreground-primary);
  cursor: pointer;
  white-space: nowrap;
  display: flex;
  align-items: center;
}
.cook-timer-btn:focus-visible{ outline: none; box-shadow: var(--focus); }
.cook-timer-btn[data-state="running"]{
  background: var(--accent);
  border-color: var(--accent);
  color: #fff;
}

.printnote{
  color: var(--foreground-secondary);
  font-size: var(--text-sm);
  line-height:1.45;
}

/* ── Dialog toggle ────────────────────────────── */
.dlg-toggle{
  display: flex;
  background: var(--surface-muted);
  border-radius: var(--radius-md);
  padding: 3px;
  gap: 2px;
}
.dlg-toggle-btn{
  appearance: none;
  border: none;
  background: transparent;
  font-family: var(--font);
  font-size: var(--text-sm);
  font-weight: 700;
  color: var(--foreground-tertiary);
  padding: 6px 14px;
  border-radius: calc(var(--radius-md) - 3px);
  cursor: pointer;
  white-space: nowrap;
  transition: background .15s, color .15s;
}
.dlg-toggle-btn.active{
  background: var(--accent);
  color: #1a1200;
  box-shadow: 0 1px 4px rgba(0,0,0,.18);
}
.hidden-view{ display: none; }

/* ── Shopping list ────────────────────────────── */
.shop-list{
  list-style: none;
  margin: 0;
  padding: 0;
  display: flex;
  flex-direction: column;
  gap: 0;
}
.shop-item{
  display: flex;
  align-items: flex-start;
  gap: 10px;
  padding: 12px;
  margin: 0; 
  margin-top: -1px;
  border: 1px solid var(--border);
  background: var(--surface-muted);
}
.shop-item input[type="checkbox"]{
  width: 24px;
  height: 24px;
  margin-top: 6px;
  accent-color: var(--accent);
  cursor: pointer;
  flex-shrink: 0;
}
.shop-item label{
  cursor: pointer;
  font-size: var(--text-2xl);
  font-weight: 700;
  color: var(--foreground-primary);
  line-height: 1.35;
}
.shop-item .subs{
  display: block;
  font-weight: 400;
  color: var(--foreground-tertiary);
  font-size: var(--text-xs);
  margin-top: 2px;
}

/* ── Per-step measurements ────────────────────── */
.measures{
  margin-top: 8px;
  border-radius: var(--radius-md);
  border: 1px solid var(--border);
  background: var(--surface-muted);
  overflow: hidden;
}
.measures-heading{
  margin: 0;
  padding: 8px 12px 6px;
  font-size: var(--text-xs);
  font-weight: 900;
  text-transform: uppercase;
  letter-spacing: .14em;
  color: var(--foreground-tertiary);
}
.measures-grid{
  display: grid;
  grid-template-columns: 1fr auto;
  gap: 0;
}
.measures-row{
  display: contents;
}
.measures-row > span{
  padding: 6px 12px;
  font-size: var(--text-sm);
  line-height: 1.35;
  border-top: 1px solid var(--border);
}
.measures-item{
  color: var(--foreground-primary);
  font-weight: 600;
}
.measures-alts{
  display: block;
  font-weight: 400;
  font-size: var(--text-xs);
  color: var(--foreground-tertiary);
  margin-top: 1px;
}
.measures-qty{
  color: var(--foreground-secondary);
  text-align: right;
  white-space: nowrap;
}

.body-list {
  background: transparent;
  padding: 0 2rem 1rem 2rem;
  border-radius: 0;
  margin: 8px 0;
}

@media (min-width: 640px) {
  .app{ max-width: 780px; }
  .title{ font-size: clamp(22px,3.5vw,30px); }
  .hero-img{ max-height: clamp(220px,28vw,360px); }
  .h{ font-size: clamp(24px,3.5vw,32px); }
  .p, ul{ font-size: var(--text-lg); }
}

/* ── Print layout (screen: hidden; @media print below) ── */
.print-recipe{ display:none; }

@media print{
  @page{
    size: letter;
    margin: 0.6in 0.55in;
  }

  html, body{
    height: auto !important;
    overflow: visible !important;
    background: #fff !important;
    color: #111 !important;
    -webkit-print-color-adjust: economy;
    print-color-adjust: economy;
  }

  .app,
  #ptr,
  dialog{
    display: none !important;
  }

  .print-recipe{
    display: block !important;
    font-family: "Iowan Old Style", "Palatino Linotype", Palatino, Georgia, "Times New Roman", serif;
    font-size: 10.5pt;
    line-height: 1.5;
    color: #111;
    background: #fff !important;
  }

  /* Neutralize screen-theme rules that leak via shared class names */
  .print-recipe,
  .print-recipe *{
    box-shadow: none !important;
    text-shadow: none !important;
  }
  .print-recipe .chip,
  .print-recipe .callout,
  .print-recipe .measures,
  .print-recipe .measures-heading,
  .print-recipe .measures-row > span,
  .print-recipe .p,
  .print-recipe ul,
  .print-recipe li{
    background: transparent !important;
  }

  .print-header{
    margin-bottom: 1.1rem;
    padding-bottom: 0.65rem;
    border-bottom: 1.5pt solid #111;
    background: transparent !important;
    position: static !important;
    backdrop-filter: none !important;
  }
  .print-title{
    margin: 0;
    font-family: ui-sans-serif, system-ui, -apple-system, "Segoe UI", Roboto, Helvetica, Arial, sans-serif;
    font-size: 21pt;
    font-weight: 850;
    line-height: 1.08;
    letter-spacing: -0.015em;
    color: #111 !important;
  }
  .print-subtitle{
    margin: 0.3rem 0 0.55rem;
    font-size: 10.5pt;
    color: #444 !important;
    line-height: 1.35;
  }
  .print-chips{
    display: flex;
    flex-wrap: wrap;
    gap: 5pt;
  }
  .print-chips .chip{
    display: inline-flex;
    align-items: center;
    gap: 5pt;
    padding: 2pt 7pt;
    border: 0.75pt solid #888;
    border-radius: 999px;
    font-family: ui-sans-serif, system-ui, -apple-system, sans-serif;
    font-size: 8pt;
    font-weight: 500;
    color: #333 !important;
    background: transparent !important;
  }
  .print-chips .chip b{
    font-weight: 800;
    color: #111 !important;
  }
  .print-chips .dot{
    width: 5pt;
    height: 5pt;
    background: #111 !important;
    box-shadow: none;
  }

  .print-layout{
    display: grid;
    grid-template-columns: minmax(0, 0.95fr) minmax(0, 2.05fr);
    gap: 0.45in;
    align-items: start;
  }

  .print-sidebar{
    break-inside: avoid;
    page-break-inside: avoid;
  }
  .print-sidebar-heading{
    margin: 0 0 0.45rem;
    font-family: ui-sans-serif, system-ui, -apple-system, sans-serif;
    font-size: 8.5pt;
    font-weight: 900;
    text-transform: uppercase;
    letter-spacing: 0.14em;
    color: #444 !important;
    border-bottom: 0.75pt solid #888;
    padding-bottom: 0.2rem;
  }
  .print-sidebar-note{
    margin: 0 0 0.5rem;
    font-size: 9pt;
    font-style: italic;
    color: #444 !important;
    line-height: 1.42;
  }
  .print-ingredients{
    margin: 0;
    padding-left: 1.05em;
    font-size: 9.25pt;
    line-height: 1.42;
    color: #111 !important;
  }
  .print-ingredients li{
    margin: 0.22rem 0;
    padding-left: 0.1em;
    color: #111 !important;
  }
  .print-sidebar-callout{
    margin-top: 0.65rem;
    padding: 0.35rem 0 0.35rem 0.5rem;
    border-left: 2pt solid #111;
    background: transparent !important;
    font-size: 8.75pt;
    line-height: 1.42;
    color: #333 !important;
  }
  .print-sidebar-callout strong{
    color: #111 !important;
  }

  .print-steps{
    min-width: 0;
  }
  .print-step{
    margin-bottom: 0.95rem;
    padding-bottom: 0.85rem;
    border-bottom: 0.5pt solid #bbb;
    break-inside: avoid;
    page-break-inside: avoid;
    background: transparent !important;
  }
  .print-step:last-child{
    margin-bottom: 0;
    padding-bottom: 0;
    border-bottom: none;
  }
  .print-step--overview{
    margin-bottom: 1.05rem;
    padding-bottom: 0.95rem;
    border-bottom: 0.75pt solid #888;
  }
  .print-step-head{
    background: transparent !important;
    position: static !important;
    backdrop-filter: none !important;
    border: none !important;
  }
  .print-kicker{
    margin: 0 0 0.12rem;
    font-family: ui-sans-serif, system-ui, -apple-system, sans-serif;
    font-size: 7.5pt;
    font-weight: 900;
    text-transform: uppercase;
    letter-spacing: 0.16em;
    color: #444 !important;
  }
  .print-step-title{
    margin: 0 0 0.45rem;
    font-family: ui-sans-serif, system-ui, -apple-system, sans-serif;
    font-size: 13.5pt;
    font-weight: 900;
    line-height: 1.12;
    letter-spacing: 0.01em;
    color: #111 !important;
  }

  .print-recipe .measures{
    margin: 0 0 0.5rem;
    border: 0.75pt solid #888;
    border-radius: 0;
    background: transparent !important;
    overflow: hidden;
  }
  .print-recipe .measures-heading{
    margin: 0;
    padding: 3pt 8pt;
    font-family: ui-sans-serif, system-ui, -apple-system, sans-serif;
    font-size: 6.75pt;
    font-weight: 900;
    letter-spacing: 0.12em;
    text-transform: uppercase;
    background: transparent !important;
    border-bottom: 0.75pt solid #888;
    color: #444 !important;
  }
  .print-recipe .measures-grid{
    display: grid;
    grid-template-columns: 1fr auto;
  }
  .print-recipe .measures-row > span{
    padding: 3pt 8pt;
    font-size: 8.75pt;
    line-height: 1.35;
    border-top: 0.5pt solid #ccc;
    color: #111 !important;
    background: transparent !important;
  }
  .print-recipe .measures-item{
    font-weight: 650;
    color: #111 !important;
  }
  .print-recipe .measures-qty{
    color: #333 !important;
    font-variant-numeric: tabular-nums;
    white-space: nowrap;
  }
  .print-recipe .measures-alts{
    color: #555 !important;
    font-size: 7.75pt;
  }

  .print-step-body .p{
    margin: 0 0 0.45rem;
    font-size: 10.5pt;
    line-height: 1.55;
    color: #111 !important;
  }
  .print-step-body ul,
  .print-step-body .body-list{
    margin: 0;
    padding-left: 1.2em;
    font-size: 10.5pt;
    line-height: 1.55;
    background: transparent !important;
    color: #111 !important;
  }
  .print-step-body li{
    margin: 0.28rem 0;
    color: #111 !important;
  }
  .print-step-body li::marker{
    color: #111;
    font-weight: 700;
  }
  .print-step-body .callout{
    margin: 0.55rem 0 0;
    padding: 0.35rem 0 0.35rem 0.5rem;
    border: none;
    border-left: 2pt solid #111;
    border-radius: 0;
    background: transparent !important;
    font-size: 9pt;
    line-height: 1.42;
    color: #333 !important;
  }
  .print-step-body .callout strong{
    color: #111 !important;
  }
  .print-step-body div[style*="height:8px"]{
    display: none;
  }

  a{ color: inherit; text-decoration: none; }
  strong{ font-weight: 700; color: inherit; }
}
/* ── Pull-to-refresh ──────────────────────────────── */
/* Visible slot clears notch; idle translate lifts entire circle above the viewport */
#ptr{
  position:fixed;top:calc(env(safe-area-inset-top, 0px) + 2em);left:50%;z-index:200;
  width:44px;height:44px;border-radius:50%;
  background:var(--surface-muted);
  border:1px solid var(--border);
  box-shadow:var(--shadow-elevated);
  display:grid;place-items:center;
  pointer-events:none;
  transform:translate(-50%,calc(-100% - env(safe-area-inset-top, 0px) - 2em - 16px));
  color:var(--foreground-tertiary);
  transition:border-color .15s,color .15s;
}
#ptr.armed{
  border-color:color-mix(in srgb,var(--accent) 55%,transparent);
  color:var(--accent);
}
.ptr-icon{width:22px;height:22px;display:block;}
#ptr.refreshing .ptr-icon{animation:ptr-spin .7s linear infinite;}
@keyframes ptr-spin{from{transform:rotate(0deg)}to{transform:rotate(360deg)}}
`.trim();

// Heroicons v2 outline (MIT) — https://heroicons.com/
const HI_O =
  'xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke-width="1.5" stroke="currentColor"';
const HI = {
  chevronLeft: `<svg class="icon" ${HI_O} aria-hidden="true"><path stroke-linecap="round" stroke-linejoin="round" d="M15.75 19.5 8.25 12l7.5-7.5" /></svg>`,
  chevronDown: `<svg class="icon prompt-menu-chevron" ${HI_O} aria-hidden="true"><path stroke-linecap="round" stroke-linejoin="round" d="m19.5 8.25-7.5 7.5-7.5-7.5" /></svg>`,
  chevronRight: `<svg class="icon" ${HI_O} aria-hidden="true"><path stroke-linecap="round" stroke-linejoin="round" d="m8.25 4.5 7.5 7.5-7.5 7.5" /></svg>`,
  arrowsPointingOut: `<svg class="icon icon-expand" ${HI_O} aria-hidden="true"><path stroke-linecap="round" stroke-linejoin="round" d="M3.75 3.75v4.5m0-4.5h4.5m-4.5 0L9 9M3.75 20.25v-4.5m0 4.5h4.5m-4.5 0L9 15M20.25 3.75h-4.5m4.5 0v4.5m0-4.5L15 9m5.25 11.25h-4.5m4.5 0v-4.5m0 4.5L15 15" /></svg>`,
  xMark: `<svg class="icon icon-close" ${HI_O} aria-hidden="true"><path stroke-linecap="round" stroke-linejoin="round" d="M6 18 18 6M6 6l12 12" /></svg>`,
  queueList: `<svg class="icon icon-inline" ${HI_O} aria-hidden="true"><path stroke-linecap="round" stroke-linejoin="round" d="M8.25 6.75h12M8.25 12h12m-12 4.5h12M3.75 6.75h.007v.008H3.75V6.75Zm.375 0a.375.375 0 1 1-.75 0 .375.375 0 0 1 .75 0ZM3.75 12h.007v.008H3.75V12Zm.375 0a.375.375 0 1 1-.75 0 .375.375 0 0 1 .75 0Zm-.375 4.5h.007v.008H3.75v-.008Zm.375 0a.375.375 0 1 1-.75 0 .375.375 0 0 1 .75 0Z" /></svg>`,
  bookmarkOutline: `<svg class="icon icon-pin" ${HI_O} aria-hidden="true"><path stroke-linecap="round" stroke-linejoin="round" d="M17.593 3.322c1.1.128 1.907 1.077 1.907 2.185V21L12 17.25 4.5 21V5.507c0-1.108.806-2.057 1.907-2.185a48.507 48.507 0 0 1 11.186 0Z" /></svg>`,
  bookmarkSolid: `<svg class="icon icon-pin" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path fill-rule="evenodd" d="M6.32 2.577a49.255 49.255 0 0 1 11.36 0c1.497.174 2.57 1.46 2.57 2.93V21a.75.75 0 0 1-1.085.67L12 18.089l-7.165 3.583A.75.75 0 0 1 3.75 21V5.507c0-1.47 1.073-2.756 2.57-2.93Z" clip-rule="evenodd" /></svg>`,
  xMarkSmall: `<svg class="icon icon-tab-close" ${HI_O} aria-hidden="true"><path stroke-linecap="round" stroke-linejoin="round" d="M6 18 18 6M6 6l12 12" /></svg>`
};

// ─── Helpers ──────────────────────────────────────────────────────────────────

function escapeAttr(str) {
  return String(str).replace(/"/g, "&quot;");
}

/** Deterministic hue 0–359 for gradient placeholders from slug. */
function slugHash(slug) {
  let h = 0;
  for (const c of String(slug || "")) h = (h * 31 + c.charCodeAt(0)) | 0;
  return Math.abs(h) % 360;
}

function titleInitial(title) {
  const t = String(title || "").trim();
  if (!t) return "?";
  try {
    const m = t.match(/\p{L}/u);
    if (m) return m[0].toUpperCase();
  } catch (_) {
    /* \p{L} unsupported — fall through */
  }
  const ch = t[0];
  return /[a-zA-Z]/.test(ch) ? ch.toUpperCase() : ch;
}

function renderRecipeHero(recipe, slug, imageFile) {
  if (imageFile) {
    return `<div class="hero-wrap">
      <div class="hero-img">
        <img src="images/${escapeAttr(imageFile)}" alt="${escapeAttr(recipe.title)}" loading="lazy" decoding="async" />
      </div>
    </div>`;
  }
  const initial = escapeAttr(titleInitial(recipe.title));
  const seed = slugHash(slug);
  return `<div class="hero-wrap">
    <div class="hero-img hero-fallback" data-initial="${initial}" style="--hero-seed:${seed}" role="img" aria-label="${escapeAttr(recipe.title)} — placeholder"></div>
  </div>`;
}

function renderIndexThumb(recipe, slug, imageFile) {
  if (imageFile) {
    return `<div class="icard-thumb">
      <img src="images/${escapeAttr(imageFile)}" alt="" loading="lazy" decoding="async" />
    </div>`;
  }
  const initial = escapeAttr(titleInitial(recipe.title));
  const seed = slugHash(slug);
  return `<div class="icard-thumb icard-thumb--fallback" data-initial="${initial}" style="--thumb-seed:${seed}" role="img" aria-label="${escapeAttr(recipe.title)} — placeholder"></div>`;
}

function renderBodyBlock(block) {
  switch (block.type) {
    case "p":
      return `<p class="p">${block.html}</p>`;
    case "ul":
      return `<ul class="body-list">${block.items.map(i => `<li>${i}</li>`).join("\n")}</ul>`;
    case "callout":
      return `<div class="callout">${block.html}</div>`;
    case "spacer":
      return `<div style="height:8px"></div>`;
    default:
      return `<!-- unknown block type: ${block.type} -->`;
  }
}

function renderMeasurements(measurements) {
  if (!measurements?.length) return "";
  const rows = measurements.map(m => {
    const alts = m.alts?.length
      ? `<span class="measures-alts">Alternatives: ${m.alts.join(", ")}</span>`
      : "";
    return `<span class="measures-row"><span class="measures-item">${m.item}${alts}</span><span class="measures-qty">${m.qty}</span></span>`;
  }).join("\n");
  return `<div class="measures">
          <p class="measures-heading">Measurements</p>
          <div class="measures-grid">${rows}</div>
        </div>`;
}

function renderChip({ dot, label, value }) {
  const inner = dot
    ? `<span class="dot"></span><b>${label}:</b> ${value}`
    : `<b>${label}:</b> ${value}`;
  return `<span class="chip">${inner}</span>`;
}

function renderPromptButton({ label, kind, id = "", stepIndex = null, extraClass = "" }) {
  const className = ["btn", "copy-prompt-btn", extraClass].filter(Boolean).join(" ");
  const attrs = [
    `class="${className}"`,
    `type="button"`,
    `data-prompt-kind="${kind}"`,
    `data-default-label="${escapeAttr(label)}"`
  ];

  if (id) attrs.push(`id="${id}"`);
  if (stepIndex !== null) attrs.push(`data-step-index="${stepIndex}"`);

  return `<button ${attrs.join(" ")}><span class="copy-prompt-label">${label}</span></button>`;
}

// Header prompt menu items — extend PROMPT_MENU_ITEMS for future copy targets.
function renderPromptMenu(recipe) {
  const items = [
    ...(recipe.imagePrompt
      ? [`<button class="prompt-menu-item" type="button" data-copy-prompt="image">Image prompt</button>`]
      : []),
    `<button class="prompt-menu-item" type="button" data-copy-prompt="recipe">Full recipe prompt</button>`
  ];

  return `<details class="prompt-menu" id="promptMenu">
          <summary class="btn prompt-menu-trigger" aria-label="Copy prompts">
            <span class="prompt-menu-label">Prompt</span>${HI.chevronDown}
          </summary>
          <div class="prompt-menu-panel" role="menu">
            ${items.join("\n            ")}
          </div>
        </details>`;
}

function renderPrintStep(slide, index) {
  const body = slide.body.map(renderBodyBlock).join("\n          ");
  const measures = renderMeasurements(slide.measurements);
  const stepClass = index === 0 ? "print-step print-step--overview" : "print-step";
  return `<section class="${stepClass}">
          <div class="print-step-head">
            <p class="print-kicker">${slide.kicker}</p>
            <h2 class="print-step-title">${slide.title}</h2>
          </div>
          ${measures}
          <div class="print-step-body">
          ${body}
          </div>
        </section>`;
}

function renderPrintRecipe(recipe) {
  const chips = recipe.chips.map(renderChip).join("\n          ");
  const ingredientItems = recipe.ingredients.items
    .map(i => `<li>${i}</li>`)
    .join("\n            ");
  const ingredientsNoteHtml = recipe.ingredients.note?.trim()
    ? `<p class="print-sidebar-note">${recipe.ingredients.note}</p>\n        `
    : "";
  const ingredientsCalloutHtml = recipe.ingredients.callout?.trim()
    ? `<div class="print-sidebar-callout">${recipe.ingredients.callout}</div>`
    : "";
  const steps = recipe.slides.map(renderPrintStep).join("\n        ");

  return `<div class="print-recipe" aria-hidden="true">
    <div class="print-header">
      <h1 class="print-title">${recipe.title}</h1>
      <p class="print-subtitle">${recipe.subtitle}</p>
      <div class="print-chips">${chips}</div>
    </div>
    <div class="print-layout">
      <aside class="print-sidebar">
        <h2 class="print-sidebar-heading">${recipe.ingredients.heading}</h2>
        ${ingredientsNoteHtml}<ul class="print-ingredients">
            ${ingredientItems}
          </ul>
        ${ingredientsCalloutHtml}
      </aside>
      <div class="print-steps">
        ${steps}
      </div>
    </div>
  </div>`;
}

function renderSlide(slide, index) {
  const stepLabel = index === 0 ? "0" : String(index);

  const checkbox = slide.checkboxLabel
    ? `<div class="checkrow">
          <input id="c${index}" type="checkbox" />
          <label for="c${index}">${slide.checkboxLabel}</label>
        </div>`
    : "";

  const body = slide.body.map(renderBodyBlock).join("\n        ");
  const measures = renderMeasurements(slide.measurements);
  const promptButton = renderPromptButton({
    label: index === 0 ? "Copy Recipe Prompt" : "Copy Prompt",
    kind: index === 0 ? "start" : "step",
    stepIndex: index
  });

  return `
          <section class="swiper-slide">
            <article class="card">
              <div class="cardhead">
                <div>
                  <p class="kicker">${slide.kicker}</p>
                  <h2 class="h">${slide.title}</h2>
                </div>
                <button class="expand-btn" type="button" aria-label="View fullscreen">
                  ${HI.arrowsPointingOut}
                </button>
              </div>

              <div class="cardbody">
                ${checkbox}
        ${body}
        ${measures}
                <div class="step-actions">${promptButton}</div>
              </div>
            </article>
          </section>`.trimStart();
}

// ─── House image style — embedded in every recipe card ────────────────────────
// Subject (recipe.imagePrompt) + this style block = the full image prompt.
// Update this string to evolve the visual identity across all cards on next build.
const IMAGE_STYLE = `Create a single cinematic food portrait, not a recipe card, not an infographic, with no visible text, captions, labels, logos, or typography. The dish is the hero, presented close to the viewer by a woman serving the food with smoldering, unhurried confidence — sultry, magnetic, and self-possessed. She should naturally reflect the recipe's culinary origin and cultural setting through subtle, respectful choices in styling, environment, ingredients, tableware, and kitchen atmosphere — never costume-like, stereotyped, or caricatured. Her pose should feel realistic and functional but charged: leaned slightly forward, heavy-lidded eyes holding direct eye contact with the viewer, lips softly parted or the hint of a knowing smile, offering the dish as a slow, intimate invitation. Styling is effortless and alluring — a loosened linen shirt or slip dress slipping off one shoulder, bare collarbones and forearms, a light sheen of heat on her skin, damp strands of hair clinging to her neck — always tasteful and non-explicit.

The setting is a hot, humid kitchen with visible golden heat, steam, condensation, and lived-in texture. A standing oscillating fan is a constant part of the scene, placed near her body as she seeks relief from the heat while still serving the food. The fan should influence the image naturally: moving loose hair, shifting fabric, bending steam, and cooling her neck, waist, arm, or leg. The environment should feel intimate, close, and after-hours — a working kitchen with a late-night, candle-warm hush, not a studio.

Use moody editorial lighting: single-source natural light from the upper left, low and raking across surfaces, with deep organic shadows that sculpt her face, neck, and shoulders, a warm rim of light on damp skin, and no fill light or reflectors. The palette should be rich and recipe-driven: deep jewel tones, charcoal, burgundy, forest green, ochre, dark gold, warm browns, burnished highlights, and saturated food colors. Avoid bright clinical whites, sterile backgrounds, and overly clean styling.

Render the image as a luxurious painterly photograph / old-master oil painting hybrid: tactile brushwork, warm golden-hour atmosphere, shallow depth of field, 85mm portrait feel, f/2.0–f/2.8, tack-sharp focus on the food and her face, natural falloff elsewhere. Food texture should receive the most visual attention: genuine doneness, char, melted fat, sauce pooling, juices, crumbs, steam, glossy drips, crisp edges, herbs, and imperfect handmade details. Props must be earned, not decorative: only include utensils, vessels, herbs, sauces, salt, ingredients, or side dishes that belong to the recipe.

The dish should occupy the foreground and lower center of the frame, large and appetizing, with the presenter close behind it. Keep the food readable and specific: individual ingredients should be identifiable, portions generous but believable, plating honest rather than tweezer-perfect. The image should feel sultry, sensual, hospitable, handcrafted, and deeply appetizing — the first reaction should be “I want to eat that.”`;

// ─── Main builder ─────────────────────────────────────────────────────────────

function buildHTML(recipe, slug, imageFile) {
  const chips = recipe.chips.map(renderChip).join("\n            ");
  const expandedSlidesHtml = recipe.slides.map((s, i) => {
    const checkbox = s.checkboxLabel
      ? `<div class="checkrow">
              <input id="c${i}" type="checkbox" />
              <label for="c${i}">${s.checkboxLabel}</label>
            </div>`
      : "";
    const mainBody = s.body.filter(b => b.type !== "callout").map(renderBodyBlock).join("\n          ");
    const sidebarCallouts = s.body.filter(b => b.type === "callout").map(renderBodyBlock).join("\n          ");
    const measures = renderMeasurements(s.measurements);
    const promptButton = renderPromptButton({
      label: i === 0 ? "Copy Recipe Prompt" : "Copy Prompt",
      kind: i === 0 ? "start" : "step",
      stepIndex: i
    });
    return `          <div class="swiper-slide">
            <div class="expanded-step-pane">
              <div class="pane-main">
                <p class="kicker">${s.kicker}</p>
                <h2 class="h">${s.title}</h2>
                <div class="cardbody">
                  ${checkbox}
          ${mainBody}
                </div>
              </div>
              <div class="pane-sidebar">
                <div class="step-actions">${promptButton}</div>
          ${measures}
          ${sidebarCallouts}
              </div>
            </div>
          </div>`;
  }).join("\n");
  const ingredientItems = recipe.ingredients.items
    .map(i => `<li>${i}</li>`)
    .join("\n        ");
  const ingredientsNoteHtml = recipe.ingredients.note?.trim()
    ? `<p class="p printnote">${recipe.ingredients.note}</p>\n          `
    : "";
  const ingredientsCalloutHtml = recipe.ingredients.callout?.trim()
    ? `<div class="callout">${recipe.ingredients.callout}</div>`
    : "";

  const shoppingListHtml = recipe.ingredients.shoppingList?.length
    ? `<ul class="shop-list">
              ${recipe.ingredients.shoppingList.map((entry, i) => {
                const subs = entry.substitutes?.length
                  ? `<span class="subs">Substitutes: ${entry.substitutes.join(", ")}</span>`
                  : "";
                return `<li class="shop-item">
                <input id="shop${i}" type="checkbox" />
                <label for="shop${i}">${entry.item}${subs}</label>
              </li>`;
              }).join("\n              ")}
            </ul>`
    : "";

  const checkIds = recipe.slides
    .map((s, i) => s.checkboxLabel ? `"c${i}"` : null)
    .filter(Boolean);

  const shopIds = (recipe.ingredients.shoppingList || [])
    .map((_, i) => `"shop${i}"`);
  const recipeJson = JSON.stringify(recipe).replace(/</g, "\\u003c");
  const heroHtml = renderRecipeHero(recipe, slug, imageFile);
  const promptMenuHtml = renderPromptMenu(recipe);

  const landingActions = `      <div class="landing-actions">
        <button class="btn primary" id="getStartedBtn" type="button">Get Started</button>
      </div>`;

  return `<!doctype html>
<html lang="en" data-theme="light">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1, maximum-scale=1, user-scalable=no, viewport-fit=cover" />
  <title>${recipe.title}</title>
  <meta name="description" content="${escapeAttr(recipe.subtitle)}" />
  <link rel="manifest" href="manifest.json" />
  <meta name="theme-color" content="#ddd9ce" id="metaTheme" />
  <meta name="mobile-web-app-capable" content="yes" />
  <meta name="apple-mobile-web-app-capable" content="yes" />
  <meta name="apple-mobile-web-app-status-bar-style" content="black-translucent" />
  <meta name="apple-mobile-web-app-title" content="${escapeAttr(recipe.title)}" />
  <link rel="apple-touch-icon" href="icons/chef-icon.png" />
  <script>
    (function(){var t=localStorage.getItem("recipe_cards_theme_v1"),m=document.getElementById("metaTheme");if(t==="dark"){document.documentElement.removeAttribute("data-theme");m.content="#18130d";}else{document.documentElement.dataset.theme="light";m.content="#ddd9ce";}})();
  </script>
  <link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/swiper@11/swiper-bundle.min.css" />
  <style>${CSS}</style>
</head>

<body>
  <div id="ptr" aria-hidden="true"><svg class="ptr-icon" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke-width="1.8" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" d="M16.023 9.348h4.992v-.001M2.985 19.644v-4.992m0 0h4.992m-4.993 0 3.181 3.183a8.25 8.25 0 0 0 13.803-3.7M4.031 9.865a8.25 8.25 0 0 1 13.803-3.7l3.181 3.182m0-4.991v4.99" /></svg></div>
  <div class="app">
    <header class="safe-top">
      <nav class="top-nav">
        <a class="btn btn-back" id="backToIndex" href="index.html" aria-label="Back to all recipes">${HI.chevronLeft}</a>
        <div class="top-nav-actions">
          ${promptMenuHtml}
          <button class="btn primary" id="openIngredients" type="button" aria-label="Open ingredients">
            ${HI.queueList}<span>Ingredients</span>
          </button>
        </div>
      </nav>
      <div class="topbar">
        <div class="brandrow">
          <div class="titlecluster">
            <div class="titlestack">
              <h1 class="title">${recipe.title}</h1>
              <p class="subtitle">${recipe.subtitle}</p>
            </div>
          </div>
        </div>

        <div class="chiprow">
          <div class="chips">
            ${chips}
          </div>
        </div>
      </div>

    </header>
${heroHtml}

    <main>
${landingActions}
    </main>

    <div class="bottombar safe-bot">
      <div class="tabbar" role="tablist" aria-label="Pinned recipes">
        <button class="pin-toggle" type="button" aria-pressed="false" aria-label="Pin this recipe">
          ${HI.bookmarkOutline}
        </button>
      </div>
    </div>
  </div>

  <dialog id="dlg" class="expanded-steps-dialog">
    <div class="expanded-steps-header safe-top">
      <div class="dlg-toggle" id="dlgToggle">
        <button class="dlg-toggle-btn active" data-mode="ingredients" type="button">Ingredients</button>
        <button class="dlg-toggle-btn" data-mode="shopping" type="button">Shopping List</button>
      </div>
      <button class="x" id="closeDlg" type="button" aria-label="Close">${HI.xMark}</button>
    </div>
    <div class="expanded-steps-body">
      <div class="expanded-step-pane">
        <div class="cardbody">
          <div id="ingredientsView">
            ${ingredientsNoteHtml}
            <ul>
              ${ingredientItems}
            </ul>
            ${ingredientsCalloutHtml}
          </div>
          <div id="shoppingView" class="hidden-view">
            ${shoppingListHtml}
          </div>
        </div>
      </div>
    </div>
  </dialog>

  <dialog id="expandedStepsDialog" class="expanded-steps-dialog">
    <div class="expanded-steps-header safe-top">
      <div class="cook-timer" id="cookTimer">
        <span class="cook-timer-display" id="cookTimerDisplay">0:00</span>
        <button class="cook-timer-btn" id="cookTimerBtn" data-state="idle" type="button" aria-label="Start timer">Start</button>
      </div>
      <button class="x" id="closeExpandedStepsDialog" type="button" aria-label="Close fullscreen">${HI.xMark}</button>
    </div>
    <div class="swiper expanded-steps-swiper">
      <div class="swiper-wrapper">
${expandedSlidesHtml}
      </div>
    </div>
    <div class="expanded-steps-footer safe-bot">
      <div class="nav">
        <button class="btn" id="expandedStepsPrev" type="button" aria-label="Previous step">${HI.chevronLeft}<span>Prev</span></button>
        <button class="btn primary" id="expandedStepsNext" type="button" aria-label="Next step"><span>Next</span>${HI.chevronRight}</button>
      </div>
      <div class="tabbar" data-has-pins="false" role="tablist" aria-label="Pinned recipes">
        <button class="pin-toggle" type="button" aria-pressed="false" aria-label="Pin this recipe">
          ${HI.bookmarkOutline}
        </button>
      </div>
    </div>
  </dialog>

  <dialog id="copyPromptDialog" class="copy-fallback-dialog">
    <div class="copy-fallback-body">
      <h2 class="copy-fallback-title">Copy Prompt</h2>
      <p class="copy-fallback-note">Automatic copy didn't work in this context. Tap Share / Copy, or press and hold in the text box to copy manually.</p>
      <textarea id="copyPromptText" spellcheck="false" autocapitalize="off" autocomplete="off"></textarea>
      <div class="copy-fallback-actions">
        <button class="btn primary" id="sharePromptText" type="button">Share / Copy</button>
        <button class="btn" id="closeCopyPromptDialog" type="button">Done</button>
      </div>
    </div>
  </dialog>

${renderPrintRecipe(recipe)}

  <script src="https://cdn.jsdelivr.net/npm/swiper@11/swiper-bundle.min.js"></script>
  <script>
    const RECIPE = ${recipeJson};
    const IMAGE_STYLE = ${JSON.stringify(IMAGE_STYLE)};
    const CURRENT_SLUG = ${JSON.stringify(slug)};
    const CHECK_KEYS = [${checkIds.join(",")}];
    const SHOP_KEYS = [${shopIds.join(",")}];
    const LS_KEY = ${JSON.stringify(recipe.storageKey)};
    const LS_SHOP = LS_KEY + "_shop";
    const LS_SLIDE = LS_KEY + "_slide";
    const LS_PINS = "recipe_cards_pins_v1";

    function loadSlide(){
      try{
        const n = parseInt(localStorage.getItem(LS_SLIDE) || "0", 10);
        if (!Number.isFinite(n) || n < 0) return 0;
        return Math.min(n, RECIPE.slides.length - 1);
      }catch(e){ return 0; }
    }
    function saveSlide(idx){
      try{ localStorage.setItem(LS_SLIDE, String(idx)); }catch(e){}
    }

    function loadPins(){
      try{
        const arr = JSON.parse(localStorage.getItem(LS_PINS) || "[]");
        if (!Array.isArray(arr)) return [];
        return arr.filter(p => p && typeof p.slug === "string" && typeof p.title === "string");
      }catch(e){ return []; }
    }
    function savePins(pins){
      try{ localStorage.setItem(LS_PINS, JSON.stringify(pins)); }catch(e){}
    }
    function isPinned(slug, pins){
      return pins.some(p => p.slug === slug);
    }
    function setPinned(pinned){
      const pins = loadPins();
      const idx = pins.findIndex(p => p.slug === CURRENT_SLUG);
      if (pinned && idx < 0) pins.push({ slug: CURRENT_SLUG, title: RECIPE.title });
      else if (!pinned && idx >= 0) pins.splice(idx, 1);
      savePins(pins);
      renderTabs();
    }
    function unpin(slug){
      const pins = loadPins().filter(p => p.slug !== slug);
      savePins(pins);
      renderTabs();
    }

    const TAB_CLOSE_ICON = ${JSON.stringify(HI.xMarkSmall)};
    const PIN_OUTLINE_ICON = ${JSON.stringify(HI.bookmarkOutline)};
    const PIN_SOLID_ICON = ${JSON.stringify(HI.bookmarkSolid)};

    function buildTabElement(pin){
      const isCurrent = pin.slug === CURRENT_SLUG;
      const tab = document.createElement(isCurrent ? "span" : "a");
      tab.className = "tab" + (isCurrent ? " tab-active" : "");
      tab.setAttribute("role", "tab");
      tab.setAttribute("aria-selected", String(isCurrent));
      if (!isCurrent) tab.href = pin.slug + ".html";

      const label = document.createElement("span");
      label.className = "tab-label";
      label.textContent = pin.title;
      tab.appendChild(label);

      const close = document.createElement("button");
      close.className = "tab-close";
      close.type = "button";
      close.setAttribute("aria-label", "Unpin " + pin.title);
      close.innerHTML = TAB_CLOSE_ICON;
      close.addEventListener("click", (e) => {
        e.preventDefault();
        e.stopPropagation();
        unpin(pin.slug);
      });
      tab.appendChild(close);
      return tab;
    }

    function renderTabs(){
      const pins = loadPins();
      const pinned = isPinned(CURRENT_SLUG, pins);

      document.querySelectorAll(".pin-toggle").forEach(pinBtn => {
        pinBtn.classList.toggle("pinned", pinned);
        pinBtn.setAttribute("aria-pressed", String(pinned));
        pinBtn.setAttribute("aria-label", pinned ? "Unpin this recipe" : "Pin this recipe");
        pinBtn.innerHTML = pinned ? PIN_SOLID_ICON : PIN_OUTLINE_ICON;
      });

      document.querySelectorAll(".tabbar").forEach(tabbar => {
        tabbar.querySelectorAll(".tab, .tabbar-divider").forEach(el => el.remove());
        tabbar.dataset.hasPins = String(pins.length > 0);
        if (pins.length === 0) return;

        if (tabbar.querySelector(".pin-toggle")) {
          const divider = document.createElement("span");
          divider.className = "tabbar-divider";
          divider.setAttribute("aria-hidden", "true");
          tabbar.appendChild(divider);
        }
        pins.forEach(pin => tabbar.appendChild(buildTabElement(pin)));
      });
    }

    function loadChecks(){
      try{
        const saved = JSON.parse(localStorage.getItem(LS_KEY) || "{}");
        CHECK_KEYS.forEach(id => {
          const el = document.getElementById(id);
          if(!el) return;
          el.checked = !!saved[id];
          el.addEventListener("change", () => {
            saved[id] = el.checked;
            localStorage.setItem(LS_KEY, JSON.stringify(saved));
          });
        });
      }catch(e){}
    }

    function loadShop(){
      try{
        const saved = JSON.parse(localStorage.getItem(LS_SHOP) || "{}");
        SHOP_KEYS.forEach(id => {
          const el = document.getElementById(id);
          if(!el) return;
          el.checked = !!saved[id];
          el.addEventListener("change", () => {
            saved[id] = el.checked;
            localStorage.setItem(LS_SHOP, JSON.stringify(saved));
          });
        });
      }catch(e){}
    }

    function cleanText(value){
      return String(value || "")
        .replace(/\\r/g, "")
        .replace(/\\u00a0/g, " ")
        .replace(/[ \\t]+\\n/g, "\\n")
        .replace(/\\n[ \\t]+/g, "\\n")
        .replace(/[ \\t]{2,}/g, " ")
        .replace(/\\n{3,}/g, "\\n\\n")
        .trim();
    }

    function htmlToText(html){
      const temp = document.createElement("div");
      temp.innerHTML = html || "";
      return cleanText(temp.textContent || temp.innerText || "");
    }

    function loadSavedState(key){
      try{
        return JSON.parse(localStorage.getItem(key) || "{}") || {};
      }catch(e){
        return {};
      }
    }

    function formatMeasurement(measurement){
      const alts = measurement.alts?.length ? " (alternatives: " + measurement.alts.join(", ") + ")" : "";
      return measurement.item + ": " + measurement.qty + alts;
    }

    function getBlockLines(block){
      switch(block.type){
        case "p":
          return [htmlToText(block.html)];
        case "ul":
          return block.items.map(item => htmlToText(item));
        case "callout":
          return ["Callout: " + htmlToText(block.html)];
        default:
          return [];
      }
    }

    function getIngredientsLines(){
      const lines = [];
      if (RECIPE.ingredients.heading) lines.push("Heading: " + RECIPE.ingredients.heading);
      if (RECIPE.ingredients.note) lines.push("Note: " + htmlToText(RECIPE.ingredients.note));
      RECIPE.ingredients.items.forEach(item => {
        lines.push("- " + htmlToText(item));
      });
      if (RECIPE.ingredients.callout) lines.push("- Callout: " + htmlToText(RECIPE.ingredients.callout));
      return lines;
    }

    function getShoppingLines(shopState){
      return (RECIPE.ingredients.shoppingList || []).map((entry, index) => {
        const checked = shopState["shop" + index] ? "[x]" : "[ ]";
        const subs = entry.substitutes?.length ? " (substitutes: " + entry.substitutes.join(", ") + ")" : "";
        return checked + " " + entry.item + subs;
      });
    }

    function getCheckpointLines(checkState){
      return RECIPE.slides
        .map((slide, index) => {
          if (!slide.checkboxLabel) return "";
          const checked = checkState["c" + index] ? "[x]" : "[ ]";
          return checked + " " + slide.kicker + " - " + slide.title + ": " + slide.checkboxLabel;
        })
        .filter(Boolean);
    }

    function getStepsLines(currentIndex, checkState){
      return RECIPE.slides.map((slide, index) => {
        const lines = [];
        const current = index === currentIndex ? " [CURRENT]" : "";

        lines.push((index + 1) + ". " + slide.kicker + " - " + slide.title + current);

        if (slide.checkboxLabel) {
          const checked = checkState["c" + index] ? "done" : "not done";
          lines.push("   Checkpoint: " + slide.checkboxLabel + " (" + checked + ")");
        }

        if (slide.measurements?.length) {
          lines.push("   Measurements:");
          slide.measurements.forEach(measurement => {
            lines.push("   - " + formatMeasurement(measurement));
          });
        }

        const blockLines = slide.body.flatMap(getBlockLines);
        if (blockLines.length) {
          lines.push("   Instructions:");
          blockLines.forEach(line => {
            lines.push("   - " + line);
          });
        }

        return lines.join("\\n");
      }).join("\\n\\n");
    }

    function buildPrompt(kind, stepIndex){
      const checkState = loadSavedState(LS_KEY);
      const shopState = loadSavedState(LS_SHOP);
      const safeStepIndex = Math.max(0, Math.min(stepIndex ?? 0, RECIPE.slides.length - 1));
      const currentSlide = RECIPE.slides[safeStepIndex];
      const nextSlide = RECIPE.slides[safeStepIndex + 1];
      const lines = [];

      if (kind === "start") {
        lines.push("You are helping me start cooking this recipe.");
        lines.push("Use the recipe below as the source of truth unless I tell you I changed something.");
        lines.push("I have not started cooking yet, so help me prep, sequence the work, and answer questions as I go.");
      } else {
        lines.push("You are helping me cook this recipe and answer questions about my current step.");
        lines.push("Use the full recipe and my current position below as the source of truth unless I tell you I changed something.");
        lines.push("");
        lines.push("Current position:");
        lines.push("- I am on slide " + (safeStepIndex + 1) + " of " + RECIPE.slides.length + ".");
        lines.push("- Current step: " + currentSlide.kicker + " - " + currentSlide.title + ".");
        if (currentSlide.checkboxLabel) {
          lines.push("- Current checkpoint: " + currentSlide.checkboxLabel + " (" + (checkState["c" + safeStepIndex] ? "done" : "not done yet") + ").");
        }
        if (nextSlide) {
          lines.push("- Next step after this: " + nextSlide.kicker + " - " + nextSlide.title + ".");
        }
      }

      lines.push("");
      lines.push("Recipe: " + RECIPE.title);
      lines.push("Subtitle: " + RECIPE.subtitle);
      lines.push("");
      lines.push("Quick facts:");
      RECIPE.chips.forEach(chip => lines.push("- " + chip.label + ": " + chip.value));
      lines.push("");
      lines.push("Ingredients:");
      lines.push(...getIngredientsLines());

      const shoppingLines = getShoppingLines(shopState);
      if (shoppingLines.length) {
        lines.push("");
        lines.push("Shopping list status:");
        lines.push(...shoppingLines);
      }

      const checkpointLines = getCheckpointLines(checkState);
      if (checkpointLines.length) {
        lines.push("");
        lines.push("Checkpoint status:");
        lines.push(...checkpointLines);
      }

      lines.push("");
      lines.push("Recipe steps:");
      lines.push(getStepsLines(kind === "start" ? -1 : safeStepIndex, checkState));
      lines.push("");

      if (kind === "start") {
        lines.push('When I ask "what\\'s next?", tell me the first actions to take.');
        lines.push("If I share a photo later, judge it against the relevant step in this recipe.");
      } else {
        lines.push('When I ask "what\\'s next?", tell me the next actions from my current step.');
        lines.push("If I share a photo, judge whether it looks ready for this step and tell me whether to keep going or stop.");
      }

      return cleanText(lines.join("\\n"));
    }

    // Used on plain-HTTP pages (LAN dev server), where navigator.clipboard is unavailable.
    // iOS Safari returns true from execCommand("copy") even when nothing was selected, so
    // write the text in the copy event and only trust the result if that handler ran.
    function legacyCopyText(text){
      const textarea = document.createElement("textarea");
      const previousFocus = document.activeElement;
      // Elements outside an open modal dialog are inert and can't be focused or selected.
      const host = previousFocus?.closest?.("dialog[open]")
        || document.querySelector("dialog[open]")
        || document.body;

      textarea.value = text;
      textarea.readOnly = true; // keeps the iOS keyboard closed
      textarea.style.position = "fixed";
      textarea.style.left = "-9999px";
      textarea.style.top = "0";
      textarea.style.opacity = "0";
      textarea.style.fontSize = "16px";
      textarea.setAttribute("aria-hidden", "true");

      host.appendChild(textarea);
      textarea.focus({ preventScroll: true });
      textarea.setSelectionRange(0, textarea.value.length);

      let wrote = false;
      const onCopy = (e) => {
        if (!e.clipboardData) return;
        e.clipboardData.setData("text/plain", text);
        e.preventDefault();
        e.stopImmediatePropagation();
        wrote = true;
      };

      let copied = false;
      document.addEventListener("copy", onCopy, true);
      try{
        copied = document.execCommand("copy");
      }catch(e){
      }finally{
        document.removeEventListener("copy", onCopy, true);
      }

      window.getSelection()?.removeAllRanges();
      textarea.remove();
      previousFocus?.focus?.({ preventScroll: true });
      if (!copied || !wrote) throw new Error("Copy failed");
    }

    async function copyText(text){
      // Tier 1: ClipboardItem API — preserves Safari's user-gesture context even with a Promise
      if (window.isSecureContext && typeof ClipboardItem !== "undefined" && navigator.clipboard?.write) {
        try{
          await navigator.clipboard.write([
            new ClipboardItem({ "text/plain": Promise.resolve(new Blob([text], { type: "text/plain" })) })
          ]);
          return;
        }catch(e){ console.warn("[copy] ClipboardItem failed:", e); }
      }

      // Tier 2: writeText — simpler, works in most secure contexts
      if (window.isSecureContext && navigator.clipboard?.writeText) {
        try{
          await navigator.clipboard.writeText(text);
          return;
        }catch(e){ console.warn("[copy] writeText failed:", e); }
      }

      // Tier 3: execCommand — legacy; throws if it returns false
      legacyCopyText(text);
    }

    function setButtonFeedback(button, label){
      const text = button.querySelector(".copy-prompt-label");
      if (!text) return;

      window.clearTimeout(button._copyTimer);
      button.dataset.copied = label === "Copied" ? "true" : "false";
      text.textContent = label;
      button._copyTimer = window.setTimeout(() => {
        text.textContent = button.dataset.defaultLabel || "Copy Prompt";
        button.dataset.copied = "false";
      }, 1800);
    }

    const copyPromptDialog = document.getElementById("copyPromptDialog");
    const copyPromptText = document.getElementById("copyPromptText");
    const sharePromptTextBtn = document.getElementById("sharePromptText");
    const closeCopyPromptDialogBtn = document.getElementById("closeCopyPromptDialog");
    let activePromptText = "";

    function openCopyPromptDialog(text){
      activePromptText = text;
      copyPromptText.value = text;
      sharePromptTextBtn.classList.toggle("hidden-view", typeof navigator.share !== "function");
      document.documentElement.style.overflow = "hidden";
      copyPromptDialog.showModal();
      copyPromptText.focus();
      copyPromptText.select();
      copyPromptText.setSelectionRange(0, copyPromptText.value.length);
    }

    function closeCopyPromptDialog(){
      copyPromptDialog.close();
      document.documentElement.style.overflow = "";
    }

    loadChecks();
    loadShop();
    renderTabs();

    document.querySelectorAll(".pin-toggle").forEach(btn => {
      btn.addEventListener("click", () => {
        setPinned(!isPinned(CURRENT_SLUG, loadPins()));
      });
    });
    window.addEventListener("storage", (e) => {
      if (e.key === LS_PINS) renderTabs();
    });

    const dlg = document.getElementById("dlg");
    const ingredientsView = document.getElementById("ingredientsView");
    const shoppingView = document.getElementById("shoppingView");
    const toggleBtns = document.querySelectorAll("#dlgToggle .dlg-toggle-btn");
    const LS_MODE = LS_KEY + "_mode";

    function setDlgMode(mode){
      toggleBtns.forEach(b => b.classList.toggle("active", b.dataset.mode === mode));
      ingredientsView.classList.toggle("hidden-view", mode !== "ingredients");
      shoppingView.classList.toggle("hidden-view", mode !== "shopping");
      try{ localStorage.setItem(LS_MODE, mode); }catch(e){}
    }

    toggleBtns.forEach(b => b.addEventListener("click", () => setDlgMode(b.dataset.mode)));

    document.getElementById("openIngredients").addEventListener("click", () => {
      var saved = "ingredients";
      try{ saved = localStorage.getItem(LS_MODE) || "ingredients"; }catch(e){}
      setDlgMode(saved);
      document.documentElement.style.overflow = "hidden";
      dlg.showModal();
    });
    document.getElementById("closeDlg").addEventListener("click", () => dlg.close());
    dlg.addEventListener("close", () => {
      document.documentElement.style.overflow = "";
    });
    dlg.addEventListener("click", (e) => {
      if (e.target !== dlg) return;
      dlg.close();
    });

    // ── Stopwatch timer ─────────────────────────────────────────────────────
    const LS_TIMER = "cook_timer_v1";
    const TIMER_MAX_MS = 3600000;
    const cookTimerDisplay = document.getElementById("cookTimerDisplay");
    const cookTimerBtn = document.getElementById("cookTimerBtn");
    let timerRAF = null;

    function loadTimerState() {
      try { return JSON.parse(localStorage.getItem(LS_TIMER) || "null"); } catch(e) { return null; }
    }
    function saveTimerState(obj) {
      try { localStorage.setItem(LS_TIMER, JSON.stringify(obj)); } catch(e) {}
    }
    function clearTimerState() {
      try { localStorage.removeItem(LS_TIMER); } catch(e) {}
    }
    function fmtTimer(ms) {
      const s = Math.floor(Math.min(ms, TIMER_MAX_MS) / 1000);
      return Math.floor(s / 60) + ":" + String(s % 60).padStart(2, "0");
    }
    function tickTimer() {
      const t = loadTimerState();
      if (!t || t.state !== "running") return;
      const elapsed = Date.now() - t.startEpoch;
      cookTimerDisplay.textContent = fmtTimer(elapsed);
      if (elapsed >= TIMER_MAX_MS) {
        saveTimerState({ state: "stopped", elapsed: TIMER_MAX_MS });
        applyTimerUI();
        return;
      }
      timerRAF = requestAnimationFrame(tickTimer);
    }
    function applyTimerUI() {
      cancelAnimationFrame(timerRAF);
      const t = loadTimerState();
      const state = t?.state || "idle";
      if (state === "running") {
        cookTimerDisplay.textContent = fmtTimer(Date.now() - t.startEpoch);
        cookTimerBtn.textContent = "Stop";
        cookTimerBtn.dataset.state = "running";
        timerRAF = requestAnimationFrame(tickTimer);
      } else if (state === "stopped") {
        cookTimerDisplay.textContent = fmtTimer(t.elapsed);
        cookTimerBtn.textContent = "Reset";
        cookTimerBtn.dataset.state = "stopped";
      } else {
        cookTimerDisplay.textContent = "0:00";
        cookTimerBtn.textContent = "Start";
        cookTimerBtn.dataset.state = "idle";
      }
    }
    cookTimerBtn.addEventListener("click", () => {
      const t = loadTimerState();
      const state = t?.state || "idle";
      if (state === "idle") {
        saveTimerState({ state: "running", startEpoch: Date.now() });
      } else if (state === "running") {
        saveTimerState({ state: "stopped", elapsed: Date.now() - t.startEpoch });
      } else {
        clearTimerState();
      }
      applyTimerUI();
    });
    // ────────────────────────────────────────────────────────────────────────

    const expandedStepsDialog = document.getElementById("expandedStepsDialog");
    const expandedStepsSwiper = new Swiper(".expanded-steps-swiper", {
      slidesPerView: 1,
      spaceBetween: 0,
      speed: 260,
      threshold: 8,
      grabCursor: true,
      initialSlide: loadSlide(),
      keyboard: { enabled: true },
      a11y: { enabled: true }
    });

    function updateExpandedStepsNav() {
      document.getElementById("expandedStepsPrev").disabled = expandedStepsSwiper.isBeginning;
      document.getElementById("expandedStepsNext").disabled = expandedStepsSwiper.isEnd;
    }
    expandedStepsSwiper.on("slideChange", () => {
      updateExpandedStepsNav();
      saveSlide(expandedStepsSwiper.activeIndex);
    });
    updateExpandedStepsNav();

    function openExpandedSteps(idx) {
      expandedStepsSwiper.slideTo(idx, 0);
      updateExpandedStepsNav();
      document.documentElement.style.overflow = "hidden";
      expandedStepsDialog.showModal();
      applyTimerUI();
    }
    function closeExpandedSteps() {
      cancelAnimationFrame(timerRAF);
      expandedStepsDialog.close();
      document.documentElement.style.overflow = "";
    }

    document.getElementById("getStartedBtn").addEventListener("click", () => {
      openExpandedSteps(Math.max(loadSlide(), 1));
    });
    document.getElementById("closeExpandedStepsDialog").addEventListener("click", closeExpandedSteps);
    document.getElementById("expandedStepsPrev").addEventListener("click", () => expandedStepsSwiper.slidePrev());
    document.getElementById("expandedStepsNext").addEventListener("click", () => expandedStepsSwiper.slideNext());
    closeCopyPromptDialogBtn.addEventListener("click", closeCopyPromptDialog);
    copyPromptDialog.addEventListener("click", (e) => {
      if (e.target !== copyPromptDialog) return;
      closeCopyPromptDialog();
    });
    sharePromptTextBtn.addEventListener("click", async () => {
      if (typeof navigator.share !== "function") return;
      try{
        await navigator.share({ title: RECIPE.title, text: activePromptText });
      }catch(e){}
    });

    document.querySelectorAll(".copy-prompt-btn").forEach(button => {
      button.addEventListener("click", async () => {
        const kind = button.dataset.promptKind;
        const stepIndex = kind === "step"
          ? Number(button.dataset.stepIndex || expandedStepsSwiper.activeIndex)
          : null;
        const promptText = buildPrompt(kind, stepIndex);

        try{
          await copyText(promptText);
          setButtonFeedback(button, "Copied");
        }catch(e){
          console.warn("[copy] All clipboard methods failed, opening dialog:", e);
          openCopyPromptDialog(promptText);
        }
      });
    });

    const promptMenu = document.getElementById("promptMenu");
    if (promptMenu) {
      const promptTriggerLabel = promptMenu.querySelector(".prompt-menu-label");
      const defaultPromptLabel = promptTriggerLabel?.textContent || "Prompt";

      function closePromptMenu() {
        promptMenu.removeAttribute("open");
      }

      promptMenu.querySelectorAll("[data-copy-prompt]").forEach(item => {
        item.addEventListener("click", async () => {
          const copyType = item.dataset.copyPrompt;
          let promptText = "";

          if (copyType === "image") {
            promptText = IMAGE_STYLE + "\\n\\n" + (RECIPE.imagePrompt || "");
          } else if (copyType === "recipe") {
            promptText = buildPrompt("start");
          }

          try {
            await copyText(promptText);
            closePromptMenu();
            item.dataset.copied = "true";
            if (promptTriggerLabel) promptTriggerLabel.textContent = "Copied";
            window.setTimeout(() => {
              delete item.dataset.copied;
              if (promptTriggerLabel) promptTriggerLabel.textContent = defaultPromptLabel;
            }, 1800);
          } catch (e) {
            console.warn("[copy] Prompt menu copy failed, opening dialog:", e);
            closePromptMenu();
            openCopyPromptDialog(promptText);
          }
        });
      });

      document.addEventListener("click", (e) => {
        if (!promptMenu.open) return;
        if (promptMenu.contains(e.target)) return;
        closePromptMenu();
      });

      document.addEventListener("keydown", (e) => {
        if (e.key === "Escape" && promptMenu.open) closePromptMenu();
      });
    }

    // Pull to refresh — rests below notch when shown; slides up fully off-screen when idle
    (function(){
      var THRESHOLD=72,MAX_EXTRA=40,GAP=16;
      var ptr=document.getElementById("ptr");
      var startY=0,dragging=false,armed=false;
      function hiddenY(){
        var topPx=parseFloat(getComputedStyle(ptr).top)||0;
        var h=ptr.offsetHeight||44;
        return -(topPx+h+GAP);
      }
      function setY(dy){
        var hid=hiddenY();
        var extra=dy>THRESHOLD?Math.min(dy-THRESHOLD,MAX_EXTRA)*0.25:0;
        var t=Math.min(dy/THRESHOLD,1);
        ptr.style.transform="translate(-50%,"+(hid*(1-t)+extra)+"px)";
        armed=dy>=THRESHOLD;
        ptr.classList.toggle("armed",armed);
      }
      function reset(){
        ptr.style.transition="transform .25s ease";
        ptr.style.transform="translate(-50%,"+hiddenY()+"px)";
        ptr.classList.remove("armed");
        armed=false;
        setTimeout(function(){ptr.style.transition="";},250);
      }
      function atScrollTop(){
        return (window.scrollY || document.documentElement.scrollTop || document.body.scrollTop || 0) <= 0;
      }
      document.addEventListener("touchstart",function(e){
        if(!atScrollTop())return;
        if(document.querySelector("dialog[open]"))return;
        startY=e.touches[0].clientY;
        dragging=false;
      },{passive:true});
      document.addEventListener("touchmove",function(e){
        if(document.querySelector("dialog[open]"))return;
        if(!atScrollTop()){dragging=false;return;}
        var dy=e.touches[0].clientY-startY;
        if(dy<=2){dragging=false;return;}
        dragging=true;
        setY(dy);
      },{passive:true});
      document.addEventListener("touchend",function(){
        if(!dragging)return;
        dragging=false;
        if(armed){
          ptr.style.transition="";
          ptr.style.transform="translate(-50%,0)";
          ptr.classList.add("refreshing");
          setTimeout(function(){window.location.reload();},300);
        }
        else reset();
      });
    })();
  </script>
</body>
</html>`;
}

// ─── Index page ───────────────────────────────────────────────────────────────

function buildIndex(entries, addedAt = {}) {
  // entries: [{ name, recipe, imageFile }]
  // addedAt: { slug: ISO date the recipe JSON was first committed } — drives the "new recipes" callout
  const recipeMeta = entries.map(({ name, recipe }) => ({ slug: name, title: recipe.title, addedAt: addedAt[name] || null }));
  const cards = entries.map(({ name, recipe, imageFile }) => {
    const stepCount = recipe.slides.filter(s => s.checkboxLabel).length;
    const chips = recipe.chips.slice(0, 3).map(renderChip).join("\n          ");
    const thumb = renderIndexThumb(recipe, name, imageFile);
    return `
    <a class="icard" href="${name}.html" data-slug="${name}">
      ${thumb}
      <div class="icard-head">
        <div>
          <p class="kicker">${stepCount} steps<span class="new-badge">New</span></p>
          <h2 class="h">${recipe.title}</h2>
          <p class="muted">${recipe.subtitle}</p>
        </div>
        <div class="arrow" aria-hidden="true">${HI.chevronRight}</div>
      </div>
      <div class="chips">
        ${chips}
      </div>
    </a>`.trimStart();
  }).join("\n");

  return `<!doctype html>
<html lang="en" data-theme="light">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1, maximum-scale=1, user-scalable=no, viewport-fit=cover" />
  <title>Recipe Cards</title>
  <meta name="description" content="Phone-optimized step-by-step recipe cards." />
  <link rel="manifest" href="manifest.json" />
  <meta name="theme-color" content="#ddd9ce" id="metaTheme" />
  <meta name="mobile-web-app-capable" content="yes" />
  <meta name="apple-mobile-web-app-capable" content="yes" />
  <meta name="apple-mobile-web-app-status-bar-style" content="black-translucent" />
  <meta name="apple-mobile-web-app-title" content="Recipe Cards" />
  <link rel="apple-touch-icon" href="icons/chef-icon.png" />
  <script>
    (function(){var t=localStorage.getItem("recipe_cards_theme_v1"),m=document.getElementById("metaTheme");if(t==="dark"){document.documentElement.removeAttribute("data-theme");m.content="#18130d";}else{document.documentElement.dataset.theme="light";m.content="#ddd9ce";}})();
  </script>
  <style>
    :root{
      --background-primary:#18130d;
      --background-secondary:#221c14;
      --foreground-primary:rgba(255,255,255,.93);
      --foreground-secondary:#c2bdb2;
      --foreground-tertiary:#9a9488;
      --accent:#ff8b00;
      --accent-glow:rgba(255,139,0,.18);
      --border:#3a3328;
      --border-strong:#504839;
      --surface-muted:#2a2318;
      --shadow-elevated:0 8px 24px rgba(0,0,0,.45);
      --radius-xl:26px; --radius-lg:20px;
      --font:ui-sans-serif,system-ui,-apple-system,Segoe UI,Roboto,Helvetica,Arial;
      --text-xs:12px; --text-sm:14px; --text-base:16px; --text-2xl:24px;
    }
    html[data-theme="light"]{
      --background-primary:#ddd9ce;
      --background-secondary:#ece9e1;
      --foreground-primary:#1a1a17;
      --foreground-secondary:#4a4740;
      --foreground-tertiary:#7a766d;
      --accent:#d47400;
      --accent-glow:rgba(212,116,0,.14);
      --border:#c4bfb3;
      --border-strong:#a8a295;
      --surface-muted:#d5d0c5;
      --shadow-elevated:0 4px 12px rgba(0,0,0,.08);
    }
    *{ box-sizing:border-box; }
    html,body{ height:100%; margin:0; overflow-x:hidden; }
    body{
      font-family:var(--font); color:var(--foreground-primary);
      background:var(--background-primary);
      -webkit-font-smoothing:antialiased;
      min-height:100%;
    }
    .wrap{ max-width:1200px; margin:0 auto; padding:clamp(20px,5vw,48px); padding-top:max(clamp(20px,5vw,48px),env(safe-area-inset-top)); padding-bottom:clamp(40px,6vw,64px); }
    .page-header{
      display:flex; align-items:flex-start; justify-content:space-between; gap:16px;
      margin-bottom:24px;
    }
    .page-title{
      font-size:clamp(24px,4vw,42px); font-weight:900; margin:0 0 4px;
      letter-spacing:.2px; line-height:1.1;
    }
    .page-sub{ color:var(--foreground-secondary); font-size:var(--text-sm); margin:0; line-height:1.4; }
    .theme-toggle{
      flex:0 0 auto; position:relative;
      width:44px; height:24px; border-radius:999px; border:none; padding:0;
      background:var(--border); cursor:pointer;
      transition:background .2s ease;
    }
    .theme-toggle[aria-checked="true"]{ background:var(--accent); }
    .theme-toggle::after{
      content:""; position:absolute; top:2px; left:2px;
      width:20px; height:20px; border-radius:999px;
      background:var(--foreground-primary);
      transition:transform .2s ease;
    }
    .theme-toggle[aria-checked="true"]::after{
      transform:translateX(20px);
      background:#fff;
    }
    .list{ display:grid; grid-template-columns:repeat(auto-fill,minmax(min(100%,320px),1fr)); gap:clamp(10px,2vw,18px); }
    .icard{
      display:flex; flex-direction:column; gap:12px;
      border-radius:var(--radius-xl); border:1px solid var(--border);
      background:var(--background-secondary);
      box-shadow:var(--shadow-elevated);
      padding:16px 16px 14px;
      text-decoration:none; color:inherit;
      transition:border-color .18s ease, transform .08s ease;
    }
    .icard:hover{ border-color:var(--border-strong); transform:translateY(-1px); }
    .icard:active{ transform:scale(.99); }
    .icard-thumb{
      aspect-ratio:16/10;
      width:100%;
      max-height:clamp(140px,22vw,260px);
      border-radius:var(--radius-lg);
      overflow:hidden;
      border:1px solid var(--border);
      background:var(--surface-muted);
    }
    .icard-thumb img{
      width:100%;
      height:100%;
      object-fit:cover;
      display:block;
    }
    .icard-thumb--fallback{
      position:relative;
      display:flex;
      align-items:center;
      justify-content:center;
      background:linear-gradient(135deg,hsl(var(--thumb-seed) 55% 38%),hsl(calc(var(--thumb-seed) + 40) 52% 24%));
    }
    .icard-thumb--fallback::before{
      content:attr(data-initial);
      font-size:clamp(28px,10vw,48px);
      font-weight:900;
      color:rgba(255,255,255,.22);
      letter-spacing:-.03em;
      line-height:1;
      user-select:none;
    }
    html[data-theme="light"] .icard-thumb--fallback{
      background:linear-gradient(135deg,hsl(var(--thumb-seed) 42% 52%),hsl(calc(var(--thumb-seed) + 40) 38% 40%));
    }
    html[data-theme="light"] .icard-thumb--fallback::before{
      color:rgba(0,0,0,.12);
    }
    .icard-head{ display:flex; align-items:flex-start; justify-content:space-between; gap:12px; }
    .kicker{
      margin:0 0 4px; text-transform:uppercase; letter-spacing:.18em;
      color:var(--foreground-tertiary); font-size:11px; font-weight:900;
    }
    .h{ margin:0; font-size:var(--text-2xl); font-weight:900; line-height:1.1; }
    .muted{ margin:6px 0 0; color:var(--foreground-secondary); font-size:var(--text-sm); line-height:1.35; }
    .arrow{
      flex:0 0 auto; width:40px; height:40px; border-radius:16px;
      border:1px solid var(--border); background:var(--surface-muted);
      display:flex; align-items:center; justify-content:center; color:var(--foreground-primary);
    }
    .arrow .icon{ width:22px; height:22px; }
    .chips{ display:flex; gap:8px; flex-wrap:nowrap; overflow-x:auto; overflow-y:hidden; -webkit-overflow-scrolling:touch; scrollbar-width:none; -ms-overflow-style:none; overscroll-behavior-x:contain; }
    .chips::-webkit-scrollbar{ display:none; }
    .chip{
      display:inline-flex; align-items:center; gap:8px;
      border:1px solid var(--border); background:var(--surface-muted);
      border-radius:999px; padding:6px 10px;
      font-size:var(--text-xs); color:var(--foreground-secondary); white-space:nowrap;
    }
    .chip b{ color:var(--foreground-primary); font-weight:800; }
    .dot{
      width:8px; height:8px; border-radius:999px;
      background:var(--accent); box-shadow:0 0 0 4px var(--accent-glow);
    }
    .new-badge{
      display:none; margin-left:8px; padding:2px 7px; border-radius:999px;
      background:var(--accent); color:#fff; letter-spacing:.12em; font-size:10px; vertical-align:1px;
    }
    .icard.is-new .new-badge{ display:inline-block; }
    .icard.is-new{ border-color:color-mix(in srgb,var(--accent) 55%,var(--border)); }
    .new-callout{
      position:relative; margin:0 0 20px; padding:16px 52px 16px 18px;
      border-radius:var(--radius-xl); border:1px solid color-mix(in srgb,var(--accent) 60%,var(--border));
      border-left:4px solid var(--accent);
      background:linear-gradient(135deg,var(--accent-glow),transparent 70%),var(--background-secondary);
      box-shadow:var(--shadow-elevated);
      animation:new-callout-in .35s ease both;
    }
    .new-callout[hidden]{ display:none; }
    .new-callout.is-leaving{ animation:new-callout-out .22s ease both; }
    @keyframes new-callout-in{ from{ opacity:0; transform:translateY(-6px); } to{ opacity:1; transform:none; } }
    @keyframes new-callout-out{ to{ opacity:0; transform:translateY(-6px); } }
    .new-callout .kicker{ color:var(--accent); }
    .new-callout-title{ margin:0 0 10px; font-size:18px; font-weight:900; line-height:1.2; }
    .new-callout-list{ display:flex; flex-wrap:wrap; gap:8px; margin:0; padding:0; list-style:none; }
    .new-callout-list a{
      display:inline-flex; align-items:center; gap:6px;
      padding:7px 12px; border-radius:999px;
      border:1px solid var(--border-strong); background:var(--surface-muted);
      color:var(--foreground-primary); font-size:var(--text-sm); font-weight:700; text-decoration:none;
    }
    .new-callout-list a:hover{ border-color:var(--accent); }
    .new-callout-close{
      position:absolute; top:12px; right:12px;
      appearance:none; width:32px; height:32px; border-radius:10px;
      border:1px solid var(--border); background:var(--surface-muted);
      color:var(--foreground-secondary); display:grid; place-items:center;
      cursor:pointer; padding:0; -webkit-tap-highlight-color:transparent;
    }
    .new-callout-close:hover{ color:var(--foreground-primary); border-color:var(--border-strong); }
    .new-callout-close svg{ width:16px; height:16px; }
    @media (prefers-reduced-motion: reduce){ .new-callout,.new-callout.is-leaving{ animation:none; } }
    .empty{ color:var(--foreground-secondary); font-size:var(--text-sm); text-align:center; padding:40px 0; }
    .index-bottombar{
      position:fixed; left:0; right:0; bottom:0; z-index:10;
      border-top:1px solid var(--border);
      background:linear-gradient(to top, rgba(24,19,13,.94), rgba(24,19,13,.65));
      backdrop-filter:blur(12px);
      padding-bottom:max(8px, calc(env(safe-area-inset-bottom) - 14px));
    }
    html[data-theme="light"] .index-bottombar{
      background:linear-gradient(to top, rgba(221,217,206,.94), rgba(221,217,206,.65));
    }
    .index-bottombar[hidden]{ display:none; }
    body.has-tabbar{ padding-bottom:calc(50px + max(8px, calc(env(safe-area-inset-bottom) - 14px))); }
    .tabbar{
      display:flex; align-items:center; gap:6px;
      padding:8px 12px;
      overflow-x:auto; overflow-y:hidden;
      -webkit-overflow-scrolling:touch;
      scrollbar-width:none;
      overscroll-behavior-x:contain;
    }
    .tabbar::-webkit-scrollbar{ display:none; }
    .tab{
      flex-shrink:0;
      display:inline-flex; align-items:center; gap:4px;
      padding:6px 4px 6px 10px;
      border-radius:10px;
      border:1px solid var(--border);
      background:var(--surface-muted);
      font-size:var(--text-xs); font-weight:700;
      color:var(--foreground-secondary);
      text-decoration:none;
      max-width:180px;
      white-space:nowrap;
    }
    .tab:hover{ color:var(--foreground-primary); border-color:var(--border-strong); }
    .tab-label{
      overflow:hidden; text-overflow:ellipsis; white-space:nowrap;
      max-width:140px;
    }
    .tab-close{
      appearance:none;
      width:22px; height:22px; border-radius:7px;
      border:none; background:transparent;
      color:var(--foreground-tertiary);
      display:grid; place-items:center;
      cursor:pointer; padding:0; flex-shrink:0;
      -webkit-tap-highlight-color:transparent;
    }
    .tab-close:hover{ color:var(--foreground-primary); background:var(--border); }
    .tab-close svg{ width:13px; height:13px; }
    #ptr{position:fixed;top:calc(env(safe-area-inset-top, 0px) + 2em);left:50%;z-index:200;width:44px;height:44px;border-radius:50%;background:var(--surface-muted);border:1px solid var(--border);box-shadow:var(--shadow-elevated);display:grid;place-items:center;pointer-events:none;transform:translate(-50%,calc(-100% - env(safe-area-inset-top, 0px) - 2em - 16px));color:var(--foreground-tertiary);transition:border-color .15s,color .15s;}
    #ptr.armed{border-color:color-mix(in srgb,var(--accent) 55%,transparent);color:var(--accent);}
    .ptr-icon{width:22px;height:22px;display:block;}
    #ptr.refreshing .ptr-icon{animation:ptr-spin .7s linear infinite;}
    @keyframes ptr-spin{from{transform:rotate(0deg)}to{transform:rotate(360deg)}}
  </style>
</head>
<body>
  <div id="ptr" aria-hidden="true"><svg class="ptr-icon" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke-width="1.8" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" d="M16.023 9.348h4.992v-.001M2.985 19.644v-4.992m0 0h4.992m-4.993 0 3.181 3.183a8.25 8.25 0 0 0 13.803-3.7M4.031 9.865a8.25 8.25 0 0 1 13.803-3.7l3.181 3.182m0-4.991v4.99" /></svg></div>
  <div class="wrap">
    <div class="page-header">
      <div>
        <h1 class="page-title">Recipe Cards</h1>
        <p class="page-sub">Tap a recipe to open the step-by-step card view.</p>
      </div>
      <button class="theme-toggle" type="button" role="switch" aria-checked="true" aria-label="Switch between light and dark theme" id="themeToggle"></button>
    </div>
    <section class="new-callout" id="newCallout" hidden aria-live="polite">
      <p class="kicker">Just added</p>
      <p class="new-callout-title" id="newCalloutTitle">New recipes</p>
      <ul class="new-callout-list" id="newCalloutList"></ul>
      <button class="new-callout-close" type="button" id="newCalloutClose" aria-label="Dismiss new recipes">${HI.xMarkSmall}</button>
    </section>
    <div class="list">
${cards || '      <p class="empty">No recipes yet.</p>'}
    </div>
  </div>
  <div class="index-bottombar" id="indexBottombar" hidden>
    <div class="tabbar" role="tablist" aria-label="Pinned recipes"></div>
  </div>
  <script>
    (function(){
      var LS_PINS = "recipe_cards_pins_v1";
      var TAB_CLOSE_ICON = ${JSON.stringify(HI.xMarkSmall)};
      var bottombar = document.getElementById("indexBottombar");
      var tabbar = bottombar.querySelector(".tabbar");

      function loadPins(){
        try{
          var arr = JSON.parse(localStorage.getItem(LS_PINS) || "[]");
          if (!Array.isArray(arr)) return [];
          return arr.filter(function(p){
            return p && typeof p.slug === "string" && typeof p.title === "string";
          });
        }catch(e){ return []; }
      }
      function savePins(pins){
        try{ localStorage.setItem(LS_PINS, JSON.stringify(pins)); }catch(e){}
      }
      function unpin(slug){
        savePins(loadPins().filter(function(p){ return p.slug !== slug; }));
        renderTabs();
      }
      function renderTabs(){
        var pins = loadPins();
        tabbar.innerHTML = "";
        var hasPins = pins.length > 0;
        bottombar.hidden = !hasPins;
        document.body.classList.toggle("has-tabbar", hasPins);
        pins.forEach(function(pin){
          var a = document.createElement("a");
          a.className = "tab";
          a.href = pin.slug + ".html";
          a.setAttribute("role", "tab");

          var label = document.createElement("span");
          label.className = "tab-label";
          label.textContent = pin.title;
          a.appendChild(label);

          var close = document.createElement("button");
          close.className = "tab-close";
          close.type = "button";
          close.setAttribute("aria-label", "Unpin " + pin.title);
          close.innerHTML = TAB_CLOSE_ICON;
          close.addEventListener("click", function(e){
            e.preventDefault();
            e.stopPropagation();
            unpin(pin.slug);
          });
          a.appendChild(close);

          tabbar.appendChild(a);
        });
      }

      renderTabs();
      window.addEventListener("storage", function(e){
        if (e.key === LS_PINS) renderTabs();
      });
    })();
    (function(){
      // "New recipes" callout: anything not in the seen-list is new. On a device's first visit,
      // recipes committed within the last FRESH_DAYS count as new; everything older is pre-seen.
      var LS_SEEN = "recipe_cards_seen_v1";
      var FRESH_DAYS = 7;
      var RECIPES = ${JSON.stringify(recipeMeta).replace(/</g, "\\u003c")};
      var callout = document.getElementById("newCallout");
      var list = document.getElementById("newCalloutList");
      var title = document.getElementById("newCalloutTitle");

      function loadSeen(){
        try{
          var raw = localStorage.getItem(LS_SEEN);
          if (raw === null) return null;
          var arr = JSON.parse(raw);
          return Array.isArray(arr) ? arr : [];
        }catch(e){ return []; }
      }
      function saveSeen(arr){
        try{ localStorage.setItem(LS_SEEN, JSON.stringify(arr)); }catch(e){}
      }

      var seen = loadSeen();
      if (seen === null) {
        var cutoff = new Date().getTime() - FRESH_DAYS * 864e5;
        seen = RECIPES.filter(function(r){
          return !r.addedAt || new Date(r.addedAt).getTime() < cutoff;
        }).map(function(r){ return r.slug; });
        saveSeen(seen);
      }
      var fresh = RECIPES.filter(function(r){ return seen.indexOf(r.slug) === -1; })
        .sort(function(a, b){ return (b.addedAt || "").localeCompare(a.addedAt || ""); });
      if (!fresh.length) return;

      fresh.forEach(function(r){
        var card = document.querySelector('.icard[data-slug="' + r.slug + '"]');
        if (card) card.classList.add("is-new");
        var li = document.createElement("li");
        var a = document.createElement("a");
        a.href = r.slug + ".html";
        a.textContent = r.title;
        li.appendChild(a);
        list.appendChild(li);
      });
      title.textContent = fresh.length === 1 ? "1 new recipe to try" : fresh.length + " new recipes to try";
      callout.hidden = false;

      document.getElementById("newCalloutClose").addEventListener("click", function(){
        saveSeen(seen.concat(fresh.map(function(r){ return r.slug; })));
        document.querySelectorAll(".icard.is-new").forEach(function(c){ c.classList.remove("is-new"); });
        callout.classList.add("is-leaving");
        setTimeout(function(){ callout.hidden = true; }, 220);
      });
    })();
    (function(){
      var KEY="recipe_cards_theme_v1",DARK_BG="#18130d",LIGHT_BG="#ddd9ce";
      var html=document.documentElement,btn=document.getElementById("themeToggle"),meta=document.getElementById("metaTheme");
      function isLight(){return html.dataset.theme==="light";}
      btn.setAttribute("aria-checked",String(isLight()));
      btn.addEventListener("click",function(){
        var next=isLight()?"dark":"light";
        if(next==="light"){html.dataset.theme="light";}else{delete html.dataset.theme;}
        localStorage.setItem(KEY,next);
        btn.setAttribute("aria-checked",String(next==="light"));
        meta.content=next==="light"?LIGHT_BG:DARK_BG;
      });
    })();
    (function(){
      var THRESHOLD=72,MAX_EXTRA=40,GAP=16;
      var ptr=document.getElementById("ptr");
      var startY=0,dragging=false,armed=false;
      function hiddenY(){
        var topPx=parseFloat(getComputedStyle(ptr).top)||0;
        var h=ptr.offsetHeight||44;
        return -(topPx+h+GAP);
      }
      function setY(dy){
        var hid=hiddenY();
        var extra=dy>THRESHOLD?Math.min(dy-THRESHOLD,MAX_EXTRA)*0.25:0;
        var t=Math.min(dy/THRESHOLD,1);
        ptr.style.transform="translate(-50%,"+(hid*(1-t)+extra)+"px)";
        armed=dy>=THRESHOLD;
        ptr.classList.toggle("armed",armed);
      }
      function reset(){
        ptr.style.transition="transform .25s ease";
        ptr.style.transform="translate(-50%,"+hiddenY()+"px)";
        ptr.classList.remove("armed");
        armed=false;
        setTimeout(function(){ptr.style.transition="";},250);
      }
      function atScrollTop(){
        return (window.scrollY || document.documentElement.scrollTop || document.body.scrollTop || 0) <= 0;
      }
      document.addEventListener("touchstart",function(e){
        if(!atScrollTop())return;
        if(document.querySelector("dialog[open]"))return;
        startY=e.touches[0].clientY;
        dragging=false;
      },{passive:true});
      document.addEventListener("touchmove",function(e){
        if(document.querySelector("dialog[open]"))return;
        if(!atScrollTop()){dragging=false;return;}
        var dy=e.touches[0].clientY-startY;
        if(dy<=2){dragging=false;return;}
        dragging=true;
        setY(dy);
      },{passive:true});
      document.addEventListener("touchend",function(){
        if(!dragging)return;
        dragging=false;
        if(armed){
          ptr.style.transition="";
          ptr.style.transform="translate(-50%,0)";
          ptr.classList.add("refreshing");
          setTimeout(function(){window.location.reload();},300);
        }
        else reset();
      });
    })();
  </script>
</body>
</html>`;
}

// ─── CLI ──────────────────────────────────────────────────────────────────────

const CACHED_IMAGE_EXTS = [".jpg", ".jpeg", ".png", ".webp", ".avif"];

function findLocalCachedImage(slug) {
  const dir = join(__dirname, "src", "images");
  if (!existsSync(dir)) return null;
  for (const ext of CACHED_IMAGE_EXTS) {
    const filename = `${slug}${ext}`;
    if (existsSync(join(dir, filename))) return filename;
  }
  return null;
}

function extFromContentType(ct) {
  const base = (ct || "").split(";")[0].trim().toLowerCase();
  const map = {
    "image/jpeg": ".jpg",
    "image/jpg": ".jpg",
    "image/png": ".png",
    "image/webp": ".webp",
    "image/avif": ".avif",
    "image/gif": ".gif"
  };
  return map[base] || null;
}

function extFromImageUrl(url) {
  try {
    const pathname = new URL(url).pathname.toLowerCase();
    const m = pathname.match(/\.(jpe?g|png|webp|avif|gif)(?:\?|$)/);
    if (!m) return ".jpg";
    const e = m[1];
    return e === "jpeg" || e === "jpg" ? ".jpg" : `.${e}`;
  } catch (_) {
    return ".jpg";
  }
}

/** Resolve `src/images/<slug>.<ext>`: use existing cache, else fetch `recipe.image` once into the repo. */
async function resolveImage(slug, recipe) {
  const existing = findLocalCachedImage(slug);
  if (existing) return existing;

  const raw = recipe?.image;
  const url = typeof raw === "string" ? raw.trim() : "";
  if (!url || !/^https?:\/\//i.test(url)) return null;

  const imagesDir = join(__dirname, "src", "images");
  mkdirSync(imagesDir, { recursive: true });

  let res;
  try {
    res = await fetch(url, { redirect: "follow" });
  } catch (e) {
    console.warn(`  ⚠ Could not fetch image for "${slug}": ${e.message || e}`);
    return null;
  }
  if (!res.ok) {
    console.warn(`  ⚠ Could not fetch image for "${slug}": HTTP ${res.status}`);
    return null;
  }

  const ct = res.headers.get("content-type") || "";
  const ext = extFromContentType(ct) || extFromImageUrl(url);
  const buffer = Buffer.from(await res.arrayBuffer());
  const filename = `${slug}${ext}`;
  writeFileSync(join(imagesDir, filename), buffer);
  console.log(`  ✓ cached image → src/images/${filename}`);
  return filename;
}

function copyImagesToDist(outDir) {
  const srcImagesDir = join(__dirname, "src", "images");
  if (!existsSync(srcImagesDir)) return;
  const outImagesDir = join(outDir, "images");
  mkdirSync(outImagesDir, { recursive: true });
  for (const f of readdirSync(srcImagesDir)) {
    if (f === ".gitkeep" || f.startsWith(".")) continue;
    const abs = join(srcImagesDir, f);
    if (!statSync(abs).isFile()) continue;
    writeFileSync(join(outImagesDir, f), readFileSync(abs));
  }
  console.log("  ✓ images/");
}

async function processFile(src) {
  const recipe = JSON.parse(readFileSync(src, "utf8"));
  const miseTitle = recipe.slides?.[1]?.title;
  if (miseTitle !== "Mise en Place") {
    console.error(`  ✗ ${src}: slides[1].title must be "Mise en Place" (got ${JSON.stringify(miseTitle ?? null)})`);
    process.exit(1);
  }
  const name = basename(src, ".json");
  const imageFile = await resolveImage(name, recipe);
  const outDir = join(__dirname, "dist");
  mkdirSync(outDir, { recursive: true });
  const out = join(outDir, `${name}.html`);
  writeFileSync(out, buildHTML(recipe, name, imageFile), "utf8");
  console.log(`  ✓ ${src} → dist/${name}.html`);
  return { name, recipe, imageFile };
}

// First-commit date per recipe slug (needs full git history; uncommitted recipes count as "now").
function recipeAddedDates() {
  const dates = {};
  try {
    const out = execSync("git log --diff-filter=A --format=%x00%cI --name-only -- src/recipes", {
      cwd: __dirname, encoding: "utf8", stdio: ["ignore", "pipe", "ignore"],
    });
    let current = null;
    for (const line of out.split("\n")) {
      if (line.startsWith("\0")) current = line.slice(1).trim();
      else if (line.endsWith(".json") && current) {
        const slug = basename(line.trim(), ".json");
        if (!dates[slug]) dates[slug] = current;
      }
    }
  } catch (e) {
    return dates;
  }
  const now = new Date().toISOString();
  for (const f of readdirSync(join(__dirname, "src", "recipes"))) {
    const slug = basename(f, ".json");
    if (f.endsWith(".json") && !dates[slug]) dates[slug] = now;
  }
  return dates;
}

async function main() {
  const args = process.argv.slice(2);
  const outDir = join(__dirname, "dist");

  if (args.length > 0) {
    for (const src of args) {
      await processFile(src);
    }
    copyImagesToDist(outDir);
    return;
  }

  const recipesDir = join(__dirname, "src", "recipes");
  const files = readdirSync(recipesDir).filter(f => f.endsWith(".json"));
  if (files.length === 0) {
    console.log("No recipe JSON files found in src/recipes/");
    return;
  }

  const entries = [];
  for (const f of files) {
    entries.push(await processFile(join(recipesDir, f)));
  }

  writeFileSync(join(outDir, "index.html"), buildIndex(entries, recipeAddedDates()), "utf8");
  console.log(`  ✓ index → dist/index.html (${entries.length} recipe${entries.length === 1 ? "" : "s"})`);

  const manifest = {
    name: "Recipe Cards",
    short_name: "Recipes",
    description: "Phone-optimized step-by-step recipe cards.",
    start_url: "./index.html",
    display: "standalone",
    background_color: "#ddd9ce",
    theme_color: "#ddd9ce",
    icons: [
      { src: "icons/chef-icon-192.png", sizes: "192x192", type: "image/png", purpose: "any maskable" },
      { src: "icons/chef-icon-512.png", sizes: "512x512", type: "image/png", purpose: "any maskable" },
      { src: "icons/chef-icon.png", sizes: "512x512", type: "image/png", purpose: "any maskable" }
    ]
  };
  writeFileSync(join(outDir, "manifest.json"), JSON.stringify(manifest, null, 2), "utf8");
  console.log("  ✓ manifest.json");

  const srcIconsDir = join(__dirname, "src", "icons");
  if (existsSync(srcIconsDir)) {
    const outIconsDir = join(outDir, "icons");
    mkdirSync(outIconsDir, { recursive: true });
    readdirSync(srcIconsDir).forEach(f => {
      writeFileSync(join(outIconsDir, f), readFileSync(join(srcIconsDir, f)));
    });
    console.log("  ✓ icons/");
  }

  copyImagesToDist(outDir);
}

main().catch(err => {
  console.error(err);
  process.exit(1);
});
