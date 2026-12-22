# Val Spritefy — integrated animation stack

Status: browser-side Animation Lab added on `feature/val-spritefy-best-animation-stack`. It has not yet been runtime-tested in a real browser or Godot project.

## Product pipeline

1. **Identity and target appearance — Val Spritefy Studio.** Keep the identity photo separate from the target pose/costume reference. Generate and approve each view before animation.
2. **Motion generation — optional providers.**
   - [Sprute](https://github.com/sprited-ai/sprute): best fit for generating 8-direction idle/walk/run sprite strips from a text or image reference. It is a separate Python/CUDA tool, not embedded in this browser app. Its published setup is demanding and tested on a high-end NVIDIA GPU; treat it as an optional cloud/local worker.
   - [ComfyUI](https://github.com/comfyanonymous/ComfyUI): keep the existing identity-conditioned generation path and use its pose/control workflows for custom actions.
   - [Spiffy Asset Studio](https://github.com/JaySpiffy/GameAssetStudio): evaluate as a separate creation studio for more action types, pose editing and rig-driven output. It is beta; do not make it a required dependency until version, model licences, hardware and export compatibility are tested.
3. **Frame editing — optional SpriteSage.** [SpriteSage](https://github.com/keystoneintelligence/spritesage) is a separate Windows desktop editor with timeline and Godot 4 export. It is GPL-3.0, so it is not copied or bundled into this repository. Use it only as an optional artist hand-off.
4. **Final packaging — Animation Lab.** Open `animation-lab.html`. Import one combined sprite sheet, or select multiple directional strip PNGs with matching width/frame height. Set columns, rows, FPS, row naming and cell inset; slice and inspect frames; export a ZIP containing transparent PNGs, a Godot 4 `SpriteFrames.tres` resource and a JSON manifest.

## Why these tools are not merged as source code

The projects have different runtimes and licences. Sprute is a CUDA/Python generator; SpriteSage is a GPL-3.0 Windows editor; Spiffy is an evolving MIT-licensed studio with model/add-on licence boundaries; ComfyUI is a node runtime. Copying their source into this app would not make them interoperable and could create licensing and deployment problems. Val Spritefy uses stable file/API boundaries instead.

## Current Animation Lab behaviour

- Local browser processing; source images are not uploaded by the Animation Lab.
- Supports one combined sheet or multiple row strips of equal width and height.
- Grid slicing, frame thumbnails, selected-frame inspection and row playback.
- Exports each cell as a PNG and builds a Godot 4 SpriteFrames resource.
- Exports settings and frame paths in `manifest.json`.

## Known limitations / required validation

- Multi-file import assumes each selected file is one full row strip with identical pixel dimensions. It does not infer frame counts or align mismatched strips.
- Grid slicing assumes evenly sized cells. Irregular spacing, trim offsets and per-frame pivots need a future advanced packing/import mode.
- The generated Godot resource must be opened in the target Godot 4 version and tested with an AnimatedSprite2D before release. Pivot/baseline selection is recorded in the manifest; the current SpriteFrames resource does not bake per-frame pivot offsets.
- The Animation Lab does not run Sprute, SpriteSage, ComfyUI or any model itself. These are optional upstream tools; model weights are not included.
- No claim is made that a cloud GPU worker is deployed or that model compatibility has been tested.

## Acceptance checklist

- [ ] Run `tests/animation-lab-smoke.mjs` in Chromium through GitHub Actions; it tests a combined sheet, multiple direction strips, mobile layout, playback and ZIP contents.
- [ ] Open `animation-lab.html` in a current desktop and mobile browser.
- [ ] Import a single combined sheet and preview every row.
- [ ] Import multiple equal-sized directional strips and verify row order.
- [ ] Export ZIP and verify PNG alpha and frame dimensions.
- [ ] Open `SpritefyCharacter.tscn` and `SpriteFrames.tres` in the project's Godot 4 version.
- [ ] Assign it to AnimatedSprite2D and verify row animations, FPS and looping.
- [ ] Test the final export in the target game scene on desktop and Android.
