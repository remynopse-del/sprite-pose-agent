# Active Forge Reference — Over-Shoulder Studio Portrait

Status: selected Library source imported and initial full-body cutout created.

## Source of truth
- Library file: `Over-Shoulder Studio Portrait.png`
- Original dimensions: 1024 × 1536 pixels
- Original mode: RGB; solid black studio background; source is preserved unchanged.
- SHA-256: `3f325315c525c0dc0308c0cffcf70b6f13aef3d13b5b94fd40f6b77acb34f40f`

## Visible identity anchors
- Long, voluminous, curly reddish-brown hair falling down the back.
- Face visible in a three-quarter over-shoulder look-back pose.
- Black fitted sleeveless top with narrow straps.
- Grey fitted leggings.
- Black athletic trainers with thick white soles.

## Identity and pose constraints
- Preserve original face pixels and keep the face/head region protected during ordinary rig transforms.
- Preserve the hair silhouette, visible body proportions, clothing colours and shoe details.
- This image is a single turned-away pose. It does not establish the unseen front view, hidden back-side details, or a neutral standing pose. Those details must remain unknown until additional references are supplied.
- Do not reshape or redraw identifying features merely to make rigging easier.

## Initial cutout
An OpenCV GrabCut silhouette was initialized from a conservative full-subject rectangle. It was visually inspected on a neutral background and exported as a full-canvas RGBA PNG plus a separate alpha mask. The source image is not altered.

This is a first-pass whole-subject cutout, not final production segmentation. The dark top, hair boundary and black shoes need detailed manual edge inspection. No hidden pixels were reconstructed. The image has not yet been split into articulated body parts, rigged, animated, or imported into the Shimeji runtime.

## Asset bundle
The current local handoff contains the unchanged source, initial RGBA cutout, alpha mask, identity profile, comparison image and provenance notes. ZIP integrity test passed. This is an intermediate asset bundle, not a finished Shimeji character pack.
