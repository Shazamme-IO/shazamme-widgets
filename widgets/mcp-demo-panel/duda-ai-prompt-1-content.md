Build the Content Editor for this widget. Create one tab: "Panel". Keep the keys exactly as written.

**Tab: Panel**

**Words on the panel**

- Workspace label | key: label | type: text | default: Shazamme / AI workspace | help: The small grey line at the top of the panel.
- Example prompt | key: prompt | type: textarea | default: Create an engineering jobs landing page with our live vacancies. | help: The large line, the request a visitor might give their AI assistant.
- Ready line | key: readyText | type: text | default: Ready to explore a simulated workflow. | help: Shown before the button is pressed.
- Button text | key: buttonLabel | type: text | default: Run concept demonstration ↗ | help: The button that plays the simulated steps.
- Disclaimer | key: disclaimer | type: text | default: Illustrative workflow. No live AI, ATS or website access. | help: Small line under the button. Keep it: the demonstration is not a live product.

**Demonstration**

- Steps | key: steps | type: textarea | default: Identify the engineering sector. (new line) Prepare page layout. (new line) Add a filtered job-feed placeholder. (new line) Concept ready for review. | help: One step per line. Each is numbered 01, 02 and so on when shown.
- Time between steps in milliseconds | key: stepDelay | type: number | default: 500 | help: 0 to 3000. 0 shows every step at once; visitors who ask for reduced motion always see them at once.
