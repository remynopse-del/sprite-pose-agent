# Val Spritefy M3 — local generation bridge

Status: implementation added; runtime validation still required.

## What this milestone adds

- A dedicated ComfyUI workflow that uses the approved collage crop as the image-to-image source.
- The original identity photo is uploaded separately and used as IP-Adapter conditioning.
- A browser Generate sprite action on each approved crop.
- Per-crop result preview and PNG download.
- Returned ComfyUI prompt/job ID and seed are shown in the status message and recorded in the export manifest.
- COMFY_URL and PORT can be configured through environment variables.

## Important technical choice

The crop is encoded with the workflow VAE and supplied as the KSampler latent input. This makes the crop the source of the pose, clothing, silhouette and camera view. The IP-Adapter reference remains the identity photo. The OpenPose ControlNet branch is bypassed in this first integration because the crop is not an OpenPose skeleton map. Do not pass the raw collage crop into an OpenPose ControlNet input and describe that as pose-landmark conversion.

The crop is fitted into a transparent square canvas before upload so its aspect ratio is preserved. The workflow then renders at the selected square output size. Check for unwanted background pixels and silhouette distortion during review.

## Run locally

1. Install and configure the existing ComfyUI setup and its required checkpoint, VAE, IP-Adapter Plus nodes/models and PixelSnapper node.
2. Start ComfyUI locally, normally at http://127.0.0.1:8188.
3. From the repository folder, start the app server with node server.mjs (or the existing start-local.cmd on Windows).
4. Open http://127.0.0.1:4173/studio.html.
5. Upload the target collage and original identity photo, crop one view, then select Generate sprite on that crop.
6. Review the output. Download the generated PNG from that crop's result card.

Optional environment configuration:

- COMFY_URL — ComfyUI base URL; defaults to http://127.0.0.1:8188.
- PORT — local app port; defaults to 4173.

## Current limitations — do not mistake this for cloud production

- This is a local prototype. The server intentionally binds to loopback (127.0.0.1) and has no public authentication, hosted GPU worker, multi-user isolation, persistent job database, or cloud storage expiry.
- The endpoint waits synchronously for ComfyUI to finish. It returns the ComfyUI prompt ID and seed after completion; it does not yet expose a separate polling/status endpoint or cancellation control.
- Identity transfer uses the existing IP-Adapter Plus baseline. PuLID and InstantID have not been benchmarked or wired in.
- The target crop is used as img2img source with a tunable denoise amount. There is no pose-landmark extraction, MMPose/MediaPipe adapter, or independent OpenPose conditioning in this milestone.
- The style slider adjusts the prompt instruction tier; it is not a separately trained style model or mathematically independent style-conditioning model.
- Transparent-background removal is not included in this route yet. The result must be checked before use as a game sprite.
- A Pages deployment of studio.html is static only; the generation API is available only when the page is served by this Node server.
- No generated output, model compatibility, visual likeness, or runtime success is claimed until the local workflow has been run and inspected.

## Acceptance test

- [ ] Server starts and reports the expected local URL.
- [ ] ComfyUI status is reachable at the configured URL.
- [ ] One crop and one identity photo upload successfully.
- [ ] One generation completes and the output preview appears.
- [ ] Clothing and silhouette remain from the target crop.
- [ ] Face/identity cues come from the separate identity photo.
- [ ] Output size, seed, and job ID are recorded.
- [ ] PNG download opens and has the expected dimensions.
- [ ] Failure messages are readable when ComfyUI is offline or a model/node is missing.

## Next engineering work

1. Run the acceptance test against the user's actual ComfyUI models and nodes; fix compatibility errors from the real environment.
2. Compare IP-Adapter Plus against PuLID and InstantID on fixed seeds and representative face angles.
3. Add an optional pose-landmark adapter only if img2img cannot preserve difficult poses adequately.
4. Add transparent alpha output and edge QA.
5. Convert the synchronous endpoint to queued jobs with progress, cancellation, limits and cleanup.
6. Only then deploy a secured cloud worker with authentication, private temporary storage, expiry, per-user quotas and cost controls.
