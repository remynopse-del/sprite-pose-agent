# Val Spritefy M4 — Cloud GPU deployment

Status: cloud adapter and deployment blueprint committed; external accounts and runtime deployment still need user setup.

## Architecture

- Browser: `studio.html`, upload/crop/review interface.
- App backend: Node service defined by `render.yaml`. It protects API calls with `VAL_SPRITEFY_ACCESS_KEY` and keeps `RUNPOD_API_KEY` server-side.
- GPU worker: RunPod Serverless `worker-comfyui`, using its `/run` and `/status/{job_id}` APIs.
- Workflow: target crop is VAE-encoded as the img2img source; original identity photo is separate IP-Adapter conditioning; DWPose extracts a pose map from the target crop and feeds OpenPose ControlNet.
- Optional alpha: BiRefNet background removal nodes can be included when the matching model is installed.

## A. Create the RunPod GPU endpoint

1. Sign in at https://www.runpod.io/console/serverless.
2. Create a Serverless template using the official `runpod/worker-comfyui` worker as the starting point.
3. Use a custom worker image/build containing the exact model and custom-node dependencies below. The stock SDXL/SD3/Flux examples do not contain the existing Sprite Pose graph's custom models and nodes by default.
4. Deploy an endpoint with minimum workers set to 0, a conservative maximum (start with 1), one GPU per worker, FlashBoot enabled where available, and a short idle timeout.
5. Copy the endpoint ID from its dashboard. Create a RunPod API key in account settings.

### Required worker dependencies

- ComfyUI base matching the RunPod `worker-comfyui` version.
- ComfyUI_IPAdapter_plus and its IP-Adapter Plus model files.
- ComfyUI ControlNet Auxiliary Preprocessors (`comfyui_controlnet_aux`) with DWPose models `yolox_l.onnx` and `dw-ll_ucoco_384.onnx`.
- The SD 1.5 checkpoint `DreamShaper_8_pruned.safetensors` (or update the workflow checkpoint node to the chosen compatible checkpoint).
- VAE `vae-ft-mse-840000-ema-pruned.safetensors`.
- OpenPose ControlNet `control_v11p_sd15_openpose_fp16.safetensors`.
- PixelSnapper custom node.
- For transparent output: the BiRefNet background-removal custom node and the exact matching model filename. Set `SPRITEFY_BG_REMOVAL_MODEL` to that filename if different.

Use the worker's documented custom image / ComfyUI-to-API path to package the dependencies. The worker accepts API-format workflow JSON and separate base64 input images; its async `/run` response is polled at `/status/{job_id}`. See the linked worker docs.

## B. Deploy the Studio backend

1. Open https://render.com/ and sign in with GitHub.
2. Create a new Blueprint and select this repository.
3. Select branch `feature/val-spritefy-cloud-runpod` while testing this PR. `render.yaml` defines the Node web service.
4. In the service environment settings, set `RUNPOD_ENDPOINT_ID` and `RUNPOD_API_KEY` using the values from RunPod.
5. Set `VAL_SPRITEFY_ACCESS_KEY` to a long, unique passphrase. Do not commit it to GitHub or put the RunPod key in the browser.
6. Deploy. Wait for the service health check at `/api/health` to pass.
7. Open the Render service URL. The root route opens Studio.

Render's free web service can sleep after inactivity. The first request may therefore take longer; upgrade only if you decide you need an always-on backend. RunPod GPU usage is separately billed.

## C. First cloud test

1. Open Studio on your phone using the Render URL.
2. Upload the target collage and the original identity photo.
3. Crop one complete pose and select Generate sprite.
4. Enter the Studio access passphrase when prompted.
5. Wait while the UI polls the cloud job. Inspect the returned sprite for face identity, clothing, pose, silhouette and alpha edges.
6. Download the PNG from its crop card.

## Security and cost controls

- RunPod API key is read only by the Node backend; it is never sent to the browser.
- Browser-to-backend requests require the separate Studio access passphrase.
- Input request body is capped; two base64 images are limited before forwarding to RunPod.
- Start with one maximum worker and scale only after measuring job duration and cost.
- RunPod Serverless charges per second while workers are active, including cold start and idle timeout. Set execution timeouts and usage/spend limits in RunPod.
- This initial app does not yet have multi-user accounts, durable job history, image retention controls, or a per-user quota system. Treat the access passphrase as private and do not share the URL publicly.
- Do not put API keys in GitHub files, HTML, query strings, screenshots, or chat messages.

## Known implementation limits

- The app service and GPU endpoint are not deployed by these commits. You must create the RunPod endpoint and Render service in your accounts.
- The cloud workflow requires the listed custom nodes and models; a stock worker image will fail until these are packaged.
- DWPose is wired into the workflow but still needs a real cloud execution test.
- BiRefNet node/model names vary by installation. Confirm the installed node and exact model name before enabling transparent output.
- Identity transfer is currently IP-Adapter Plus. PuLID and InstantID comparisons remain an evaluation milestone, not yet wired into this cloud graph.
- Pose/identity/style sliders are heuristics, not independently trained controls.
- Cloud jobs return image data to the browser. Persistent private object storage, signed download links, retention expiry, cancel UX, quotas, and audit logging remain follow-up hardening.

## Cost notes

RunPod Serverless is pay-per-second, with costs during cold start, execution and idle timeout. Start with scale-to-zero and one maximum worker. Check current GPU rates and storage charges in the RunPod console before deploying. Do not enable always-on workers until usage justifies it.

## Sources

- RunPod worker: https://github.com/runpod-workers/worker-comfyui
- RunPod deployment guide: https://github.com/runpod-workers/worker-comfyui/blob/main/docs/deployment.md
- RunPod pricing: https://docs.runpod.io/serverless/pricing
- DWPose node: https://github.com/comfyorg/comfyui-controlnet-aux
- Render Blueprint docs: https://render.com/docs/blueprint-spec
