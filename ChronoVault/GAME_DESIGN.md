# CHRONO VAULT — Game Design Document

## The setting

**Elias Vortmann (1802 – 1867)** was the last great Clockmaker. Obsessed with stopping death, he built the *Chrono Vault*: a set of rooms where time could be wound, paused and stored like a spring.

When his own heart stopped, the vault broke. Each room froze at a different moment:

- His **study**, mid-tick, with its clock's brass gears scattered.
- His **winter greenhouse**, flash-frozen with snow still falling indoors.
- His **observatory**, where the stars stopped turning.
- And the **Heart**, the engine at the centre of it all, which still beats out of rhythm and is slowly flooding with molten brass.

Players are "time-walkers" pulled into the wreckage. To escape each room they have to restart its piece of time.

### Visual identity
Brass, mahogany, marble and neon. A dusk sky. Every room has its own colour that matches its portal: green (Easy), ice blue (Medium), violet (Hard) and furnace red (Nightmare).

---

## The lobby — The Clockwork Plaza
A floating marble disc with a **giant working clock in the floor** that shows the real server time (UTC). Two huge brass gears turn above the title. There are four ForceField portals, one per difficulty. Each player sees their own status on the portals: 🔒 locked, "Not escaped yet", or their personal best.
Three boards stand around the plaza: **The Legend** (lore), **How to Play**, and the **Hall of Time** (global top 3 per room).

---

## Room 1 — The Ticking Study · EASY (1 pt)
**Theme:** Victorian workshop. A crackling fireplace, a bookshelf, a green armchair and a ticking grandfather clock.

| Step | What players do |
|---|---|
| 1 | Read the **crumpled note** on the desk. It's a riddle about "three hearts of brass". |
| 2 | Find 3 gears: **inside the fireplace** ("warms its hands where embers glow"), **on top of the bookshelf** ("reads above the stories"), and **under the armchair** ("rests beneath the weary"). |
| 3 | Insert them into the **mechanism left of the exit door**. The clock chimes and the door opens. |

**Teaches:** prompts, exploring the room, reading clues.

## Room 2 — The Frozen Greenhouse · MEDIUM (2 pts)
**Theme:** A glass winter garden with indoor snowfall and ice-domed flower beds.

| Stage | What players do |
|---|---|
| 1 – Frost Lock | Four beds with coloured bands (Red, Yellow, Blue, Purple) are placed **out of rainbow order**. Each has 1–9 blooms (random). The sign says *"The blooms remember the order of the rainbow."* → Code = counts in order **Red, Yellow, Blue, Purple**. |
| 2 – Heat Valves | A cabinet on the west wall thaws open. Its scroll lists four colour-words in a random order (e.g. *"first the sky, then embers, then a plum, and last of all gold"*). Turn the east-wall valves in that order (Blue, Red, Purple, Yellow). One wrong valve resets the sequence. |

**Word key:** blood / a rose / embers = Red · the sun / a lemon / gold = Yellow · the sky / the deep sea / sapphire = Blue · dusk / a plum / violets = Purple.
**Teaches:** combining clues from different parts of the room, plus the keypad.

## Room 3 — The Mirror Observatory · HARD (3 pts)
**Theme:** Pitch-black dome, a neon star ceiling, a brass telescope, planet statues, and a laser grid.

| Stage | What players do |
|---|---|
| 1 – The Orrery | The **telescope** reads e.g. *"VENUS rests at V · SATURN rests at II · MARS rests at VII · JUPITER rests at IV"* (random). Three **unlabelled** planet statues are dials (I–VIII). Players identify them by look: **small red = Mars, big striped = Jupiter, ringed = Saturn**. Venus is a decoy. When all three are set, the starlight emitter powers on. |
| 2 – Bend the Light | A red laser crosses a 6×6 grid with **8 mirrors** (4 real, 4 decoys) and 3 stone pillars. Each mirror flips between two 45° angles. Route the beam into the **purple crystal**. Mirror angles are randomised, and it never starts solved. |

**Laser solution** (grid columns 1–6 west→east, rows 1–6 spawn-side→door-side): the beam enters row 2 heading east. Mirror (3,2) turns it toward the door → mirror (3,5) turns it east → mirror (5,5) turns it back toward spawn → mirror (5,1) turns it east into the crystal.
**Teaches:** visual identification and spatial reasoning.

## Room 4 — The Clockmaker's Heart · NIGHTMARE (5 pts)
**Theme:** A furnace-lit engine room. Five giant gears grind on the walls, a **bladed pendulum** sweeps the entrance (50 damage per hit), and **molten brass rises** from the floor over the 5-minute countdown. If the timer hits zero, everyone inside is thrown out and the room resets.

| Stage | What players do |
|---|---|
| 1 – Lights Out | A 4×4 tile floor. Toggling a tile flips it **and** its 4 neighbours. Light all 16. It's scrambled with 5 random presses from the solved state, so it's always solvable. |
| 2 – The Chime | Four bells drop from the ceiling. Press the Heart pedestal to hear a **6-note** sequence, then ring it back. **Wrong bell = −20s.** |
| 3 – The Final Hour | The memorial plaque reads e.g. *"His heart stopped at a quarter to six in the evening."* Enter it as 24-hour time on the console → **1745**. **Wrong = −10s.** |

**Teaches:** pressure. Mistakes cost time, the room is hostile, and teams have to split up the work.

---

## Systems
- **Timer:** starts on entry and stops on the green exit pad. Hints add +15s each. Times are saved to 0.01s.
- **Progression:** the `Unlocked` index is saved per player. Escaping room N unlocks N+1.
- **Rooms reset** when the last player leaves, dies, or times out. Every reset re-randomises the answers.
- **Anti-spam:** keypad submits are rate-limited server-side. Prompts only respond to players who are inside that room. All answers are checked on the server, so exploiters can't read them from the client.
