# Sprite Pose Agent

Current version: **v1.3.1**

A web-based foundation for turning one supplied character image into coherent animation frames and exportable sprite sheets.

The first prototype focuses on the core workflow: upload a character, choose an animation template, adjust its canonical skeletons over the reference, preview timing, and export a sprite sheet plus structured metadata. The initial library includes idle, walk, run, jump, crouch, crawl, hurt, death, and get-up sequences. Prop-heavy and multi-character WW1 motion will arrive later as richer optional pose packs.

## Run the prototype

No package installation or build step is required.

1. For pose planning only, open `index.html` directly in a modern browser.
2. For local ComfyUI generation on Windows, double-click `start-local.cmd`, then open `http://127.0.0.1:4173`. The command window stays open so startup errors remain visible. Alternatively run `node server.mjs`.
3. Upload a PNG, WEBP, or JPG character reference.
4. Build and preview the walk animation plan.
5. Select a frame and drag its pose joints over the character reference.
6. Use **Apply proportions forward** to carry bone lengths and root placement into subsequent frames without changing their walk-cycle angles.
7. Use **Copy pose to next** when the next frame should begin as an exact duplicate of the current edited pose.
8. Alternatively mark two or more edited poses as keyframes, then use **Create in-betweens** to interpolate editable frames between them.
9. Export the edited pose-study sheet or JSON metadata.

The current renderer establishes editable joint mapping, template schema, baseline, pivot, playback, export, and a local ComfyUI path. The Comfy workflow combines IP-Adapter Plus character conditioning with OpenPose ControlNet and starts from a fresh latent canvas.

The uploaded reference is automatically cropped around the character, squared, and placed on a neutral background before IP-Adapter sees it. Structured fields put essential costume and equipment traits before art direction and pose language. Identity modes alter both IP-Adapter timing and embedding behaviour; the fine-tune slider adjusts its weight.

The **Pose strength** control adjusts OpenPose ControlNet independently.

The optional **Pixel Snapper finish** quantizes each completed frame to a selected palette after generation. This is a deterministic finishing stage, rather than relying on a diffusion prompt alone to imitate pixel structure.

**Transparent Unity PNG** uses ComfyUI's native BiRefNet background-removal nodes to create a real alpha channel after generation. The control enables automatically when a compatible model is present in `ComfyUI-Shared/models/background_removal`. Prompting for a plain background is still useful, but is not treated as a substitute for segmentation.

The final stage scales every frame to an exact square Unity sprite size: 16, 32, 64, 128, or 256 pixels. Generation remains high resolution for anatomy and equipment construction. Pixel-finished frames use nearest-neighbour reduction; illustrated frames use Lanczos reduction. Detailed full-body characters are best developed at 128 or 256 pixels before testing smaller silhouettes.

Rendered images are retained against their frame for the current browser session, appear as timeline thumbnails, and replace pose guides in sprite-sheet export. **Render all missing frames** processes the remainder of the sequence one at a time.

## Sprite Sheet Lab

Open `sheet-lab.html` from the main source panel to process generated cyan-background sheets without involving ComfyUI. The lab provides:

- automatic corner sampling and adjustable chroma-key tolerance;
- configurable grid rows and columns;
- detection and removal of long ground lines;
- largest connected-subject isolation to discard small generator artefacts;
- warnings for frames touching cell edges or containing another large component;
- click-to-keep/reject frame triage;
- a live approved-frame animation player with row filtering and adjustable FPS;
- shared scale and bottom-baseline alignment;
- onion-skinned comparison with the previous approved frame;
- mouse-drag and keyboard frame nudging with visible per-frame offsets;
- baseline or centre pivot locking plus a drift trail for alignment QA;
- responsive source viewing that expands around the loaded sheet;
- optional global connected-figure detection that re-registers separated figures into evenly spaced cells;
- nearest-neighbour output scaling, safe cell margins, and transparent edge-colour extrusion to reduce runtime texture bleeding;
- transfer of the approved preview row into Motion Study for skeletal overlay and further triage;
- transparent PNG export at 16, 32, 64, 128, or 256 pixels per cell.

Clean regular strips are the best inputs. Overlapping characters cannot be reconstructed automatically and should be rejected or regenerated.

## LoRA foundation

A project-specific LoRA is the planned route to a repeatable WW1 visual language and consistent cast.

1. Establish one target sprite resolution, palette range, outline treatment, camera angle, and proportion guide.
2. Build a rights-cleared training set for each reusable character or uniform family. Prefer 20–40 clean images covering the same identity from varied poses and angles.
3. Caption stable identity traits separately from changeable pose, view, and action traits.
4. Reserve a unique trigger token for each character or uniform family.
5. Keep a small validation set out of training and compare it on fixed seeds and canonical pose controls.
6. Train the style LoRA separately from character LoRAs where possible. This lets the app combine a shared WW1 game style with different soldiers.
7. Add the selected LoRA to the Comfy workflow between checkpoint loading and IP-Adapter/OpenPose conditioning.

Do not train on artwork unless its licence and provenance permit model training and derivative use.

## Release identification

The current release number is shown in the page header, browser title, and footer. `version.json` is the source of truth when the app is served over HTTP. The HTML also embeds the same number as a fallback and adds it to CSS and JavaScript URLs for cache busting. Update all four occurrences together when publishing a new release.

## Current structure

```text
index.html                  Browser application
styles.css                  Responsive visual design
app.js                      Upload, pose preview, playback, and export
pose-library/walk.json      Versioned canonical walk metadata
references/                 Research notes only; no copyrighted assets
```

## Product principles

- Preserve character identity, silhouette, palette, proportions, and style.
- Drive generations from structured pose templates rather than prompts alone.
- Align every frame to a common baseline and stable pivot.
- Keep frame-level review and regeneration central to the workflow.
- Hide image providers behind a stable generator interface.
- Keep uploaded images local until the user explicitly starts generation.

## Shimeji Character Forge (new foundation)

This branch adds an identity-first Shimeji workflow foundation. Open [angel-workflow.html](angel-workflow.html) for Angel's download links and end-to-end build checklist, [angel-cutout-importer.html](angel-cutout-importer.html) to import Angel's six transparent cutouts as aligned rig layers, [shimeji-forge.html](shimeji-forge.html) for the reference/identity workspace, [rig-editor.html](rig-editor.html) for the draggable 17-joint skeleton, [part-mask-editor.html](part-mask-editor.html) to define protected body-part polygons, [layer-exporter.html](layer-exporter.html) to extract original-pixel transparent PNG layers, [rig-preview.html](rig-preview.html) to composite those layers and preview parent-child hierarchical transforms, and [shimeji-pack-exporter.html](shimeji-pack-exporter.html) to create a local Shimeji-Desktop-target ZIP with individual PNG poses and XML. Read [the integration architecture](docs/SHIMEJI_CHARACTER_FORGE_ARCHITECTURE.md).

The non-negotiable rule is that the Shimeji must remain recognisably the same person or character as the source, especially in the face and body proportions. The mask editor now supports separate upper-arm, forearm, hand, thigh, lower-leg and foot polygons on both sides, alongside face, hair, torso and accessories. The layer exporter clips each region from the approved master image and keeps full-canvas alignment. The rig preview loads the layer manifest, rig JSON and PNG layers, validates the bone tree, then propagates joint-local rotations and offsets through parent-child connections. Its timeline can capture joint keyframes, interpolate joint angles and offsets, play a preview, loop playback, and display previous/next keyframes as onion-skin ghosts. It includes editable starter keyframe templates for idle/breathing, walk, run and jump/land, and exports/imports `shimeji-forge-animation/1` JSON. Attached layers follow their mapped joint's world transform; the face is locked to the head joint and has no independent transform. It can export a composite PNG and a reusable hierarchical pose JSON. Original layer pixels are reused without redraw. Segmented limb layers now attach to shoulder, elbow, wrist, hip, knee and ankle joints, allowing articulated rigid-segment motion. The artwork is not mesh-deformed; overlapping polygons can still create doubled pixels or seams. The rig preview now includes a sampled source-alpha overlap diagnostic that reports pairs of layers sharing source pixels; this is a warning aid, not automatic seam repair or proof that joints are gap-free. It also provides starter idle/breathing, walk, run and jump/land templates, basic timeline QA (keyframe timing, transform completeness, face mapping and extreme offsets), and sprite-sheet PNG export at selectable FPS with a separate frame-coordinate manifest. Export is capped at 120 frames, 8192 px per sheet side and 64 million total pixels. The sprite-sheet export remains available for visual review. The new `shimeji-pack-exporter.html` consumes the layer manifest, rig, animation JSON and PNG layers to generate individual pose PNGs, `conf/actions.xml`, `conf/behaviors.xml`, identity metadata and a ZIP. It targets the Shimeji-Desktop Mascot XML schema and converts milliseconds to 40 ms ticks. It is an early minimal pack builder. The exporter now runs a browser-side XML preflight against the discovered ShimejiStudio2D parser contract (direct Action/Animation/Pose nesting, matching behavior/action names, referenced PNG basenames, numeric anchors/velocities and positive 40 ms duration ticks). This validates generated structure only; actual ZIP import, runtime playback, physics, direction-specific art and visual seam/likeness review are still unverified. The current action builder samples four portions of the supplied timeline as Idle/Walk/Run/Jump; it does not yet understand independently authored action timelines. Legacy whole-limb masks remain importable and should be cleared after replacement with segmented masks.

## Forge contract tests

Run `node --test tests/forge-contract.test.cjs` from the repository root to check inline JavaScript syntax, articulated mask IDs, rig joint mappings, Angel fallback-layer compatibility, exporter contract markers and workflow links. `.github/workflows/forge-check.yml` runs the same checks on pushes to the feature branch and pull requests to `main`. The pack exporter also verifies ZIP directory records, file names, CRC32 values and payload bytes before offering the download. These are source-contract and archive-integrity checks, not browser rendering, real ZIP-reader extraction, runtime-import or Android end-to-end tests.

## Next milestone

Create and validate the first rights-cleared WW1 pixel-art style dataset, train a small SD 1.5 LoRA, and expose LoRA selection and strength in the existing local generator interface.

## References

- [Spritesheets.ai](https://www.spritesheets.ai/)
- [AutoSprite](https://www.autosprite.io/)
- [AutoSprite documentation](https://www.autosprite.io/docs/how-to-use)
- [The Spriters Resource](https://www.spriters-resource.com/) — visual research only; do not redistribute or train on copyrighted assets without permission.
- [Eadweard Muybridge human animation studies](https://commons.wikimedia.org/wiki/Category:Eadward_Muybridge_animations_of_humans) — verify the licence on each individual file.
- Richard Williams, *The Animator's Survival Kit* — principles reference only; do not reproduce copyrighted text or diagrams.
- [Animation reference method](docs/ANIMATION_REFERENCE_METHOD.md)
