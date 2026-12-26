# Content Architecture Design System

Scraped and adapted from `https://www.contentarchitecture.dev/` for the AI Baithak session planner (`features/theme/contentarchitecture.css`).

---

## 1. Typography

- **Import**: `https://fonts.googleapis.com/css2?family=Geist:wght@400;500;600;700&family=Geist+Mono:wght@400;500;600;700&display=swap`
- `--font-sans`: `'Geist', ui-sans-serif, system-ui, sans-serif`
- `--font-mono`: `'Geist Mono', ui-monospace, SFMono-Regular, Menlo, monospace`
- `h1`: Geist `500`, `clamp(34px, 5vw, 64px)`, `letter-spacing: -0.035em`, `line-height: 1`
- `h2`: Geist `500`, `clamp(24px, 3vw, 38px)`, `letter-spacing: -0.02em`, `line-height: 1.1`
- `h3`, `label`, `button`, `.tag`, `.ca-mono`: Geist Mono, uppercase, `letter-spacing: 0.04em`
- `.num`, `.ca-metric-val`, `.ca-odo`: `font-variant-numeric: tabular-nums`
- Links (`a`): dashed underline in `--ca-accent` (`#ff9100`)

---

## 2. Color Tokens

### Core Palette
| Token | Value | Role |
|---|---|---|
| `--ca-black-deep` | `#000000` | Dark background |
| `--ca-black-dim` | `#191919` | Dark surface |
| `--ca-black` | `#232323` | Dark card / floating nav tray |
| `--ca-off-white` | `#f1eee7` | Warm paper light background / active ticket |
| `--ca-white` | `#ffffff` | Light card / dark ink |
| `--ca-dark-grey` | `#5b5a56` | Light secondary ink |
| `--ca-mid-grey` | `#cbcbcb` | Light hairline border |
| `--ca-ghost-grey` | `#dedede` | Light dither bezel base |
| `--ca-accent` | `#ff9100` | Primary signal accent |
| `--ca-accent-soft` | `#ff910033` | Soft accent tint |

### Semantic Palette
| Token | Value |
|---|---|
| `--ca-green` | `#98c379` |
| `--ca-amber` | `#e5c07b` |
| `--ca-red` | `#dc2626` |
| `--ca-blue` | `#61afef` |
| `--ca-gold` | `#d6a878` |

### Theme Modes
- **Dark (default)**: `:root` and `:root[data-ca-theme="dark"]` — `#000000` bg, `#191919`/`#232323` surfaces, `#ffffff` ink, `rgba(255,255,255,0.62)` soft ink, `rgba(255,255,255,0.12)` hairline, `#ff9100` accent.
- **Warm Paper Light**: `:root[data-ca-theme="light"]` — `#f1eee7` bg, `#ffffff` card, `#232323` ink, `#5b5a56` soft ink, `#cbcbcb` hairline, `#ff9100` accent.
- Legacy planner variables (`--bg`, `--ink`, `--card`, `--soft`, `--line`, `--thin`, `--or`, `--board`, `--btn`, `--btnink`) are overridden in both themes.

---

## 3. Signature Motifs

1. **4px Pixel-Dithered Bezel**: Applied to `.ca-nav-outer` and `.board` using `repeating-conic-gradient(var(--ca-dither-dot) 0% 25%, transparent 0% 50%)` at `background-size: 4px 4px` (`rgba(255,255,255,0.22)` in dark, `rgba(35,35,35,0.16)` over `#dedede` in light).
2. **Floating Command Navbar**: `.ca-nav-outer` fixed centered (`body { padding-top: 76px; }`) containing `.ca-nav-inner` (`#232323`, `1px solid rgba(255,255,255,0.1)`, `border-radius: 4px`, `padding: 4px`).
3. **Ticket-Notched Cards (`.note`)**: Flat architectural cards (`transform: none !important`, no tape `::before`), `--notch: 10px` side radial masks, `#232323` dark / `#ffffff` light, and `[aria-selected="true"]` warm-paper `#f1eee7` active surface with `#232323` ink and `#ff9100` top indicator.
4. **Score Meter (`.bar`)**: `4px` tall track with `#ff9100` fill and `minimapScan` light sweep.

---

## 4. Keyframes & Odometer

- `statusPing`: Expanding status beacon ring (`transform: scale(1)` → `scale(2.35)`, `opacity: 0.75` → `0`).
- `cursorBlink`: Terminal caret blink (`opacity` 1 / 0 step).
- `minimapScan`: Horizontal scan shimmer (`translateX(-100%)` → `translateX(350%)`).
- **Odometer**:
  - `[data-odometer-glyph]::before { content: attr(data-odometer-glyph); }`
  - `.ca-odo` (`overflow: hidden`, `height: 1em`, `tabular-nums`)
  - `.ca-odo-reel` (`transform: translateY(calc(var(--odometer-progress, 0) * -5em))`, `520ms cubic-bezier(0.23, 1, 0.32, 1)`)
- **Reduced motion**: `@media (prefers-reduced-motion: reduce)` disables `.ca-odo-reel` transition and all keyframe animations.

---

## 5. Component Classes (`.ca-*`)

- `.ca-nav-outer`, `.ca-nav-inner` — floating dithered top command bar
- `.ca-ops-bar`, `.ca-ops-drawer`, `.ca-ops-tabs`, `.ca-ops-grid` — operations drawer & responsive 3/2/1-col grid
- `.ca-card`, `.ca-pill`, `.ca-btn-sm`, `.ca-empty` — modular surface cards, pills, compact buttons, empty states
- `.ca-status-dot`, `.ca-ping-ring` — live status beacon
- `.ca-code-box` — dark monospace block with blinking `_` cursor
- `.ca-metric-val`, `.ca-ticket-idx` — tabular monospace readouts
- `.ca-odo`, `.ca-odo-reel` — vertical glyph odometer
- `.sr-only` — screen-reader-only utility

---

## 6. Responsive Breakpoints

- **Desktop (`> 860px`)**: `.board` 5 columns (`repeat(5, minmax(0, 1fr))`), `.two` `300px 1fr`, `.ca-ops-grid` 3 columns.
- **Tablet (`<= 860px`)**: `.board` 2 columns (5th ticket spans full row), `.two` 1 column, `.ca-ops-grid` 2 columns.
- **Mobile (`<= 560px`, verified for 375px zero horizontal overflow)**: `.board`, `.cols`, `.crit`, `.ca-ops-grid` collapse to 1 column; `.ca-nav-outer` constrained to `calc(100vw - 16px)`.
