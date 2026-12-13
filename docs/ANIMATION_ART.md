# Authored animation artwork specification
Use the approved character atlas as the visual reference. Each PNG is a single character and action. Transparent background, 96×96 cells, four rows in front/right/back/left order, ground anchor (48,90). No text or separators.
| Action | Columns | Sheet dimensions |
|---|---:|---|
| walk | 4 | 384×384 |
| fly | 4 | 384×384 |
| melee | 3 | 288×384 |
| ranged | 3 | 288×384 |
| cast | 4 | 384×384 |
| death | 4 | 384×384 |
Use genuinely distinct poses, keeping the same silhouette, colour palette, equipment and scale. Name files anim-character-action.png; register each under the exact roster name in animation-manifest.json. Start with eight wizards casting and humanoids walking/attacking. Banks may be added incrementally. Missing art retains approved directional sprites and existing transforms. Do not claim authored frames exist until supplied and visually checked.
Example: {"cell":96,"banks":{"Merlin":{"cast":"anim-merlin-cast.png"}}}
