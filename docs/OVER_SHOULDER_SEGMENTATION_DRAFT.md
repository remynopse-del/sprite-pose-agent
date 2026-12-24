# Over-Shoulder Studio Portrait — segmentation draft

Source: `Over-Shoulder Studio Portrait.png` (1024×1536 RGB). SHA-256: `3f325315c525c0dc0308c0cffcf70b6f13aef3d13b5b94fd40f6b77acb34f40f`.

The first articulated mask pass contains eleven full-canvas RGBA layers: protected head/hair/face, torso, visible upper arm, forearm/hand, pelvis, left/right thighs, left/right lower legs, and left/right shoes. Each layer retains original source pixels and is clipped by the initial GrabCut silhouette. Polygon coordinates and pivot hints are recorded in `assets/over-shoulder-studio-portrait/part-masks.json`.

## Important limitations

- These are conservative polygon envelopes, not pixel-accurate semantic segmentation. The arm and clothing boundaries need manual correction.
- Layers overlap at joints to reduce transparent gaps. Their draw order and pivot positions must be reviewed before posing.
- The head/hair/face layer must remain protected; do not deform or redraw facial pixels.
- This is one three-quarter rear over-shoulder pose. No unseen front/back anatomy or neutral pose is inferred.
- The mask pass has not yet been validated by the browser rig editor, and it has not been animated or imported into a Shimeji runtime.

Next gate: load the masks into the editor, inspect each isolated layer over a checkerboard, refine polygons around hair/shoulder/arm/hand/waist/knees/ankles/shoes, then validate pivot motion without gaps or identity distortion.