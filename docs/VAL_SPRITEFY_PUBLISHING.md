# Val Spritefy publishing and first-run checklist

## 1. Publish the browser interface

The repository is public, but GitHub Pages has not yet been enabled for it. A workflow cannot create the Pages site with the repository's current Actions token permissions.

1. Open https://github.com/remynopse-del/sprite-pose-agent/settings/pages.
2. Under **Build and deployment**, set **Source** to **GitHub Actions**.
3. Open https://github.com/remynopse-del/sprite-pose-agent/actions/workflows/deploy-val-spritefy-studio.yml.
4. Select branch `feature/val-spritefy-best-animation-stack` and choose **Run workflow**.
5. Wait for the deployment job to finish. GitHub will show the exact published URL in the deployment environment.

The deployment includes:
- `/` — Val Spritefy Studio.
- `/animation-lab.html` — sprite-sheet slicing, preview and Godot export.
- `/backgrounds.html` — the existing background browser.

Do not use a guessed Pages URL as proof of publication; copy the exact URL shown by the successful deployment.

## 2. Enable AI generation

GitHub Pages hosts static files only. It cannot run the Node API or access a GPU worker.

For actual AI generation, deploy the existing Render Blueprint using `render.yaml`:

1. Create a Render Blueprint from this repository and choose the feature branch while testing.
2. Add the RunPod Serverless endpoint ID as `RUNPOD_ENDPOINT_ID`.
3. Add the RunPod API key as `RUNPOD_API_KEY` (secret; never commit it).
4. Set `VAL_SPRITEFY_ACCESS_KEY` to a unique long random passphrase.
5. Confirm the RunPod worker has the ComfyUI models and custom nodes listed in `docs/VAL_SPRITEFY_M4_CLOUD_DEPLOYMENT.md`.
6. Wait for `/api/health` to report `provider: runpod` and `accessProtection: true`.
7. Open the Render service URL for the full same-origin Studio + cloud generation experience.

The Render backend keeps the RunPod API key server-side. Do not put it in browser JavaScript, GitHub files, or chat messages.

## 3. Validate the first character

- Import the collage and separate identity photo.
- Crop and approve a complete pose.
- Generate one sprite using the cloud worker.
- Review face likeness, body silhouette, clothing, pose and transparency.
- Export a single directional strip.
- Open Animation Lab, import the strip, inspect all frames and export the Godot ZIP.
- Open `SpritefyCharacter.tscn` in the target Godot 4 project and test movement/animation in a scene.
