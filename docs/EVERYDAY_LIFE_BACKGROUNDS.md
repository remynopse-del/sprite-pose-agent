# Everyday Life backgrounds — Val Spritefy integration

## What this adds

The backgrounds.html page is a local browser scene browser and composition preview for the supplied Everyday Life — Free Pixel Art Visual Novel Assets, Backgrounds v2.2 pack.

The pack's own background README/catalogue describes:
- 200 locations;
- day, sunset and night lighting for each location (600 scene/lighting combinations);
- 1,800 PNG files across native 640×360, 720p 1280×720 and 1080p 1920×1080;
- a shared 64-colour palette.

The page reads the user's selected local folder, indexes PNGs by filename and uses scene_catalog.csv when included. It filters by location, area, lighting and resolution. A Spritefy PNG can be placed over the selected scene and exported as a flattened PNG preview.

## Setup

1. Download and extract EverydayLife_Backgrounds_v2.2.zip on your device/computer.
2. Open Val Spritefy's backgrounds.html page in a browser.
3. Choose the Everyday_Life/01_Backgrounds/Backgrounds folder using the folder picker. On browsers that do not support folder selection, use a desktop Chromium browser or another browser that supports directory upload.
4. Choose the resolution and lighting.
5. Select a scene, then add a Spritefy PNG to preview it.
6. Adjust sprite scale, horizontal/vertical placement and opacity; export the preview PNG.

The page processes the chosen images locally in the browser. It does not send the background pack or sprite PNG to the Spritefy server.

## Licence and repository handling

The supplied archive's LICENSE.txt permits the lawful licensee to use, copy, modify and incorporate the assets in commercial or non-commercial finished projects. It also expressly prohibits offering the supplied assets, or modified versions, as standalone downloads, stock art, template libraries or substitutes for the collection. It says loose reusable asset files must not be published in a public repository or public project-source download.

Accordingly:
- This repository contains only the integration page and documentation, not the supplied PNGs.
- Keep the downloaded pack in the user's own local project workspace.
- Do not commit the pack's PNGs, palette files or a re-packaged copy to this public repository.
- A finished game may package the artwork as part of the finished project under the licence terms.
- The licence says credit is appreciated but optional; if credit is given, use the collection name and seller name shown on its product page.
- The user should retain the original licence file with their local asset pack.

This is an integration note based on the licence included in the uploaded archive, not independent legal advice.

## Current limitations

- This is a scene browser and 2D composition preview, not a full visual-novel scene engine.
- The overlay preview does not automatically infer perspective, floor contact, lighting direction, occlusion, or depth layers.
- The pack supplies backgrounds only; it does not supply character sprites for this Spritefy project.
- Background artwork is not copied into the public repository or uploaded to cloud generation.
