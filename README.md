# Emberfall · The Emberwild Saga

Emberfall is an unofficial, non-commercial fan project inspired by late-1980s party-based fantasy RPGs. It has no affiliation with a tabletop publisher or licensed computer-game product.

## Start playing

Open **index.html** in a recent browser. The game runs offline from that file and can also be served from any static directory. For LAN play, run **python3 -m http.server 8000** in this folder.

Choose **New Game**, select **The Cellars of Thornwick**, then **Assemble the Company**. The six equipped heroes start in the waiting roster. Add the heroes you want, place your strongest melee fighters first, and begin. The first three able marchers deploy in front. Visit Elder Maddoc’s longhouse to take commissions. The old brewery stairs are north of the green.

The four adventures of the Emberwild Saga share a continuing story. Five more campaign tabs contain ten adventures each, from levels 1–4 through 17–20. Each adventure has its own safe base and surrounding region. At a safe town, **Menu → Campaign** lets you set out for another adventure with the same company. The journey takes fourteen days, keeps earlier progress, and brings lower-level living heroes up to the new adventure’s starting level.

## Explore and travel

| Key | In town or a dungeon | On the regional map |
| --- | --- | --- |
| W / ↑ and S / ↓ | Step forward and back | North and south |
| A / ← and D / → | Turn left and right | West and east |
| Q and E | Sidestep left and right | Northwest and northeast |
| Z and C | | Southwest and southeast |
| F | Search for secret doors and traps | |
| Enter / Space | Confirm a focused choice | Visit the site underfoot |
| R | Camp where legal | Camp or rest at a refuge |
| P, 1–6 | Company drawer and marching position sheets | Same |
| M, J, B | Survey map, journal, bestiary | Same |
| Esc | Menu or close the current panel | Same |

On touch screens, use the direction pad in the first-person view and tap the landscape to step toward a point. **Menu → Touch Controls** cycles Right, Left, Both and Off. Face a service door or town gate and step forward to interact. Step onto stairs to change areas. A thief can listen at doors and open locks. Rangers and quiet scouts improve the company’s chances of surprising or evading an encounter.

Roads and bridges are faster than grass. Forests, hills and fens take longer. The slowest conscious marcher sets the pace. After ten hours the company becomes weary. Night reduces sight and changes the chance of meeting a hostile band. The journal shows what is ready to report and the bestiary records creatures the company has actually seen.

## Fight and recover

Use the arrows or WASD on the tactical board axes. Blue squares are reachable. Choose an adjacent enemy for melee or use **Attack** to aim a readied missile weapon. In aim, the highlighted squares and names show who will be affected, including allies. Tab and Shift+Tab cycle targets, arrows move the cursor, Enter confirms and Esc cancels. The first touch previews. Tap the same square a second time or use **Confirm** to commit.

| Key | Battle action |
| --- | --- |
| C, T, L | Cast, Turn Undead, Lay on Hands |
| H, U, B | Hide, Use Item, Bandage |
| F | Flee from an edge with the acting hero |
| Q | Toggle Auto. Stops at the next player decision after the action in progress |
| Space / Enter | End Turn |
| P or 1–6 | Read-only status or sheet |
| + / − / 0 | Zoom in, zoom out, fit. Drag the board to pan |

**Speed** cycles Normal, Fast and Instant. It controls presentation timing. An attack rolls against the attacker’s THAC0 minus the target’s armor class. Lower AC is better. The log shows rolls, damage and saves.

On a sheet, choose prepared spell copies with **+** and **−**. They become ready after completed rest. A mage can learn wizard scrolls. Some cures work on the sheet, Knock works at a locked door, and Lay on Hands is a separate battle-only daily ability. Below 1 HP a living companion is unconscious. Use an adjacent **Bandage** or heal them. Victory stabilizes downed survivors before the company returns to exploration.

At an inn, rest costs 1 gp per marcher and ends the next day at 07:00. In the field it takes eight hours. **Rest once** makes one attempt. **Rest until healed** spends useful ready cures and attempts repeated rests. An interruption keeps prior healing and expenditure. Visit the training hall when a hero has enough XP and gold. Commissions pay at the town hall after the company reports its work.

## Saves and exchange files

The current browser on this device keeps one autosave and three manual slots. **Continue** opens the newest usable slot. Use **Menu → Save** to keep a particular point in the journey. **Bring from Save** in the adventure chooser starts the saved company at a different hub.

Use **Library** to choose a JSON file, drop one on the window, or paste it. Review the contents and any repair notes before importing.

- A **hero file** moves one or more heroes, their gear and their chosen spells. Export from a sheet, roster, inn or Menu. Import into the waiting roster during assembly or at an inn.
- A **campaign file** includes its adventures and referenced definitions. Export from a campaign tab. Imported campaigns appear in their own tabs and are stored on this device.
- A **save file** moves the whole journey, including the position, wounds, current spell copies and world progress. Export beside a slot or from Menu. Import to play immediately or put it in a manual slot.

All artwork is drawn in code. See [LICENSE](LICENSE) for the MIT license.
