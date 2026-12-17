# Sources and redistribution

phu-workflow's own code and guides use the [MIT license](LICENSE). Keep the following upstream notices with the corresponding material, including when copying individual skills. The installer includes both notices in every profile.

| Material shipped | Source reviewed | Copyright and terms |
| --- | --- | --- |
| [194 product palettes](skills/phu-ui-ux/colors.csv) from UI/UX Pro Max, unchanged except possible line endings | [colors.csv at 4c3e245](https://github.com/nextlevelbuilder/ui-ux-pro-max-skill/blob/4c3e245ba35b05be63768977a7e185acb95d77d4/src/ui-ux-pro-max/data/colors.csv), Git blob `316d3c36d349f6702f4cd071356c14edd14610b9` with LF | Copyright (c) 2024 Next Level Builder. [MIT notice](skills/phu-ui-ux/LICENSE-ui-ux-pro-max) |
| [Grouping and functional-control guidance](skills/phu-antislop/SKILL.md) adapted from “Nested Boxes” and “Placebo Controls” | [Anti-slop core at 823aa67](https://github.com/miqdadbadjuber/anti-slop/blob/823aa67efe896817bc6699769dd778f0dea04059/skills/antislop/SKILL.md) | Copyright (c) 2026 Miqdad Badjuber (antislop). [MIT notice](skills/phu-antislop/LICENSE-antislop) |

The palette lookup and workflow are local to this project. Neither upstream installer, the full skills, other datasets, fonts, icons nor browser binaries are included. Check asset rights separately before using them in a product. The text-pair calculation follows the [WCAG contrast definition](https://www.w3.org/TR/WCAG22/#dfn-contrast-ratio); it is not a page audit.

## Selection notes

| Need | Included | Boundary |
| --- | --- | --- |
| One brief to working prototype | [First journey and acceptance checks](skills/phu-prototype/SKILL.md), [API and storage checks](skills/phu-backend/SKILL.md) | No mandatory subagent, provider, account, external database or deployment |
| UI design and review | [Product layouts, typography and color](skills/phu-ui-ux/SKILL.md), anti-slop and 15 [specialist UI guides](skills/phu-workflow/catalog.md) | A full UI/UX Pro Max installation may supplement the built-in data; no separate install needed for the included features |
| Failure recovery | [Loop guidance](skills/phu-loop-guard/SKILL.md) and the optional [Pi runtime](pi/index.ts) | No Claude or Git hooks installed. Matching a command alone does not prove the same defect; example data alone does not prove a false claim. |
| Review | [Review the actual diff](skills/phu-review/SKILL.md) | Advice on a plan is not approval of an implementation. No automatic reviewer or fixed model. |

Other tools in the original development environment include [mattpocock/skills](https://github.com/mattpocock/skills), [emilkowalski/skills](https://github.com/emilkowalski/skills) and [chrome-devtools-axi](https://github.com/kunchenguid/chrome-devtools-axi). These are not redistributed or required. Personal configuration, private transcripts, global hooks, unrelated media and office tools are outside the package.
