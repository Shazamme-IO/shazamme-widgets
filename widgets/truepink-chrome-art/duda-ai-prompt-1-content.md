Build the Content Editor for this widget. Create one tab: "Artwork". Keep the keys exactly as written.

**Tab: Artwork**

**Required (every site checks these)**

- Artwork image | key: image | type: image | default: https://irp.cdn-website.com/aa27d590/dms3rep/multi/ribbon-floating.webp | help: A transparent WebP or PNG. The light sweep follows the image's own shape, so use one with a transparent background.
- Image description | key: alt | type: text | default: Fluid chrome sculpture with silver, blue and pink reflections | help: Describes the artwork for people who cannot see it.
- Maximum width in pixels | key: maxWidth | type: number | default: 880 | help: 120 to 2400. Use 880 in the home hero and 640 in the closing band.

**Image size (stops the page jumping while the image loads)**

- Image width in pixels | key: imageWidth | type: number | default: 711 | help: The real width of the uploaded file.
- Image height in pixels | key: imageHeight | type: number | default: 275 | help: The real height of the uploaded file.

**Motion**

- Slow drift | key: drift | type: toggle | default: true | help: The artwork floats up and down by 7 pixels. Turn off in the closing band. Speed is in the Design Editor.
- Light sweep | key: sweep | type: toggle | default: true | help: A band of light passes across the artwork. Speed and strength are in the Design Editor.
- Show the pause button | key: showPause | type: toggle | default: true | help: Lets visitors stop the motion. Leave on whenever drift or sweep is on.
- Pause button text | key: pauseLabel | type: text | default: Pause artwork motion | help: Shown while the artwork moves.
- Resume button text | key: resumeLabel | type: text | default: Enable artwork motion | help: Shown while the artwork is paused.
