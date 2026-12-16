Build the Design Editor for this widget. Every line is one style a site builder can change. Keep the selectors and properties exactly as written. Group under the headings.

**Card**

- Card background | selector: .shm-hv .shm-hv-shell | property: background | default: linear-gradient(150deg, #323238 0, #141419 47%, #101014 100%)
- Card text colour | selector: .shm-hv .shm-hv-shell | property: color | default: #ffffff
- Card border colour | selector: .shm-hv .shm-hv-shell | property: border-color | default: #ffffff45
- Card corner radius | selector: .shm-hv .shm-hv-shell | property: border-radius | default: 20px
- Card padding | selector: .shm-hv .shm-hv-shell | property: padding | default: 24px
- Top bar text size | selector: .shm-hv .shm-hv-top | property: font-size | default: 11px
- Dots colour | selector: .shm-hv .shm-hv-dots | property: color | default: #f621a4
- Title size | selector: .shm-hv .shm-hv-title | property: font-size | default: clamp(24px, 3vw, 38px)
- Title weight | selector: .shm-hv .shm-hv-title | property: font-weight | default: 680

**Blocks**

- Step background | selector: .shm-hv .shm-hv-block[data-type="step"] | property: background | default: linear-gradient(110deg, #ffffff0e, #ffffff02)
- Step border colour | selector: .shm-hv .shm-hv-block[data-type="step"] | property: border-color | default: #ffffff26
- Step corner radius | selector: .shm-hv .shm-hv-block[data-type="step"] | property: border-radius | default: 10px
- Step text size | selector: .shm-hv .shm-hv-block[data-type="step"] | property: font-size | default: 14px
- Step number colour | selector: .shm-hv .shm-hv-block[data-type="step"] .shm-hv-label | property: color | default: #f621a4
- Line between steps colour | selector: .shm-hv .shm-hv-vline | property: background-color | default: #999999
- Grid box border colour | selector: .shm-hv .shm-hv-block[data-type="grid"] | property: border-color | default: #aaaaaa55
- Grid bold word size | selector: .shm-hv .shm-hv-block[data-type="grid"] .shm-hv-label | property: font-size | default: 20px
- Visitor bubble background | selector: .shm-hv .shm-hv-block[data-type="user"] | property: background-color | default: #222222
- Visitor bubble text colour | selector: .shm-hv .shm-hv-block[data-type="user"] | property: color | default: #ffffff
- Assistant bubble background | selector: .shm-hv .shm-hv-block[data-type="assistant"] | property: background-color | default: #f621a41a
- Assistant bubble text colour | selector: .shm-hv .shm-hv-block[data-type="assistant"] | property: color | default: #111111
- Small paragraph size | selector: .shm-hv .shm-hv-block[data-type="note"] .shm-hv-text | property: font-size | default: 12px
- Disclaimer size | selector: .shm-hv .shm-hv-block[data-type="sample"] | property: font-size | default: 10px
- Calculator number size | selector: .shm-hv .shm-hv-metric | property: font-size | default: 55px
- Bar chart height | selector: .shm-hv .shm-hv-block[data-type="bars"] | property: height | default: 160px
- Bar colour | selector: .shm-hv .shm-hv-block[data-type="bars"] i | property: background | default: linear-gradient(0deg, rgba(246, 33, 164, .35), #f621a4)

**Run button (AI workspace)**

- Run button background | selector: .shm-hv .shm-hv-run | property: background-color | default: #ffffff
- Run button text colour | selector: .shm-hv .shm-hv-run | property: color | default: #111111
- Run button border | selector: .shm-hv .shm-hv-run | property: border | default: 1px solid #ffffff
- Run button corner radius | selector: .shm-hv .shm-hv-run | property: border-radius | default: 100px
- Run button padding | selector: .shm-hv .shm-hv-run | property: padding | default: 14px 32px
- Run button text size | selector: .shm-hv .shm-hv-run | property: font-size | default: 13px
- Run button hover opacity | selector: .shm-hv .shm-hv-run:hover | property: opacity | default: 0.88

**Frame and motion**

- Glow behind the card | selector: .shm-hv .shm-hv-glow | property: background | default: radial-gradient(ellipse, rgba(246, 33, 164, .24), transparent 70%)
- Ring behind the card colour | selector: .shm-hv .shm-hv-ring | property: border-color | default: rgba(246, 33, 164, .19)
- Float speed (one full rise and fall, for example 8s) | selector: .shm-hv .shm-hv-scene | property: animation-duration | default: 8s
- Back plate border colour (spatial) | selector: .shm-hv .shm-hv-backplate | property: border-color | default: #d27cb2
- Tilt response speed (spatial) | selector: .shm-hv .shm-hv-stage | property: transition-duration | default: 0.25s
- Floating label background (spatial) | selector: .shm-hv .shm-hv-chip | property: background | default: linear-gradient(150deg, #303033f5, #151517f5)
- Floating label text colour | selector: .shm-hv .shm-hv-chip | property: color | default: #ffffff
- Floating label corner radius | selector: .shm-hv .shm-hv-chip | property: border-radius | default: 14px
- Floating label dot colour | selector: .shm-hv .shm-hv-dot | property: background-color | default: #f621a4

**Pause button**

- Button text colour | selector: .shm-hv .shm-hv-pause | property: color | default: inherit
- Button text size | selector: .shm-hv .shm-hv-pause | property: font-size | default: 12px
- Button background | selector: .shm-hv .shm-hv-pause | property: background-color | default: transparent
- Button border | selector: .shm-hv .shm-hv-pause | property: border | default: 1px solid #999999
- Button corner radius | selector: .shm-hv .shm-hv-pause | property: border-radius | default: 99px
- Button padding | selector: .shm-hv .shm-hv-pause | property: padding | default: 14px 32px
- Button position (flex-start, center, flex-end) | selector: .shm-hv .shm-hv-controls | property: justify-content | default: flex-start
