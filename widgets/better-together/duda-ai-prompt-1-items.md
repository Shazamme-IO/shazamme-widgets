Build the Content Editor for this widget, part 1 of 2. Create one tab: "Pairs". Keep the keys exactly as written.

**Tab: Pairs**

**Required (every site fills these in)**

- Pairs | key: items | type: list (repeatable items) | default: the four items below | help: One item per pair of technologies. Add, remove and drag to reorder. Opening one closes the others and shows its visual.
  - Title | key: title | type: text | help: The clickable line, for example "Websites + Marketing CRM".
  - Text | key: body | type: textarea | help: One or two sentences shown when the pair is open.
  - First link text | key: link1Label | type: text | help: Leave blank for no link.
  - First link address | key: link1Url | type: text | help: A page path such as /recruitment-staffing-websites, or a full https:// address.
  - Second link text | key: link2Label | type: text | help: Leave blank for no link.
  - Second link address | key: link2Url | type: text | help: A page path or a full https:// address.
  - Back visual | key: image1 | type: image | help: The larger panel, top right. A transparent WebP works best.
  - Back visual description | key: image1Alt | type: text | help: Leave blank when the visual is decoration (the Studio treats these as decoration).
  - Back visual blend | key: image1Blend | type: dropdown | options: normal, multiply | default: normal | help: Use multiply for a photo on a white background so the white melts into the grey panel.
  - Front visual | key: image2 | type: image | help: The smaller panel, bottom left, drawn on top.
  - Front visual description | key: image2Alt | type: text | help: Leave blank when the visual is decoration.
  - Front visual blend | key: image2Blend | type: dropdown | options: normal, multiply | default: normal | help: Use multiply for a photo on a white background.
  - Caption | key: caption | type: text | help: Small line under the visuals.
  - Visual backdrop | key: stage | type: dropdown | options: light, dark | default: light | help: Dark adds the Studio's dark green-black backdrop behind the visuals.

Default items (create all four):

1. title: Websites + Marketing CRM | body: Attract talent and employer enquiries through your website, then nurture relationships with relevant campaigns, job alerts and follow-up workflows. | link1Label: Explore first technology ↗ | link1Url: /recruitment-staffing-websites | link2Label: Explore connected technology ↗ | link2Url: /shoutlab-recruitment-marketing-automation | image1: https://irp.cdn-website.com/aa27d590/dms3rep/multi/together-websites-crm-workspace.webp | image1Blend: normal | image2: https://irp.cdn-website.com/aa27d590/dms3rep/multi/together-websites-crm-spatial.webp | image2Blend: multiply | caption: Illustrative connected product experience | stage: light
2. title: Career sites + Talent marketing | body: Bring your employer brand, searchable jobs and candidate communications together. Connect supported workflows to Workday, SmartRecruiters, Salesforce or JobAdder. | link1Label: Explore first technology ↗ | link1Url: /career-sites | link2Label: Explore connected technology ↗ | link2Url: /shoutlab-recruitment-marketing-automation | image1: https://irp.cdn-website.com/aa27d590/dms3rep/multi/together-career-atelier.webp | image1Blend: multiply | image2: https://irp.cdn-website.com/aa27d590/dms3rep/multi/together-career-crm-workspace.webp | image2Blend: normal | caption: Illustrative connected product experience | stage: light
3. title: Marketing CRM + Analytics | body: Connect campaign activity and recruitment outcomes to understand which channels contribute to interviews, hires and placements when the underlying data supports it. | link1Label: Explore first technology ↗ | link1Url: /shoutlab-recruitment-marketing-automation | link2Label: Explore connected technology ↗ | link2Url: /kaboomiq-recruitment-analytics-dashboard | image1: https://irp.cdn-website.com/aa27d590/dms3rep/multi/together-analytics-chart.webp | image1Blend: normal | image2: https://irp.cdn-website.com/aa27d590/dms3rep/multi/together-analytics-crm-workspace.webp | image2Blend: normal | caption: Illustrative connected product experience | stage: dark
4. title: AI + Integration Layer | body: Connect supported AI assistants and approved website tools to your recruitment ecosystem. Keep your ATS and review actions before expanding workflows. | link1Label: Explore first technology ↗ | link1Url: /ai-mcp-connectivity | link2Label: Explore connected technology ↗ | link2Url: /integrations | image1: https://irp.cdn-website.com/aa27d590/dms3rep/multi/together-ai-mcp-workspace.webp | image1Blend: normal | image2: https://irp.cdn-website.com/aa27d590/dms3rep/multi/together-ai-ats-orbit.webp | image2Blend: normal | caption: Illustrative connected product experience | stage: dark
