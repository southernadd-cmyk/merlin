# MERLIN — The Battle of Camlann

A free-to-play, single-human-player browser adaptation inspired by Julian Gollop's 1985 *Chaos: The Battle of Wizards*. Play as Merlin against one to seven computer-controlled rival wizards in a fantasy tabletop battle.

**[Play MERLIN](https://southernadd-cmyk.github.io/merlin/)** · [Switch Game Hub](https://southernadd-cmyk.github.io/switch/) · [Full artwork credits and licence notices](LPC-CREDITS.txt) · [Development and rules plan](docs/BUILD_PLAN.md)


### Spell Trials

Open **How to Play → Spell Trials** for six untimed exercises using the real battle rules: **The phantom** (Disbelieve), **An undead archer** (Raise Dead) **Turn the tide** (Subversion), **Unseat the army** (Decree against a mounted wizard), **Blade against bone** (preparing for undead melee), and **The balance of Law** (alignment and summoning chance). Each is a fixed, repeatable position with a hint, a confirmed spell/target choice and immediate feedback. Two short pages keep the list compact. Fixed trial outcomes are not guarantees in ordinary battles. Completion is stored per profile; an attempt never changes a saved battle or earns campaign achievements. The ordinary tutorial and battle remain unchanged.

## Features

- All 60 distinct spell effects implemented, including illusions, Disbelieve, Magic Wood, Shadow Wood, mounted combat and Raise Dead.
- Turn-based spellcasting, movement and combat; finite spellbooks, law/chaos alignment and computer opponents.
- Interactive tutorial, spell library, demonstration battle and saved progress.
- Directional pixel artwork for eight wizards and 32 creatures; 72 animation sheets for casting, movement, flight and melee.
- Procedural ranged effects, dragon breath, death, corpse persistence and resurrection; mounted rider motion.
- Orthographic Three.js presentation with a playable Canvas fallback, ownership colours and independent shape markers.

Original rules parity and visual acceptance remain ongoing. No original Chaos game code or graphics are included. This project is not affiliated with or endorsed by Julian Gollop or Benny's Hub.

## How a battle works

Choose a battle size and difficulty, then use your spellbook to summon creatures and cast magic, choose movement and combat orders on the board, and watch your computer-controlled rivals take their turns. Read battlefield → Square information now identifies visible direct weapon threats from current positions (fresh movement), shelter and undead restrictions, and line of sight from Merlin to a rival. It does not predict paths, spells or hazards or reveal enemy illusions. Use the spell library and tutorial to learn unfamiliar spells. Illusions, alignment, limited spells and rival threats make each decision matter. The objective is to defeat the opposing wizards.

### Faster battles (optional)

During battlefield inspection, **Return to game** is the first scan choice on both the row and column lists, and remains available on Square information. Back to rows still lets you examine other parts of the map.

The last Settings page offers **Rival narration: Brief** and **Quick creature moves: On**. Brief automatic rival playback shows routine introductions and single successful ordinary moves without reading each aloud; spells, attacks, failed moves and complex events retain the normal narration. Pause can still stop playback and repeat the displayed event, and the recent battle report remains available. Quick moves apply only to legal adjacent empty squares for an ordinary ground creature with no nearby enemy, corpse, terrain, rider or wizard risk. Selecting a safe square commits that movement and, when movement remains, immediately offers the next destination. Attacks and other risky actions still require confirmation. Both preferences default to the existing full narration and confirmations.

## Battlefield and command grimoire

The illuminated title art introduces the game. A live battle puts the tactical board first and groups spells, movement, inspection and other actions on a single parchment command surface. A crimson highlight and direction marker identify the selected command without relying on colour alone. The battle status and wizard portrait stay beside the board; compact and enlarged-text layouts keep the existing commands accessible. The presentation is separate from the battle rules and makes no changes to the spellbook, turn order or rival decisions.

## Accessibility

Designed against [Benny's Hub ACCESSIBILITY.md](https://github.com/NARBEHOUSE/Narbehouse.github.io/blob/main/bennyshub/ACCESSIBILITY.md).

- **One switch:** wait for the highlight, then press your switch to choose. Automatic scanning can be adjusted for speed and speech.
- **Two switches (manual scanning):** Next switch moves the highlight; Select switch chooses.
- **Settings:** speech, explicit confirmation, board inspection, reduced-motion support, large text, high contrast and optional ownership badges complement the visual board. Rival turns can play automatically or advance one event at a time, with Relaxed, Normal and Fast pacing.
- **In the Hub:** shared scanning, speech and supported display preferences are applied on launch. Exit Game saves your battle and returns to the Hub when embedded. See the [Hub accessibility guide](https://github.com/southernadd-cmyk/switch/blob/main/accessibility.md) for the shared controls.

The shared scan and speech modules retain their upstream MIT licence.

Merlin advertises native keyboard navigation for a validated same-origin Switch Game Hub session with the explicit keyboard opt-in. In the Hub, choose Accessibility settings → Advanced accessibility → Scanning options → Keyboard navigation: On before launching Merlin. Tab and Shift+Tab move between visible choices; Enter or Space activates them. Board choices use small row/square pages with focus restoration. The regular switch interface and shared scan preferences are unchanged. A release check compares the published receiver and manifest with the exact checked-out game files and runs the same keyboard journey against the deployed game in a same-origin test parent. Real Hub integration verification remains a separate step.

Keyboard-emulated browser journeys are covered by CI; release-specific physical-switch acceptance and full WebGL visual verification remain outstanding. The Hub maintainer reported physical one- and two-switch testing of the then-listed versions on 23 December 2026; see the [dated evidence](https://github.com/southernadd-cmyk/switch/blob/main/accessibility.md#evidence-available). This does not establish physical-device acceptance of later builds. This is an accessibility target, not a certification.

## Artwork acknowledgements and Creative Commons resources

MERLIN incorporates artwork from the [Liberated Pixel Cup (LPC)](https://opengameart.org/content/liberated-pixel-cup-lpc-base-assets-sprites-map-tiles) community and other freely licensed fantasy pixel-art contributors. Thank you to the artists who make these resources available.

The following credits describe the documented source assets, including earlier and fallback artwork retained in the repository. They do **not** establish the licence of every replacement atlas or animation sheet.

| Resource | Artists / contributors | Documented selected licence |
| --- | --- | --- |
| [LPC Medieval Village Decorations](https://opengameart.org/content/lpc-medieval-village-decorations) | bluecarrot16, Lanea Zimmerman (Sharm), Reemax and contributing artists | CC BY-SA 3.0 |
| [LPC Monsters](https://opengameart.org/content/lpc-monsters) | Charles Sanchez (CharlesGabriel), bagzie, bluecarrot16 | CC BY-SA 3.0; see bat notices |
| [LPC Birds](https://opengameart.org/content/lpc-birds) | bluecarrot16; commissioned by castelonia | CC BY 3.0 |
| [LPC Fruit Trees](https://opengameart.org/content/lpc-fruit-trees) | bluecarrot16, Joshua Taylor, cynicmusic | CC BY-SA 3.0; underlying CC0 elements |
| [LPC Horses](https://opengameart.org/content/lpc-horses) | bluecarrot16 | CC BY 3.0 |
| [LPC Wild Boar](https://opengameart.org/content/lpc-wild-boar) and [LPC Gentleman](https://opengameart.org/content/lpc-gentleman) | Benjamin K. Smith, Daniel Eddeland, Sharm, bluecarrot16 and underlying contributors | CC BY-SA 3.0 |
| [LPC Character Bases](https://opengameart.org/content/lpc-character-bases) and [Character Skintone Rework](https://opengameart.org/content/lpc-character-skintone-rework) | Eliza Wyatt (ElizaWy), Stephen Challener (Redshrike), Benjamin K. Smith and LPC contributors | CC BY-SA 3.0 |
| [Universal LPC Spritesheet Character Generator](https://github.com/LiberatedPixelCup/Universal-LPC-Spritesheet-Character-Generator) | LPC skeleton and zombie contributors, including bluecarrot16, Redshrike, wulax and BenCreating | CC BY-SA 3.0 for selected components |
| [LPC Wolf Animation](https://opengameart.org/content/lpc-wolf-animation) | Redshrike, William.Thompsonj | CC BY 3.0 |
| [LPC bears, deer, lions and more](https://opengameart.org/content/lpc-bears-deer-lions-and-more) | tapatilorenzo, Sevarihk | CC BY 4.0, as documented for the mirrored sheets |
| [AntumDeluge game-resources](https://github.com/AntumDeluge/game-resources) | Jordan Irwin (AntumDeluge), Redshrike, Reemax, bluecarrot16, Cabbit, lemmling, ZaPaper and others | Asset-specific CC BY 3.0, CC BY-SA 3.0, CC0 and OGA-BY 3.0 notices |
| Stendhal [Ghost](https://opengameart.org/node/81284), [Death](https://opengameart.org/node/81236) and [Crocodile](https://opengameart.org/content/crocodile-1) | Kimmo Rundelin (kiheru), bleutailfly | CC BY-SA 3.0 (spirits); OGA-BY 3.0 (crocodile) |

See **[LPC-CREDITS.txt](LPC-CREDITS.txt)** for complete contributor names, original source URLs, selected licences, exact upstream paths where recorded and details of modifications. A copy is included in the [playable game's deployment](https://southernadd-cmyk.github.io/merlin/LPC-CREDITS.txt).

Adaptations include cropping, compositing, transparency cleanup, nearest-neighbour resizing, recolouring and clothing overlays. CC BY-SA adaptations retain the applicable share-alike terms. Licence texts: [CC BY 3.0](https://creativecommons.org/licenses/by/3.0/), [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/), [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0/), [CC0](https://creativecommons.org/publicdomain/zero/1.0/) and [OGA-BY 3.0](https://opengameart.org/content/oga-by-30-faq).

### Project-supplied and AI-generated artwork

The Gorilla artwork was identified by Adam Clement as his own work. Hydra, Manticore, Gryphon and Harpy sheets were supplied for the project; their underlying authorship and redistribution terms have not been independently verified. The newer 96-pixel sprite atlases and animation sheets are AI-generated project artwork, as confirmed by Adam Clement. They are distinct from the documented third-party Creative Commons assets. No blanket Creative Commons licence is asserted for the generated artwork; any incorporated third-party material retains its applicable terms. Spell artwork provenance is not separately confirmed.

Artwork licences apply to the relevant assets, not automatically to the whole game or its source code. No blanket licence is asserted for project-supplied artwork or the repository.

## Development

Serve the repository using a static HTTP server and open `index.html`. Three.js is pinned to 0.170.0 and vendored locally ([MIT licence](vendor/three-r170/LICENSE)); the Canvas fallback remains playable if the module or WebGL is unavailable.

With Node.js 22:

```sh
node --test tests/*.test.mjs
node scripts/build-pages.mjs
```

The build produces `_site/`, including the artwork credits. GitHub Actions runs rules tests, artwork checks and Chromium browser regressions.

## Individual player saves
A compatible hub can launch Merlin with a profile identity. Each player then has independent battle progress and game options, including difficulty, rival settings and visual preferences. Shared scan and speech preferences remain managed by the hub. Standalone play retains its existing save keys, and previous standalone battles are not automatically copied into new profiles. Reset Progress clears only the currently selected battle.

## Licence

The [MIT licence](LICENSE) covers this game's own source code only. The artwork keeps its own licences, including CC BY-SA 3.0: see [LPC-CREDITS.txt](LPC-CREDITS.txt).

### Offline play in Switch Game Hub
Once Merlin is enabled for offline play in the Hub, select **Offline options** from its game information, review the size, and confirm the download while connected. The verified snapshot includes every staged game module, renderer, atlas, animation, font and licence. **Play offline** uses the downloaded release from the Hub; the same player’s battle and trial records remain available when reconnecting. Removing a download does not erase saves. The local r170 renderer needs no CDN; Canvas remains available on devices without WebGL. Offline speech uses an available device-local voice without changing the saved voice; without one, readable text and the scanned-choice announcement remain available, including a visible Help request. Rival event recovery still permits the player to reread an event before proceeding.
