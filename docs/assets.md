# Asset manifest

## Kenney Hexagon Kit

- Source: <https://kenney.nl/assets/hexagon-kit>
- Version: 2.0
- License: Creative Commons CC0 1.0
- Downloaded: July 14, 2026
- Runtime location: `public/models/kenney/hexagon-kit`

The complete browser-ready GLB set is included so the island can be restyled with the pack's terrain, river, path, building, and unit variants without another import. The source archive's FBX, OBJ, previews, and alternate color-map images are not runtime assets.

Currently referenced models include grass, forest, hill, stone, water, path, castle, village, archery, cabin, farm, market, mill, mine, sheep, wizard, and tower assets. Goblins, slimes, the rune gate, and magical projectiles are lightweight Three.js geometry because this terrain pack does not include creatures.

The 23 models the game loads, listed in `src/scene/assets/modelPaths.ts`, are 517 KB instead of the kit's 741 KB. They leave out two things the game never reads: the tangents, which only a normal map uses, and the windmill's animation. The other files are as Kenney made them. After you add a model to that list, run this, or a unit test fails:

```bash
bun run models
```

Attribution is not required by CC0. This project voluntarily credits Kenney for the prototype assets.

## Pictures of the pieces

`public/pieces` holds one picture each of the rune tower, the goblin, the slime, the rune gate, and the castle, 35 KB in all. They show the scene's own pieces from the landscape camera, in the scene's light, on a clear ground, about twice as large as a 1728-pixel window draws them. The interface uses them beside words, so the page shows them before the 3D models load.

Take them again after you change how one of those pieces looks:

```bash
bun run pictures
```

It builds the page in `tools/pieces`, opens it in Playwright's Chromium, and saves what it shows. Each picture is as large as `src/ui/pictures.ts` says, so give a piece that changes shape a new width or height there.

## Nunito

- Source: <https://github.com/googlefonts/nunito>
- Version: 3.602
- License: SIL Open Font License 1.1, in `public/fonts/nunito-license.txt`
- Runtime location: `public/fonts/nunito.woff2`

The file is the variable font, weights 200 to 1000, cut down to printable ASCII, the en dash, the right single quote, and the ellipsis. fontTools cuts it from the source file:

```bash
pyftsubset Nunito.ttf --unicodes=U+0020-007E,U+2013,U+2019,U+2026 \
  --layout-features=tnum,kern --flavor=woff2 --output-file=nunito.woff2
```

## Unused files

The previous Tower Defense Kit files remain in `public/models/kenney/tower-defense` as unused prototype history; no active scene path references them.
