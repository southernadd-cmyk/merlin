# Merlin's Greatest Battle

A single-human-player browser adaptation of Julian Gollop's 1985 Chaos: The Battle of Wizards. Player one is always Merlin; 1–7 computer wizards are opponents. Original medieval pixel art, orthographic Three.js presentation, and a separate switch-accessible command deck.

**MB03c: all 60 spell effects, mounted combat and original round limit implemented; rules parity and accessibility verification remain ongoing.** See [rules and acceptance plan](docs/BUILD_PLAN.md). No original game code or art is included. Not affiliated with or endorsed by the original creator or Benny's Hub.

Run a static server from this folder, then open index.html. The Three.js module is pinned to 0.170.0 via jsDelivr; a text and Canvas fallback keeps gameplay available if WebGL or the module fails. Node 22: `node --test tests/*.test.mjs`.

Accessibility target: [Benny's Hub ACCESSIBILITY.md](https://github.com/NARBEHOUSE/Narbehouse.github.io/blob/main/bennyshub/ACCESSIBILITY.md). Shared scan and speech modules retain their upstream MIT licence. Space advances; Enter selects; Auto Scan provides one-switch access. Physical hardware and complete browser journeys remain release gates.

## Third-party art

Selected tiles from [LPC Medieval Village Decorations](https://opengameart.org/content/lpc-medieval-village-decorations) by bluecarrot16 and contributing artists are used for the peripheral scenery and Magic Fire. The adapted art is CC BY-SA 3.0. Full author credits, source links and modifications are recorded in [LPC-CREDITS.txt](LPC-CREDITS.txt), also shipped with the playable game. The remaining custom creature and wizard sprites are unchanged.

Additional LPC artwork: Monsters, Birds and Fruit Trees supply the cobra, bat, ghost, blob, eagle and both magical woods. See LPC-CREDITS.txt for exact credits, selected licences and changes. The existing custom horse, other creatures and wizard sprites remain until appropriate complete LPC art is available.
