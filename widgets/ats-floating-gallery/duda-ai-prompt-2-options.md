Build the Content Editor for this widget, part 2 of 2. Create two tabs: "Text" and "Layout and motion". Keep the keys exactly as written. Do not remove the tab from part 1.

**Tab: Text**

- Title inside the panel | key: title | type: text | default: Works with your ATS. | help: Leave blank for no title.
- Lead line | key: lead | type: text | default: Connect Shazamme with leading ATS and recruitment platforms. | help: One line under the title. Regional pages can name their market here.
- Small print under the tiles | key: note | type: textarea | default: (blank) | help: Optional, for example "Integration capabilities vary by platform and configuration."

**Tab: Layout and motion**

- Tiles per row on desktop | key: columnsDesktop | type: number | default: 5 | help: 1 to 8. Screens 1024px wide and up. A short last row is centred.
- Tiles per row on tablet | key: columnsTablet | type: number | default: 4 | help: 1 to 8. Screens 768px to 1023px wide.
- Tiles per row on mobile | key: columnsMobile | type: number | default: 3 | help: 1 to 6. Screens 767px wide and under.
- Frame | key: frame | type: dropdown | default: rings | options: rings, spatial | help: rings = the floating glass panel with two pink orbit rings (home and regional pages). spatial = the /integrations hero: tilted 3D scene with back plates that follows the pointer; the float is off in this frame.
- Float the panel | key: float | type: toggle | default: true | help: The glass panel rises and falls by 7 pixels. Speed is in the Design Editor.
- Show the orbit rings | key: showRings | type: toggle | default: true | help: The two pink rings behind the panel.
- Show the pause button | key: showPause | type: toggle | default: true | help: Lets visitors stop the float. Hidden when the float is off.
- Pause button text | key: pauseLabel | type: text | default: Pause motion | help: Shown while the panel floats.
- Resume button text | key: resumeLabel | type: text | default: Resume motion | help: Shown while the panel is paused.
