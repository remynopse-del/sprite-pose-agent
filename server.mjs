import http from "node:http";
import { readFile } from "node:fs/promises";
import { extname, join, normalize } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = fileURLToPath(new URL(".", import.meta.url));
const PORT = Number(process.env.PORT || 4173);
const COMFY = (process.env.COMFY_URL || "http://127.0.0.1:8188").replace(/\/$/, "");
const RUNPOD_ENDPOINT_ID = process.env.RUNPOD_ENDPOINT_ID || "";
const RUNPOD_API_KEY = process.env.RUNPOD_API_KEY || "";
const ACCESS_KEY = process.env.VAL_SPRITEFY_ACCESS_KEY || "";
const MIME = { ".html":"text/html; charset=utf-8", ".js":"text/javascript; charset=utf-8", ".css":"text/css; charset=utf-8", ".json":"application/json", ".png":"image/png" };

const json = (res, status, value) => {
  res.writeHead(status, { "Content-Type": "application/json", "Cache-Control": "no-store" });
  res.end(JSON.stringify(value));
};

async function readBody(req, maxBytes = 9 * 1024 * 1024) {
  const parts = []; let total = 0;
  for await (const part of req) { total += part.length; if (total > maxBytes) throw new Error("Upload is too large. Reduce image size and try again."); parts.push(part); }
  return Buffer.concat(parts);
}

function authorized(req) {
  if (!ACCESS_KEY) return false;
  const value = req.headers.authorization || "";
  return value === "Bearer " + ACCESS_KEY;
}

function requireCloudConfig() {
  if (!RUNPOD_ENDPOINT_ID || !RUNPOD_API_KEY) throw new Error("Cloud GPU is not configured yet. Add RUNPOD_ENDPOINT_ID and RUNPOD_API_KEY to the hosting service environment.");
}

function dataUrlToBase64(value) {
  if (typeof value !== "string" || !value.startsWith("data:image/")) throw new Error("Expected a valid image upload.");
  const comma = value.indexOf(","); if (comma < 0) throw new Error("Invalid image data.");
  return value.slice(comma + 1);
}

async function runpodRequest(path, options = {}) {
  const response = await fetch("https://api.runpod.ai/v2/" + RUNPOD_ENDPOINT_ID + path, {
    ...options, headers: { Authorization: "Bearer " + RUNPOD_API_KEY, "Content-Type": "application/json", ...(options.headers || {}) }
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data.error || data.message || "Cloud GPU request failed (" + response.status + ").");
  return data;
}

async function createCloudSpriteJob(payload) {
  requireCloudConfig();
  if (!payload?.targetCrop || !payload?.identityPhoto) throw new Error("Both the target crop and original identity photo are required.");
  const workflow = JSON.parse(await readFile(join(ROOT, "workflows", "val-spritefy-identity-transfer-api.json"), "utf8"));
  const targetName = "val-target-" + crypto.randomUUID() + ".png";
  const identityName = "val-identity-" + crypto.randomUUID() + ".png";
  workflow["46"].inputs.image = targetName;
  workflow["60"].inputs.image = identityName;
  workflow["64"].inputs.weight = Math.max(0.2, Math.min(1, Number(payload.identityStrength) / 100 || 0.75));
  const pose = Math.max(20, Math.min(100, Number(payload.poseStrength) || 90));
  workflow["45"].inputs.strength = pose / 100;
  workflow["50"].inputs.denoise = Math.max(0.3, Math.min(0.8, 0.85 - pose / 100 * 0.5));
  workflow["50"].inputs.seed = Number.isInteger(Number(payload.seed)) && Number(payload.seed) >= 0 ? Number(payload.seed) : Math.floor(Math.random() * Number.MAX_SAFE_INTEGER);
  const style = Math.max(20, Math.min(100, Number(payload.styleStrength) || 70));
  workflow["54"].inputs.text = "single full-body 2D game sprite, preserve the target crop exact pose, body silhouette, clothing, accessories and camera view, use the identity photo only for facial identity, visible hair and complexion, do not copy clothing or pose from identity photo, " + (style >= 80 ? "strictly preserve target crop illustration style and palette" : style >= 50 ? "closely match target crop illustration style and palette" : "use target crop as style reference with restrained interpretation");
  workflow["55"].inputs.text = "different clothing, changed pose, changed silhouette, changed camera angle, text, watermark, cropped body, duplicate person, extra limbs, malformed hands, blurry, low quality";
  const sizes = [256,512,768,1024]; const size = sizes.includes(Number(payload.outputSize)) ? Number(payload.outputSize) : 512;
  workflow["69"].inputs.width = size; workflow["69"].inputs.height = size;
  if (payload.transparentOutput) {
    workflow["66"] = { class_type:"LoadBackgroundRemovalModel", inputs:{ bg_removal_name:(process.env.SPRITEFY_BG_REMOVAL_MODEL || "BiRefNet-general") } };
    workflow["67"] = { class_type:"RemoveBackground", inputs:{ bg_removal_model:["66",0], image:["65",0] } };
    workflow["68"] = { class_type:"JoinImageWithAlpha", inputs:{ image:["65",0], alpha:["67",0] } };
    workflow["69"].inputs.image = ["68",0];
  }
  const targetBase64 = dataUrlToBase64(payload.targetCrop);
  const identityBase64 = dataUrlToBase64(payload.identityPhoto);
  if (targetBase64.length + identityBase64.length > 7_500_000) throw new Error("The two images exceed the cloud upload limit. Reduce their dimensions or quality and retry.");
  const result = await runpodRequest("/run", { method:"POST", body:JSON.stringify({ input:{ workflow, images:[{name:targetName,image:targetBase64},{name:identityName,image:identityBase64}] } }) });
  if (!result.id) throw new Error("RunPod did not return a job ID.");
  return { jobId:result.id, seed:workflow["50"].inputs.seed, status:result.status || "IN_QUEUE" };
}

async function getCloudSpriteJob(jobId) {
  requireCloudConfig();
  const result = await runpodRequest("/status/" + encodeURIComponent(jobId), { method:"GET", headers:{} });
  if (result.status === "COMPLETED") {
    const image = result.output?.images?.[0];
    if (!image?.data) throw new Error("Cloud job completed without an image.");
    let dataUrl;
    if (image.type === "s3_url") {
      const file = await fetch(image.data); if (!file.ok) throw new Error("Could not retrieve cloud output image.");
      const bytes = Buffer.from(await file.arrayBuffer()); dataUrl = "data:" + (file.headers.get("content-type") || "image/png") + ";base64," + bytes.toString("base64");
    } else dataUrl = "data:image/png;base64," + image.data;
    return { jobId, status:"COMPLETED", image:dataUrl };
  }
  if (result.status === "FAILED" || result.status === "CANCELLED" || result.status === "TIMED_OUT") return { jobId, status:result.status, error:result.error || result.output?.error || "Cloud generation did not complete." };
  return { jobId, status:result.status || "IN_PROGRESS" };
}

async function uploadImage(dataUrl, prefix) {
  if (!dataUrl?.includes(",")) throw new Error(`Missing ${prefix} image.`);
  const bytes = Buffer.from(dataUrl.split(",")[1], "base64");
  const form = new FormData();
  form.append("image", new Blob([bytes], { type: "image/png" }), `${prefix}-${Date.now()}.png`);
  form.append("type", "input");
  form.append("overwrite", "true");
  const response = await fetch(`${COMFY}/upload/image`, { method: "POST", body: form });
  if (!response.ok) throw new Error(`Pose upload failed: ${await response.text()}`);
  return response.json();
}

async function waitForOutput(promptId) {
  const deadline = Date.now() + 10 * 60 * 1000;
  while (Date.now() < deadline) {
    const response = await fetch(`${COMFY}/history/${promptId}`);
    const history = await response.json();
    const job = history[promptId];
    if (job?.status?.status_str === "error") throw new Error("ComfyUI reported a workflow error. Check its terminal.");
    const images = job?.outputs?.["51"]?.images;
    if (images?.length) return images[0];
    await new Promise(resolve => setTimeout(resolve, 1000));
  }
  throw new Error("ComfyUI generation timed out.");
}

async function generate(payload) {
  const uploaded = await uploadImage(payload.poseImage, "sprite-pose");
  const reference = await uploadImage(payload.referenceImage, "sprite-reference");
  const workflow = JSON.parse(await readFile(join(ROOT, "workflows", "pose-controlnet-api.json"), "utf8"));
  workflow["46"].inputs.image = uploaded.subfolder ? `${uploaded.subfolder}/${uploaded.name}` : uploaded.name;
  workflow["60"].inputs.image = reference.subfolder ? `${reference.subfolder}/${reference.name}` : reference.name;
  const prompt = [
    payload.characterDescription,
    payload.essentialFeatures,
    payload.artStyle,
    payload.direction,
    `${payload.animation} animation, frame ${payload.frame}`,
    "match the supplied OpenPose skeleton"
  ].map(value => String(value || "").trim()).filter(Boolean).join(", ");
  workflow["54"].inputs.text = prompt;
  workflow["55"].inputs.text = String(payload.negativePrompt || workflow["55"].inputs.text);
  const fidelity = Math.max(20, Math.min(100, Number(payload.referenceFidelity) || 75));
  workflow["64"].inputs.weight = Math.max(0.2, Math.min(1, fidelity / 100));
  const identityModes = {
    balanced: { weight_type: "linear", embeds_scaling: "V only" },
    strong: { weight_type: "strong middle", embeds_scaling: "K+V w/ C penalty" },
    style: { weight_type: "strong style transfer", embeds_scaling: "V only" },
    flexible: { weight_type: "ease out", embeds_scaling: "V only" }
  };
  const identity = identityModes[payload.identityMode] || identityModes.balanced;
  workflow["64"].inputs.weight_type = identity.weight_type;
  workflow["64"].inputs.embeds_scaling = identity.embeds_scaling;
  workflow["50"].inputs.denoise = 1;
  workflow["45"].inputs.strength = Math.max(0.5, Math.min(1.6, (Number(payload.poseStrength) || 120) / 100));
  workflow["50"].inputs.seed = Math.floor(Math.random() * Number.MAX_SAFE_INTEGER);
  workflow["65"].inputs.k_colors = Math.max(4, Math.min(64, Number(payload.pixelPalette) || 24));
  const finishedImage = payload.pixelFinish ? ["65", 0] : ["49", 0];
  let exportImage = finishedImage;
  if (payload.transparentOutput) {
    const modelsResponse = await fetch(`${COMFY}/models/background_removal`);
    const backgroundModels = modelsResponse.ok ? await modelsResponse.json() : [];
    if (!backgroundModels.length) {
      throw new Error("Transparent PNG requires a BiRefNet model in ComfyUI-Shared/models/background_removal.");
    }
    workflow["66"] = {
      inputs: { bg_removal_name: backgroundModels[0] },
      class_type: "LoadBackgroundRemovalModel"
    };
    workflow["67"] = {
      inputs: { bg_removal_model: ["66", 0], image: finishedImage },
      class_type: "RemoveBackground"
    };
    workflow["68"] = {
      inputs: { image: finishedImage, alpha: ["67", 0] },
      class_type: "JoinImageWithAlpha"
    };
    exportImage = ["68", 0];
  }
  const allowedSizes = new Set([16, 32, 64, 128, 256]);
  const outputSize = allowedSizes.has(Number(payload.outputSize)) ? Number(payload.outputSize) : 128;
  workflow["69"] = {
    inputs: {
      image: exportImage,
      upscale_method: payload.pixelFinish ? "nearest-exact" : "lanczos",
      width: outputSize,
      height: outputSize,
      crop: "disabled"
    },
    class_type: "ImageScale"
  };
  workflow["51"].inputs.images = ["69", 0];
  workflow["51"].inputs.filename_prefix = `SpritePose/${payload.animation}_${String(payload.frame).padStart(2,"0")}`;
  const queued = await fetch(`${COMFY}/prompt`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ prompt: workflow, client_id: crypto.randomUUID() })
  });
  const queuedData = await queued.json();
  if (!queued.ok || !queuedData.prompt_id) throw new Error(queuedData.error?.message || JSON.stringify(queuedData.node_errors || queuedData));
  const image = await waitForOutput(queuedData.prompt_id);
  const query = new URLSearchParams(image);
  const output = await fetch(`${COMFY}/view?${query}`);
  if (!output.ok) throw new Error("Could not retrieve the generated image.");
  const bytes = Buffer.from(await output.arrayBuffer());
  return `data:${output.headers.get("content-type") || "image/png"};base64,${bytes.toString("base64")}`;
}

async function generateValSprite(payload) {
  if (!payload?.targetCrop || !payload?.identityPhoto) throw new Error("Both target crop and identity photo are required.");
  const target = await uploadImage(payload.targetCrop, "val-target-crop");
  const identity = await uploadImage(payload.identityPhoto, "val-identity");
  const workflow = JSON.parse(await readFile(join(ROOT, "workflows", "val-spritefy-identity-transfer-api.json"), "utf8"));
  workflow["46"].inputs.image = target.subfolder ? target.subfolder + "/" + target.name : target.name;
  workflow["60"].inputs.image = identity.subfolder ? identity.subfolder + "/" + identity.name : identity.name;
  workflow["64"].inputs.weight = Math.max(0.2, Math.min(1, Number(payload.identityStrength) / 100 || 0.75));
  workflow["45"].inputs.strength = 0;
  const pose = Math.max(20, Math.min(100, Number(payload.poseStrength) || 90));
  workflow["50"].inputs.denoise = Math.max(0.3, Math.min(0.8, 0.85 - pose / 100 * 0.5));
  workflow["50"].inputs.seed = Number.isInteger(Number(payload.seed)) && Number(payload.seed) >= 0 ? Number(payload.seed) : Math.floor(Math.random() * Number.MAX_SAFE_INTEGER);
  const style = Math.max(20, Math.min(100, Number(payload.styleStrength) || 70));
  workflow["54"].inputs.text = "single full-body 2D game sprite, preserve the target crop exact pose, body silhouette, clothing, accessories and camera view, use the identity photo only for facial identity, visible hair and complexion, do not copy clothing or pose from identity photo, " + (style >= 80 ? "strictly preserve target crop illustration style and palette" : style >= 50 ? "closely match target crop illustration style and palette" : "use target crop as style reference with restrained interpretation");
  workflow["55"].inputs.text = "different clothing, changed pose, changed silhouette, changed camera angle, text, watermark, cropped body, duplicate person, extra limbs, malformed hands, blurry, low quality";
  const sizes = [256,512,768,1024]; const size = sizes.includes(Number(payload.outputSize)) ? Number(payload.outputSize) : 512;
  workflow["69"].inputs.width = size; workflow["69"].inputs.height = size;
  const queued = await fetch(COMFY + "/prompt", {method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({prompt:workflow,client_id:crypto.randomUUID()})});
  const data = await queued.json(); if (!queued.ok || !data.prompt_id) throw new Error(data.error?.message || JSON.stringify(data.node_errors || data));
  const image = await waitForOutput(data.prompt_id); const query = new URLSearchParams(image);
  const output = await fetch(COMFY + "/view?" + query); if (!output.ok) throw new Error("Could not retrieve generated sprite.");
  const bytes = Buffer.from(await output.arrayBuffer());
  return {jobId:data.prompt_id,seed:workflow["50"].inputs.seed,image:"data:" + (output.headers.get("content-type") || "image/png") + ";base64," + bytes.toString("base64")};
}

const server = http.createServer(async (req, res) => {
  try {
    const url = new URL(req.url, `http://${req.headers.host}`);
    if (url.pathname === "/api/health") return json(res, 200, { ok:true, provider:RUNPOD_ENDPOINT_ID && RUNPOD_API_KEY ? "runpod" : "not-configured", accessProtection:!!ACCESS_KEY });
    if (url.pathname.startsWith("/api/val-spritefy/") && !authorized(req)) return json(res, 401, { error:"Enter the Studio access key to use cloud generation." });
    if (url.pathname === "/api/val-spritefy/jobs" && req.method === "POST") {
      const payload = JSON.parse((await readBody(req)).toString("utf8"));
      return json(res, 202, await createCloudSpriteJob(payload));
    }
    if (url.pathname.startsWith("/api/val-spritefy/jobs/") && req.method === "GET") {
      const jobId = decodeURIComponent(url.pathname.slice("/api/val-spritefy/jobs/".length));
      return json(res, 200, await getCloudSpriteJob(jobId));
    }
    if (url.pathname.startsWith("/api/val-spritefy/jobs/") && req.method === "DELETE") {
      requireCloudConfig(); const jobId = decodeURIComponent(url.pathname.slice("/api/val-spritefy/jobs/".length));
      return json(res, 200, await runpodRequest("/cancel/" + encodeURIComponent(jobId), { method:"POST", body:"{}" }));
    }
    if (url.pathname === "/api/comfy/status") {
      const response = await fetch(`${COMFY}/system_stats`);
      const stats = await response.json();
      const modelsResponse = await fetch(`${COMFY}/models/background_removal`);
      const backgroundRemovalModels = modelsResponse.ok ? await modelsResponse.json() : [];
      return json(res, response.status, {
        ...stats,
        capabilities: { backgroundRemovalModels }
      });
    }
    if (url.pathname === "/api/val-spritefy/generate" && req.method === "POST") {
      const payload = JSON.parse((await readBody(req)).toString("utf8"));
      return json(res, 200, await generateValSprite(payload));
    }
    if (url.pathname === "/api/comfy/generate" && req.method === "POST") {
      const payload = JSON.parse((await readBody(req)).toString("utf8"));
      return json(res, 200, { image: await generate(payload) });
    }
    const requested = url.pathname === "/" ? (process.env.RENDER ? "studio.html" : "index.html") : decodeURIComponent(url.pathname.slice(1));
    const path = normalize(join(ROOT, requested));
    if (!path.startsWith(ROOT)) return json(res, 403, { error: "Forbidden" });
    const file = await readFile(path);
    res.writeHead(200, { "Content-Type": MIME[extname(path)] || "application/octet-stream", "Cache-Control": "no-cache" });
    res.end(file);
  } catch (error) {
    if (req.url?.startsWith("/api/")) return json(res, 500, { error: error.message });
    json(res, 404, { error: "Not found" });
  }
});

server.on("error", error => {
  if (error.code === "EADDRINUSE") {
    console.error(`Sprite Pose Agent is already running at http://127.0.0.1:${PORT}`);
    process.exitCode = 0;
    return;
  }
  throw error;
});

server.listen(PORT, process.env.HOST || "0.0.0.0", () => {
  console.log(`Sprite Pose Agent v1.3.1: http://127.0.0.1:${PORT}`);
});
