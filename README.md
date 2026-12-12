# Guardians of Arcana

A stylized low-poly fantasy action game that runs in the browser. You are the first mage to answer the forest in a hundred years. Walk into the Whispering Forest, cleanse the corruption, and remind a sleeping Guardian who he is.

Everything you see and hear is made by code: geometry, textures, music and sound effects. The game loads no image, model or audio files.

![Gameplay in the Whispering Forest](screenshots/45-normal-gameplay-start.png)

## Run it

The game uses native ES modules and an import map, so it needs no build step to play. Three.js is committed in `vendor/`, so a clone runs as it is. It needs [Bun](https://bun.sh) for the local server.

```bash
bun server.js   # serves http://127.0.0.1:5173
```

Open <http://127.0.0.1:5173> in a desktop browser and click the view. Click **New Game** or **Continue**.

To check that the code bundles, run:

```bash
bun build src/main.js --target browser --outdir dist
```

## Controls

| Input | Action |
| --- | --- |
| `W` `A` `S` `D` | Move |
| Left mouse drag | Look |
| Right mouse drag | Turn |
| Left + right mouse | Run |
| `Shift` | Sprint |
| `Space` | Dodge |
| `1` / `2` | Cast the element in that slot |
| `F` | Cast the fusion of both slots |
| `Tab` or middle mouse | Lock on |
| `E` | Interact |
| `C` | Open the codex |
| `M` | Open the map |
| `J` | Open the journeys log |
| `P` or `Esc` | Pause |

## What is in the game

### Four regions, one continuous world

| Region | Level | What happens there |
| --- | --- | --- |
| Whispering Forest | 1 | The story, three corruption blooms, black brambles, a spirit wolf, and the Sunken Sanctum |
| Gloomroot Marsh | 4 | Shallow pools that slow your steps, fen crawlers in packs |
| Emberfall Wastes | 7 | Ash flats, ember vents that warn, then erupt, and leave you burning |
| Crystal Caverns | 11 | Blue crystal clusters you can shatter for area damage, armoured shard sentries |

The outer regions have fixed difficulty. Enemies do not scale with your level, so ranks and levels are what carry you deeper.

### Six attunements and fifteen fusions

You start with Fire and Storm. Earth, Water, Light and Shadow come later from vaults and from the story.

Every spell has three ranks. Ranks add power and cut through armour. Two attuned elements always make a fusion: Firestorm, Steam Veil, Magma Bloom, Solar Burst, Cinder Veil, Frozen Wave, Magnetic Shock, Storm Halo, Void Tempest, Verdant Tide, Prism Rain, Abyssal Tide, Radiant Bulwark, Umbral Root and Prime Arcana.

### Journeys, bounties and sigils

Each outer region holds a three-step journey: kill a quarry, then another, then face a named elite. The Bogmaw waits in the marsh, the Cinder Herald in the wastes and the Hollow Sentinel in the caverns. Every step pays experience and crystals. Each road also leaves behind two of the six sigils.

Sigils are small passives, and you slot two at a time in the pause menu:

| Sigil | Effect |
| --- | --- |
| Swift Step | +10% movement speed |
| Warded | -12% damage taken |
| Keen | +12% spell power |
| Tidebound | +8 mana a second |
| Farsight | +15 m lock-on range |
| Duelist | Riposte lasts 2 s longer |

Press `J` for the journeys log. It shows every step, what it pays and how far you have come.

### A dodge that answers back

Dodge into an attack and the hit is cancelled. That is a **Riposte**: for three seconds your casts strike 40% harder, and a gold pip appears beside the HUD. Lock-on now shows the target's health under the bracket, and `Tab` walks your foes in view order.

### A Guardian, not a monster

Terragorn, Guardian of Earth, fights you from inside a bad dream. You break the corruption's hold, then restore him. You get Earth, the Heart of the Forest and a healing world at the end.

### Small things that make it a game

- A spirit wolf companion that fights beside you and cannot fall.
- A codex and a map that fill in as you explore.
- Shrines that heal you and clear burns.
- Three regional quest lines with nine steps and three bounty elites.
- Six sigils with two slots, and a riposte reward for a well-timed dodge.
- Saves in `localStorage` under the key `guardians-of-arcana-v2`.
- Procedural music and sound effects. No audio files.

## The outer regions in pictures

| | |
| --- | --- |
| ![Standing water in Gloomroot Marsh](screenshots/90-marsh-pools-water.png) | ![Crystal clusters in the caverns](screenshots/88-caverns-clusters.png) |
| Shallow marsh pools slow you to 62% speed | Shatterable crystals glow brighter than the scenery |

## Project layout

| File | Role |
| --- | --- |
| `index.html` | Canvas, HUD anchors, import map |
| `src/main.js` | Boots the game |
| `src/game.js` | Game loop, player, combat, quests, saves |
| `src/world.js` | Terrain, water, props, outer regions, hazards |
| `src/characters.js` | Hero, enemies, Guardian, wolf meshes and animation |
| `src/spells.js` | Projectiles, fusions, impact effects |
| `src/data.js` | Elements, fusions, regions, story, bestiary, balance |
| `src/textures.js` | Every procedural texture |
| `src/audio.js` | Procedural music and sound effects |
| `src/ui.js` | HUD, menus, dialogues, codex, map |
| `styles.css` | Interface styling |
| `server.js` | Small Bun static server |
| `vendor/` | Three.js module and the addons the game imports |

`screenshots/` holds captures from the build and playtest passes.

## Notes

- Built with [Three.js](https://threejs.org). It is the only dependency, and it is vendored so hosting needs no install or build step.
- The game is made for ages 10 and up: no gore, no harsh language.
- Saves are local to the browser. Clearing site data clears the save.
