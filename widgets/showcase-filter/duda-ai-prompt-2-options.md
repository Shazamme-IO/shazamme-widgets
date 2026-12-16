Build the Content Editor for this widget, part 2 of 2. Create one tab: "Layout and filters". Keep the keys exactly as written. Do not remove the tab from part 1.

**Tab: Layout and filters**

- Card style | key: style | type: dropdown | default: tiles | options: tiles, work | help: tiles = bordered white cards in three columns (customer showcase, website designs). work = large screenshot cards in two columns (home portfolio).
- Line beside the filters | key: intro | type: text | default: (blank) | help: Optional, for example "Selected customer websites. See the actual live work."
- Filter by market | key: showMarketFilter | type: toggle | default: true | help: Shows a button per market. Hidden when every card has the same market.
- Filter by type | key: showTypeFilter | type: toggle | default: true | help: Shows a button per type. Hidden when every card has the same type.
- "All" button text | key: allLabel | type: text | default: All | help: The first button in each group.
- Market buttons name for screen readers | key: marketGroupLabel | type: text | default: Filter by market | help: Read out when a visitor reaches the buttons.
- Type buttons name for screen readers | key: typeGroupLabel | type: text | default: Filter by type | help: Read out when a visitor reaches the buttons.
- Result message for screen readers | key: statusText | type: text | default: Showing {shown} of {total} websites | help: Read out after a filter is chosen. Keep {shown} and {total}.
- No results message | key: emptyText | type: text | default: No websites match. Choose another filter. | help: Read out when no card matches both filters.
