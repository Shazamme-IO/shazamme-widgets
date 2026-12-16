Build the Content Editor for this widget, part 1 of 2. Create one tab: "Card". Keep the keys exactly as written.

**Tab: Card**

**Required (every site fills these in)**

- Top bar label | key: topLabel | type: text | default: shazamme / Connected workflow | help: The small line across the top of the card.
- Title | key: title | type: textarea | default: Loxo + Shazamme | help: The large title. Press Enter for a line break, as in the Studio.
- Blocks | key: blocks | type: list (repeatable items) | default: the six items below | help: One item per line of the card, top to bottom. VARIANTS.md lists the blocks for every Studio page.
  - Block type | key: type | type: dropdown | options: step, grid, user, assistant, note, sample, result, select, calc, bars, run | default: step | help: step = numbered row; grid = a box in a two-column grid; user / assistant = chat bubbles; note = small paragraph; sample = the smallest line (disclaimer); result = the line a picker or run button changes; select = campaign picker; calc = cost calculator; bars = bar chart; run = illustrative run button.
  - Label | key: label | type: text | help: step: its number (01). grid: the bold word. select: the picker's label. calc: the two field labels, split with |. run: the button text.
  - Text | key: text | type: textarea | help: The words of the block. calc: the caption under the number. run: the line shown before the button is pressed.
  - Extra | key: extra | type: textarea | help: select: one option per line as "Option | line it shows". calc: the two starting numbers, "2500 | 25". bars: heights in per cent, "24, 48, 37, 70". run: the line shown after the button is pressed.

Default items (create all six):

1. type: step | label: 01 | text: Your Loxo environment
2. type: step | label: 02 | text: Shazamme Integration Layer
3. type: step | label: 03 | text: Branded website or career site
4. type: step | label: 04 | text: Optional marketing and reporting
5. type: note | text: Object, direction and permissions agreed during implementation.
6. type: sample | text: Illustrative workflow, not a live product interface.
