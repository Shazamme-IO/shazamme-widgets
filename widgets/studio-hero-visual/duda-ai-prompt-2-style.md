Build the Content Editor for this widget, part 2 of 2. Create one tab: "Style and motion". Keep the keys exactly as written. Do not remove the tab from part 1.

**Tab: Style and motion**

- Frame | key: frame | type: dropdown | default: float | options: float, spatial | help: float = the card floats with a soft glow and ring (connector and editorial pages). spatial = tilted 3D scene with back plates and two floating labels (product pages and AI & MCP).
- Theme | key: theme | type: dropdown | default: dark | options: dark, light | help: Match the hero section: dark on a black hero, light on a white or grey hero.
- Accent | key: accent | type: dropdown | default: blue | options: pink, blue, green, purple | help: The product colour for numbers, dots, glow and bars. Blue: RefMe and connector pages; green: KaboomIQ; purple: Chatbots and AI & MCP; pink: everything else.
- Lines between steps | key: stepLines | type: toggle | default: true | help: A short line joins consecutive numbered steps. Off for a plain list (Official company information).
- Density | key: density | type: dropdown | default: regular | options: regular, compact | help: compact is the AI & MCP page card: smaller title, tighter steps, bubbles and step lines, card not raised.
- Floating label 1, small heading | key: chip1Label | type: text | default: (blank) | help: Spatial frame only. Top-right label, for example AUDIENCE.
- Floating label 1, text | key: chip1Text | type: text | default: (blank) | help: Leave blank for no label.
- Floating label 2, small heading | key: chip2Label | type: text | default: (blank) | help: Spatial frame only. Bottom-left label.
- Floating label 2, text | key: chip2Text | type: text | default: (blank) | help: Leave blank for no label.
- Show the pause button | key: showPause | type: toggle | default: true | help: Lets visitors stop the float or the spatial tilt.
- Pause button text | key: pauseLabel | type: text | default: Pause motion | help: Spatial frame: use "Pause spatial motion", as in the Studio.
- Resume button text | key: resumeLabel | type: text | default: Resume motion | help: Spatial frame: use "Enable spatial motion".
