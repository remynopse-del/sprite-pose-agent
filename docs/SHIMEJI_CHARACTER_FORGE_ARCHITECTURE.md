# Shimeji Character Forge — Integration Architecture

Status: identity workspace, rig editor, segmented part-mask editor, original-pixel layer exporter, hierarchical rigid-part preview, keyframe timeline, sampled alpha-overlap diagnostics and an early Shimeji-Desktop-target ZIP exporter. Mesh deformation, automated seam repair and ShimejiStudio2D runtime verification remain pending.

## Non-negotiable product rule: preserve reference identity

The output must remain recognisably the same person or character as the supplied reference while being adapted into a Shimeji. This is the highest-priority acceptance criterion. It outranks animation count, animation complexity, generation speed, and decorative effects.

Preserve and measure:
- Face identity: facial outline, eye spacing/shape, brows, nose, mouth, jaw, cheeks, distinctive marks and expression cues.
- Head geometry: width, height, hairline, hairstyle, hair silhouette and head-to-body ratio.
- Body proportions: shoulder width, torso length, waist/hip relationship, limb lengths/thickness, hand/foot scale and overall silhouette.
- Costume identity: clothing cut, colours, patterns, accessories and distinctive details.
- Rendering identity: approved palette, outline weight, shading language and pixel density.

Shimeji adaptation is allowed to simplify rendering, shrink the character, exaggerate a cute/chibi silhouette, and alter pose/motion. It is not allowed to replace the face with a generic mascot face or silently redesign identifying traits. The user must approve the master Shimeji design before animation production.

A single photo cannot reveal hidden/back-side details. Mark unknown details as unknown; request additional views when needed rather than hallucinating them.

## Identity-first animation strategy

Use a hybrid pipeline with a deterministic rig as the default:
1. Analyse the supplied image(s), segment the subject, estimate landmarks, and create an editable identity/proportion profile.
2. Create a high-resolution master character and a Shimeji-style master sprite. Keep a protected face layer/crop and approved identity reference set.
3. Create a manually correctable rig with head, face, hair, torso, upper/lower arms, hands, upper/lower legs, feet, accessories and overlap masks.
4. Animate original approved pixels/art through the rig for ordinary motion. AI may propose pose/keyframe data, but the final rig renderer should render the same approved art.
5. Use AI redraw only for poses that cannot be solved by the rig (strong foreshortening, back views, unusual interactions); require frame review and identity QA before approval.
6. Generate in-betweens, align to a stable ground baseline/pivot, clean alpha, and export frames.
7. Run automated checks and a human approval gate. Never silently accept a low-likeness frame.

Do not promise literal pixel identity for real photographs converted into stylised artwork. The deterministic guarantee applies to reusing the approved artwork/pixels during rig rendering. The photo-to-master stylisation itself requires user approval.

## Repository integration map

Primary orchestration/UI foundation:
- `remynopse-del/sprite-pose-agent`: browser-first reference upload, pose planning, canonical skeleton editing, proportion propagation, keyframes/in-betweens, ComfyUI/IP-Adapter/OpenPose option, frame review, sheet lab. Extend this as the Character Forge UI/orchestrator rather than duplicating its working pose editor.

Identity-preserving animation engine:
- `remynopse-del/AI-Sprite-Animation`: use the deterministic pixel-part rig, shared rig renderer, grounding, stable pivot and original-pixel rendering as the core animation method reference. Its current package is Unity-specific and documented/tested on Windows/Unity 6000.6; do not assume it runs on Android or in the browser. Port the algorithm/data model into a browser-compatible renderer only after checking the source and licence. AI redraw remains optional/experimental.

Frame processing and validation:
- `remynopse-del/sprite-tools`: use for sheet lint, frame bleed/alpha fringe detection, duplicate removal, atlas packing, pivots, collision metadata, animation tags and export adapters. Its current CLI/MCP packaging status and AGPL components must be reviewed before bundling; prefer a subprocess/optional external integration until licensing and browser compatibility are clear.
- `remynopse-del/video2spritesheet`: optional source-video route for real motion references, matting, frame extraction, fixed bounds and pixel post-processing. It is a video/reference ingestion tool, not the main one-photo animation generator. Its GPL-3.0 / RVM dependency obligations must be respected.
- `remynopse-del/sprite-sheet-helper`: optional 3D/Blender route for users who supply or build a rigged 3D model, stable camera framing, animation capture and atlas export. It is desktop Tauri/Blender-oriented and must remain optional; it is not required for the normal photo-to-Shimeji path.

Destination/runtime:
- `remynopse-del/ShimejiStudio2D`: import and test generated ZIP packs, exercise actions/behaviours, and test characters in the Android-first shared world. Keep its Shimeji runtime separate from the generation pipeline. Use its current parser/format adapters and test harness as the export acceptance target.

Optional editing tools:
- LibreSprite / LibreSprite-MCP and Pixelorama can be optional manual frame-editing tools. Do not make them hard dependencies.

External references (not automatically bundled):
- Shimeji-Desktop / Shimeji-ee: format and behaviour compatibility reference; use its XML schema and real pack examples.
- Koaibo: editor UX reference for timeline scrubbing, frame reorder, anchors, onion skin, zoom and undo/redo. Adapt interaction ideas, not desktop-only implementation.
- react-shimeji core: candidate browser runtime for testing/preview; verify current version, compatibility, and MIT notice before adoption.
- web-mascot: affordance protocol reference only unless GPL-3.0 terms are deliberately accepted; do not bundle its CC-BY-NC-SA art.

## End-to-end pipeline contract

Input: one or more JPG/PNG/WEBP images; optional short video.
Output: standard Shimeji pack ZIP with transparent PNG poses, actions.xml, behaviors.xml, info/metadata, identity profile, animation manifest, QA report and source/provenance record.

Pipeline stages:
1. Import & consent/provenance.
2. Subject segmentation and image cleanup.
3. Face/head/body landmark analysis and uncertainty map.
4. Identity profile + measured proportion sheet.
5. Shimeji style conversion and master design approval.
6. Editable part segmentation, face protection and rig authoring.
7. Animation-template selection and pose/keyframe planning.
8. Rig rendering for each animation; AI-assisted redraw only when necessary.
9. Frame registration, stable pivot/baseline, alpha cleanup and atlas generation.
10. Resemblance/quality tests and human review.
11. Shimeji XML generation and ZIP packaging.
12. Import into ShimejiStudio2D and playback/behaviour verification.

## Identity QA gates

Every animation frame must be checked against the approved master, not only against the previous frame:
- Face crop similarity and facial landmark geometry.
- Head width/height and head-to-body ratio.
- Shoulder, torso, hip and limb proportion drift.
- Hair/costume/accessory consistency.
- Silhouette and source-art palette/detail retention.
- Baseline, pivot, scale and frame-bound stability.
- Alpha quality, clipping, duplicate/stuck frames, loop continuity and timing.

A frame that fails must be flagged for correction or regeneration. Do not average away identity failures in a high overall score. Face and proportion checks are hard gates; the user can override only after seeing the frame and its reference comparison.

Provide side-by-side reference/master/frame comparisons, zoomed face review, onion skin, frame-by-frame playback, accept/reject/regenerate, manual landmark and rig correction, and per-animation approval. Keep the original upload and approved master immutable; all generated work is versioned and reversible.

## Initial animation scope

Prioritise high-likeness, low-distortion actions first: idle/breathing, blink, subtle look, walk, run, jump, fall, land, get-up, sit, sleep, wave and climb. Expand to expressive and prop/social actions only after the initial identity gates pass. Each animation is independently regenerable.

## Android-first product requirements

- Responsive browser/PWA interface, usable on Android touchscreens.
- Local-first image handling and project persistence where feasible.
- Cloud/desktop GPU generation is optional and clearly indicated; no mandatory paid API.
- Lightweight browser-side preview, rig editing and export.
- Resumable jobs, progress/status, cancel/retry and per-stage outputs.
- No need for Blender in the ordinary 2D workflow.
- Export standards-compatible Shimeji ZIP and test it in ShimejiStudio2D.

## Licensing and integration policy

Before copying or bundling code/assets, inspect the exact repository licence, transitive dependencies, model licences and art licences. Preserve notices and attribution. Keep GPL/AGPL or non-commercial components isolated or optional unless the combined distribution is intentionally compatible. Never redistribute user-uploaded or third-party character art without rights.

## Milestones and acceptance criteria

M1 — Foundation: identity profile schema, import flow, master design approval, reference viewer and Android-responsive UI. Prototype present in `shimeji-forge.html`.
M2 — Master character and rig authoring: identity workspace is present; `rig-editor.html` loads an approved master image, provides a draggable 17-joint humanoid pivot template, and exports a normalised-coordinate JSON rig manifest. `part-mask-editor.html` adds manually drawn polygon masks for face, hair, torso, upper/lower arms, hands, upper/lower legs, feet and accessories, with the face locked as protected and JSON import/export. Legacy whole-limb masks are retained on import so users do not silently lose their previous work; clear them after authoring replacement segments. `layer-exporter.html` consumes the mask JSON and matching source image to extract full-canvas transparent PNG layers directly from the original pixels, plus a layer manifest with overlap order and face protection. It does not redraw/recolour the source. Polygon clipping is still approximate at boundaries; semantic pixel segmentation, hidden-pixel reconstruction, pivot calibration, deformation, animation, editable Shimeji conversion and versioned approval remain pending.
M3 — Part extraction and hierarchical preview: `layer-exporter.html` extracts each polygon region into a transparent full-canvas PNG from the approved source pixels. `rig-preview.html` loads the layer manifest, PNGs and `shimeji-forge-rig/1` JSON, validates the bone tree, computes world transforms from joint-local rotations/offsets through parent-child connections, and attaches each layer to a selectable joint. The face is locked to the head joint and receives no independent transform. It exports a composite PNG and `shimeji-forge-pose/2` hierarchical pose JSON. The mask editor now supports separate upper-arm, forearm, hand, thigh, lower-leg and foot regions. The preview maps these to shoulder, elbow, wrist, hip, knee and ankle joints, so local rotations propagate down the articulated chain while reusing each segment's original pixels. Legacy whole-limb IDs remain supported. This is rigid-segment articulation, not mesh/skin deformation; polygon overlaps can cause doubled pixels or seams, and hidden-pixel reconstruction, automated overlap cleanup and Shimeji ZIP export remain pending.
M4 — First animations: `rig-preview.html` now includes a basic keyframe timeline. Users can capture joint-local poses at millisecond timestamps, select/delete keyframes, interpolate joint angles by shortest angular path and offsets linearly, play the preview, and import/export `shimeji-forge-animation/1` JSON. This is a prototype authoring/playback tool, not yet a packaged Shimeji animation. The preview also includes a sampled alpha-overlap diagnostic across extracted layers; it reports shared source pixels but does not repair seams or certify gap-free joints. Timeline playback can loop, and onion-skin mode overlays the nearest previous and next keyframes at reduced opacity to help compare adjacent poses. Editable starter templates are available for idle/breathing, walk, run and jump/land. Basic animation QA checks keyframe timing, required joint transforms, protected face mapping and unusually large joint angles/offsets; these checks do not replace visual review. A sprite-sheet PNG exporter samples the timeline at selectable FPS and exports a separate frame-coordinate manifest, with conservative limits on frame count, dimensions and total pixels. This is an intermediate visual export only, not a Shimeji runtime pack. Blink, fall/get-up and land variants, frame-by-frame visual likeness/seam scoring, and XML/ZIP export remain pending.
M5 — Extended library: climb, sit, sleep, wave, drag/pickup and social/prop interactions.
M6 — Quality gate: automated likeness/proportion checks, alpha/sheet lint, manual review and reproducible reports.
M7 — Shimeji exporter (prototype present): `shimeji-pack-exporter.html` loads the matching layer manifest, rig, animation JSON and transparent PNG layers, validates dimensions/joints/keyframe transforms, samples the timeline into individual transparent PNG pose files, emits Shimeji-Desktop-target `conf/actions.xml` and `conf/behaviors.xml`, includes identity metadata and an export report, and packages the result as a ZIP using a small local ZIP writer (no server upload). Pose durations are converted from milliseconds to 40 ms ticks; the image anchor defaults to the rig root and is editable. The current minimal action builder samples four portions of one timeline into Idle/Walk/Run/Jump and uses conservative default velocities. This does not yet provide independent action timelines, full default interaction behaviours, direction-specific images, or validated ShimejiStudio2D import/runtime behaviour. The importer source was not available to verify its exact contract. Browser/Android end-to-end tests and a real target-runtime import remain required.
M8 — Integration and testing: connect optional video/3D/editing tools, real Shimeji pack tests, Android Chrome/PWA tests.

Definition of done for the first usable release: a supplied reference becomes an approved Shimeji master, produces idle/blink/walk/run/jump animations without obvious identity drift, passes face/body QA with manual approval, exports a valid Shimeji ZIP, and runs inside ShimejiStudio2D. A repo commit or static check alone does not count as end-to-end completion.
