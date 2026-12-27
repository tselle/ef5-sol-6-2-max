# Emberfall: The Emberwild Saga — build specification, version 4

Build the game described here, complete, in the current folder. This document is self-contained. Do not open, search or copy from neighboring folders, earlier builds or the network. Where it leaves something open the choice is yours. If supplied beside the prompt, `ef4-visual-study.html` is an optional offline motion reference only, never a game dependency.

**How to work.** You own this codebase and its design. Carry the build through to the release condition at the end of §11 without stopping to report between milestones or to ask which part to do next. When something fails, find out why and fix it. Test in a real browser if one is available to you; a script that only checks data will not notice a button that does nothing. Finish with a short report in plain words: what is built, what you tested and how, and anything that is missing or untested.

**New in this version.** Heroes, campaigns and saves can be exported as files and imported again, in this build or any other. The format is fixed in Appendix A. It is not an add-on: the built-in adventures use the same records and enter the game through the same function as an imported campaign, so settle §2 and Appendix A before writing content.

## 1. Build objective

Build a complete, single-player, party-based fantasy RPG that a player can start by opening `index.html`. The player leads **one company of up to six adventurers** through a late-1980s “gold box”-style game: walk a town or dungeon in first person, cross the wilderness on a painted regional map, and resolve encounters on a separate isometric tactical board. Use second-edition-style THAC0, descending armor class, memorized spells and class-specific advancement. Do not substitute a modern d20 system, a text adventure, or real-time action combat.

The Gold Box reference guides play and rules. The main viewport and tactical battlefield should look like **modern, realistic fantasy**. Use the same creatures, physical proportions and materials in both views. See §9 for scale, placement and lighting requirements.

The core loop is **choose adventure → assemble company → obtain commissions and supplies in town → explore, fight and recover treasure → return to report, rest and train → carry the company on to another adventure**. Completing a module is a playable outcome, not a credits screen that destroys the save. A fallen party can load a save or return to the title.

**Scope.** The four hand-written adventures are the named *Emberwild Saga*, not the entire game. The chooser also offers fifty deterministic adventures for levels 1–20, and any campaign the player imports. The counts, IDs, maps and numbers in this document define completeness. Where a table is described but not printed, use values in the second-edition style and apply them consistently. The milestones in §11 are a suggested order of work, not smaller releases.

**Implementation guide:** [Runtime and data contracts](#2-runtime-layout-and-boundaries) · [Screens and input](#3-player-flow-party-and-interface) · [Rules and resources](#4-rules-and-resources) · [Exploration](#5-first-person-exploration-and-encounters) · [Wilderness](#6-wilderness-travel) · [Combat](#7-tactical-combat) · [Adventure content](#8-adventure-content-and-campaign-progression) · [Rendering and layout](#9-rendering-maps-journals-and-layout) · [Saves, files and the library](#10-saving-files-and-the-library) · [Build order and acceptance checks](#11-implementation-sequence-and-verification) · [Exchange format](#appendix-a-the-emberfall-exchange-format-version-1).

### Delivery constraints

- Ship `index.html`, `css/style.css`, plain JavaScript under `js/`, a player-facing `README.md`, and an MIT `LICENSE`. Describe the game as an unofficial, non-commercial fan project, not an endorsed tabletop or licensed computer-game product.
- **No install, build, package manager, bundler, framework, game engine, backend, account or network service.** Use classic ordered `<script src="…">` tags with relative paths; no ES-module loader, `fetch` of data files, CDN, analytics or remote fonts. Support `file://` as well as an arbitrary static-host subdirectory. For LAN play, `python3 -m http.server 8000` from the project root is sufficient.
- Use HTML/CSS for screens, panels and dialogs, Canvas 2D for world views, figures and maps, inline vector paths for command icons. Generate artwork in code; ship no image, model, music or sound assets. The game must work with the network disconnected.
- Target recent Chrome, Edge, Firefox and Safari, including iPadOS/iOS Safari 16+. Keyboard and mouse on desktop and touch-only play in both orientations are first-class. Save slots live in the browser on that device. Heroes, campaigns and saves can also be exported to and imported from files the player keeps (§10). There is no account and no cloud.

### Content scale at startup

| Registry | Built-in total after content generation |
|---|---|
| Campaign tabs / modules | 6 built-in tabs: 1 saga of 4 modules, 5 bands of 10; **54 playable modules** |
| Maps | 17 authored + 205 generated = **222**; every module has a safe home base and its own wilderness |
| Commissions | 13 authored + 100 generated main + 55 generated side = **168** |
| Creatures | 40 saga entries + 191 wider bestiary entries + 100 named generated leaders = **331** monster IDs (not 331 unrelated species) |
| Equipment and treasure | **260** item definitions before adventure generation; **315** after adding unique retrieval items. Spell scroll IDs and charge counts are resolved dynamically, not counted as separate definitions. |
| Spell lists | **74** definitions: 40 wizard, 34 priest; paladins use a restricted priest list |

These totals describe real, distinct content. A map that repeats another under a new name, or a monster that is a copy with one number changed, does not count toward them. Imported campaigns come on top.

## 2. Runtime layout and boundaries

Use the following load order. A “module” in game data means an **adventure**, not a JavaScript module. The scripts share a classic-script scope; use namespaces/closures for subsystem internals. Keep data definitions separate from rules, and both separate from drawing and input.

| Order / file | Responsibility and contract |
|---|---|
| 1 `js/rules.js` | Dice, races/classes, ability modifiers, THAC0, saves, spell slots, turning, thief skills, trap definitions, PC creation, XP and derived stats. Calculate from current equipment/effects rather than storing stale sheet values. |
| 2 `js/data.js` | Core items and spells exactly as in Appendix A.3, the rest of the base `ITEMS`, `SHOPS`, `SPELLS`, `MONSTERS`, item lookup and six pre-generated heroes. The E1 campaign content: Emberfall, the Vaults, the Emberwild and the watchtower. |
| 3 `js/modules.js` | Content for Thornwick, Coldharrow and Ravenmoor. Assembles the saga as one campaign record, `emberwild-saga`, in the shape of Appendix A.6. Service names and tier kits. |
| 4 `js/monsters.js` | Wider creature catalogue; construct stat blocks from HD and overrides. Source for generated encounters as well as the bestiary. |
| 5 `js/wilds.js` | Authored `thorn_wild`, `cold_wild` and `rav_wild` region maps, encounters, rumors and site behavior data. |
| 6 `js/treasure.js` | Enchanted item catalogue, wearable-effect helpers, weighted treasure tables, seeded `Treasure.roll(rng, characterLevel, kind) → {gold, items}`. |
| 7 `js/adventures.js` | Build high-level kits, band-specific shop lists and all fifty adventures **once at load**, as five campaign records `band-1` to `band-5` in the same shape. |
| 8 `js/exchange.js` | The checker, `installCampaign`, and import and export of heroes, campaigns and saves (Appendix A). No drawing and no page access. Built-in campaigns are installed here first, then the player’s library. |
| 9 `js/figures.js` | Shared procedural `drawFig`, `figForChar`, `portrait`; used on sheets, in encounters, in the raycast view, on the overland map and in combat. |
| 10 `js/view3d.js` | `View3D.init/prepare/render/minimap/figTex`: build textures, pack geometry, raycast a view, project billboards, draw grid maps. No game-rule side effects. |
| 11 `js/ui.js` | DOM helpers, modal stack, command bar, party drawer, character creation, roster, sheets, shops, services, help and slot/menu dialogs. |
| 12 `js/combat.js` | `Combat.start(spec)` returns a Promise of `{result, xp, left}` (result is `win`, `lose` or `fled`); owns the tactical board, turn scheduler, AI, targeting, spells, hit resolution, temporary effects and animation. Expose whether combat is active and dispatch combat keys here. |
| 13 `js/overland.js` | `Over` region painter, camera, reveal/minimap/full-map; `wildMove`, travel time, camping, encounter negotiation and site visits. Share the battle, shop and loot systems with first-person play. |
| 14 `js/campaign.js` | Create/import company state, apply starting kits, select modules, resolve service names/stock, carry a company between adventures and finish modules. |
| 15 `js/journal.js` | Derive commission states and progress, record dated notes and present earlier adventures. |
| 16 `js/map.js` | Map marks, hover hit testing, discovered-place labels and legend, click minimap to open full map. |
| 17 `js/bestiary.js` | Key monster definitions by ID, record first sight/battle/kill, draw encounter cards and the discovery-gated bestiary. |
| 18 `js/navpad.js` | Remembered on-screen direction pads, pointer repeat/cancel and placement toggle. |
| 19 `js/watch.js` | Locate live set encounters on a grid, check line of sight, surprise/stealth, hearing and guarding treasure. |
| 20 `js/library.js` | The Library screen, file picking, dropping, pasting and saving, import summaries and questions, export buttons. |
| 21 `js/game.js` | Own campaign state, current exploration runtime, save/load, map entry, movement/arrival events, traps, camping, title/assembly screens, global input and bootstrap. |

On `DOMContentLoaded`, install the built-in campaigns and the library, initialize the 3D and overland canvases, connect overland step input, initialize minimap, party drawer and nav pad, then show the title. Allocate large regional images on entry, not one bitmap for each of the 54 regions at boot. Only the active view should receive game input.

### World definitions vs. saved state

Use stable string IDs for all cross-references. A save is a small mutable overlay on definitions rebuilt at startup. Do **not** serialize DOM nodes, textures, animation timers, the current modal, the tactical board or a copy of the generated world.

**Appendix A.4 to A.6 gives the exact shape of every definition**: items, monsters, adventures, commissions, local maps, events, regions and places. Use those shapes and field names directly as the registry records. Extra fields of your own (such as `generated` or `tier`) are welcome on built-in records as long as the game also works without them, because an imported record will not have them. Every item, monster and trait in the format needs a rules handler, whether or not built-in content happens to use it. Built-in campaigns may refer to the shared bestiary, treasure and shop lists by ID instead of repeating them; export gathers every definition a campaign uses, however indirectly, so the file stands alone. Keep the player’s progress separate: persist completion of an event under `mapId:letter`, and the field accomplishment of a commission (`flags['q:'+id]`) apart from its acceptance and payment (`quests[id]`).

**Persistent `G` (version 3):** `module`, `done: moduleId[]`, `won`, `roster: Character[]`, ordered `party: characterId[]`, pooled `gold`, `map,x,y,dir`, `time` in minutes since day 1 midnight, `march` in minutes since rest. `flags` holds event/deed, sight/hearing, site and trap progress; `mods[mapId]['x,y']` holds replacement cells; `seen[mapId]` is a row-major exploration mask; `quests` tracks commissions. Create `ground[mapId]['x,y']:itemId[]`, `journal[]`, `bestiary{}`, rumor cursors and `meta` as needed. `defs.items` holds definitions that arrived with imported heroes, and `packs` maps each campaign this game has touched to its fingerprint. For a new game, start at the hub's `start`, north (`dir:0`) at day 1 **08:00**, no selected party, no completed content.

A **Character** is a hero record (Appendix A.2) with some play state added. It has an `id` unique in this game, a lasting `uid`, `name,race,cls,align,color`, six scores plus `strx`, `lvl,xp,hp,maxhp`, `eq` (slot → item ID or null), `inv` (array allowing duplicates), `spec` or `foe`, `book` (mage spells), `prep` and `mem` (spell ID → copies), `fx` (e.g. armor capacity, strength expiry), delayed `poison`, `dead`, `layUsed`; `lost` distinguishes a failed raising. Resolve party IDs against the roster in marching order, never maintain a second mutable copy of a hero.

**Transient runtime:** keep an exploration object (`X`) with current map definition, modified cells, prepared renderer map, sprites, interpolated camera, busy/interaction lock and at most one pending movement. Keep watch/AI caches and combat state separately. Entering/loading a map reconstructs these from definitions + `G`. A redraw must never roll an encounter, pay a reward, consume time or advance a turn.

## 3. Player flow, party and interface

1. **Title** (`#title`): glowing gold “Emberfall”, subtitle “The Emberwild Saga”, drifting embers, New Game, Continue (newest timestamp among all slots; show location/time), Load Game, Library and How to Play. Disable Continue/Load when no usable save exists.
2. **Choose an Adventure** (`#campaign`): tabbed cards, selected card outlined. Show code, title, recommended levels, difficulty name and four pips, size, estimated duration, blurb, completion mark, counts derived from the maps (areas, set battles, wilderness sites, chest treasures, commissions). Select a new company, bring one from any occupied save, or bring heroes from a file. Each imported campaign has its own tab, marked as imported and showing its author, with Export and Remove beside it; built-in tabs offer Export. An **Import campaign** button sits with the tabs. Default to E0. Allow Back and Assemble the Company.
3. **Assemble Your Company** (`#assembly`): waiting roster and active party side by side, portraits, abilities, HP/AC, class/level and pooled funds. Add/remove, move forward in marching order, create, import, export and delete waiting heroes. Adding a hero moves that hero out of the waiting list; nobody can be in the company twice. Begin is disabled with zero members; Add is disabled at six. The first three able members deploy in front, next three behind. Beginning shows the adventure intro, logs the local hint, records arrival and autosaves.
4. **In play** (`#game`): one HUD above `#viewport/#stage` with the mutually exclusive `#view3d`, `#overCanvas`, `#combatCanvas`. Show party toggle with one colored health pip per member, current location, facing and a description of what is ahead (or terrain/site and march status), day/time and pooled gp. Beneath: contextual icon `#cmdbar`, one-line `#cmdhint`, scrolling `#log` and `#minimap` (500×420 backing canvas). Color-code good, bad, spells, round headings and secondary text; retain the last 250 log lines. This is a transient log, not the journal.
5. **Party drawer** (`#party`): slides in from the left, not a permanently reserved viewport column. Portrait, name, race/class/level, training-ready indicator, HP bar and numbers, AC, dead/unconscious/poisoned state, filled vs hollow pips for ready/spent spell copies per level, a distinct daily ability indicator, armor/strength/venom indicators, summary of what rest restores. Do not rebuild portraits on every step when displayed values have not changed.
6. **Character sheet:** show identity, status, XP vs next threshold, all abilities and actual modifiers, HP, AC, THAC0, attacks/damage, movement, five saves, class and racial features with *this character's* numbers (including whether gear qualifies). Show equipped slots, pack, items on this square, spell preparation/ready counts and eligible out-of-combat casts. Allow marching-order change, equip/remove/give/drop/take, use/read/learn as applicable. No sheet-based extra actions in combat.
7. **Dialogs/menu:** overlay stack with scrollable bodies and visible action bars; a prompt for a required choice must wait for a valid answer. Never turn an Enter used to confirm into a world step. Use the menu and focus rules below. **Export** offers the company, the current campaign and this journey. Campaign travel is available **in a safe town**, not from a dungeon, the road or battle. Help must explain the actual controls, surprise, travel, combat, memorization, training, campaigns, and how to move heroes and campaigns between devices.

### Input contract

**One input, one owner.** Route once: top dialog → targeting → battle → exploration. An ignored key stays with its owner. Other screens own their own controls. Drive keys, buttons, pads and Help from the same commands (stable ID, label, bindings, visibility, availability, reason, handler). Show shortcuts and reasons without hover. Match letters case-insensitively. Respect shortcuts of the OS/browser, composition, editing, selection, paste and form controls. Enter/Space on a focused button activates only that button. Suppress browser defaults only for keys taken.

| Context | Keys and equivalent visible controls |
|---|---|
| First person | W/↑ forward, S/↓ back, A/← and D/→ turn 90°, Q/E sidestep left/right, F Search. Forward into a service door or gate interacts. |
| Wilderness | WASD/arrows = N/W/S/E; Q/E/Z/C = NW/NE/SW/SE. Landscape tap/click takes one step toward the point. Visit on arrival; Enter/Space or Visit reopens a site without moving, only there. |
| Either view | Search or Visit when applicable, R Camp, P Party, M Map (also minimap), J Journal, B Bestiary, Esc Menu. Show context actions such as Pick up only where useful. M/J/B close their own top panel on a **fresh** press; other game keys do nothing there. |
| Party | P/HUD toggles a left overlay drawer, not a modal. Click a hero or use 1–6 by marching position. In one sheet, digits switch directly; ←/→ and Previous/Next wrap. Ignore empty slots. Only Move earlier/later reorders. |
| Manual combat | WASD/arrows step or strike on **board axes**. Click/tap a blue reachable tile or legal foe; a focusable Attack button aims ranged attacks. C Cast, T Turn Undead, L Lay on Hands, H Hide, U Use Item, B Bandage, F Flee (actor only, at edge), Q Auto, Space/Enter End Turn. P status; sheets read-only. Esc never opens Save/Menu. |
| Aiming | Replace commands with Confirm, Next target, Cancel. Arrows/WASD move only the cursor. Tab/Shift+Tab cycle legal targets both ways with wrap; Enter/Space confirm; Esc, right-click or Cancel return to the same actor. No movement, End Turn or Auto. |
| Resolution | No orders during enemy actions, Auto or animations. Allow Stop Auto (Q) even mid-animation; finish the action in progress and yield at the next legal player decision. |
| Board camera | +/= in, − out, 0 fit; buttons for these and speed. Drag pans, never selects on release. Invert the actual transform for picking after pan, zoom and resize. |

Show actor, round, remaining movement/attacks and what to do next. Hide impossible class commands; explain temporary refusals on both button and key. Cast lists memorized spells by level then name with context, copies, effect, target and range; Use Item lists consumables, scrolls and devices with uses. Selecting a targeted action starts preview on a legal target if possible. Show actual affected cells and names including friends, using the resolver's sight, range and obstacles. Hover previews, click confirms; first touch previews, second on the same square or Confirm commits. Invalid confirmation explains and stays in aim. Cancel preserves actor, movement, attacks, HP and resources. Require explicit final choice even without aim.

**Dialogs.** Named modal, visible focus, scrollable body and reachable actions. Make parents, world, pads and minimap inert. Wrap Tab/Shift+Tab among visible enabled controls and scroll focus into view. Declare initial focus, safe default and cancel result separately; each may be absent. Enter off a control invokes only a declared enabled safe default. Esc and × cancel or do nothing, never guess by labels, order or count. Backdrops absorb clicks. Resolve once, restore the opener by stable ID (or active view); preserve parent hero, tab, filter and scroll. Discard obsolete dialogs and callbacks on load, quit or battle transition.

- Messages focus OK/Continue. Inspection focuses Close/Leave; pickers focus the first enabled choice. Esc from a recipient returns to Cast, not the world. No leaving an inn without an able marcher.
- Menu shows location/time; focus Resume. Then Map, Journal, Bestiary, Touch Controls (mode), Save, Load, Campaign (safe town only), Export, How to Play, Quit to Title. Destinations replace Menu and close to play; cycling pads keeps Menu open.
- Gate, quit, overwrite, replace, delete or abandon: name the consequence and focus Stay/Cancel/Keep. Enter initially and Esc both preserve state. Required encounters and defeat: focus the question, no cancel/×, consume Esc even for Fight alone; Evade is a deliberate action.

**Browser checks:** tag the active modal with `data-panel` (`menu`, `map`, `journal`, `bestiary`, `sheet`, `gate`, `rest` as applicable). Set `data-hero` to the displayed hero ID on the sheet. Mark Resume, Rest once and Rest until healed with `data-act="resume"`, `data-act="rest-once"`, `data-act="rest-until"` respectively.

**Held input and touch.** Require release before repeating any non-movement command or acting in a new context. Buffer at most one direction during a step; never queue for the next actor. Cancel held input, queued steps, capture and timers on dialog, encounter, map change, load, blur or hidden tab. Tap once; for directions only, start immediately then repeat after ~220 ms at ~60 ms intervals subject to animation. One owner independent of replaceable buttons; stop on release, leave, cancel, lost capture or removal. Suppress the synthetic click.

View toggle and Menu cycle Off → Right → Left → Both → Off, initially Right for coarse pointers, Off otherwise. Remember pad and drawer preferences outside saves. Local rows: turn left / forward / turn right, sidestep left / back / sidestep right. Wilderness 3×3 compass, Visit center. Hide pads in battle. Aim for 44×44 CSS px targets. Fit safe areas and dynamic viewport; put even the menu grid inside the scrolling body, not a fixed footer. Portrait: wrap actions below view. Short landscape: view left, commands/log right; hide minimap before Map.

### Company creation

- Supply six equipped **waiting** heroes without any rolls or purchases required to field them: **Aldric Thorne**, human fighter (long sword specialist, chain + shield); **Seraphine Vale**, human paladin (broad sword, chain + shield); **Borin Stonehand**, dwarf cleric (mace, sling, chain + shield); **Lyra Windwhisper**, half-elf ranger (goblins, long sword, studded leather, long bow); **Pip Quickfinger**, halfling thief (short sword, leather, sling); **Elowen Starfall**, elf mage (staff, darts). They are not automatically all selected.
- Custom creation: require a trimmed, nonempty name (up to 20 characters), offer a race-specific suggested name, race, legal class and alignment, color swatches, fighter specialization or ranger species enemy, live portrait/stats preview and reroll. Roll STR, DEX, CON, INT, WIS, CHA **in order** as 4d6 drop the lowest. Apply racial adjustments, check raw racial bounds and adjusted class minima, retry with a bounded fallback. At STR 18 a warrior gets a percentile exceptional-strength roll (100 shown as 18/00). First-level HP = full class hit die + CON modifier, minimum 1. Custom recruits contribute rolled class gold to the pooled purse and normally buy their own gear.
- Advance new rosters to the module's starting level. Class-specific kit thresholds: 3, 5, 9, 13, 17. Pregens receive the prescribed upgraded gear and pack contents. Newly made higher-level heroes get applicable magic/silver gear and kit supplies plus extra gp (150, 500, 2,000, 6,000, 12,000 respectively); do not issue a fresh kit to an imported veteran. Compensate mages with a new eligible spell per level gained.

## 4. Rules and resources

Use integer dice including `NdS`, `NdS+K`, `NdS-K` and fixed amounts. Separate nondeterministic play rolls from the content generator's seeded RNG. Display rolled attack totals/targets and reasons why a command cannot be used; a player should be able to tell whether they missed, the target saved, or their weapon had no effect.

### Races, classes and advancement

- Human: any class, MV 12. Dwarf: F/C/T, +1 CON/−1 CHA, MV 10. Elf: F/R/M/C/T, +1 DEX/−1 CON, MV 12. Gnome: F/C/T, +1 INT/−1 WIS, MV 10. Half-elf: F/R/M/C/T, no adjustments, MV 12. Halfling: F/C/T, +1 DEX/−1 STR, MV 10. Implement racial ability limits, thief adjustments and actual combat/exploration differences. Examples: elves/half-elves resist Sleep (90%/30%) and notice secret doors; elves have sword/bow bonuses and resist ghoul paralysis; halflings favor slings/thrown weapons; dwarves/gnomes have bonuses against particular humanoids and defenses against large foes. Dwarves, gnomes and halflings get CON-based magic save bonuses, dwarves and halflings also vs poison.
- Support all nine alignments, filtered by class. In this table XP is the **first** level-up threshold and gold is rolled in tens of gp. Use the full group save, class XP and caster slot progressions through level 20 (Appendix A.3), not one linear XP curve.

| ID | Class; HD | Minimum scores; prime requisite(s) | Level 2 XP; starting gold roll | Distinguishing mechanics |
|---|---|---|---|---|
| F | Fighter; d10 | STR 9; STR | 2,000; 5d4 | Pick a melee weapon family. With it: +1 hit, +2 damage and an extra half attack/round, including enchanted variants. |
| P | Paladin; d10 | STR 12, CON 9, WIS 13, CHA 17; STR+CHA | 2,250; 5d4 | Human lawful good only. +2 saves, adjacent evil foes −1 to hit, battle-only Lay on Hands from level 1, 2 HP/level once per completed rest; turn as cleric level−2 from level 3. Limited priest spells from level 9, cast at `clamp(level−8,1,9)`. |
| R | Ranger; d10 | STR 13, DEX 13, CON 14, WIS 14; STR+DEX+WIS | 2,250; 5d4 | Good only. Choose goblin, orc, kobold, undead, giantkin or troll: +4 hit and +level melee damage vs matching tags. With light/no armor, one-handed weapon and no shield, add one 1d6+STR off-hand strike/round. Helps with surprise/evasion. |
| M | Mage; d4 | INT 9; INT | 2,500; 1d4+1 | Spellbook, no ordinary armor/shield; dagger, staff, darts or sling. Learn from scrolls and training. |
| C | Cleric; d8 | WIS 9; WIS | 1,500; 3d6 | Blunt weapons, armor/shield, priest spells, wisdom bonus slots, spell failure below WIS 13, turning. |
| T | Thief; d6 | DEX 9; DEX | 1,250; 2d6 | Not lawful good. Light armor, Open Locks, Find/Remove Traps, Move Silently, Hide in Shadows, Hear Noise; scale skills by level, race, DEX (cap 95%). Backstab +4 hit; multiply base weapon dice ×2/3/4/5 at levels 1/5/9/13. |

- **To hit:** with `n = level−1`, THAC0 is `20−n` for warriors (F/P/R), `20−2*floor(n/3)` for priests, `20−floor(n/2)` for thieves, `20−floor(n/3)` for mages. Need `d20 + hitModifiers >= THAC0 − targetAC`. Natural 1 misses and natural 20 hits; a helpless target is automatically hit. Lower AC is better: start at 10, substitute armor AC less enchantment, apply protective magic, usable shield (1 + enchantment) and DEX defense. Negative AC is valid. STR affects melee hit/damage/forcing doors; DEX affects missiles and AC. Select weapon damage vs S/M or L/H/G. Use missile rate of fire; base warrior melee attacks go 1 → 3/2 at level 7 → 2 at level 13. Implement half attacks as extra attacks on even rounds, not fractional damage.
- **Saves:** d20 at/above table target for (1) paralyzation/poison/death, (2) rod/staff/wand, (3) petrification/polymorph, (4) breath, (5) spell. Apply group/level, race, paladin, relevant WIS mental adjustment, wards and gear. E.g. level-one fighter base targets in order are 14/16/15/17/17. Monsters generally save as warriors by HD; magic resistance can count as a successful save.
- **Progress:** award XP only to surviving PCs in the active company. Apply +10% (floor) when **all** prime requisites are ≥16. Cap awards so one cannot skip two levels without training (cap at one below the threshold two levels ahead, where applicable). Training costs `100 × current level` gp **per PC** at the training hall. Roll class HD + CON (min 1) through level 9 for warriors/priests or 10 for thieves/mages, then gain fixed +3/+2/+2/+1 HP respectively (warrior/priest/thief/mage). Set readiness, do not level up automatically at victory. Level drain can remove levels, HP and invalid preparations; draining a level-one PC kills them.

### Spells

Distinguish **known** spells, copies **chosen for next rest** (`prep`), and **castable now** (`mem`). A mage starts with Magic Missile, Sleep, Armor, Burning Hands and Shield. Priest knowledge depends on list/slots, not a book. Auto-fill empty slots with useful defaults; allow `+`/`−` on the sheet per spell level, not above capacity. Rest copies `prep` into `mem`. Casting consumes a ready copy, even on priest failure. Changing preparation must not grant an immediate cast. Rings of Wizardry can double slots; paladins use their own table and subset, not the whole cleric list. A mage may consume a wizard scroll for one INT-based chance to learn; **disable Learn for an already-known spell**, without destroying the scroll.

Implement the following lists (levels are **spell** levels, not character levels):

| Level | Wizard | Priest |
|---|---|---|
| 1 | Magic Missile, Sleep, Burning Hands, Armor, Shield, Color Spray, Spook | Cure Light Wounds, Bless, Protection From Evil, Command, Cause Light Wounds, Magical Stone |
| 2 | Stinking Cloud, Mirror Image, Strength, Knock, Web, Acid Arrow, Invisibility, Blindness, Scare | Hold Person, Aid, Slow Poison, Silence 15′ Radius, Resist Fire/Cold |
| 3 | Fireball, Lightning Bolt, Haste, Hold Person, Slow, Dispel Magic, Vampiric Touch | Prayer, Dispel Magic, Remove Paralysis, Magical Vestment, Cause Blindness, Cure Blindness |
| 4 | Ice Storm, Stoneskin, Fear | Cure Serious Wounds, Neutralize Poison, Cause Serious Wounds, Free Action, Protection From Evil 10′ Radius |
| 5 | Cone of Cold, Hold Monster, Cloudkill | Cure Critical Wounds, Flame Strike, Cause Critical Wounds, Slay Living, Dispel Evil, Raise Dead |
| 6 | Chain Lightning, Disintegrate, Flesh to Stone, Death Spell | Heal, Blade Barrier, Harm |
| 7 | Delayed Blast Fireball, Finger of Death, Power Word Stun | Holy Word, Destruction, Resurrection |
| 8 | Incendiary Cloud, Power Word Blind | — |
| 9 | Meteor Swarm, Power Word Kill | — |

Implement targeting (enemy, ally/touch, self, party, area, cone, line, exploration only), range, previews, dice/HD or HP limits, saves, duration and side effects; do not make these names aliases for generic damage. For example:

- Magic Missile automatically hits with `min(5,ceil(casterLevel/2))` missiles of 1d4+1; Shield negates it. Sleep spends a 2d4 HD pool weakest first, can affect friends, not undead. Damage wakes sleepers. Fireball reaches 12 squares, radius 2.3, up to 10d6, save for half, **including allies**. Lightning Bolt follows a line until obstructed. Stinking Cloud persists on squares, calls for repeated saves and makes victims stagger out. Haste doubles movement/attacks; Slow can undo it. Mirror images intercept attacks, Stoneskin negates a limited number of blows.
- Draw a distinction between stun/hold, web, nausea, blindness, slow, fear, silence, invisibility, poison and outright death; respect free action, immunities, magic resistance, dispelling and counters. Power words use HP thresholds; elemental protections reduce matching damage. Healing includes 1d8 light, 2d8+1 serious, 3d8+3 critical, and Heal restores all but 1d4 missing HP and treats afflictions.
- Knock is a locked-door option, not a combat attack. Cures, poison removal, Armor (AC 6 field expiring after 8+level damage taken), Strength (1 hour/level), Raise Dead and Resurrection have sheet/out-of-battle uses. Raise Dead requires CON survival, returns at 1 HP with −1 CON; failure leaves the spirit beyond ordinary recall. Resurrection restores even a lost companion at full HP.

### Equipment, loot and town services

- Equipment slots: melee, missile, armor, shield, two rings, cloak, boots, gloves, belt, neck, charm. Item type codes: `w/r/a/s/g` for primary equipment; `m` worn, `p` potion, `d` device, `x` scroll, `k` ability book, `v` valuables, `q` quest item. Equipping swaps previous gear into the pack. A two-handed weapon removes a shield to the pack; reject equipping a shield while it is wielded. Unarmed fallback is a 1d2 fist. Enforce class restrictions, use base weapon IDs for specialization. Include silver and enchanted weapons for enemies immune to ordinary steel.
- Magic is functional: bonuses to hit/damage/saves/AC; tagged favored enemies, special slaying and disruption weapons; bracers, protective rings/cloaks, giant-strength gear, regeneration, speed, free action, invisibility, poison/drain wards, wizardry rings; healing/antivenom and short combat buffs; single-use books increase an ability by one up to 18. A spell scroll can be read in battle by the appropriate class; protection scrolls ward the party against a monster tag. Devices cast listed powers at their own level; choose power for multi-spell devices (Wonder is random). Decrement charges in the item ID, remove the exhausted device; certain healing devices work at camp. Descriptions, prices, sheet effects and combat behavior must agree.
- Treasure generator: tier `clamp(ceil(characterLevel/4),1,5)`; roll category then weighted entry at or below treasure tier. Category weights: potions 20, scrolls 15, rings 5, devices 5, miscellaneous 15, armor/shields 15, swords 11, other weapons 14. Favor newer tiers at depth. Generate ordinary chests, guarded/hidden caches and boss hoards in increasing value (coin scale about `25 × level^1.45` times random 0.6–1.4, multipliers 1/2/6 respectively, rounded to 5 gp). Caches have magic; hoards have multiple magic rolls, can reach one tier higher, include potions and valuables. Return deterministic contents when given the same seed. Pre-generate stash contents; declining/reloading must not reroll the stash.
- **Ground is part of the world.** Dropping removes that instance from its owner's pack and appends it under current map and square. Display a loot sprite/bag and map marker. On return offer Take everything (first conscious carrier) or leave it; on the sheet take individual items. Delete empty piles. Gear, including partially used devices, persists across map transitions and ordinary saves. Quest items may be given to another member but not dropped or sold.
- **Shops** (armory/apothecary or village general store): choose buyer, show class usability, prices and shared funds. Deduct cost, place in that member's pack, auto-equip usable gear if slot vacant. Sell *pack* gear for floor(half price), gems/jewelry for full worth. No purchase without funds. Larger generated towns use level-band shops: mundane and silver stock plus eligible items from lower treasure tiers (band `t` sells through tier `t−1`, recent two tiers for arms); exclude rare weight <4, books and Rod of Resurrection. Apothecaries stock potions, protection/spell scrolls and charged devices as appropriate; spell-scroll top levels 1/3/5/7/9 across bands (latest four levels, exclude exploration-only spells except Knock). E2/E3 use band-2 stock. Rare top-end rewards remain finds.
- **Inn:** use Actions and recovery below. Permit roster changes, recruitment and importing heroes, require a conscious member before dismissing that dialog, allow saving. **Temple:** 20 gp Cure Light, 60 Cure Serious, 80 Neutralize Poison, 400 Raise Dead; only show applicable services and disable unaffordable ones. **Tavern:** 2 gp for a round and a local rumor recorded in Notes. **Hall** handles commissions; **training** handles eligible paid level-ups, including mage's choice of one unknown spell of an accessible level.

### Actions and recovery

**Separate source, context, target and cost.** Label known spells, chosen copies (`prep`), ready copies (`mem`) and where each works. Preparation is not permission to cast. Sheet, door, battle, Auto, preview and resolver share legality. Recheck before spending. A confirmed spell spends one ready copy even on failed prayer; an eligible item follows the same targeting/context but spends its own scroll or charge instead. Refusal or cancellation spends nothing. Apply to every implemented ID; preserve unsupported ones without fake casts.

| Source | Availability |
|---|---|
| Battle and sheet | `curelight cureserious curecritical heal armor strength slowpoison neutralize cureblind` on valid living friends; enforce range/touch in battle. |
| Sheet only | `raisedead resurrection` require a dead companion. Only Resurrection recalls a lost spirit. |
| Locked door only | `knock` at an applicable lock, never as a generic sheet cast. |
| Other 62 spells | Battle only. `aid` gives temporary HP; it, `bless`, `causelight` and `fireball` are not recovery. |
| Abilities | **Lay on Hands**: battle only, level 1 paladin onward, self or adjacent wounded living ally, 2 HP per paladin level capped at max. One action; set `layUsed` on the persistent hero until a completed rest. Sheet shows Battle only and Ready/Spent, no activation. Never in Cast, `prep`, `mem` or auto-healing. Restricted priest spells start separately at level 9. Turn Undead, Hide and Bandage are separate commands too. |

**Living is not able.** At −9 through 0 HP a living hero is down: can receive healing, cannot act or heal others. At −10 dead. Only unstable casualties bleed once per round. Adjacent able ally's Bandage spends an action to stabilize at 0. Resolve the outcome before another bleed tick. On every win, including last enemy flight, **automatically bandage every surviving downed companion before rewards, redraw or autosave**. Stable, unconscious, 0 HP; no time, resources, venom removal or resurrection. Name them once in the report and log. Positive HP wakes them. Preserve through load and new battles: omit from deployment or start stable; only new injury restarts bleeding. No rescue on flight or defeat. Retire aim, Auto and battle controls; restore originating view, drawer preference, HUD, map and commands after the result. Name anyone left behind.

**One recovery loop** for inns, legal dungeon and wilderness camps. R opens choices, never sleeps immediately; safe town streets direct to the inn. Show time, price, danger and what will be spent. Focus Cancel. Prevent double submission. **Rest once** makes one ordinary attempt without automatic casting. Disable **Rest until healed** without living wounded. For repeat:

1. **Before spending**, check location, able party, limits and funds. Conscious eligible healers cast useful **ready** `curelight`, `cureserious`, `curecritical` or `heal` via the normal sheet resolver including prayer failure. Target the living marcher missing most HP, ties in marching order; reassess after each cast. Stop casting when full or out of useful copies, skipping refused casts without looping. Never spend items, Hands, temporary HP, revivals or unready preparations.
2. Attempt the rest **even if that last cure filled the last wound**. Check danger every time: 35% with dungeon wanderers, normal eight-hour regional risk outside refuge. On interruption retain prior healing and expenditure, grant no sleep benefits, start one encounter and stop. Never auto-resume.
3. On completion advance time and resolve due venom and expiries **before** refresh. Inn: 1 gp per marcher, next day 07:00, +3 HP per living marcher. Field: 480 minutes, +1 HP per living marcher (+10 extra with regeneration). Cap at max, reset march and daily powers, clear temporary buffs, fill legal empty slots preserving choices and **copy** `prep` to `mem` per living hero. Newly ready cures can be spent next cycle.
4. Stop when full, short of funds, unable to continue, no progress possible, or after 14 field rests / 60 nights. Natural recovery works without a healer. Show completed rests, time, cost, casts, HP gained and stop reason; save completed progress, never a battle.

## 5. First-person exploration and encounters

### Grid, arrival and time

Local map legend: `#` wall; `H/B` timber/brick building; `1`–`9` service doors resolved by `locs`; `G` gate; `.` floor/street, `,` grass; `T` tree, `F` fountain (both solid billboards); `D` ordinary door (opaque to sight, step through it); `L` locked door; `S` secret door (appears as wall until discovered); `<`/`>` stairs; `a`–`z` walkable event sites except a live band occupies its tile. Outside the grid is solid. Do not use the wilderness symbol meanings on a local map.

- Keep integer `(x,y,dir)` authoritative; camera rests at `(x+.5,y+.5)`, angle `(dir−1) × π/2`, directions 0/1/2/3 = N/E/S/W. Smoothly interpolate a 90° turn (~140 ms) or one-tile step (~170 ms). Buffer at most one further direction while animating; cancel held-input repeat on release. Use `requestAnimationFrame` plus a finish-once timeout fallback. Do not queue steps through a choice, transition or encounter.
- One completed step costs **1 game minute**; turning costs none. Tick timed effects; reveal 3×3 around the party and along the facing direction up to seven cells plus sides, stopping at opaque cells. Store revealed squares per map. Mention notable squares ahead and equipment underfoot in the HUD.
- On arrival, check passive elven discovery, stairs/return points, floor trap, ground pile, monster watch, letter event, door listening and then map-specific wandering roll. Respect outcomes that interrupt the sequence. Stairs change maps immediately; a gate offers a choice; only forward bump opens a service. Entering a map must not recursively trigger its arrival stair. Apply modifications to a copy of the definition, never destroy the base grid.
- **Locks:** offer matching key from party inventory, best thief's Open Locks %, strongest conscious member's STR force roll on d20, a memorized Knock, or leave. Thief pick attempt costs 10 minutes and is once per lock/thief/level; forcing costs 10 minutes and failure can draw wanderers (25% where applicable). Knock spends one ready copy. A successful lock or secret changes to ordinary `D` permanently for this save.
- **Search (10 minutes):** check four neighboring cells. Ordinary search finds secrets on 1-in-6 per able PC, elf/half-elf 2-in-6; those races also get 1-in-6 passing discovery. Use thief Find/Remove Traps for detection and a separate disarm check; anyone may spot floor traps, dwarves are better. `found` means mark trap on map and safely step around; `off` means disabled or already sprung. On stepping into an unknown trap a thief may detect/disarm just in time. Pit/spear hit the front, darts/blade hit one; falling stones/fire rune/gas hit all with a save for half (breath or poison). Scale single-target damage about `max(1,round(level/2))d6`, group about `max(1,round(level/3))d6`. Chest traps are separate and resolve upon opening.
- **Chests/text:** text can grant an item/deed once. Offer open/leave, resolve any guardian first, then trap, distribute items to a conscious carrier, add gold and split 1 XP per gp among nondead active PCs. Set the completion flag and remove the chest sprite/marker only on collection. No repeat rewards on revisiting. Authored wandering tables supply per-step chances and dice groups independent of set encounters.
- **Camp:** use §4 Actions and recovery for single and repeated field rests, including wilderness (§6).

### The watch: visible groups, not just random battles

Keep **one encounter anchor per stationary band** for events and map markers. Render every member individually in the surrounding space (§9). Resolve and cache the full roster, individual appearance and formation in game logic before the first visible frame of that visit. Use that roster through combat deployment without rerolling counts. Block entry into the anchor or a member’s occupied space and challenge the band on contact. Measure sight and notice from the nearest eligible member with clear sight. Nonhidden groups can be glimpsed at 9.5 tiles (remember as seen and mark on explored map); they notice the party within 6.5 tiles unless overridden. Test actual line of sight: opaque walls and doors block; endpoints do not, so standing *in* a doorway works; no peeking through the corner where two walls meet. Hidden bands lie in ambush, invisible until sprung at about 1.5 tiles or disturbed at treasure. Nearest eligible group reacts first.

Roll surprise on d6 per side. Normally 1–2 surprises; light-armored elf/halfling and having heard this band improve the party's chance of surprising it; a ranger reduces the party's own risk. An ambush is harder to notice and cannot itself be surprised. One side surprised loses the first round; both or neither means no advantage. If the company spots an unaware group, offer **attack with a free round, back away (if just moved), hold still**, and, if possible, **creep up**: Move Silently preserves the surprise round; additional Hide in Shadows starts the thief hidden for backstab. Waiting is not immunity: each further step risks notice. After fleeing, suppress immediate re-engagement until contact is broken. On victory clear the band, apply event deed/loot, rebuild sprites/marks and autosave.

A thief automatically listens at an adjacent door once per door per visit (Hear Noise); if there is an unseen band on the other side, report a clue appropriate to the creature and remember it was heard. Reaching for a chest with a named live guard, or a nearby live band in sight of it, starts a fight before any loot. Seen/heard/cleared knowledge is persistent; the momentary unaware/calm state is not.

## 6. Wilderness travel

Render a scrolling top-down painted region, north up, with the leader as party token. **One tile = one mile**. The eight directions are absolute. `^` mountains and `~` river are impassable; use bridges. Capital site markers (distinct from reserved terrain symbols) dispatch site visits; prompt on arrival or Visit while standing there.

| Ground | Symbol | Time multiplier | Base encounter chance/hour | Tactical theme |
|---|---|---:|---:|---|
| Grassland | `.` | 1 | .05 | plains |
| Road / bridge | `=` / `+` | .5 | .035 | road |
| Forest | `T` | 2 | .08 | forest |
| Hills | `n` | 2 | .07 | hills |
| Fen | `%` | 3 | .09 | swamp |

Use the slowest **conscious** PC's MV. Charge `round(600/(2 × MV) × destinationCost × diagonalFactor × fatigueFactor)` minutes per successful step; diagonals 1.4, weary factor 1.5 once `march >= 600` minutes. An MV 12 company covers 24 grassland miles in ten hours; a party with an MV 10 dwarf needs 30 minutes for one grass mile, 15 on a road. Increment both time and march, warn on reaching ten hours, tick timed effects. An ordinary site tile costs one grassland mile and invokes its site instead of rolling an encounter.

- Start knowing roads and the ground near home. Track currently visible vs previously explored vs unknown; base radius ~4.2 by day or 2.2 by night, +2 on hills, −1.2 in woods/fen. Night before 05:30 or from 20:00. Show discovered site names, compass, day/dusk/night tint and hover terrain/cost. Only visible/revealed information belongs on either map.
- Step encounter probability `1 − (1 − baseHourly × regionRate × nightFactor)^(minutes/60)`, night factor 1.5. Use terrain-weighted, day/night-filtered tables, regional overrides and numbers appearing as fixed/dice. Merchants offer country goods; travelers/pilgrims pass on local rumors.
- Hostile encounter: describe distance and group with portraits. Each side surprise on 1–3/d10, enemies up to 5 with a ranger off-road. Party surprised alone → enemy first round. Spot them first → ambush or slip away. Otherwise fight, evade, or parley if allowed. Evasion chance `clamp(50 + 6×(partyMV−slowestEnemyMV) + 10 if forest/hills + 10 if ranger, 5,95)` percent; guaranteed if unseen; successful evasion costs 30 minutes. Parley uses best CHA and `2d10 + reaction`; bandits may negotiate a gp toll (9+), other intelligent patrols may allow passage (13+), refusal/failure leads to battle. Use terrain arena and night shading.
- Sites support choices to enter town/dungeon (possibly gated by deed), one-time fights with approach/scout/withdraw, cache and post-victory description, blessings with first-visit XP, sanctuaries for safe camps, hermit healing all living PCs/removing poison once per seven days, hamlet beds/trade/gossip/save and descriptive landmarks. Some clues/commissions reveal a destination on its own map. Place flags in a region-specific namespace. Outside a refuge, wilderness camp checks for hostile interruption over the eight hours; otherwise apply the common rest rules.

## 7. Tactical combat

**Battle setup.** Suspend exploration/input, hide its canvas, show an encounter portrait per creature kind (count, kind, New badge), then run an asynchronously resolved battle. Build a **14×10** square grid in isometric projection, 10 ft per square. Front rank starts at x=3, second rank x=1 near the left center. Enemies on the right with melee nearer, ranged/casters farther; roll HP for individuals and distinguish repeated monsters by number. Generate obstacles in the intervening space; indoor themes include street, dungeon, cave, barrow, crypt, keep, pit, sanctum. Outdoor battlefields use road, grass, trees, rocks, brush or reeds, not the overworld's mile scale.

**Round loop:** increment round; roll individual initiative anew: d10 + wielded melee weapon speed (PC) or size modifier (monster), haste adjustment, tie break; low acts first, slow monsters last. Honor surprise for round one. A conscious actor gets movement then attacks or a special action. Await each player choice/AI animation before continuing. Recheck victory/defeat after actions, tick effects/regeneration at round end, bleed unstable victims once each round. Battle-local effects/rounds are distinct from the minute-based world clock.

- Compute reachable tiles and predecessors with a weighted flood over eight neighbors. Normal budget `2 × ceil(MV/2)` half-square units; cardinal cost 2, diagonal 3, no cutting corners through obstacles or sharing occupied cells. Highlight reachable tiles, permit partial moves before acting. Leaving an able enemy's reach provokes a free melee attack (+2), at most once per threat per mover's turn; hidden movement avoids it. Stop walking if downed or immobilized. Attacking consumes remaining movement; allow remaining attacks only.
- Adjacent (including diagonal) = melee. Beyond adjacency require a readied missile weapon, clear line past obstacles, range and **no adjacent foe**. Data missile range bands are in 30-ft units (×3 squares); penalties 0/−2/−5. Roll attacks and damage per §4, using proficiency/specialization, racial and enemy tags, weapon magic, size, wards, statuses. E.g. skeletons halve non-blunt damage; silver-only monsters accept enchanted or silver hits, magic-only require enchantment. Log rolls and display miss/no-effect/damage separately.
- Offer legal contextual actions: **Cast**, Turn Undead, Lay on Hands (self/adjacent ally), thief Hide, Use Item, Bandage, Flee at an edge, End Turn, Auto-Battle. Show why an action is unavailable. Thief may hide if no foe adjacent; invisible/hidden units are not AI targets, revealed on striking/casting; backstab if hidden or an able ally stands directly opposite the target. Turn once per eligible PC per battle: d20 vs undead-rank/cleric-level table, up to 2d6 creatures weakest first, either no effect, flee, or automatically turn/destroy at high levels.
- Spell selection shows ready counts and descriptions. Valid squares/units and hover preview must match resolution (range/line of sight, radius, line stopped by obstacles, directed cones). Confirming consumes a spell or item/charge; canceling does not. A caster **hit earlier in this round** cannot cast from memory, nor can a silenced caster. Potions can be administered to self/adjacent ally. Held/asleep creatures can't act; implement ongoing clouds, damage over rounds, temporary HP, dispels and expiration. Do not let an extra click act for the next unit.
- Monster turns use finite spell lists, score area targets by foes versus friendly fire, use viable buffs, gazes or breath with appropriate cooldown/uses, shoot with clear line, else find a reachable melee position and strike (including multiattacks). Implement special traits: poison (delayed world time, roughly 16–30 minutes to onset), paralysis, level drain, rust, petrification, regeneration, resistance, special weapon requirements. Racial resistances and protective items must change outcomes. Auto-Battle handles player turns with tactical movement and weapon attacks; it is not an instant win or an optimal spellcasting solver.
- On loss of leader or reduction to half the enemy force, check remaining monsters' morale (2d10 > morale breaks; 20 fearless). Broken/turned foes path to an edge and leave. PCs flee **individually** from an edge. At 0 through −9 HP a PC is down and loses 1 HP/round until stabilized by adjacent bandage or healed. At −10 dead. If no standing PC remains, result is defeat unless someone escaped. End a stalled battle after ~150 rounds. Remove battle-only state/temporary HP and stop the animation loop on exit.
- **Victory settlement:** first automatically bandage surviving casualties per §4, then XP for actually slain/destroyed monsters + recovered gold (rolled per enemy plus encounter gold), floor-divided among nondead party members, then individual XP modifiers/cap. Add gold once, fixed event items to first conscious carrier. Report stable survivors, rewards and who can train. On flight restore prior exploration position, mark downed companions left behind dead, no victory rewards or clearing flags. On loss show module-specific fallen-party dialog with Load/Title. On return redraw correct exploration view, commands, party and map.

## 8. Adventure content and campaign progression

### Hand-written saga

| Code (registry ID) | Adventure, starting hub / giver | Start → recommended; funds | Difficulty / size / length | Areas / set fights / chests / wild sites / commissions¹ |
|---|---|---|---|---|
| E0 `thornwick` | **The Cellars of Thornwick**; Thornwick / Elder Maddoc | 1 → 1–2; 40 gp | Easy / Short / about an hour | 3 / 6 / 5 / 7 / 2 |
| E1 `hollow` | **The Hollow Vaults**; Emberfall / Reeve Halda | 1 → 1–3; 60 gp | Standard / Large / several hours | 5 / 16 / 15 / 10 / 4 |
| E2 `coldharrow` | **Barrow of the Iron King**; Coldharrow / Thane Bergen | 3 → 3–5; 150 gp | Hard / Medium / two to three hours | 4 / 12 / 8 / 8 / 3 |
| E3 `ravenmoor` | **The Witch-Queen of Ravenmoor**; Fort Ravel / Commander Ysolde | 5 → 5–7; 500 gp | Deadly / Large / three hours or more | 5 / 18 / 10 / 8 / 4 |

¹ Chooser counts `enc` and `chest` entries on local maps; site battles, wandering encounters and site caches aren't extra set fights/chests in these totals.

- **E0:** Safe village `thornwick` (19×15); inn The Sleepy Hen, Hesk's General Goods, Shrine of the Dawn, Elder's Longhouse, Sergeant Brask's Yard. North brewery → `thorn_cellar` (21×15). South gate → `thorn_wild` (Thornwick Vale, 30×20). Cellar features giant rats, centipedes, kobolds carrying the Brass Cellar Key, a locked room with kettle-crowned Skarrik, beetles in the malt store, a needle-trapped ring chest, a secret cache with Dagger +1. Main `thorn_kobolds`: kill Skarrik; side `thorn_ring`: recover Widow Marrow's Ring. Vale: village, Kobold Lookout, Wolf Den, Ott's Farm, Wayfarer's Stone, Mother Brina's Croft, River Road.
- **E1:** Safe `town` (25×21), Drowsy Lantern, Ironhand Outfitters, Gilded Tankard, Gilded Mortar, temple, town hall, training. Ruined Abbey of the Dawn → Abbey Undercroft `crypt1` → `crypt2` (both 25×21). Main chain `redfang` (chieftain), `reliquary` (return Dawn Reliquary), `malvek` (Malvek the Ashen and his circle). Ogre's iron key, locked descent, trapped coffers, ghoul shrine, cult sanctum, an ambush even in a town alley. South gate → `wild` (The Emberwild, 48×32). Include Emberfall, Millbrook, Bloodmane Watchtower (enter `tower`, 19×15), Brigand Camp, Hermit's Cottage, Dawnstones, Spider Hollow, Hask Farmstead, Drowned Chapel, Greywater Pass. Side `gnolls`: rescue Tamsin Hask by defeating the Bloodmane Packlord. Both the commission and the farm can point out the tower. The pass is a landmark, not the campaign travel menu.
- **E2:** `cold_town` (23×17) → `cold_mine` (Deepcut Mine) → `cold_barrow` (each 25×21); gate to `cold_wild` (Harrow Hills, 36×24). From Dunmore's Forge take silver to the mine and barrow. Main `cold_mine`: kill Gorrak Skullsplitter, then `cold_king`: lay the life-draining Iron King to rest. Find the king's seal and his enchanted blade; side `cold_tally`: return foreman's tally book. Hills: Coldharrow, Vellen hamlet, Bugbear Stockade, Ogre Cave, Old Cairns, Shrine of St. Brannoc, Morra's Hut, South Road.
- **E3:** `rav_fort` (21×12) **out onto** `rav_wild` (Northern Moors, 36×24), not straight from town to a cellar. Visit burned village `rav_moor` (25×21); pass Gnashrot's causeway to `rav_keep` (25×19) and descend to `rav_pit` (Witch-Pit, 25×18). Overland keep entry gated by the troll deed. Main `rav_moor` (Gnashrot), `rav_keep` (Grull, boulder-throwing hill giant), `rav_witch` (Vharra, spellcasting Witch-Queen); side `rav_patrol`: recover twelve patrol badges. Regenerating trolls, hell hounds, gargoyles needing magic, raven witches. Other moor sites: Worg Den, Gallows Hill, North Watch-post, Cairn of the Old Kings, Old Tam's Croft.

**Commissions and continuity.** Visiting the named hall first pays completed active work (final commission last), consumes any required item **carried by the active company**, then offers the next main commission in sequence and independent side work. Mark newly offered work active and write the goal immediately. A deed performed before the commission is offered must still be recognized. The journal's “ready to report” is derived, not payment on the battlefield. Award `q.gold` once to the pool and `max(5, 5 × round(q.xp × 0.25 / 5))` XP **to each** surviving party member before prime/level caps. This is not the full listed XP and is not split again. E.g. E0 Skarrik pays 150 gp and 200 XP each; the ring pays 50 gp and 50 each. E1 Redfang pays 250 gp and 190 each (listed 750). Settling the final main commission sets `won`, adds the module ID once to `done`, journals completion, autosaves, shows its epilogue and offers Set out / Stay if there is an uncompleted next module. Optional sides do not block this.

In-town Campaign menu: mark current, finished, unfinished, show average living party level and challenge warnings, confirm leaving unfinished work. Travel/revisit any module without losing its map, chest or deed progress. A journey advances to day +14 at 08:00 and the destination hub spawn, resets march, heals living roster members, clears poison/effects, refreshes preparations/daily powers and trains anyone below the new start level up to it. Keep the roster, gear, coin and world progress; never lower a veteran or revive the dead by traveling. E0 → E1 → E2 → E3; E3 concludes the named saga.

### Generated adventures: a repeatable content pipeline, not “random dungeon” mode

Use IDs `adv<t>_<i>` and codes `T<t>-<two-digit i>` (both indices one-based). Generate at startup in stable tier/index order so a save always refers to the same doors, bosses, items and quests. Link each `next` to the next module in its band, last to the next band's first, final T5-10 to null. Selection is not gated on playing them in this order.

| Levels | Themes in chooser order (four small; three medium; two large; one huge) |
|---|---|
| 1–4 | vermin, fungus, beasts, bandits; goblinoid, swamp, lycanthrope; undead, goblinoid; undead |
| 5–8 | vermin, beasts, menagerie, wizard; lycanthrope, swamp, frozen; giants, demons; dragon |
| 9–12 | beasts, swamp, elemental, menagerie; underdark, devils, giants; undead, dragon; demons |
| 13–16 | beasts, elemental, menagerie, frozen; wizard, underdark, demons; giants, devils; dragon |
| 17–20 | giants, underdark, dragon, wizard; demons, devils, undead; giants, dragon; undead |

1. Use a fixed 32-bit seeded PRNG (Mulberry32, seed `7919*t + 104729*i + 31*themeKey.length`). Use separate streams for wilderness (`seed + 15485863`) and dungeon secrets/traps (`seed + 32452843`); don't let cosmetic randomness, rendering or player rolls change content. Choose thematic textures, monsters, place and villain names, giver/trainer, rumors and narrative. Keep town/dungeon names distinct. Template small first-band villages on Thornwick, other bases on Coldharrow. Module start level is the band floor; recommended span depends on size. Starting gp ≈ `40 × startLevel^1.5` rounded to 10.
2. Small/medium/large/huge = **1/2/3/5 dungeon floors** (about one/two/three to four/six+ hours), plus a home and overland region each. Each dungeon floor is 25×19, with a 4×3 arrangement of candidate room slots, typically 3–5 tile rooms. Carve connecting corridors with randomized depth-first spanning tree plus occasional loops; prune dead-end empty corridors, add doors at room mouths. Flood test and retry layouts with <7 rooms or disconnected rooms. Sort rooms by walking distance from entry. Place stairs with valid arrival spaces and passages both ways.
3. Place named leaders and their guards in distant rooms, distinct lieutenants on shallower quest floors. Huge has four main deeds on floors 2–5; other sizes have a main deed per floor. Pick an appropriate boss by threat; clone the base monster under a unique ID, maximize its HP, minimum morale 16, leader flag, double XP and custom lore. Don't mutate the parent stat block. Monster weights reflect HD, specials, immunities, multiple attacks and hand-weighted exceptional villains; regular battle budget ~`2.4L` through L8 then `19.2+1.7(L−8)`. Use 1–2 types of appropriate weight with bounded counts. Add wanderers lighter than set fights, deeper/guarded/boss treasure from the weighted tables, and themed room descriptions.
4. Generate one optional item-retrieval commission (two on huge), unique quest items, event-to-commission links, appropriate gold/XP offers, goals, aftermath, hall dialogue and rumors informed by actual foes (e.g. need magic or silver). Include secret doors (1–3 alcoves if possible, first hides treasure, or a secret connecting passages) and 2–3 spaced floor traps, preferably corridors away from stairs/secrets; some chests separately trapped. No required objective may rely on walking through impassable rock.
5. Build a region growing from 28×20 to 40×26 with size: mountain borders, biome patches, winding river, roads/bridges, home at the north, road out to the south, holy refuge, healer, 2–4 themed lairs, hamlet from medium up. Ensure **every site reachable** from home (check with 8-way traversal, repair by connecting roads/bridges). Seed encounter tables by terrain and adventure level, omit stationary lurkers from roaming groups; include friendly travelers and directional site rumors. Emit the same data shapes as the hand-written modules; do not branch to a weaker second game engine. Each finished band must pass the same check as an imported file, and exporting it must give a file another build can play.

## 9. Rendering, maps, journals and layout

### Main viewport and enemy scale

**Art direction.** Aim for believable anatomy, weight and posture at close range. Show the difference between skin, fur, scales, worn leather, metal and stone through texture, highlights and shadow. Light creatures from the same direction and with the same color, falloff and atmospheric haze as their surroundings. Ground feet, paws and coils with contact shadows. Give hovering creatures a defined altitude and a shadow below. Avoid flat icons, exaggerated miniature proportions and visibly enlarged low-resolution sprites.

**One creature across views.** Give each enemy a shared visual definition with physical height, width, depth, stance, markings, equipment and material colors. Preserve individual details such as a broken horn or Skarrik’s kettle crown from first sight through the encounter card and tactical deployment. Generate view-appropriate angles from that definition. Combat may simplify fine detail at distance, but must preserve the silhouette, proportions, gear and relative size. Use the tactical board’s 10 ft squares as the scale reference. Keep large bodies clear of obstacles and other figures without changing attack ranges or movement rules.

**Full encounter in the viewport.** Stage every enemy as a separate figure before switching to combat, including guards, repeated creatures and mixed groups. For ambushes, wandering encounters and wilderness battles, show the revealed group in a first-person view of the encounter location before the tactical transition. Keep this view visible while the encounter is presented. Preserve surprise and concealment. Naturally occluded or off-camera members remain in place until visible. Never substitute a leader, count badge or portrait for the group, or draw enemies through walls to show the full count.

**Physical space.** Define feet per local tile, camera eye height, floor elevation, ceiling clearance and doorway dimensions in world units. Supply map defaults with room and passage overrides for authored and generated locations. Use open sky outdoors. Project floors, ceilings, lintels and creatures from the same camera and perspective. Show the actual change in overhead clearance as a low corridor opens into a vaulted hall. Resolve visibility by depth and vertical span so a lintel can hide a giant’s head while its legs remain visible. Resizing the viewport must preserve proportions and world scale.

**Placement and clearance.** Arrange each group in a stable formation on usable floor space around its encounter location. Check each posed body, including headgear, wings, weapons and tails, against walls, ceilings, furniture, other bodies and the party. Allow natural poses such as folded wings where anatomically plausible. Validate fixed groups and generated rooms against their largest possible roster. Enlarge the chamber or move the formation to a connected space that fits before finalizing the map. Select roaming formations that fit the encounter site. Preserve required encounters and progression. Never shrink, stretch, clip or discard enemies to make them fit.

### Approaches and landmarks

**Give the player a yardstick.** A local square is 10 ft, eyes 5½ ft above the floor, doors 7–8 ft, tables 3 ft, barrels 3½ ft, chair seats 1½ ft. Put one beside the subject at nearly the same depth. Use actual creature heights including `fig.tall`. At forward depth `d` in feet, `screenY = horizon + focal × (eyeZ − worldZ) / d`, `heightPx = focal × heightFt / d`. Same focal length in pixels on both axes. Match the **visible stage**, not the window. If aspect is capped, contain and frame the spare space; never crop with CSS cover or stretch. Leave room for headgear, feet and encounter UI. Compact the log before cutting off heads.

Compose three **playable** views. Approach: a dark arch or low beam frames a reachable landmark. Threshold: a near jamb sweeps past, pillars separate, far wall barely moves. An 8–9 ft passage can open into a 24–32 ft hall; respect authored clearances. Keep slab size and eye height constant. Depth-test vertical spans: a lintel hides only what it covers. Reveal: silhouette, far wall and human-scale prop together, one short action, no forced wait, rotation, time, sight or combat change. Show a full figure before a close-up; never back through walls. Resolve each group's complete roster and formation once in logic before display; carry counts, markings, gear and scale through deployment. No prop, light, effect or label leaks hidden information.

At 08:00 use pale sky, low side light and long blue shadows, not perpetual dusk. By night windows and torch pools guide the eye. Warm local light, cool distance, occluded shafts, contact shadows, fading saturation and contrast. Metal catches a moving glint; cloth stays matte. Carry matching motifs and light onto the board:

- **Thornwick:** hanging tankard, fountain and cold brewery chimney visible over roofs. Hatch light in grain dust; full casks flank a quilted crate throne. Skarrik nods, his dented kettle flashes, equipped guards salute with pan lids.
- **Abbey:** low niches to paired ribs and a broken sun window. Embers rise past the abyss lip and out of sight. Underlight Malvek; fire lights the opposite pillar faces.
- **Deepcut:** pit props and a head-height chain to a shaft dotted with tiny lamps far below; no false exit. A frozen human-scale procession leads to the Iron King; cold silver replaces copper light. Drain flows from victim to king.
- **Raven Keep:** correct bearing across the moor where visible, split raven standard at gate. Grull unfolds beside the lord's chair and table, dust falling from a beam. Keep every ogre. His ranged masonry breaks into angular chips; switch to club in melee.

Regional miles: continuous roads, overlapping foothills, tree masses, tributaries, clock-driven cloud shadows, small pennant party marker. Match a discovered site's silhouette on entry. For generated floors choose a themed landmark, light, familiar prop and threshold; check two actual approach squares for sight and clearance. Fix dressing or generated geometry, never shrink figures or obstruct a route. Seed decoration separately from content and game rolls.

### Attack motion

Build first the Thornwick sightline, Skarrik's throne, Raven Keep threshold, then sword, club, bow, boulder, Fireball and Lightning at **normal board zoom**. Extend to all attack types. The optional offline `ef4-visual-study.html` shows the threshold and those six attacks; compare at normal speed, ¼ speed and scrubbed contact. Its isolated pair, close camera, simplified drawings and slowed walk are not the game's art, encounter count or movement speed.

**Anticipation → delivery → contact → recovery.** Plant or coil, turn hips then shoulders, animate the actual limb, eye or weapon tip, let gear settle. No rigid sprite shove. Show the cause before the number.

| Family | Normal-speed choreography |
|---|---|
| Sword / axe | 380–520 ms. Draw shoulder back, accelerate diagonally; axe winds farther, finishes lower. Tapered edge trail, tangential sparks on metal, splinters on wood. |
| Dagger / backstab / spear | 230–420 ms. Elbow drive or two-handed straight thrust, point glint, withdraw on same path. Reveal thief only when legal. |
| Mace / hammer / club | 480–800 ms. Slow weighted lift, shoulder-led downswing, 35–60 ms heavy hit hold, buckling knees and low dust fan. Miss carries through. No invented knockback. |
| Bow / crossbow / sling / thrown | 300–600 ms. Bend and snap string, kick rigid stock, wind sling to tangent, tumble axe. Shaft follows tangent; bolt flatter than stone. Impact after travel. |
| Boulder / charge | 650–950 ms. Heavy lift, twist, release, trailing shoulder, traveling ground shadow, chips and dust ring. Charge lowers head and follows the legal path, stopping short of overlap. |
| Natural attacks | 240–460 ms per strike. Alternate raking limbs then snap jaws for claw/claw/bite. Arch and jab stinger, unfurl tentacle from root. One contact per resolved attack; venom or hold only when delivered. |
| Breath / gaze | 650–1,000 ms. Expanding ribs, lit throat, traveling front through real footprint. Frost spreads, fire rises, acid spatters low. Gaze fixes head and draws a thin sight line; petrify only on failure. |

**Resolve once.** Before mutation snapshot positions and poses for each action, including each Auto event. Return or attach a presentation record with actor/recipient IDs, weapon or monster attack index, spell, origin, ordered cells, outcomes, deltas and end poses. Manual, enemy and Auto consume the same records. Never infer from the final board, reroll or use gameplay randomness for drawing. Synchronize displayed HP, conditions, numbers and log to the matching beat. Miss: no injury flinch. Ward stops the blow, image breaks in place, immunity shows contact and reason without damage. Show actual reduced response on a save; emphasize a natural 20 without an extra hit. Downed breathe, dead stay still; bandaging stops bleed cues, victory reports once.

Frame deployment first; optional brief boss/decisive framing includes source, target and footprint. Never chase ordinary hits or move camera under aim. Restore manual transform before input. Keep rings, health and targets legible above effects. Overlap harmless fades; shorten repeated strikes and Auto without losing cause/result. Normal, fast and instant speeds must yield identical rolls, state and log. Reduced motion uses poses and outlines, no camera moves, shakes or bright flashes. Cache static art, pool effects, cut particles before figures or boundaries. Aim for ~24 ms moving frames, sharp redraw at rest; no idle raycast. Stop effects on transition, load and battle exit.

### Spell motion

Map each implemented ID, including enemy and item casts, to a distinct motion, not a recolored burst. Use actual counts, cells, results and durations; these cues confer no extra effects.

| Family | Distinguishing motion |
|---|---|
| Missiles | `magicmissile` exact staggered curved darts; `magicstone` three physical pebbles; `acidarrow` caustic spot pulses only on later damage. |
| Fire | `burninghands` finger fan; `fireball` moving light then rolling eruption at target; `delayed` compressed white core, no added turn; `flamestrike` vertical descent; `meteor` four shadows and overlapping impacts. |
| Storm | `lightning` thin leader, white return stroke and afterimage cut off at obstruction; `chain` diminishing jumps between actual targets; `conecold` widening frost front; `icestorm` falling shards. |
| Space | `web` anchored strands; `stinking` low curls; `cloudkill` heavy banks; `incendiary` ignition within; `bladebarrier` wheel; `silence` stills ripples. Mark occupied tiles through expiry. |
| Control | `sleep` falling dust and sag; `colorspray` prismatic wedge; `spook scare fear` shadow pulls away from one, group or cone; `command` abrupt seal; `holdperson holdpersonc holdmonster` lock limbs; `blindness causeblind` dark eye band. |
| Time and deception | `haste` leading outlines, `slow` trailing; `mirror` offset likenesses; `invisibility` refracts then hides. |
| Protection | `armor` overlapping plates; `shield` turns disk to missile; `stoneskin` sheds shell on interception; `resist` splits elemental front; `vestment` traces hem; `protevil protevil10` personal/shared circle; `freeaction` parts threads. |
| Relief | `strength` luminous grip; `bless` rising marks; `prayer` opposing waves; `aid` temporary bar; `removepara` cracks restraints; `dispel dispelc` unravel only removed effects. |
| Life | `curelight cureserious curecritical heal` increasingly intricate threads inward; `causelight causeserious causecritical harm` tear outward; `vampiric` stream back; `slowpoison` arrests stain; `neutralize` clears it; `cureblind` opens eye band. |
| Death | `fleshstone` statue; `disintegrate` dissolving silhouette; `deathspell` eligible lights extinguish; `finger` dark line; `slayliving` touch; `dispelevil` closing seam; `destruction` inward collapse. No death on survival. |
| Words | `pwstun pwblind pwkill holyword` glyph, pressure ripple and applicable stagger, darkness or collapse, no projectile. |
| Outside battle | `knock` turns lock and retracts bolt; `raisedead` faint pulse; `resurrection` full silhouette. Show real sheet result. |

Turn Undead: widening sunburst, only affected creatures recoil or break. Lay on Hands: warm palm print and returning breath. Hide: withdraw into shadow. Failed prayer gutters at caster; canceled preview never releases.

### Rendering and layout

**First person:** implement a software raycaster on Canvas 2D, not a collection of static room pictures. Prepare packed cell/wall/floor and wall-neighbor data. Draw textured walls via DDA grid traversal, perspective-correct floor/ceiling sampling, near-wall contact shading, side lighting and distance fog. Outdoors use a full-circle time-of-day sky with hills, stars and clouds; give grouped town buildings distinct multi-storey facades, doors, shop emblems and rooflines according to service. Interiors need visually distinct stone, brick, crypt, mine, barrow, keep and cave materials. Project depth-sorted scenery and properly scaled, directional creature views with depth and vertical occlusion as specified above. A secret wall must look like the surrounding wall. Use a 64-unit design grid painted at 256² with grain and four mip levels; cache textures and directional creature renders. Reference sharp surface: 1280×800 nominal, widening to the stage (aspect capped at 2.8). Paint on demand, not continuously when standing still. While moving, choose full, half, third or quarter resolution for a ~24 ms frame budget; draw a sharp frame after motion stops.

**Overland:** paint and cache the region on an offscreen canvas: blended ground, grain, connected rivers/roads, bridges, forests, hills, mountains, marshes, small site-specific buildings and ruins. Draw a zoomed camera window (44-unit tiles, 1.5× view zoom), move with a short interpolation, overlay labels, discovered loot, party token, fog, lighting and north compass. Do not show a raw ASCII or debugging grid as the playable map.

**Combat and figures:** diamond tiles with shaded slab edges (half-width 36/half-height 18 reference); transform `(x−y,x+y)` into screen coordinates and invert the same transform for picking at any canvas size. Cache static ground; depth-sort obstacles, creatures and corpses. Procedurally draw figures from descriptors (body shape/size, race, class, color, gear, shield, headwear, claws, wings etc.) with distinct humanoid, rat, spider, wolf, centipede, beast, dragon, blob, serpent, orb, bird and insect shapes. Reuse the same likeness for still portraits, map token, foes and animated battle sprites. Follow Attack motion and Spell motion above. Show floating numbers, colored team bases, HP bars, disabled/fleeing tags, round/actor, hover health/status, and target footprint. Scale canvases for sharpness; animate only while a battle runs.

**Survey map:** minimap and full map reflect only explored space and current persistent modifications. In local view use colored service doors, stairs, gates, locked/ordinary doors, directional party arrow, unopened chest, red foe diamond, found-trap cross, pink ground loot. In wilderness use the painted map with fog, place diamonds and party dot. Hover names the square (including stair destination, monster/gear names); click corner map or press M for a larger map (1840×1100 backing canvas) with place labels, collision-aware local label placement, current position and legend. Do not reveal unopened secret rooms, hidden encounters or trap positions via labels.

**Journal and bestiary:** Commissions tab shows accepted work in reportable/active/done order, main/side badge, objective, giver quote, reward or where to report, warning for required item no longer carried, collapsible earlier adventures. Notes tab groups reverse-chronological records by game day and time, labels other module codes; deduplicate by `(module,text)`. Record arrivals/new unsafe areas, commissions, deeds, reports, completions and tavern rumors. Bestiary starts empty, not a free monster manual. Encounter cards record a first sight even if the company chooses not to fight. Track per ID `{seen:firstGameMinute, fought:encounterCount, slain:individualCount}`. On sight show portrait, kind, size, first day and lore. Unlock HD, AC, THAC0, movement, attacks, morale, XP and special abilities/weaknesses **after a fight**. Include known/total count.

**Visual language / responsive layout:** near-black `#0d0e13`, slate panels `#171922`/`#1f222d`, parchment ink `#e9e2cf`, muted gray-tan, gold `#e3b54a`, ember-red `#c8502c` primary buttons, green success, red wounds, lavender magic. Georgia/Palatino-style serif typography, restrained border/gradient buttons, card borders, colored pips and darkened modal backdrops. Full-window game, internal scrolling for long sheets, stocks, chooser, logs and dialogs. Text and icons should remain legible without external fonts. Use real buttons with disabled states, titles and accessible names for icon-only controls.

- Desktop/tablet: HUD across top, wide stage, commands/log below on the left and minimap on right. Party overlays from left. Use dynamic viewport height, CSS container queries for pad sizing and `:has()` or equivalent for mode-dependent visibility.
- Around ≤900 px collapse chooser/roster/sheet/bestiary columns; around ≤700 hide nonessential facing details before clipping location/gold. Upright phones ≤560 px: full-width wrapping command icons below view, log and minimap side by side beneath. Short landscape ≤520 px high: HUD spans top, view left, ~248 px commands/log column right, hide minimap/hint but keep Map action. Honor safe-area insets; scroll modal bodies so footer controls stay reachable. No compulsory keyboard, mouse hover, scrollbar on the entire game, or forced screen rotation.

## 10. Saving, files and the library

- Serialize `G` as JSON in `localStorage` keys `emberfall.save.auto`, `.1`, `.2`, `.3` (same prefix for every slot). Three manual overwrite slots; autosave is loadable but not a manual save target. Attach `meta:{leader,where,when,saved,ts,mod,lvl}`: leader name, map name, in-world day/time, local display timestamp, sortable real timestamp, adventure code/title, rounded party level. Continue chooses greatest `ts`, not necessarily auto.
- Autosave at meaningful checkpoints: adventure start/travel, stair/gate map changes, cleared set battles, quest items and collected treasure, commission reports/completion, inn rest and successful wilderness camp. **Not** every step; do not serialize a battle in progress. No save/load commands while combat is active. Save failure must not stop play; handle unavailable storage, missing slots and unreadable JSON.
- Load restores exact party order, HP/gear/spells, position/direction/time/fatigue, gold, events/deeds, modified doors, discovery, ground items, journals and bestiary. Clear dialogs, stale movement and battle input; rebuild the correct view/HUD/commands. Missing legacy `module` means `hollow`; derive missing `done` from `won`, initialize absent optional collections safely.
- **Load**, **bring from a slot**, **import a file** and **travel in the current game** are different operations. Load resumes in place. New Game → Bring party creates a destination-hub state from roster/party IDs, equipment with any imported definitions (`defs`), gold, time, `done`, flags, quests, modifications and seen masks, readies survivors and allows reassembly; it does not write back to the source slot during import, and it does **not** copy the separate journal, bestiary and ground collections. Normal campaign travel mutates the existing state, retaining those collections. Beginning/traveling writes the shared *auto* slot as usual.
- Store drawer preference (`emberfall.party`: `1`/`0`) and pad placement (`emberfall.navpad`) separately from games. Loading a hero should not change device controls.
- When a save names a campaign that has since been removed or replaced by other content, say which one, keep the save, and offer to bring its heroes into another adventure. Never drop the company into a wall or a missing map.

### Files

Appendix A.8 describes checking, repair, import, the library, export and the hooks for outside checks, and all of it applies. In the player’s terms:

- **Take a hero home.** Export one hero from the character sheet or the roster, or the whole company from the menu or the inn. The file holds the heroes with everything they wear and carry, including the definitions of unusual gear, but no gold and no quest items.
- **Bring heroes in** at the assembly screen, at an inn, or from the title for a new game. They arrive rested, at their own level.
- **Trade campaigns.** Export the saga, any band or any imported campaign. Import one and it appears as a new tab at once, ready to play with a new company, a saved one or heroes from a file, and stays in the library until removed. Everything a built-in adventure can do, an imported one can do: watch, stealth, wandering bands, wilderness, shops, journal, bestiary, rumors, travel and epilogue.
- **Move a journey** to another device with a save file.

The **Library** screen gathers this in one place: imported campaigns with their size and contents, an Import button that accepts any Emberfall file, a place to drop or paste one, and a list of anything that failed to load with its reason. Every import shows what the file holds and asks before changing anything. Every refusal says what is wrong and where, in words a player can act on, with the exact path for someone who wrote the file by hand.

## 11. Implementation sequence and verification

Deliver in vertical slices so the rules, UI and data are exercised together. There is no required test framework in the runtime. Use injectable/pinned dice in rule checks, deterministic seeds for content validation, and real browser play for the canvases and input. Do not leave debug cheats or test dependencies in the player path.

| Milestone | Exit check before proceeding |
|---|---|
| 1. Static shell, rules, roster, exchange and persistence | Open from disk, create an E0 company and resume it in a playable hub. Sheet and rule functions give the same numbers. Appendix A’s two samples pass your checker, and the hero sample survives import and export unchanged. |
| 2. Authored E0 vertical slice | Implement town services, exploration/rendering, one complete cellar, watch, combat, spells, chests, quests, inn and travel. Defeat Skarrik, return to the hall and see an actual completion/next-adventure prompt. Then import the Toll-House sample and play it to its epilogue on the same code. |
| 3. Regional travel and saga | All four hubs, authored regions, dungeons, side items, leaders, lairs, return routes and epilogues work; revisiting unfinished/completed work is safe. |
| 4. Full rules and generated content | Complete all levels, spells, monsters, magic items, shops, seeded modules and kits. Validate all registries on a fresh boot; start and play at both low and high level. |
| 5. Interaction, rendering and recovery pass | Finish the Library screen, the discovery UIs, responsive HUD/touch input, log, help, performance and failure states. Run the checks below from `file://` and a static server before release. |

### Integrated checks

Exercise the real controls, not just rules calls. Set up deterministic states for these checks. Include bindings, focus, recovery and speed controls in Help and the player README. Record what was actually seen, and label untested cases.

1. **Ownership:** hold M; W/Q/R/1 and world clicks behind Map do nothing. Release and press M to close. Repeat J/B. Menu focuses Resume, wraps Tab both ways, closes once on Esc. Gate Esc stays; Enter on initial Quit/overwrite preserves state. Esc/backdrop leave Evade/Fight and Fight-only pending. Leaving deliberately must not also Visit.
2. **Return:** 1, 2, →, ← = Aldric, Seraphine, Borin, Seraphine in one sheet, order unchanged. Cancel Borin's cure recipient: same scroll, Cast focused, HP/copies unchanged. Type `WASD qezc 123 mbr` and paste multiline text in forms without shortcuts firing.
3. **Battle:** Elowen, one Magic Missile, two rats. C → Enter → Tab → Shift+Tab returns to first. Invalid square then Esc preserves turn and spell. Commit on second: one copy, one target. Repeat by touch. Level-one Seraphine at 7/10: L → Esc unchanged, reject distant target, L → Enter on self gives 9/10, spent action and charge, no slot. No sheet activation. Verify spent across save/load and next fight; rest restores. Test T with/without undead, H beside foe, U cancel/commit, B on adjacent casualty, F away from edge. Hold Space across turns; only one ends. Q stops Auto during enemy animation.
4. **Settlement:** win at −9, 0 and −10 with another standing: stable 0, stable 0, dead. Reload and advance two rounds: no renewed bleed. Minimum cure takes a living 0 to 1. Also test manual bandage over two rounds, flight and loss, each spell context and a real locked door.
5. **Recovery:** cancel, once and repeat at inn, dungeon and wilderness. Two marchers: 0/12 and healthy cleric with exactly one ready and chosen Cure Light, other slots non-heals. Pin cure to 4, no failures/danger: field **5 → 10 → 12** (24 h), inn **7 → 12** (4 gp). End ready with choices unchanged. Start spent: first field rest heals only 1. Interrupt attempt two of the ready field case: **9 HP**, no ready cure, one completed rest and one encounter. No automatic restart. Check no healer, healthy, dead, insufficient gold, caps, venom, Hands unused on interruption and a level-nine paladin with a real cure.
6. **Devices:** desktop, tablet, 390×844 and 568×320. Scroll to and use last actions in Menu, shop, sheet and spell list. Tap right once, wait a second: exactly 90°. Release a hold outside, open a dialog, blur, rotate: no drift. Reload pad preference. Pan, resize and pick the same tile.
7. **Scale:** capture approach, threshold, reveal and opening board at desktop, 1280×577, tablet and portrait phone. Inspect feet, headgear, count, scale, markings and occlusion without text. Twice the depth halves projected height at fixed lens. No CSS cropping.
8. **Motion:** sample anticipation, contact and recovery for sword, club, arrow, boulder, Fireball and Lightning. Distinguish in grayscale without labels at normal zoom. Force miss, hit, natural 20, Stoneskin, image, immunity, half save and death. Compare HP and log at contact. Check blocked bolt, ally in blast and dispelled cloud. Replay same seed at every speed and skipped: identical state, rolls, expenditure, rewards and log; no duplicate settlement or lingering animation.

### Acceptance scenarios

1. **Boot and identity:** New Game on an empty profile works offline with no missing resources or console exceptions. Continue/Load disabled; six built-in chooser tabs and the counts in §1. Cards for E0–E3 show the §8 statistics. Two independent boots yield identical generated map strings, encounter lists, quests and chest contents. Fixed points: T1-01 `adv1_1` is *Othys the Many-Legged* at Crowstead (3 areas); T5-10 `adv5_10` is *The Crypt of Zuloon* at Greycross (7 areas, 6 commissions). New combats still roll fresh dice.
2. **Content integrity (automate):** iterate all adventures, not just the opening map. Assert rectangular grids, unique IDs, valid hub/start/arrival cells, service/event/site keys, reciprocally usable transitions, passable route to each objective and overland site (taking openable doors/deed gates into account). Check all quest items, monsters, spell IDs, kits, stock, drops and device powers resolve. Dungeon floors have traps/secrets; no hidden door makes the only required reward unobtainable. Generator totals include 105 dungeon floors and exactly one huge adventure per band.
3. **Creation/assembly:** reject an empty name, restrict paladin to human LG and ranger to good, disable a seventh member. Custom recruits add funds; starting a high-tier party advances, equips and prepares them. A fresh E0 company of the six pregens starts at `(9,13,N)`, 08:00, 40 gp. Aldric at level 1 with STR 17, CON 16, chain, shield, long sword has **12 HP, AC 4, THAC0 20, +2 melee hit and 3/2 attacks**. Changing gear updates stats/portrait without altering raw abilities.
4. **Exploration/loot:** in Thornwick approach service door `4` at `(14,5)` from the street to open the Elder's Longhouse. Only offered work appears in J. Descend the north brewery stairs, return to the village via `<`, no transition loop. Every choice in a dialog has a visible result: opening a chest names what was found and who took it, and the log keeps a line of it. After every step and turn, the view, the HUD’s compass word and the arrow on the minimap agree. Use the `cellarKey` from kobolds or pick/force/Knock to open `L`. Check a failed pick cannot be retried at the same level. Search near a trap and secret, verify map changes, step over a marked trap, open a guarded chest only after a win, leave and return: no respawn/repayment. Drop a charged item, leave the area, save/load and retrieve the exact item from the same square. A quest item has no Drop/Sell action.
5. **Watch/combat:** on a controlled encounter, a wall/closed door blocks sight; a visible live band blocks the tile and gains a marker; a hidden one is not advertised across the room. Test unaware attack, thief approach, failed sneak, listening and retreat. Force rolls for a normal miss, a natural 20, a helpless target, a skeleton hit with blade vs mace, an immune creature hit with ordinary vs magic gear, an opportunity strike and morale flight. Move/cast/cancel in one turn without duplicate actions; check ally hit by area spell, interrupted concentration, a hidden thief backstab and an end-of-round effect. Exercise win, edge flight, bandage/bleed and total defeat. Resume correct map after battle, no battle loop still painting.
6. **Spell economy/rest:** change a mage's prepared spell without resting: ready counts unchanged. Cast last copy; can't cast again until rest. Copy an unknown scroll on controlled success/failure; Learn disabled and scroll retained for duplicate. Use one wand charge, not one memorized copy. Check hands once per rest, delayed venom and antivenom, affordable temple raising vs failed survival. Wounded party can camp repeatedly with cures; interruption gives no free completed rest; inn deducts party size per night and restores abilities. Training requires both XP and gold, charges once and offers a mage a new spell.
7. **Wilderness:** leave gate, compare 30-minute grass vs 15-minute road for MV 10, diagonal cost and tired travel after 600 minutes. River/mountain blocks with no time cost; bridge passes. Night reduces sight and changes encounter odds/table. Exercise a friendly merchant, evade, ambush, parley/toll, a lair's one-time loot, safe shrine camp and weekly healer. In E3 the wilderness is on the main route, and the keep site refuses premature entry.
8. **Story/campaign:** perform a deed before taking its commission, then visit the hall and report it. Required retrieval item must be in an active member's pack. Reward once using the quarter-rate XP, then next main offer. Completing E0's main quest does not require the widow's ring. Travel to E2 with a lower-level company: living roster trained to ≥3, no one de-leveled, day +14 at 08:00. Revisit E0 and check flags, discovered tiles, ground piles and past journal. Travel is disabled outside safe towns.
9. **Saves/discovery:** test three manual slots plus auto. Change orientation, HP, spell copies, gear, world state, journal, bestiary and gold; save/reload and compare. Continue uses newest timestamp. Import a manual slot into another module, arrive at destination hub, then load source and verify original position. Try empty/malformed storage and legacy `hollow` saves. Bestiary after a sighting but no fight shows lore only; a fight unlocks stats, individual kills increase slain. Neither map hover nor legend should disclose unknown treasure locations.
10. **Device checks:** play on desktop, tablet, portrait phone and short landscape phone. Try keyboard-only movement, pointer picking after resize, both left and right touch pads, releasing a held button, opening a sheet, selling gear, casting, ending a turn, saving and reopening a map. The action bar and modal confirmation must remain reachable in both orientations; inputs must never move the party behind a dialog. Idle exploration should not run a continuous raycast loop.

11. **Viewport and scale:** compare the first-person reveal and opening tactical frame for Skarrik with guards, a mixed wandering group and a wilderness encounter. Verify individual counts, gear, markings and relative heights. Test a giant beyond a low doorway, a winged creature under a vault and a crowded generated room at maximum occupancy. Check the visible ceiling transition, partial occlusion and floor contact from multiple angles. At twice the camera depth a standing figure should project to half the height at fixed field of view. Repeat on desktop and portrait phone. Reject intersecting bodies, hidden enemies revealed early, missing members and changes in size or identity on entering combat.
12. **Heroes as files:** export a level-9 company with a dead member, enchanted gear, a half-used wand and prepared spells. Import it into an empty profile. Every field listed in Appendix A.2 is the same, the dead hero is still dead, the wand has the same charges, and the gear works in battle. Import it again: the game asks instead of making twins. Bring a level-1 hero to an E2 company and see the ordinary training. A hero named `<b>Bold</b>` appears with those very characters.
13. **Campaigns as files:** import the Toll-House sample, find it as a tab, play it to the epilogue, reload the page and find it still there. Its export has the fingerprint in Appendix A.1. Export the saga and a generated band; both pass the checker. Import the exported saga beside the built-in one and play E0 from the copy with no mixing of flags, maps or commissions between the two. Remove a campaign a save depends on and see the warning, then the explanation on loading that save.
14. **Bad files:** try an empty file, half a file, some other JSON, a newer version, a `__proto__` key, an unknown item, a dwarf mage, a ragged grid, stairs into a wall, a main commission nobody can reach, and storage that is full. Each is refused with a reason. Afterward the current game, the library and every slot are exactly as before.

The release is complete when a player can finish the named saga, play modules from all five generated bands, recover the same company and world from a local save, and carry heroes and campaigns to another build and back, using only the shipped static files.

---

## Appendix A. The Emberfall exchange format, version 1

Heroes, campaigns and saved games leave the game as files and come back in as files. A hero or campaign made in any build of Emberfall must open in every other build. That only works if every build writes exactly the same field names, IDs and units, so everything in this document is fixed: do not rename, re-case or restructure it.

Four rules carry the whole design:

1. **The file shape is the registry shape.** Item, monster, map, commission and adventure records inside the game use the shapes below. There is no second internal shape to convert to.
2. **One door in.** Built-in adventures are installed at startup by the same function that installs an imported campaign. If the built-in saga plays, import works.
3. **A file carries what it uses.** Anything outside the core list in §A.3 travels in the file's `defs`. A file never relies on something the receiving game might not have.
4. **All or nothing.** An import is checked completely before anything changes. A refused file leaves the game, the library and every save exactly as they were.

### A.1 The envelope

```json
{ "format": "emberfall-exchange", "formatVersion": 1, "kind": "heroes",
  "exported": "2026-12-23T14:05:00Z", "madeBy": "free text",
  "defs": { "items": {}, "monsters": {} } }
```

| Field | Meaning |
|---|---|
| `format`, `formatVersion`, `kind` | Required. `kind` is `heroes`, `campaign` or `save`. Refuse a higher `formatVersion` and say the file was made by a newer game. |
| `exported`, `madeBy` | Optional labels. Show them as plain text or ignore them. |
| `defs` | Definitions of every item and monster the file uses that is not in the core list. |

Files are UTF-8 JSON named `<slug>.heroes.json`, `<slug>.campaign.json` or `<slug>.save.json`. Recognize a file by its content, never by its name. The largest accepted file is 5 MB.

**IDs inside a file** match `[A-Za-z][A-Za-z0-9_]{0,39}`. Campaign IDs match `[a-z0-9][a-z0-9-]{1,39}`. **IDs inside the running game** are the same for built-in content. Imported content gets a prefix, so nothing can collide: a campaign's records become `<campaignId>/<id>`, and an item that arrived with a hero becomes `x<print>/<id>`, where `<print>` is the fingerprint of its definition. If the game already has an identical definition under the plain ID, use that one instead. Export strips the prefix again. If two different definitions then share an ID, add `_2`, `_3` and so on.

**Item references** are strings in one of three forms: `longsword` (an ID), `scroll:fireball` (a spell scroll) or `wand_fire#7` (a device with seven charges left). Keep the full string through every transfer.

**Dice** are `NdS`, `NdS+K`, `NdS-K` or a fixed whole number, with N up to 99 and S up to 100.

**Fingerprint:** eight hex digits identifying content. Write the value as JSON with the keys of every object sorted and no spaces, then run 32-bit FNV-1a over its UTF-16 code units. A campaign's fingerprint covers `{order, modules, maps, quests, defs}` only.

```js
const canonical = v => Array.isArray(v) ? '[' + v.map(canonical).join(',') + ']'
  : v && typeof v === 'object' ? '{' + Object.keys(v).filter(k => v[k] !== undefined).sort().map(k => JSON.stringify(k) + ':' + canonical(v[k])).join(',') + '}'
  : JSON.stringify(v);
function fingerprint(v) {
  const s = canonical(v);
  let h = 0x811c9dc5;
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 0x01000193); }
  return (h >>> 0).toString(16).padStart(8, '0');
}
```

The sample campaign in §A.9 has the fingerprint `507a5f27`.

### A.2 Heroes (`kind: "heroes"`)

`heroes` is a list of one to six records in marching order. One hero and a whole company use the same kind of file.

| Field | Value |
|---|---|
| `uid` | A stable identity, 4 to 60 letters, digits or hyphens. Created once with the hero and kept through every export and import. The six ready-made heroes get a fresh one in each new game, so a veteran Aldric coming home never collides with the beginner Aldric waiting at the inn. If a file has none, create one. |
| `name` | 1 to 40 characters. Any script, any punctuation. |
| `race` | `human dwarf elf gnome halfelf halfling` |
| `cls` | `F` fighter, `P` paladin, `R` ranger, `M` mage, `C` cleric, `T` thief |
| `align` | `LG NG CG LN TN CN LE NE CE` |
| `color` | `#rrggbb` |
| `str strx dex con int wis cha` | Scores after racial adjustment, 3 to 19. `strx` is exceptional strength, 0 to 100, where 100 is shown as 18/00. |
| `spec`, `foe` | Fighter's weapon family (a core melee weapon ID). Ranger's enemy: `goblin orc kobold undead giant troll`. |
| `lvl`, `xp`, `maxhp` | Level 1 to 20, experience, full hit points |
| `eq` | Slot to item reference. Slots: `melee missile armor shield ring1 ring2 cloak boots gloves belt neck charm`. Leave out empty slots. |
| `inv` | List of item references. Duplicates are normal. |
| `book`, `prep` | A mage's known wizard spells. Copies of each spell chosen for the next rest. |
| `dead` | `true` for a dead hero. Leave it out otherwise. |
| `look` | Optional object for portrait details. Keep it untouched if it is not understood. |

A hero file holds no gold, quest items, current wounds, poison, temporary effects or ready spells. On arrival a living hero is fully healed and rested. **A dead hero stays dead**: import is not a resurrection.

### A.3 The core list

Every game has these under these exact IDs with these numbers. They never need a definition in a file. If a file defines one anyway, the core definition wins.

**Weapons.** `base` is the ID itself.

| ID | Name | gp | `dmg` / `dmgL` | `speed` | `rof`; `range` | Flags |
|---|---|---:|---|---:|---|---|
| `longsword` | Long Sword | 15 | 1d8 / 1d12 | 5 |  |  |
| `broadsword` | Broad Sword | 10 | 2d4 / 1d6+1 | 5 |  |  |
| `shortsword` | Short Sword | 10 | 1d6 / 1d8 | 3 |  |  |
| `bastardsword` | Bastard Sword | 25 | 2d4 / 2d8 | 8 |  | two |
| `twohander` | Two-Handed Sword | 50 | 1d10 / 3d6 | 10 |  | two large |
| `scimitar` | Scimitar | 15 | 1d8 / 1d8 | 5 |  |  |
| `dagger` | Dagger | 2 | 1d4 / 1d3 | 2 |  |  |
| `handaxe` | Hand Axe | 1 | 1d6 / 1d4 | 4 |  |  |
| `battleaxe` | Battle Axe | 5 | 1d8 / 1d8 | 7 |  |  |
| `mace` | Mace | 8 | 1d6+1 / 1d6 | 7 |  | blunt |
| `morningstar` | Morning Star | 10 | 2d4 / 1d6+1 | 7 |  | blunt |
| `warhammer` | War Hammer | 2 | 1d4+1 / 1d4 | 4 |  | blunt |
| `flail` | Flail | 15 | 1d6+1 / 2d4 | 7 |  | blunt |
| `spear` | Spear | 1 | 1d6 / 1d8 | 6 |  |  |
| `halberd` | Halberd | 10 | 1d10 / 2d6 | 9 |  | two large |
| `club` | Club | 1 | 1d6 / 1d3 | 4 |  | blunt |
| `staff` | Quarterstaff | 1 | 1d6 / 1d6 | 4 |  | two blunt |
| `dart` | Darts | 5 | 1d3 / 1d2 | 2 | 3; 1, 2, 4 | thrown |
| `sling` | Sling | 1 | 1d4+1 / 1d6+1 | 6 | 1; 4, 8, 16 | blunt |
| `shortbow` | Short Bow | 30 | 1d6 / 1d6 | 7 | 2; 5, 10, 15 | two |
| `longbow` | Long Bow | 75 | 1d8 / 1d8 | 8 | 2; 7, 14, 21 | two large |
| `lightxbow` | Light Crossbow | 35 | 1d6+1 / 1d8+1 | 7 | 1; 6, 12, 18 | two |
| `heavyxbow` | Heavy Crossbow | 50 | 1d8+1 / 1d10+1 | 10 | 1; 8, 16, 24 | two large |
| `handxbow` | Hand Crossbow | 300 | 1d3 / 1d2 | 5 | 2; 2, 4, 6 |  |
| `javelin` | Javelins | 3 | 1d6 / 1d6 | 4 | 1; 2, 4, 6 | thrown |
| `throwaxe` | Throwing Axes | 5 | 1d6 / 1d4 | 4 | 1; 1, 2, 3 | thrown |
| `throwdagger` | Throwing Knives | 5 | 1d4 / 1d3 | 2 | 2; 1, 2, 3 | thrown |

**Silver weapons** have the numbers of their `base` plus `silver`. `silver_longsword` (Silvered Long Sword, 90 gp), `silver_shortsword` (Silvered Short Sword, 70 gp), `silver_dagger` (Silver Dagger, 25 gp), `silver_mace` (Silver-Headed Mace, 85 gp), `silver_spear` (Silver-Tipped Spear, 40 gp), `silver_warhammer` (Silvered War Hammer, 60 gp), `silver_dart` (Silver Darts, 40 gp), `silver_longbow` (Long Bow with Silver Shafts, 180 gp).

**Armor** as `id` ac, gp: `padded` 8, 4 (light); `leather` 8, 5 (light); `studded` 7, 20 (light); `ring` 7, 100; `hide` 6, 15; `scale` 6, 120; `brigandine` 6, 110; `chain` 5, 75; `splint` 4, 80 (`mv` 2); `banded` 4, 200 (`mv` 2); `bronzeplate` 4, 400 (`mv` 2); `plate` 3, 600 (`mv` 2); `field` 2, 2000 (`mv` 3); `full` 1, 5000 (`mv` 3). Names: Padded Armor, Leather Armor, Studded Leather, Ring Mail, Hide Armor, Scale Mail, Brigandine, Chain Mail, Splint Mail, Banded Mail, Bronze Plate Mail, Plate Mail, Field Plate, Full Plate. `shield`: Shield, 7 gp, 1 point of AC.

**Potions:** `p_heal` Potion of Healing, 50 gp, heals 2d4+2; `p_extraheal` Potion of Extra Healing, 200 gp, heals 3d8+3; `p_antivenom` Antivenom, 60 gp, cures poison.

**Spells** are always core. Files name them by ID.

| Level | Wizard | Priest |
|---:|---|---|
| 1 | `magicmissile` `sleep` `burninghands` `armor` `shield` `colorspray` `spook` | `curelight` `bless` `protevil` `command` `causelight` `magicstone` |
| 2 | `stinking` `mirror` `strength` `knock` `web` `acidarrow` `invisibility` `blindness` `scare` | `holdpersonc` `aid` `slowpoison` `silence` `resist` |
| 3 | `fireball` `lightning` `haste` `holdperson` `slow` `dispel` `vampiric` | `prayer` `dispelc` `removepara` `vestment` `causeblind` `cureblind` |
| 4 | `icestorm` `stoneskin` `fear` | `cureserious` `neutralize` `causeserious` `freeaction` `protevil10` |
| 5 | `conecold` `holdmonster` `cloudkill` | `curecritical` `flamestrike` `causecritical` `slayliving` `dispelevil` `raisedead` |
| 6 | `chain` `disintegrate` `fleshstone` `deathspell` | `heal` `bladebarrier` `harm` |
| 7 | `delayed` `finger` `pwstun` | `holyword` `destruction` `resurrection` |
| 8 | `incendiary` `pwblind` | — |
| 9 | `meteor` `pwkill` | — |

The IDs are short forms of the spell names. The ones that are not obvious: `spook` Spook, `stinking` Stinking Cloud, `mirror` Mirror Image, `dispel` Dispel Magic, `vampiric` Vampiric Touch, `conecold` Cone of Cold, `chain` Chain Lightning, `fleshstone` Flesh to Stone, `delayed` Delayed Blast Fireball, `finger` Finger of Death, `pwstun` Power Word Stun, `incendiary` Incendiary Cloud, `pwblind` Power Word Blind, `pwkill` Power Word Kill, `protevil` Protection From Evil, `protevil10` Protection From Evil 10′ Radius, `holdpersonc` Hold Person, `dispelc` Dispel Magic, `resist` Resist Fire/Cold, `removepara` Remove Paralysis, `vestment` Magical Vestment.

Paladins may use `curelight bless protevil magicstone slowpoison resist aid prayer removepara vestment cureblind cureserious neutralize freeaction protevil10`.

**Experience needed for levels 1 to 20**

- Fighter: 0; 2,000; 4,000; 8,000; 16,000; 32,000; 64,000; 125,000; 250,000; 500,000; 750,000; 1,000,000; 1,250,000; 1,500,000; 1,750,000; 2,000,000; 2,250,000; 2,500,000; 2,750,000; 3,000,000
- Paladin and ranger: 0; 2,250; 4,500; 9,000; 18,000; 36,000; 75,000; 150,000; 300,000; 600,000; 900,000; 1,200,000; 1,500,000; 1,800,000; 2,100,000; 2,400,000; 2,700,000; 3,000,000; 3,300,000; 3,600,000
- Mage: 0; 2,500; 5,000; 10,000; 20,000; 40,000; 60,000; 90,000; 135,000; 250,000; 375,000; 750,000; 1,125,000; 1,500,000; 1,875,000; 2,250,000; 2,625,000; 3,000,000; 3,375,000; 3,750,000
- Cleric: 0; 1,500; 3,000; 6,000; 13,000; 27,500; 55,000; 110,000; 225,000; 450,000; 675,000; 900,000; 1,125,000; 1,350,000; 1,575,000; 1,800,000; 2,025,000; 2,250,000; 2,475,000; 2,700,000
- Thief: 0; 1,250; 2,500; 5,000; 10,000; 20,000; 40,000; 70,000; 110,000; 160,000; 220,000; 440,000; 660,000; 880,000; 1,100,000; 1,320,000; 1,540,000; 1,760,000; 1,980,000; 2,200,000

**Spell slots** by character level, one digit per spell level, levels 1 to 20:

- Mage: 1 2 21 32 421 422 4321 4332 43321 44322 44433 444441 555442 5554421 5555521 55555321 55555332 555553321 555553331 555554332
- Cleric: 1 2 21 32 331 332 3321 3332 44321 44332 544321 655322 666422 6665321 6666421 7776431 7777532 8888642 9988642 9998752
- Paladin, from level 9: 1 2 21 22 221 321 3211 3321 3331 3331 3332 3333

Wisdom adds priest slots to clerics, only at spell levels they already have: 13 and 14 each add a 1st, 15 and 16 each a 2nd, 17 a 3rd, 18 a 4th.

**Saving throws** in the order paralysis/poison/death, rod/staff/wand, petrification/polymorph, breath, spell:

| Class group | Rows, as levels: targets |
|---|---|
| Fighter, paladin, ranger; monsters by HD | under 1 HD: 16/18/17/20/19; 1–2: 14/16/15/17/17; 3–4: 13/15/14/16/16; 5–6: 11/13/12/13/14; 7–8: 10/12/11/12/13; 9–10: 8/10/9/9/11; 11–12: 7/9/8/8/10; 13–14: 5/7/6/5/8; 15–16: 4/6/5/4/7; 17+: 3/5/4/4/6 |
| Cleric | 1–3: 10/14/13/16/15; 4–6: 9/13/12/15/14; 7–9: 7/11/10/13/12; 10–12: 6/10/9/12/11; 13–15: 5/9/8/11/10; 16–18: 4/8/7/10/9; 19+: 2/6/5/8/7 |
| Thief | 1–4: 13/14/12/16/15; 5–8: 12/12/11/15/13; 9–12: 11/10/10/14/11; 13–16: 10/8/9/13/9; 17+: 9/6/8/12/7 |
| Mage | 1–5: 14/11/13/15/12; 6–10: 13/9/11/13/10; 11–15: 11/7/9/11/8; 16+: 10/5/7/9/6 |

### A.4 Items

`name`, `t` and `price` (gp) are required. `desc` is shown to the player.

| `t` | Kind | Further fields |
|---|---|---|
| `w` | Melee weapon | `base` (the core weapon it is made from; decides who may use it and what a specialist gets), `dmg` against S and M, `dmgL` against L, H and G, `speed`, `bonus`, `two` (hands), `large` (too big for dwarves, gnomes and halflings), `blunt`, `silver`, `thrown` |
| `r` | Missile weapon | As above, plus `rof` (shots a round) and `range` `[short, medium, long]` in units of 30 ft |
| `a` | Armor | `base`, `ac`, `bonus`, `light`, `mv` (squares of movement lost) |
| `s` | Shield | `bonus` |
| `g` | Ring | `fx` |
| `m` | Worn item | `slot` (`cloak boots gloves belt neck charm`), `fx` |
| `p` | Potion | `use` |
| `d` | Charged device | `use`, `charges` (when full) |
| `x` | Warding scroll | `ward`: a monster tag |
| `k` | Ability book | `stat`: adds one to that ability, up to 18 |
| `v`, `q` | Valuable, quest item | None. A quest item cannot be sold or dropped and never leaves its campaign. |

Any wearable may also have `only` (class letters such as `"FPC"`), `vs` (`{tag: total bonus}`), `slay` (`{tag: damage multiplier}`), `extra` (`[dice, element]`) and `special`: `vorpal`, `disrupt` or `leech`.

**`fx`** while worn: `ac` and `save` (bonuses; two rings do not add up), `baseAc` (as bracers), `str` (`[18, 100]` or `[21]`), `dex`, `hit`, `dmg`, `missileAc`, `regen` (HP a round), `magicResist` (percent), `mirror`, `doubleSlots` (`[1]` doubles 1st-level wizard slots), `skill` (`{ol, ft, ms, hs, hn}` for the five thief skills), and the switches `haste freeAction invisible noPoison noDrain noFear noGaze noParalysis fireproof coldproof stormproof`.

**`use`:** `{k:"heal", dice}`, `{k:"antidote"}`, `{k:"buff", fx}` where `fx` is `strength haste heroism invisible fireproof` or `stoneskin`, or `{k:"cast", spells:[…], lvl}` with optional `random` (the device picks) and `camp` (works outside battle).

### A.5 Monsters

Required: `name`, `hd` (`4.3` is 4d8+3, `0.5` is 1d4), `hp` (dice or fixed), `ac`, `mv`, `thac0`, `atk` (a list of damage dice), `size` (`S M L H G`), `ml` (morale, 2 to 20), `xp`, `fig`. Optional: `gold` (dice), `tags`, `lore`, `leader`, `ranged` `{name, dmg, range, rof}` (`range` as for a missile weapon), `cast` `{lvl, type: "M" or "C", list: {spellId: times}}` and `traits`.

| `traits` | Value |
|---|---|
| `poison` | `{k: "die", "para" or "hurt", dmg, mod}`; `mod` adjusts the save |
| `paralyze`, `grab`, `hug`, `aura` | Dice: rounds held, or damage each round |
| `drain`, `weaken`, `regen`, `ambush` | A number: levels lost, strength lost, HP a round, bonus to surprise |
| `magicResist` | Percent |
| `need` | The weapon bonus needed to hurt it, 1 to 3, or `"silver"` (any enchantment also works) |
| `half` | `"blunt"`: only blunt weapons do full damage. `"all"`: every weapon does half. |
| `immune`, `vulnerable` | Lists: `sleep charm hold fear poison death fire cold lightning acid` |
| `breath` | `{type, dmg, shape: "cone", "line" or "burst", len, save, uses, name}` |
| `gaze` | `{k: "death", "petrify", "charm" or "fear", save, mod}` |
| `undead` | Turning rank, 1 (skeleton) to 13 |
| `petrify rust fear stench fly web swallow charge blink invisible slow still slowTouch` | `true` |

`save` is an index into the five saving throws, counted from 0. An unknown trait is kept, ignored in play and mentioned when the file is imported.

**`fig`** describes a likeness without fixing how a build draws it: `shape` (`humanoid quadruped centipede spider insect bird plant blob cube serpent worm orb hydra dragon elemental object`), `tall` (height in feet), and optionally `like` (a familiar creature, such as `wolf`), `colors` (`main`, `second`), `gear` (words), `marks` (short phrases) and `hover` (feet above the ground). If `like` or a word of `gear` is unknown, draw the plain shape at the right height and color.

### A.6 Campaigns (`kind: "campaign"`)

`id`, `title`, `order` (every adventure ID once, in chooser order), `modules`, `maps` and `quests` are required. `version`, `author` and `blurb` are optional labels. A file holds 1 to 20 adventures.

**Adventure:** `code, name, lvl` (starting level), `levels:[min,max]`, `diff` 1 to 4, `size`, `length`, `hub`, `maps:[]`, `gold`, `next` (an adventure in this file, or null), `quests:[]`, `side:[]`, `final` (the last of `quests`), `names`, `rumors:[]`, `blurb`, `intro`, `hint`, `victory`, `lose`, and optionally `shops` (`{armory: [item references]}`). A shop without a list sells the core items of its kind: arms and armor up to 200 gp at the `armory`, potions at the `apothecary`, and both, up to 100 gp, at the `store`. `names` supplies `place`, `giver`, `trainer` and a name for each service.

**Commission:** `name, goal, offer, done, gold, xp`; optionally `lead`, `side`, `needItem` (a quest item to hand over) and `reveal` (`[mapId, siteLetter]`). It is accomplished when an event or lair with its ID in `quest` is completed, or, with `needItem`, when the active company carries the item.

**Local map:** `name`, `grid` (5 to 64 equal rows of 5 to 64 characters); optionally `outdoor, safe, wall, floor, arena, lvl, start:{x,y,dir}, locs, ev, stairs, exit, keyItem, lockText, traps, rooms, wander`. Zero-based, `x` to the right, `y` down, `dir` 0 to 3 for north, east, south, west.

| Square | Meaning |
|---|---|
| `#` `H` `B` | Wall, timber building, brick building |
| `T` `F` | Tree, fountain; both block |
| `1` to `9` | Service door, entered by walking into it. `locs` names it: `inn tavern armory store apothecary temple hall training` |
| `G` | Gate, entered by walking into it; leads to `exit: [mapId, x, y]` |
| `.` `,` | Floor or street, grass |
| `D` `L` `S` | Door, locked door (`keyItem` opens it), secret door that looks like wall until found |
| `<` `>` | Stairs, one of each at most; `stairs: {">": [mapId, x, y, dir]}` |
| `a` to `z` | Floor with the event `ev.<letter>` |

**Event:** `t` is `enc`, `chest` or `text`, and `text` is what the player reads. Any event may have `gold`, `items` and `quest`. A fight has `mons: [[monsterId, count or dice], …]` and optionally `hidden`, `sight` (tiles), `surprise` (added to the company's chance to surprise it) and `arena`. A chest may have `guard` (the letter of a fight on the same map), `trap` and `prop`. Traps: `pit spear dart blade stones rune gas`; `traps` on a map is `{"x,y": trap}`.

**Wandering monsters:** `wander: {p, table: [{w, mons}]}` with `p` the chance per step and `w` a weight.

**Region:** `name`, `overland: true`, `grid`, `sites`; optionally `enc`, `encRate`, `colors`. Ground: `^` mountain and `~` water block; `.` grass, `=` road, `+` bridge, `T` forest, `n` hills, `%` fen. Every other capital letter is a place in `sites`. `enc` maps a kind of ground to `[{w, mons, night, day, toll, pass}]`.

**Place:** `name`, `icon`, `text`, plus any of `home` (the way back into the hub), `road`, `enter: [mapId, x, y, dir]`, `needQuest` with `needText` (barred until that commission's deed is done), `fight` (`mons, arena, gold, items, quest, text, scout`), `cache` (`gold, items, text`), `holy` with `xp`, `heal`, `hamlet`, `bed`, `shop`, `reveal`, `after` (the text once finished with) and `done`.

### A.7 Saves (`kind: "save"`)

A save file moves a journey to another browser or device running the same game. `game` is the persistent state `G` exactly as stored in a slot, with running-game IDs. `needs` lists every campaign that `game` touches, as `{id, title, print}`. `campaigns` embeds the complete file of each needed campaign that is not built in. `defs` holds items that came with imported heroes.

On import, install any embedded campaign that is missing. If a needed campaign is absent, or is present with a different fingerprint, refuse the save, name the campaign, and offer to bring in only the company as heroes. Never load a journey against maps it was not made on.

In `game`: `module, done[], won, roster[], party[], gold, map, x, y, dir, time, march, flags{}, mods{}, seen{}, quests{}, ground{}, journal[], bestiary{}, rumors{}`. A roster entry is a hero record plus `id` (unique in this game), `hp`, `mem`, `fx`, `poison` and `layUsed`.

### A.8 Import, export and the library

**Checking.** Refuse a file, with every reason up to 40, when: it is not complete JSON or not an Emberfall file; its version is newer; a key is `__proto__`, `prototype` or `constructor`; a required field is missing or has the wrong type; a reference has no definition; a hero's race, class and alignment do not go together; a grid is ragged or has unknown squares; a letter on a map and its record do not match; a start or arrival is not a square one can stand on; or a **main** commission cannot be completed from the hub. Test the last by a flood fill that opens doors, picks locks, finds secrets, takes stairs, gates and places, and respects `needQuest`. Name the exact spot: `maps.toll_cellar.ev.f.mons[0]: unknown monster "harl"`. Someone writing a campaign by hand will use these messages to fix it.

**Repairing.** Accept, fix and mention: experience outside the hero's level (move it into the range from this level's threshold to one below the threshold two levels up); hit points above `lvl × (hit die + 5)`; an item its owner cannot use or that is in the wrong slot, or a shield beside a two-handed weapon (move it to the pack); a quest item in a pack (leave it out); an unknown trait or extra field (ignore it).

**Imported text is text.** Names and descriptions come from strangers. Put them on the page with `textContent` or as canvas text, never as HTML, and never evaluate anything from a file. Look records up with own-property checks or a `Map`.

**Import, step by step.** Choose a file, drop one on the window, or paste its text. Check it. Show what it is: heroes with portrait, class, level and notable gear, or a campaign's title, author, adventures, levels and counts, together with any notes. Ask. Then change everything at once and say what happened.

- **Heroes** join the waiting roster while a company is being assembled, or at the inn of a safe town. From the title screen they become the company offered for the next new game. Those below an adventure's starting level are trained up to it by the ordinary rule; nobody is lowered and nobody gets a free kit. If a hero with the same `uid` is already in the roster, ask: replace, add as a copy (with a new `uid`), or skip.
- **A campaign** goes into the library and appears at once as its own tab in the chooser and in the Campaign menu. If the same ID and fingerprint are already there, say so and change nothing. If the ID is there with other content, ask: replace, keep both (`toll-house-2`), or cancel. A built-in campaign cannot be replaced.
- **A save** can be played now or put in one of the three slots, after asking before overwriting.

**Library.** Keep each imported campaign's file text in `localStorage` under `emberfall.pack.<id>`. Install them at startup after the built-in content. A stored campaign that no longer passes is skipped and listed with its reason and a Remove button; it never stops the game from starting. If storage is full or unavailable, say so and leave nothing half stored. Before removing a campaign, name any save that uses it. The game in progress keeps its campaign.

**Export.** Write a file with a `Blob`, an object URL and `<a download>`, which also works from `file://` and on iOS. Beside it offer **Copy text**, with a selectable text box if the clipboard is refused. Offer export where the thing is: a hero on the character sheet and in the roster, the company at the inn and in the menu, a campaign on its chooser tab, a save beside its slot. Any campaign can be exported, **including the built-in ones**. An exported campaign has `next` set to null where it would point outside the file. An export never changes the game.

**Two promises to test.** Importing a hero file and exporting the same heroes again gives the same records, except where a note reported a repair or a hero was trained. Exporting a campaign gives the same fingerprint that was imported.

#### Hooks for checking

A small automatic player checks builds from outside. Give it these and nothing that alters the game's rules:

```js
window.Emberfall = {
  formatVersion: 1,
  state(),                     // a plain copy of G, or null outside a game
  inspect(text),               // { ok, kind, errors, notes, summary }; changes nothing
  importText(text, options),   // Promise of { ok, kind, ids, errors, notes }; asks no questions
                               // options.conflict: 'skip' (default), 'copy' or 'replace'; options.slot: '1' to '3' for a save
  exportHeroes(ids),           // file object; without ids, the active party
  exportCampaign(id),          // file object
  exportSave(slot),            // file object; without a slot, the game in progress
  campaigns()                  // [{ id, title, builtIn, print }]
};
```

The buttons call the same functions. Put `data-act` on these controls: `new-game`, `continue`, `load`, `library`, `assemble`, `add` (one per waiting hero), `begin`, and `ok` on the main button of every message. Put `data-campaign="<id>"` on each chooser tab and `data-module="<id>"` on each adventure card.

### A.9 Samples

A complete hero file:

```json
{
  "format": "emberfall-exchange",
  "formatVersion": 1,
  "kind": "heroes",
  "madeBy": "Emberfall kit",
  "heroes": [
    {
      "uid": "kit-aldric-0001",
      "name": "Aldric Thorne",
      "race": "human",
      "cls": "F",
      "align": "NG",
      "color": "#3f6fb5",
      "str": 17,
      "strx": 0,
      "dex": 13,
      "con": 16,
      "int": 10,
      "wis": 11,
      "cha": 13,
      "spec": "longsword",
      "lvl": 1,
      "xp": 0,
      "maxhp": 12,
      "eq": { "melee": "longsword", "armor": "chain", "shield": "shield" },
      "inv": [ "dagger" ],
      "book": [],
      "prep": {}
    }
  ]
}
```

A complete campaign that uses every part of the format. It is also the standard test: it must install, appear in the chooser, be playable to its ending, and export with the same fingerprint.

```json
{
  "format": "emberfall-exchange",
  "formatVersion": 1,
  "kind": "campaign",
  "id": "toll-house",
  "version": "1.0.0",
  "title": "The Toll-House",
  "author": "Emberfall kit",
  "blurb": "One bridge, one cellar, one evening. A small campaign that uses every part of the format.",
  "order": [ "tollhouse" ],
  "modules": {
    "tollhouse": {
      "code": "TH",
      "name": "The Toll-House at Penny Cross",
      "lvl": 1,
      "levels": [ 1, 2 ],
      "diff": 1,
      "size": "Short",
      "length": "Under an hour",
      "hub": "penny_cross",
      "maps": [ "penny_cross", "toll_cellar", "toll_vale" ],
      "gold": 50,
      "next": null,
      "quests": [ "toll_keeper" ],
      "side": [ "toll_ledger" ],
      "final": "toll_keeper",
      "names": {
        "place": "Penny Cross",
        "giver": "Reeve Maud",
        "trainer": "Corporal Dunn",
        "inn": "The Paid Bridge",
        "store": "Dunn’s Sundries",
        "hall": "The Reeve’s Room",
        "training": "The Drill Yard"
      },
      "rumors": [
        "Old Harl kept the toll forty years. He never let a cart pass for nothing, and dying has not changed his mind.",
        "There is a dry spot in the toll-house cellar where no wall should be dry.",
        "Bones do not mind a blade. Bring something heavy."
      ],
      "blurb": "The toll-keeper of Penny Cross died in the spring. The tolls are still being collected.",
      "intro": "A bridge, an inn and a dozen doors shut early. Reeve Maud has a lamp in her window and a jar of pennies nobody will touch.",
      "hint": "The Reeve’s Room is the door on the west side of the green. The toll-house stair is at the north end.",
      "victory": "The bridge is free for a week, by order. On the eighth day Reeve Maud hangs out the toll board again, but the hand that takes the penny is warm.",
      "lose": "By morning there are six more pennies in the jar."
    }
  },
  "maps": {
    "penny_cross": {
      "name": "Penny Cross",
      "outdoor": true,
      "safe": true,
      "wall": "palisade",
      "floor": "dirt",
      "arena": "street",
      "start": { "x": 6, "y": 9, "dir": 0 },
      "grid": [
        "#############",
        "#,HHH,>,BBB,#",
        "#,HHH,.,BBB,#",
        "#,H1H,.,B2B,#",
        "#...........#",
        "#,,,,.F.,,,,#",
        "#...........#",
        "#,BBB,.,HHH,#",
        "#,B3B,.,H4H,#",
        "#...........#",
        "######G######"
      ],
      "locs": { "1": "hall", "2": "inn", "3": "store", "4": "training" },
      "stairs": { ">": [ "toll_cellar", 7, 2, 2 ] },
      "exit": [ "toll_vale", 5, 1 ],
      "ev": {}
    },
    "toll_cellar": {
      "name": "The Toll-House Cellar",
      "wall": "stone",
      "floor": "flag",
      "arena": "dungeon",
      "lvl": 1,
      "grid": [
        "###############",
        "#...#.....#...#",
        "#.a.D..<..D.b.#",
        "#...#.....#...#",
        "######.########",
        "#.....c.......#",
        "#.###########D#",
        "#.#...S...#...#",
        "#.#.e.#.f.L.d.#",
        "#g#...#...#...#",
        "###############"
      ],
      "stairs": { "<": [ "penny_cross", 6, 2, 2 ] },
      "keyItem": "toll_key",
      "lockText": "An iron door with a slot in it, just wide enough for a penny.",
      "traps": { "1,7": "dart" },
      "wander": { "p": 0.01, "table": [ { "w": 3, "mons": [ [ "toll_rat", "1d3" ] ] }, { "w": 1, "mons": [ [ "squatter", 1 ] ] } ] },
      "ev": {
        "a": { "t": "enc", "mons": [ [ "toll_rat", "1d3+1" ] ], "text": "Something has been at the candle stubs. Several somethings, and they are still hungry." },
        "b": { "t": "enc", "mons": [ [ "squatter", "1d2+1" ] ], "gold": 12, "items": [ "toll_key" ], "text": "Two bedrolls and a cold pot. “Private cellar,” says a man with a cudgel. He does not sound sure of it." },
        "c": { "t": "text", "text": "Pennies have been laid along the passage, edge to edge, in a perfectly straight line. They lead to the door at the east end." },
        "d": { "t": "chest", "gold": 20, "items": [ "toll_book", "p_heal" ], "trap": "dart", "quest": "toll_ledger", "prop": "chest", "text": "The toll-keeper’s strongbox. Every page of the book inside is ruled by hand." },
        "e": { "t": "chest", "gold": 35, "items": [ "pennywise", "scroll:sleep" ], "prop": "chest", "text": "A dry little room behind the wall, a stool, a jug, and a sword wrapped in a clean cloth." },
        "f": { "t": "enc", "mons": [ [ "harl", 1 ], [ "toll_bones", "1d2+1" ] ], "gold": 45, "items": [ "p_heal" ], "quest": "toll_keeper", "text": "He sits at the counting table in his good coat, what is left of him. A finger bone taps the wood. He is waiting for you to pay." },
        "g": { "t": "chest", "gold": 6, "items": [ "p_antivenom" ], "prop": "sacks", "text": "A sack of bent pennies, and something useful under it." }
      }
    },
    "toll_vale": {
      "name": "Penny Vale",
      "overland": true,
      "colors": "vale",
      "encRate": 0.8,
      "grid": [
        "^^^^^^^^^^^^",
        "^nn..H..TT^^",
        "^n...=..TTT^",
        "^.W..=...TT^",
        "^....==..T.^",
        "~~~~~~+~~~~~",
        "^%%...==..n^",
        "^%%....=.C.^",
        "^^n....=..n^",
        "^^^^^^^R^^^^"
      ],
      "sites": {
        "H": { "name": "Penny Cross", "icon": "village", "home": true, "text": "A bridge, an inn and a dozen roofs." },
        "W": { "name": "The Wishing Stone", "icon": "menhir", "holy": true, "xp": 25, "text": "People have pushed pennies into every crack of it. The stone is warm." },
        "C": { "name": "Squatters’ Camp", "icon": "camp", "fight": { "mons": [ [ "squatter", "1d3+1" ] ], "arena": "forest", "gold": 25, "items": [ "p_heal" ], "text": "A wet fire and a stolen cart. They have been waiting for the toll-house to go quiet.", "scout": "Three, perhaps four, and only one of them awake." }, "after": "The fire is out and the cart is gone." },
        "R": { "name": "South Road", "icon": "road", "road": true, "text": "The road goes on to places with bigger bridges." }
      },
      "enc": {
        ".": [ { "w": 3, "mons": [ [ "toll_rat", "1d4+1" ] ] }, { "w": 2, "mons": [ [ "squatter", "1d2" ] ], "toll": true } ],
        "T": [ { "w": 3, "mons": [ [ "toll_rat", "1d4+2" ] ] } ],
        "=": [ { "w": 2, "mons": [ [ "squatter", "1d2+1" ] ], "toll": true } ]
      }
    }
  },
  "quests": {
    "toll_keeper": {
      "name": "Paid in Full",
      "goal": "Lay Harl the toll-keeper to rest in the cellar of the toll-house.",
      "lead": "The stair is at the north end of the green. The iron door is locked; the squatters may have found the key.",
      "offer": "Harl was a hard man but he was our hard man. Now folk find a penny gone from their purse every morning, and a cold hand mark on the door. Put him to bed, would you? Properly, this time.",
      "done": "I will see he has a stone. He would want it noted that he never took a penny over.",
      "gold": 100,
      "xp": 600
    },
    "toll_ledger": {
      "name": "The Ruled Book",
      "side": true,
      "goal": "Bring Harl’s toll book to Reeve Maud.",
      "lead": "He kept it in his strongbox, east end of the cellar.",
      "offer": "And if you see his book, I would like it. Forty years of who crossed, and when, and what for. That is the only history this place has.",
      "done": "Look at that hand. Not one blot in forty years.",
      "needItem": "toll_book",
      "gold": 40,
      "xp": 200
    }
  },
  "defs": {
    "items": {
      "toll_key": { "name": "Penny-Slot Key", "t": "q", "price": 0, "desc": "Flat, square and worn bright." },
      "toll_book": { "name": "Harl’s Toll Book", "t": "q", "price": 0, "desc": "Forty years of crossings." },
      "pennywise": {
        "name": "Pennywise",
        "t": "w",
        "price": 800,
        "base": "shortsword",
        "dmg": "1d6",
        "dmgL": "1d8",
        "speed": 3,
        "bonus": 1,
        "desc": "A short sword +1 with a penny set in the pommel. It is always face up."
      }
    },
    "monsters": {
      "toll_rat": {
        "name": "Cellar Rat",
        "hd": 0.5,
        "hp": "1d4",
        "ac": 7,
        "mv": 12,
        "thac0": 20,
        "atk": [ "1d3" ],
        "size": "S",
        "ml": 6,
        "xp": 7,
        "gold": 0,
        "tags": [ "animal", "vermin" ],
        "lore": "The size of a boot and with much the same manners.",
        "fig": { "shape": "quadruped", "like": "rat", "tall": 1.1, "colors": { "main": "#5a4a3c" } }
      },
      "squatter": {
        "name": "Squatter",
        "hd": 1,
        "hp": "1d8",
        "ac": 8,
        "mv": 12,
        "thac0": 20,
        "atk": [ "1d6" ],
        "size": "M",
        "ml": 9,
        "xp": 15,
        "gold": "2d6",
        "tags": [ "human" ],
        "lore": "Out of work, out of luck, and into your cellar.",
        "fig": { "shape": "humanoid", "tall": 5.8, "colors": { "main": "#c79a75", "second": "#5b4a35" }, "gear": [ "club", "rags" ] }
      },
      "toll_bones": {
        "name": "Toll Bones",
        "hd": 1,
        "hp": "1d8",
        "ac": 7,
        "mv": 12,
        "thac0": 19,
        "atk": [ "1d6" ],
        "size": "M",
        "ml": 20,
        "xp": 65,
        "gold": 0,
        "tags": [ "undead" ],
        "traits": { "undead": 1, "half": "blunt", "immune": [ "sleep", "charm", "hold", "poison", "cold", "death" ] },
        "lore": "Travelers who came up a penny short. An edge slides off them; a mace does not.",
        "fig": { "shape": "humanoid", "like": "skeleton", "tall": 5.7, "colors": { "main": "#d8d0b8", "second": "#4a4238" }, "gear": [ "shortsword" ] }
      },
      "harl": {
        "name": "Harl the Toll-Keeper",
        "hd": 3,
        "hp": 20,
        "ac": 5,
        "mv": 9,
        "thac0": 17,
        "atk": [ "1d8" ],
        "size": "M",
        "ml": 20,
        "xp": 175,
        "gold": "4d10",
        "leader": true,
        "tags": [ "undead" ],
        "traits": { "undead": 2, "immune": [ "sleep", "charm", "hold", "poison", "cold", "death" ], "fear": true },
        "lore": "Forty years at the bridge. He does not know how to stop.",
        "fig": { "shape": "humanoid", "like": "zombie", "tall": 6.1, "colors": { "main": "#9aa08c", "second": "#3a3226" }, "gear": [ "mace", "coat", "hat" ], "marks": [ "a penny on each eye" ] }
      }
    }
  }
}
```
