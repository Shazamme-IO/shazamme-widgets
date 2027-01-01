Build the Design Editor for this widget. Every line is one style a site builder can change. Keep the selectors and properties exactly as written. Group under the headings.

**Motion**

- Drift speed (one full float, for example 7.5s) | selector: .shm-tpca .shm-tpca-art | property: animation-duration | default: 7.5s
- Sweep speed (one pass of light, for example 9s) | selector: .shm-tpca .shm-tpca-shine | property: animation-duration | default: 9s
- Sweep strength (0 to 1; 0.35 in the hero, 0.55 is brighter) | selector: .shm-tpca .shm-tpca-shine | property: opacity | default: 0.35

**Artwork**

- Artwork shadow (the closing band uses drop-shadow(0 20px 24px #00000055)) | selector: .shm-tpca .shm-tpca-img | property: filter | default: none
- Corner radius | selector: .shm-tpca .shm-tpca-img | property: border-radius | default: 0px

**Pause button**

- Button text colour | selector: .shm-tpca .shm-tpca-pause | property: color | default: #bcbcc0 (on a light band use a dark grey such as #45454b)
- Button text size | selector: .shm-tpca .shm-tpca-pause | property: font-size | default: 11px
- Button background | selector: .shm-tpca .shm-tpca-pause | property: background-color | default: transparent
- Button border | selector: .shm-tpca .shm-tpca-pause | property: border | default: 0 solid transparent
- Button corner radius | selector: .shm-tpca .shm-tpca-pause | property: border-radius | default: 20px
- Button padding | selector: .shm-tpca .shm-tpca-pause | property: padding | default: 14px 32px
- Button hover text colour | selector: .shm-tpca .shm-tpca-pause:hover | property: color | default: #ffffff
- Button hover background | selector: .shm-tpca .shm-tpca-pause:hover | property: background-color | default: transparent
- Button position (flex-start, center, flex-end) | selector: .shm-tpca .shm-tpca-controls | property: justify-content | default: flex-end
- Focus ring colour | selector: .shm-tpca .shm-tpca-pause:focus-visible | property: outline-color | default: #F621A4
