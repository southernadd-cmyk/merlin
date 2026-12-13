# Merlin's Greatest Battle — port contract

## Non-negotiables
One human only, Merlin always P1; 2–8 total wizards. The reference is the original 1985 ZX Spectrum Chaos, not Chaos Reborn. Preserve its finite random spellbooks, reusable Disbelieve, genuine/illusory summons, sequential casting then movement/combat, law/chaos bias, manoeuvre, line of sight, ranged combat, undead, mounted wizards and last wizard standing. No health bars, XP, skill trees, campaigns, action points or real-time pressure. Implement documented rules rather than machine-code defects unless explicitly agreed. No copied original art, sounds or executable.

References:
- Original manual: https://worldofspectrum.net/pub/sinclair/games-info/c/Chaos.pdf
- Original data and annotated behaviour: https://www.archaos.co.uk/chaos-disassembly/
- Benny's accessibility contract: https://github.com/NARBEHOUSE/Narbehouse.github.io/blob/main/bennyshub/ACCESSIBILITY.md

## Art direction
Games Workshop-era fantasy tabletop atmosphere meets medieval Robin Hood woodland. Three.js orthographic camera, square game grid projected at a three-quarter angle, hand-built pixel sprites with nearest filtering, dappled moss, ochre cobbles, dark timber, ancient stonework, candlelit brass, parchment and restrained saturated magic. Original sprite silhouettes, not borrowed screenshots. Distinguish ownership with labelled wizard numbers, rings and spoken identities, not colour alone. Keep decorative terrain outside the rules grid. No scrolling panels: explicit pages for spellbook, army and targets. Large semantic controls and text; no visual-only knowledge, no pointer-only actions. Stable focus, selectable board rows/targets, no timed actions. A text board remains fully functional without WebGL.

## Milestones
- MB01: playable core, initial creature/attack spell subset, AI, finite spellbook, illusion/disbelieve, basic movement and combat, Three.js renderer and fallback, basic shared scanning, persistence, title/help/settings/pause. This is a partial implementation, not parity.
- MB02: transcribe and validate every original spell and creature stat, casting ranges, probabilities, exact round order, engagement/ranged combat and undead restrictions against reference traces.
- MB03: magic fire, gooey blob, wall, wood, castles/citadels, mounts, shadow and equipment, raise dead, subversion and other special spells; faithful AI difficulty options; fixture-driven parity suite.
- MB04: bespoke full creature/wizard pixel sprite atlas, richer woodland/ruins, spell FX, animation and sound, 3D performance profiles; test screenshot layout, no colour-only information, reduced motion.
- MB05: audit every clause of ACCESSIBILITY.md; verify one/two-switch full play path including cancel, pause/help, reset and exit, speech wait, park, reverse, brake, pointer and mobile, responsive fixed screens, save reload, no-fail optional mode (separate from original rules), cross-origin Hub integration, physical switch playtest. Consider separately gated editor. No release claim before these tests.

## MB01 deviations
Spell and creature subset only; provisional stat values and simplified AI, movement, casting and resistance. No mounts, engagement rolls, terrain spells or special magic yet. A player cannot access enemy illusion truth or hidden spells. CPU difficulty currently changes decision noise only. Browser and hardware verification pending. The standalone cross-origin storage boundary and communication speaker workers are not resolved. Original mode retains elimination; optional accessibility difficulty/no-fail work is later.
