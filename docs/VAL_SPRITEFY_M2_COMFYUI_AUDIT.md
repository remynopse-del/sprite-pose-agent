# Val Spritefy M2 — ComfyUI integration audit

Status: design and compatibility audit; no cloud worker or live generation endpoint has been connected by this change.

## What already exists and should be reused

The current `main` branch of `sprite-pose-agent` already has a Node HTTP server and a ComfyUI API workflow:

- `POST /api/comfy/generate` accepts a pose image and a reference image.
- The server uploads both images to ComfyUI, loads `workflows/pose-controlnet-api.json`, queues it through `/prompt`, polls `/history/{prompt_id}`, and retrieves the output through `/view`.
- The workflow uses IP-Adapter Plus for reference-image conditioning and OpenPose ControlNet for pose conditioning.
- It already has a PixelSnapper finishing stage, optional BiRefNet background removal, and output scaling.
- The browser app's existing `renderFrame()` sends a rendered pose guide and its single character reference to that endpoint.

This is the best starting point. Do not create a second ComfyUI server, a second queue implementation, or a second sprite-sheet renderer.

## Critical gap for Val Spritefy

The existing browser app is a pose-template animator. Its generation path uses a generated skeleton pose image plus one reference image. Val Spritefy has a different source contract:

1. Original identity photo — face, visible hair and complexion identity.
2. Approved collage crop — target pose, clothing, silhouette, view and style.

The existing backend already accepts two image inputs, so the first integration should pass the approved collage crop as the pose/target image and the original photo as the identity reference. It must not replace the crop with a generic skeleton image. A later optional pose-landmark stage can derive ControlNet inputs from the crop without changing the crop's authority over costume and silhouette.

## Integration rules

- Keep the collage crop and identity photo as separate named inputs.
- Preserve the original source images and crop rectangle; never overwrite them.
- Keep identity weight, pose/control strength, and style strength independent.
- Keep the collage's clothing and silhouette authoritative. For the current reference, retain the black top, grey leggings and shoes; do not import clothing from the identity photograph.
- Start with one crop, one generation, and a fixed seed. Do not batch six views until the first result is visually approved.
- Return a job ID/status and output metadata; avoid holding a single HTTP request open for a long render.
- Configure ComfyUI URL through environment configuration. Do not hard-code a localhost-only endpoint for a hosted worker.
- Require an authenticated backend and private temporary image storage before any public/cloud deployment. Never expose an unauthenticated ComfyUI API.
- Keep model and custom-node choices configurable. IP-Adapter Plus is the existing baseline; test PuLID and InstantID as alternatives rather than assuming they are drop-in replacements.
- Treat face-similarity metrics as advisory. Human visual review remains the acceptance gate.

## Fork / repository audit: keep, optional, defer, or remove from the critical path

| Repository / component | Decision | Reason |
|---|---|---|
| `sprite-pose-agent` | KEEP — primary app | Already has browser UI, ComfyUI server path, pose controls, generation, preview and export. |
| `ComfyUI` | KEEP — generation runtime | The existing API workflow already uses it. |
| `ComfyUI-Manager` | KEEP — operations only | Useful to install/update nodes; it is not part of the browser runtime. |
| `mmpose` | OPTIONAL | Useful only if crop-derived pose landmarks improve pose conditioning; not required for the first image-to-image test. |
| `mediapipe` | OPTIONAL / fallback | Lightweight landmark option; do not run alongside MMPose without a measured need. |
| `Segment-and-Track-Anything` | DEFER | Full tracking is unnecessary for six static collage crops. Use a simpler segmentation adapter first. |
| `Inpaint-Anything` | OPTIONAL correction tool | Useful for local mask/inpaint repair, not the first transformation stage. Its legacy branch has dependency risk; inspect its modernized branch separately before adopting. |
| `rembg` | OPTIONAL fallback | Keep only if ComfyUI's existing BiRefNet removal is unavailable or fails edge QA. Avoid two background-removal stages by default. |
| `GFPGAN` | DEFER | Face restoration can alter identity and create an over-smoothed face; only test as an opt-in correction after comparison. |
| `Real-ESRGAN` | OPTIONAL final upscale | Not needed when generation resolution and final scaling are already adequate. |
| `Pixelorama` / `LibreSprite` | KEEP as optional hand-off | Useful for manual pixel-art cleanup and animation authoring; not required for the initial illustrated sprite output. Choose one as the default editor rather than integrating both. |
| `Pixelorama-MCP` / `LibreSprite-MCP` | DEFER | MCP control is unnecessary until there is a concrete automated editing workflow. |
| `sprite-sheet-helper` / `video2spritesheet` | DEFER | The primary app already has sheet export/triage. Adopt only if a measured export gap remains. |
| `sprite-tools` / `Besprited` | REVIEW BEFORE USE | Potentially overlapping sprite utilities; do not add them to the runtime until a specific missing function is identified. |
| `AI-Sprite-Animation` | DEFER to M4 | Downstream Unity animation/rigging package, not a collage splitter or browser-side generation service. |
| `MultiFace-AI-Studio.` | REMOVE FROM THIS PROJECT'S CRITICAL PATH | Separate Android face-processing app; it does not solve the collage/pose workflow and adds unrelated build/dependency surface. Keep its repository intact. |

"Remove" here means remove from the Val Spritefy dependency plan only. No repository, fork, branch, file, or GitHub setting has been deleted.

## M2 acceptance checks

1. One approved crop and one identity image can be submitted as distinct inputs.
2. The generated image is returned with a stable job/output identifier.
3. The result retains the crop's pose and clothing while taking identity cues from the photo.
4. Identity, pose and style controls are independent.
5. The original crop, original photo and generation settings remain traceable.
6. A failed job returns a readable error and does not silently mark the view approved.
7. No cloud deployment is considered ready until authentication, queue limits, storage expiry and cost controls exist.

## Not yet implemented

This audit does not claim that the new Val Spritefy page is connected to the existing generation endpoint. The current endpoint is local-ComfyUI-oriented, uses IP-Adapter Plus, and returns a data URL after a synchronous render. A separate integration change must wire the crop UI to the endpoint and evolve the request/response contract before cloud deployment.


## Additional owned forks checked

These are also present in the connected GitHub account and were checked for fit:

| Fork | Upstream | Decision for Val Spritefy | Why |
|---|---|---|---|
| `PowerPaint` | `open-mmlab/PowerPaint` | OPTIONAL M3 | Could provide masked region replacement, but overlaps the correction role already covered by ComfyUI inpainting nodes and IOPaint. Choose one correction backend after a quality test. |
| `IOPaint` | `Sanster/IOPaint` | OPTIONAL M3 | Useful standalone inpainting UI/service. Do not add beside PowerPaint unless it provides a demonstrably better correction or mask workflow. |
| `ProPainter` | `sczhou/ProPainter` | DEFER | Video object removal/inpainting is not needed for static collage views; revisit only for video-reference cleanup. |
| `Segment-and-Track-Anything` | `Varun-sai-500/Segment-and-Track-Anything` | DEFER | Video tracking is excessive for a static six-view collage; use single-image masks first. |
| `mediapipe` | `google-ai-edge/mediapipe` | OPTIONAL | Useful for lightweight landmarks, but redundant with MMPose if both are deployed. Select one based on measured landmark quality and install size. |
| `Sports2D` | `davidpagnon/Sports2D` | DROP FROM CORE | Sports biomechanics/pose analysis is not needed when the collage itself is the pose authority. |
| `FramePack` | `lllyasviel/FramePack` | DROP FROM CORE | Video generation is unrelated to the first static sprite conversion stage. |
| `HunyuanVideo` | `Tencent-Hunyuan/HunyuanVideo` | DROP FROM CORE | Large video-generation stack; not needed for static multi-view sprite transformation. |
| `game-assets-maker` | `hyhy111/game-assets-maker` | REVIEW / OPTIONAL | Generic asset generation may overlap the current app; only adopt a specific missing export feature. |
| `Jiggle-Physics-Workflow` | user-owned repository | DEFER to animation stage | Secondary physics/animation workflow; not required for collage segmentation or likeness. |
| `ShimejiStudio2D` | user-owned repository | DEFER to animation stage | Desktop companion/character behaviour project, not the image transformation backend. |

### What "remove" means in this audit

No forks have been deleted or changed. The recommendations remove tools from the *Val Spritefy runtime/dependency plan* where they add no value, duplicate an existing capability, or belong to a later milestone. Keeping the upstream forks in GitHub preserves the option to revisit them without loading their dependencies into the application.
