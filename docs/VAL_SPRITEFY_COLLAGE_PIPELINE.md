# Val Spritefy collage-to-sprite pipeline

## Goal

Turn a collage of one person in multiple poses into individually reviewable, transparent character images that preserve the source person's identity while matching the collage's target illustration style, clothing, pose, and proportions. The collage is the **target design and pose source**; the original photograph is the **identity reference**.

This document is an integration plan, not a claim that the full pipeline is already implemented.

## Locked reference rules

- Preserve the target collage's six views/poses and their pose geometry.
- Preserve the target collage clothing (black top, grey leggings, shoes); do not replace it with clothing from the identity photograph.
- Use the original photograph to guide facial identity, complexion, facial proportions, and visible hair traits.
- Do not invent unseen body details from a close-up photograph. For full-body traits, the target collage remains authoritative unless the user supplies another reference.
- Keep one consistent character identity across all views.
- Produce transparent individual PNGs, a contact sheet, and a metadata manifest.
- Do not silently discard a pose. Flag ambiguous or overlapping regions for review.

## Recommended pipeline

1. **Ingest and validate**
   - Accept collage PNG/JPEG/WebP and identity-reference photograph.
   - Record dimensions, alpha-channel presence, colour profile, and file hashes.
   - Keep untouched source copies; all processing is non-destructive.

2. **Collage segmentation**
   - Use SAM2 or the existing segmentation stack to propose one mask per character/view.
   - Use connected components and bounding-box analysis as a secondary signal, not the sole detector.
   - Present six proposed crops for approval; flag touching/overlapping silhouettes and uncertain masks.
   - Preserve original crop coordinates and pose order in the manifest.

3. **Identity and pose conditioning**
   - Use the photograph as identity conditioning (IP-Adapter/InstantID/PuLID are candidate adapters, selected by compatibility tests).
   - Use each collage crop as the pose, clothing, silhouette, and camera-view guide.
   - Use pose landmarks only as a guide; never warp anatomy merely to fit a generic skeleton.
   - Keep identity strength, pose strength, and style strength as separate controls.

4. **Style transformation**
   - Use the selected ComfyUI workflow to transform each crop independently.
   - Lock the collage's black top, grey leggings, shoes, view direction, and pose.
   - Keep a fixed seed and conditioning settings for repeatable review.
   - Generate at high enough resolution for facial detail, then downsample only after approval.

5. **Alpha and edge cleanup**
   - Produce a real alpha channel using a segmentation/background-removal model.
   - Remove colour fringes and spill; use edge decontamination and limited colour dilation.
   - Do not erode fine curls, hair wisps, shoe edges, or narrow limbs.
   - Check each output on both light and dark backgrounds.

6. **Likeness review and correction**
   - Show source photo, target crop, generated result, and an overlay at the same time.
   - Review face, hair, complexion, body silhouette, clothing, pose, and view consistency separately.
   - Let the user mark a region and request a local inpaint correction.
   - Keep the original generated result and every correction as versioned alternatives.
   - Never declare a likeness pass solely from a generic face-embedding score; require visual approval.

7. **Export**
   - Individual transparent PNG per approved view.
   - Contact sheet / preview.
   - Sprite-sheet export with configurable cell size, padding, pivot, and nearest-neighbour scaling where pixel art is selected.
   - JSON manifest containing source hashes, crop rectangles, pose labels, generation settings, output dimensions, alpha status, and approval state.

## Integration map from existing repositories

| Existing repository | Role | Integration boundary |
|---|---|---|
| `ComfyUI` + `ComfyUI-Manager` | Image-generation workflow runtime and node management | Call through a configured ComfyUI API endpoint; do not bundle model weights |
| `sprite-pose-agent` | Browser workflow, pose guides, preview and export foundation | Use as the primary browser-facing prototype |
| `Segment-and-Track-Anything` / `mediapipe` / `mmpose` | Segmentation and optional pose landmarks | Adapter interfaces; segmentation masks remain reviewable |
| `rembg` | Background/alpha cleanup fallback | Use only after foreground segmentation; inspect hair and limb edges |
| `Inpaint-Anything` / `PowerPaint` / `IOPaint` | Localized correction and cleanup candidates | Region-based correction service; preserve immutable source/output versions |
| `AI-Sprite-Animation` | Optional downstream animation for approved sprites | It is a Unity package and expects a prepared sprite/rig; not the browser app or collage splitter |
| `Pixelorama` / `LibreSprite` | Manual pixel-art inspection and final sprite-sheet editing | Optional artist hand-off, not required for first illustrated PNG output |
| `video2spritesheet` / `sprite-sheet-helper` | Optional downstream sheet processing | Use after individual views or animation frames are approved |

## Important compatibility notes

- `AI-Sprite-Animation` currently targets Unity 6000.6 and a side-view humanoid sprite workflow. It is useful later for rig-based animation, but it is not the first-stage collage-to-illustration engine.
- `sprite-pose-agent` currently describes a browser prototype with a local ComfyUI path. Its documented workflow is not yet a production cloud-GPU service.
- Cloud GPU execution needs a separately configured hosted ComfyUI/API worker, authentication, queueing, storage policy, and cost limits. Do not expose an unauthenticated ComfyUI endpoint publicly.
- The close-up identity photograph cannot establish unseen full-body anatomy. Keep the collage's body proportions as the target until a full-body identity reference is provided.
- External models and nodes must be checked for licence, model-weight terms, hardware needs, and compatibility before deployment.

## Milestones

### M1 — Six-view ingestion and segmentation
- Upload two references.
- Detect and preview all six crops.
- Allow manual crop/mask correction.
- Export approved transparent crops and manifest.

### M2 — Controlled transformation
- Connect ComfyUI through a backend adapter.
- Add separate identity, pose, and style controls.
- Generate one view first, then batch the remaining views with locked settings.

### M3 — Review and likeness correction
- Side-by-side and overlay comparison.
- Region selection and inpaint correction.
- Version history and approval per view.

### M4 — Export and animation hand-off
- Individual PNGs and contact sheet.
- Sprite-sheet metadata, pivots, and transparent exports.
- Optional hand-off to a rig/animation tool after approval.

## Acceptance checks

- Exactly six source views are accounted for; none are silently omitted.
- Each output has a valid alpha channel and no visible coloured halo at normal viewing size.
- Target clothing and pose are retained.
- Facial identity is reviewed against the photograph; automated similarity is advisory only.
- Outputs are consistent in scale, baseline, and character design.
- The manifest can trace every output back to its source crop and settings.
- No model or node licence is assumed; dependencies are documented before deployment.

## First practical test

Run M1 on the user's collage and photograph. Approve the six crop masks before running any generative transformation. This prevents a style model from hiding segmentation errors or changing a pose while attempting to improve likeness.
