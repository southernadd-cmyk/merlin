# Merlin's Greatest Battle

A single-human-player browser adaptation of Julian Gollop's 1985 Chaos: The Battle of Wizards. Player one is always Merlin; 1–7 computer wizards are opponents. Original medieval pixel art, orthographic Three.js presentation, and a separate switch-accessible command deck.

**MB02: original numeric spell catalogue and complete summon roster; not yet a complete port or accessibility-certified release.** See [rules and acceptance plan](docs/BUILD_PLAN.md). No original game code or art is included. Not affiliated with or endorsed by the original creator or Benny's Hub.

Run a static server from this folder, then open index.html. The Three.js module is pinned to 0.170.0 via jsDelivr; a text and Canvas fallback keeps gameplay available if WebGL or the module fails. Node 22: `node --test tests/*.test.mjs`.

Accessibility target: [Benny's Hub ACCESSIBILITY.md](https://github.com/NARBEHOUSE/Narbehouse.github.io/blob/main/bennyshub/ACCESSIBILITY.md). Shared scan and speech modules retain their upstream MIT licence. Space advances; Enter selects; Auto Scan provides one-switch access. Physical hardware and complete browser journeys remain release gates.
