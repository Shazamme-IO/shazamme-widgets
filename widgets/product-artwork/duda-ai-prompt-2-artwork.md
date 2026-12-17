Build the Content Editor for this widget, part 2 of 2. Create one tab: "Artwork and motion". Keep the keys exactly as written. Do not remove the tab from part 1.

**Tab: Artwork and motion**

- Artwork label for screen readers | key: artLabel | type: text | default: (blank) | help: Optional. Describe what the artwork shows, for example "Illustration of a campaign workspace and a candidate chat". Blank keeps the artwork hidden from screen readers as decoration, as in the Studio.
- Words in the artwork | key: artTexts | type: textarea | default: (blank) | help: Leave blank for the Studio wording. To change words, type one line per word or phrase, in the order VARIANTS.md lists them; a blank line keeps that line's Studio wording.
- Photo (photo artworks only) | key: artImage | type: image | default: (blank) | help: websites-photo and career-photo only. Blank uses the Studio render.
- Light or dark | key: theme | type: dropdown | default: auto | options: auto, light, dark | help: auto uses the Studio's choice for this artwork.
- Tilt the artwork under the mouse | key: hoverTilt | type: toggle | default: true | help: A gentle 3D tilt on desktop, as in the Studio. Never on touch screens.
- Show the pause button | key: showPause | type: toggle | default: true | help: Lets visitors stop the tilt.
- Pause button text | key: pauseLabel | type: text | default: Pause motion | help: Shown while motion is on.
- Resume button text | key: resumeLabel | type: text | default: Resume motion | help: Shown while motion is paused.
