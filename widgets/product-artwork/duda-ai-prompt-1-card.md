Build the Content Editor for this widget, part 1 of 2. Create one tab: "Card". Keep the keys exactly as written.

**Tab: Card**

**Required (every site fills these in)**

- Artwork | key: artwork | type: dropdown | default: crm-workspace | options: crm-workspace, analytics-chart, websites-photo, career-photo, ats-orbit, mcp-workspace, chat-phone, reference-report, sig-shoutlab-1, sig-shoutlab-2, sig-kaboomiq-1, sig-kaboomiq-2, sig-refme-1, sig-refme-2, sig-chatbots-1, sig-chatbots-2, sig-ai-mcp-1, sig-ai-mcp-2, sig-integrations-1, sig-integrations-2, sig-career-sites-1, sig-career-sites-2, sig-websites-1, sig-websites-2 | help: Which Studio artwork to draw. The names are listed in the widget's VARIANTS.md.
- Layout | key: layout | type: dropdown | default: editorial | options: editorial, wide, card, art | help: editorial = the home page product card (kicker, heading, text, link, artwork below). wide = full-width signature panel, text left and artwork right. card = half-width signature panel, text above the artwork. art = the artwork only.
- Kicker | key: over | type: text | default: Marketing CRM & Automation | help: The small line above the heading, for example "01 / THE EXPERIENCE".
- Heading | key: heading | type: text | default: Turn relationships into revenue. | help: Leave blank with the art layout.
- Text | key: text | type: textarea | default: Reactivate talent, nurture clients and automate campaigns around supported ATS activity. | help: One or two sentences under the heading.

**Link and features**

- Link text | key: linkLabel | type: text | default: Explore Marketing CRM & Automation ↗ | help: Editorial layout. Leave blank for no link.
- Link address | key: linkUrl | type: text | default: /shoutlab-recruitment-marketing-automation | help: A page path or a full https:// address.
- Features | key: features | type: list (repeatable items) | default: (none) | help: Signature layouts (wide and card): the numbered points under the heading.
  - Number | key: number | type: text | help: For example 01.
  - Title | key: title | type: text | help: The point's short heading.
  - Text | key: text | type: textarea | help: One sentence.

Artwork names:
  - crm-workspace: CRM mock (marketing workspace and phone)
  - analytics-chart: 3D chart (source to outcome)
  - websites-photo: Website designs photo
  - career-photo: Career site designs photo
  - ats-orbit: ATS orbit (48+ platforms)
  - mcp-workspace: MCP workspace (website preview and prompt)
  - chat-phone: Chat phone (candidate conversation)
  - reference-report: Reference report
  - sig-shoutlab-1: Signature: shoutlab 1 (channel, channel-core)
  - sig-shoutlab-2: Signature: shoutlab 2 (flow, stage)
  - sig-kaboomiq-1: Signature: kaboomiq 1 (measure-center, measure-ring)
  - sig-kaboomiq-2: Signature: kaboomiq 2 (bars, signal)
  - sig-refme-1: Signature: refme 1 (envelope, letter)
  - sig-refme-2: Signature: refme 2 (review, review-ring)
  - sig-chatbots-1: Signature: chatbots 1 (book, knowledge-core)
  - sig-chatbots-2: Signature: chatbots 2 (flow, stage)
  - sig-ai-mcp-1: Signature: ai-mcp 1 (canvas, canvas-line)
  - sig-ai-mcp-2: Signature: ai-mcp 2 (lock, lock-body)
  - sig-integrations-1: Signature: integrations 1 (connector, connector-core)
  - sig-integrations-2: Signature: integrations 2 (map-label, mapping)
  - sig-career-sites-1: Signature: career-sites 1 (canvas, canvas-line)
  - sig-career-sites-2: Signature: career-sites 2 (flow, stage)
  - sig-websites-1: Signature: websites 1 (canvas, canvas-line)
  - sig-websites-2: Signature: websites 2 (canvas-line, result)
