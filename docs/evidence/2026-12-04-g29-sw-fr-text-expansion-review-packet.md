# G-29 review packet — sw/fr text expansion (20–30% unassessed)

**Date:** 2026-12-04 · **Owner of sign-off:** Daniel · **Agent role:** prepare evidence only
**Status:** ⏳ **AWAITING DANIEL** — this packet does not sign G-29 off.

## Why this exists

`docs/COMPLETION_TRACKER.md` G-29 says sw/fr copy runs 20–30% longer than English and
the UI has never been assessed for that expansion. This packet measures the shipped
locale packs and lists the places most likely to break, so the owner can sign off with
facts instead of a guess.

## Method (reproducible)

```bash
node -e "
const en=require('./src/locales/en.json'), sw=require('./src/locales/sw.json'), fr=require('./src/locales/fr.json');
const flat=(o,p='')=>Object.entries(o).flatMap(([k,v])=>typeof v==='object'&&v?flat(v,p+k+'.'):[[p+k,v]]);
for (const [n,M] of [['sw',sw],['fr',fr]]) {
  const E=new Map(flat(en)), L=new Map(flat(M)), r=[];
  for (const [k,v] of E) { const w=L.get(k); if (typeof v==='string'&&typeof w==='string'&&w!==v&&v.length) r.push(w.length/v.length); }
  r.sort((a,b)=>a-b);
  console.log(n, 'translated', r.length, 'median', r[r.length>>1]?.toFixed(3), 'p90', r[Math.floor(r.length*0.9)]?.toFixed(3), 'max', r.at(-1)?.toFixed(3));
}"
```

Character length is a proxy, not a rendered measurement. It is a fast, deterministic
screen for risk; it does **not** prove the rendered layout is fine.

## 1. Inventory (byte-for-byte key parity)

| Pack | Keys | Missing vs en | Extra vs en |
|---|---|---|---|
| `en.json` | 696 | — | — |
| `sw.json` | 696 | 0 | 0 |
| `fr.json` | 696 | 0 | 0 |

`npm run check:i18n` already enforces that every user-visible literal goes through
`t()`; this packet covers the copy *behind* those keys.

## 2. Translation completeness (the bigger finding)

| Pack | Keys translated (differs from en) | Keys identical to en |
|---|---|---|
| sw | 235 | **461 (66%)** |
| fr | 230 | **466 (67%)** |

Of those identical values, **293 are full English sentences (≥15 chars) in both packs**,
e.g. `1. Select Subject`, `2. Select Topic`, `% Complete • 7-Day Mission`, and the
password-reset instructions. So the gap is not just shared nouns — it is whole flows.
Two thirds of sw/fr values are still the English string. G-29 is not only about
expansion: most non-English copy is **untranslated English**, and it currently renders
as if it were translated. This is a **content** gap, not a layout gap, and only a human
speaker/translator can close it.

## 3. Expansion where a translation exists

| Pack | Translated | Median | p90 | Max | > +20% | > +30% | > +50% |
|---|---|---|---|---|---|---|---|
| sw | 235 | 1.125 | 1.519 | 2.75 | 92 | 64 | 25 |
| fr | 230 | 1.231 | 1.585 | 2.60 | 121 | 94 | 36 |

Worst sw: `done` 4→11 (2.75x), `algebra` 7→16 (2.29x), `retry` 5→11 (2.20x).
Worst fr: `setup` 5→13 (2.60x), `modelSlots` 11→24 (2.18x), `syncing` 7→15 (2.14x).

## 4. Short labels are the real layout risk

Long sentences wrap inside a paragraph; **short labels inside fixed-width controls**
cannot. These are the strings most likely to clip, wrap awkwardly, or push a row out
of alignment (English length → localized length):

**sw**

| Key | en | len → sw |
|---|---|---|
| `done` | done | 4 → 11 |
| `retry` | Retry | 5 → 11 |
| `home` | Home | 4 → 8 |
| `offlineChip` | Offline | 7 → 14 |
| `synced` / `syncing` | Synced / Syncing | 6→11 / 7→12 |
| `timedOn` / `timedOff` | Timed: On / Timed: Off | 9→15 / 10→15 |
| `nextTopic` | Next topic | 10 → 15 |
| `studyPlan` | Study plan | 10 → 16 |

**fr**

| Key | en | len → fr |
|---|---|---|
| `setup` | Setup | 5 → 13 |
| `send` | Send | 4 → 7 |
| `back` | Back | 4 → 6 |
| `retry` | Retry | 5 → 9 |
| `library` | Library | 7 → 12 |
| `dashboard` | Dashboard | 9 → 15 |
| `syncing` | Syncing | 7 → 15 |
| `germanDrillIncorrect` | Not quite | 9 → 15 |

High-risk surfaces to eyeball first: **tab bar labels** (`home`, `library`, `dashboard`),
**chips/badges** (`offlineChip`, `synced`, `syncing`, `timedOn/Off`), **buttons**
(`retry`, `send`, `done`, `back`), and **stat tiles** (`studyPlan`, `modelSlots`).

## 5. Assessment

- **Expansion is real but mostly moderate.** Median +12.5% (sw) / +23.1% (fr); a long
  tail reaches +150–175%. The 20–30% planning assumption is correct for French and a
  little conservative for Swahili at the median, but wrong in the tail.
- **The dominant G-29 defect is completeness, not expansion.** 66–67% of keys are
  English. A user switching to sw/fr gets an English app with a translated minority.
- **No rendered-locale proof exists.** Nothing in the repo switches the app to sw/fr and
  captures a device screenshot across tabs, chips, and buttons at a narrow width.

## 6. Recommended fix order (for Daniel to approve)

1. Decide the **copy standard**: is shipping 66% English acceptable for this release, or
   must sw/fr be translated before they are offered? (Product decision — owner.)
2. Translate the remaining 461/466 strings, or hide sw/fr from the language picker until
   they are ready. Do not present English as Swahili/French.
3. For layout: replace fixed widths on short-label controls with `minWidth` + wrapping,
   allow 2 lines on tab labels, and use ellipsis on chips. Then re-run at **320 dp** width
   in sw and fr with font scale 1.0 and 1.3.
4. Only then request G-29 sign-off, with device screenshots attached.

## 7. What this packet does NOT claim

- It does **not** claim the UI is broken — it has not been rendered in sw/fr.
- It does **not** claim sw/fr are ready — most copy is still English.
- It does **not** sign G-29 off. Sign-off stays with Daniel.

## Sign-off

| Item | Owner | State |
|---|---|---|
| Copy standard decision (ship partial vs block sw/fr) | Daniel | ☐ pending |
| Translation completion or locale hiding | Daniel / translator | ☐ pending |
| Rendered sw/fr device sweep at 320 dp, font scale 1.0/1.3 | agent (runnable) | ☐ pending |
| G-29 close | Daniel | ☐ pending |
