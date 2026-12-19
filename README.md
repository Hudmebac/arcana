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

## Play on the desktop (Windows)

The title screen has a **Download for Windows** button. It downloads `downloads/GuardiansOfArcana-Setup.exe`.

The installer lets the player pick the install folder, then adds **Guardians of Arcana** to the Start menu and the desktop. The finish screen has a **Run Guardians of Arcana** box, and after that the game starts from the new shortcut. The app runs in its own window with no browser and no internet needed. `F11` toggles fullscreen. Desktop saves are kept separately from browser saves.

The desktop app lives in `desktop/`. It is an Electron shell (`main.cjs`) that serves the same game files over a private `app://` address. To build the installer again:

```bash
cd desktop
npm install
npm run dist    # writes dist/GuardiansOfArcana-Setup.exe
cp dist/GuardiansOfArcana-Setup.exe ../downloads/
```

`npm start` runs the app from source. `node make-icon.mjs` redraws `assets/icon.ico` and `assets/icon.png` (the icon is drawn in code, like the game art).

### Sign the installer (optional)

The build signs the app files, the uninstaller and `GuardiansOfArcana-Setup.exe` on its own when a code-signing certificate is in the environment. Without one, the build makes the same unsigned installer as before.

You need a Windows code-signing certificate with its private key in a `.pfx` or `.p12` file. Do not put that file in this folder: `*.pfx`, `*.p12` and `*.pvk` are ignored by git so a certificate is not committed by mistake.

1. Put the certificate file somewhere safe on your computer, for example `C:\keys\guardians.pfx`.
2. Open PowerShell and set the two variables for the build:

   ```powershell
   $env:WIN_CSC_LINK = "C:\keys\guardians.pfx"
   $env:WIN_CSC_KEY_PASSWORD = "your-certificate-password"
   ```

   `CSC_LINK` and `CSC_KEY_PASSWORD` also work. `WIN_CSC_LINK` can also be a base64 copy of the file or a URL. To keep the variables between PowerShell windows, use `setx WIN_CSC_LINK "C:\keys\guardians.pfx"` and `setx WIN_CSC_KEY_PASSWORD "your-certificate-password"`, then open a new window.
3. Build as usual:

   ```bash
   cd desktop
   npm run dist
   cp dist/GuardiansOfArcana-Setup.exe ../downloads/
   ```

   The build prints `Code signing: on (...)` at the start. Signing uses SHA-256 and adds a time stamp from DigiCert.
4. Check the signature before you upload the installer:

   ```powershell
   Get-AuthenticodeSignature dist\GuardiansOfArcana-Setup.exe | Format-List Status, SignerCertificate
   ```

   `Status` is `Valid` when the signature checks out, and `SignerCertificate` shows the name on the certificate.

To stop the build when no certificate is set, run it with `REQUIRE_SIGNING=1` in the environment. Without that flag, a build with no certificate makes an unsigned installer.

An EV certificate on a USB token cannot be exported to a file. Install its driver so Windows sees the certificate, leave `WIN_CSC_LINK` unset, and add `"certificateSubjectName": "<the Issued to name on the certificate>"` inside `win.signtoolOptions` in `desktop/package.json`. electron-builder then signs with the certificate from the Windows certificate store.

A standard certificate can still show a SmartScreen warning until enough copies are downloaded. An EV certificate shows no warning right away. The signature only proves who published the file and that it was not changed after signing.

## Controls

| Input | Action |
| --- | --- |
| `W` `A` `S` `D` | Move |
| Left mouse drag | Look |
| Right mouse drag | Turn |
| Left + right mouse | Run |
| `Shift` | Sprint |
| `T` | Keep sprint on or off |
| `Space` | Dodge |
| `Q` | Put the view back behind the mage |
| `1` / `2` | Cast the element in that slot |
| `F` | Cast the fusion of both slots |
| Click a foe (LMB, RMB or middle mouse) | Lock on to that foe; click it again to release |
| `Tab` | Lock on near the crosshair; press again for the next foe in view |
| `E` | Interact |
| `C` | Open the codex |
| `M` | Open the map |
| `J` | Open the journeys log |
| `B` | Open the bag |
| `3` `4` `5` | Use the potion, food or bandage on that quick key |
| `R` | Quick heal with a bandage or food |
| `P` or `Esc` | Pause or resume |

## What is in the game

### Nine lands, one continuous world

| Region | Level | What happens there |
| --- | --- | --- |
| Whispering Forest | 1 | The story, three corruption blooms, black brambles, a spirit wolf, and the Sunken Sanctum |
| Gloomroot Marsh | 4 | Shallow pools that slow your steps, fen crawlers in packs |
| Emberfall Wastes | 7 | Ash flats, ember vents that warn, then erupt, and leave you burning |
| Crystal Caverns | 11 | Blue crystal clusters you can shatter for area damage, armoured shard sentries |
| Tidefall Shore | 14 | Pale dunes, tide pools, wreck ribs, and wisps over open sand |
| Starfall Hollow | 17 | A night-blue bowl of fallen stars, sentries and ash wraiths |
| Frostveil Pass | 21 | Wind-packed ridges, rime stalkers that hunt by sound, and blue ice |
| The Sunken Court | 25 | Terraces stepping down into green water, court revenants with bows |
| Ashen Citadel | 29 | A raised black plateau, iron wardens, and braziers that never bank |
| Radiant Zenith | 33 | A pale gold stair into clear air, zenith guards, and the last keeper |

Every land has fixed difficulty. Enemies do not scale with your level, so ranks and gear are what carry you deeper. The four deep lands are the hardest roads in the game: armour, ranged foes and long fights.

### Trials: make a land harder on purpose

Once a land is unsealed, the pause menu can set its **trial**: Walk, Trial or Nightmare. Trial adds 40% health and 15% damage; Nightmare adds 80% health and 30% damage. Both pay back in experience, crystals and materials, and Nightmare drops the best things in the game. The story never changes.

### Six attunements and fifteen fusions

You start with Fire and Storm. Earth, Water, Light and Shadow come later from vaults and from the story.

Every spell has three ranks. Ranks add power and cut through armour. Two attuned elements always make a fusion: Firestorm, Steam Veil, Magma Bloom, Solar Burst, Cinder Veil, Frozen Wave, Magnetic Shock, Storm Halo, Void Tempest, Verdant Tide, Prism Rain, Abyssal Tide, Radiant Bulwark, Umbral Root and Prime Arcana.

The three fusions that heal — Solar Burst, Verdant Tide and Radiant Bulwark — give back more in a deep land, just as food and bandages do. Solar Burst mends 18 in the forest and about 53 in Radiant Zenith; Verdant Tide mends 26 in the forest and about 76 at the top of the stair.

### Journeys, bounties and sigils

Every land holds a three-step journey: clear a quarry, then gather or fight again, then face a named elite. The Bogmaw waits in the marsh, the Cinder Herald in the wastes, the Hollow Sentinel in the caverns, the Rimewarden in the pass, the Drowned King in the court, the Ashen Lord in the citadel and the Zenith Warden at the top of the stair. Every step pays experience and crystals. Each road also leaves behind sigils for your two slots. A bounty wears a gold crown and a ring on the ground, and its strike glows gold before it lands.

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

### Gathering, the workbench and contracts

Six materials grow, drop or hide in the world, and they take no bag space:

| Material | Where it comes from |
| --- | --- |
| Moonleaf | Herbs in the forest, marsh and shore, and every forest foe |
| Stormiron | Ore in the wastes and caverns, and ash wraiths |
| Rime Core | Crystal nodes and rime stalkers in Frostveil Pass |
| Relic Shard | Rubble and court revenants in the Sunken Court |
| Ashsteel | Blooms and iron wardens in the Ashen Citadel |
| Starforged Sand | Starlight crust and zenith guards in Radiant Zenith |

Walk to a glowing node and press `E` to gather. A node gives 2 or 3 units, then rests for a minute and a half. Fallen foes leave a material behind, more often on a harder trial.

Press `B`, then **Open the workbench**, to craft. Eight recipes turn materials into bandages, moon tea, an ember tonic, four pieces of gear (Rime Stave, Court Mail, Ashen Plate, Zenith Crown) and a satchel that holds six more things.

**Contracts** are small repeatable jobs, two per deep land. They ask for kills or gathering, pay crystals, experience and materials, and reopen as soon as they are claimed. Press `J` to read them and claim the ones that are done.

**Keepers** hold each deep land: the Rimewarden, the Drowned King, the Ashen Lord and the Zenith Warden. Each wears a gold crown and guards a piece of the best gear. Defeat one and it returns after eight minutes, so its land can be walked again.

### A bag, a blade and a bargain

Press `B` for the bag. It holds 12 kinds of thing at the start, and each kind stacks up to 9. Two bandages and a ration are inside when the journey begins.

| Kind | What it does |
| --- | --- |
| Bandage | Heals 30 health in the forest, more in deeper lands. `R` uses one in a hurry |
| Trail Ration | Heals 12 health in the forest, more in deeper lands, and fills stamina |
| Moon Tea | Restores 40 mana |
| Ember Tonic | Heals 15 and raises spell power by 25% for 30 s |
| Weapon | Staff or rod: +8%, +16%, +26% or +34% spell power |
| Armour | Coat or mail: up to +45 health and −15% damage taken |
| Jewellery | Charm or ring: mana, mana a second, or a small spell bonus |

Three slots are worn at once: weapon, armour and jewellery. Every item in the bag can be used, equipped or dropped, and every shop buys it back at 40% of its price.

**Food and bandages rise with the land.** A bandage mends 30 in the forest, about 66 in Frostveil Pass, 73 in the Sunken Court, 80 in the Ashen Citadel and 88 in Radiant Zenith. The bag shows the number for the land you stand in, so healing keeps up with the blows of the road.

### Trading posts and treasure

A trader waits in every land: Pell the Pedlar at the shrine glade, the Reed Market in the marsh, Ash Camp in the wastes, the Crystal Factor in the caverns, Tidefall Post on the shore, Starfall Camp in the hollow, Rime Post in the pass, the Drowned Stall in the court, Forge Camp in the citadel and Sky Camp at the zenith. A stall keeps a patch of calm: no enemy will start a fight within reach of the counter, so a bag can be sorted in peace. Each stall sells food and gear for crystals. Each also sells **more bag space**: 6 more kinds at a time, up to 30, for 60, 110 then 180 crystals.

Thirty chests are hidden across the nine lands, three to a land. Walk close and press `E`. A chest pays crystals and often an item, and a handful of the best weapons, robes and charms are found only this way. Opened chests stay open in the save.

### A dodge that answers back

Dodge into an attack and the hit is cancelled. That is a **Riposte**: for three seconds your casts strike 40% harder, and a gold pip appears beside the HUD. Point the mouse at a foe to see a soft bracket, click it to lock on, and click it again to release. `Tab` walks your foes in view order. The lock bracket shows the target's health and stays through a tree or rock for a moment.

Lock-on needs a clear view. A tree, boulder, trader stall or wall between you and a foe blocks the pick, and a held lock drops when the foe steps out of sight. Thin posts and reeds do not count. The Farsight sigil adds 15 m to the lock-on range for the mouse, the soft bracket and `Tab`.

### A Guardian, not a monster

Terragorn, Guardian of Earth, fights you from inside a bad dream. You break the corruption's hold, then restore him. You get Earth, the Heart of the Forest and a healing world at the end.

### Small things that make it a game

- A spirit wolf companion that fights beside you and cannot fall.
- A codex and a map that fill in as you explore.
- Fast travel: open the map, then jump to the ward or the trader of any region you have opened.
- The pause menu has three tabs: **Overview** (the road ahead, active journey and tracked contract goals, and your level), **Loadout** (a build summary of your numbers, attunements, training, sigils and blessings) and **Settings** (difficulty, land trial, sound, comfort and a fold-out controls list). Open **Controls** in Settings to change the keys for walking, sprinting, casting, potions, dodge, lock-on and the menus. Click a key, press the new key, and the pause screen updates. If the key was already in use, the two keys swap. **Reset keys** puts every key back. `Esc` always pauses and closes a menu, so it cannot be changed. Saves keep your keys.- The save keeps your last spot, so **Continue** puts you back there, not at the shrine. It saves quietly while you walk, so closing the tab keeps your place.
- A second copy of the save is kept. If the main copy cannot be read, the game restores it from the copy. **New Journey** asks before it replaces an old save, and the game warns you if the browser blocks saving.
- Menus work from the keyboard: `Tab` moves through the controls, `Enter` or `Space` presses one, pause settings keep focus on the control you used, and the pause key (`P` by default) or `Esc` resumes from pause.
- Shrines that heal you and clear burns, and take crystal offerings for +8 health or +8 mana, five times each.
- Nine lands, ten trading posts and thirty treasure chests.
- Nine regional quest lines: twenty-seven steps, nine bounty elites and four keepers.
- Gathering, crafting and eight repeatable contracts.
- Three trials for every unsealed land, set from the pause menu.
- Ten sigils with two slots, and a riposte reward for a well-timed dodge.
- Three difficulties, chosen when you make a mage and changeable in the pause menu: Story, Balanced and Brave.
- A road ahead: the pause screen and the map name the next thing to do and the land it waits in.
- Comfort settings in the pause menu's Settings tab: look speed, screen shake on or off, and soft graphics for slower laptops. If frames dip below 60 fps, the game turns off edge smoothing and sun shadows first, then lowers the render scale to a floor of 80%, and turns off bloom last.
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
