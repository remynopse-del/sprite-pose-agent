# Val Spritefy Studio UI

## Design direction

The Studio uses a beginner-friendly, four-stage workflow:

1. Add references.
2. Separate poses.
3. Generate sprites.
4. Review and export.

The interface borrows interaction patterns, not proprietary artwork or source code:
- Sprite-generation products such as Ludo.ai organize work around uploading a character, choosing/editing poses, animating and exporting.
- ComfyUI's App Mode demonstrates how a complex node-based generation workflow can be exposed through a small number of clear inputs and controls.

References:
- https://ludo.ai/features/sprite-generator
- https://github.com/Comfy-Org/ComfyUI

## Current implementation

- Responsive desktop/mobile layout with a four-step progress strip.
- Two clearly distinguished image inputs: target collage and original identity photo.
- Persistent role guidance: collage controls pose, clothing, silhouette and style; photo guides identity.
- Manual drag-to-crop workflow with named crop cards and remove/undo controls.
- Transparent-background check with an honest fallback to manual crop.
- Export of individual PNG crops and a JSON manifest.
- Independent preview sliders for identity, pose and style, plus output-size selector.
- Clear status that AI generation is not yet connected.

## Important limitations

- The Studio does not yet call the existing ComfyUI endpoint.
- Pose maps/landmarks must be derived from each approved collage crop before using the existing OpenPose ControlNet workflow. A raw photo crop is not a valid OpenPose skeleton map.
- The existing ComfyUI backend uses a local hard-coded endpoint and synchronous request flow. Cloud execution requires configuration, authentication, queueing, upload limits, private storage and expiry.
- The UI preference controls are not yet sent to a generation backend.
- Automatic segmentation/background removal is not implemented in this UI milestone.
- No generated sprite, identity score, or likeness approval is claimed.

## Next implementation steps

1. Add a crop-to-pose-landmark adapter and validate its output on front, side and rear views.
2. Change the backend to accept separately named identity image, approved target crop, and derived pose map.
3. Expose independent identity, pose and style settings in a validated API contract.
4. Add authenticated asynchronous jobs, progress states and output retrieval.
5. Add side-by-side identity review, local inpainting and version history.
6. Add animation handoff and sprite-sheet export after static views are approved.
