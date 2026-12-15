# ICON Companion

A fan-made player companion for the **ICON 1.5 playtest** by Massif Press, in the spirit of COMP/CON.

It is meant for players who are new to ICON. Every choice in the builder shows what it means as you make it.

- **Builder**: a step-by-step level 0 character: concept, bond, bond action, power, four dots, class and job, two abilities, gear, ambitions. An info panel explains whatever you are looking at.
- **Level up**: levels 1 to 12. Spend ability points on abilities and talents, mastery points on masteries, take extra jobs at levels 4 and 8, add bond powers (including a gambit) and action dots, and check your 6-ability expedition loadout.
- **Sheet**: a playbook view of your character with plain-language summaries first and the book wording one click away. Every keyword on the sheet is listed with its meaning.
- **Narrative and Tactical tabs** on the sheet (like COMP/CON's active mode), with trackers for effort, strain, burdens, HP, vigor, resolve and wounds, plus statuses, positive effects, stance, vigilance, blessings, combo token and power dice, with an end-of-fight button that applies the book's after-combat healing.
- **Party**: group name, members, expedition goal and camps, set out / camp / interlude buttons that apply the book's resets and rewards, party resolve, group ambitions, end-of-session xp and camp fixtures.
- **Compendium**: all 12 bonds, all 16 jobs with every ability, and a searchable keyword list.
- **Quick reference**: the action roll, effort, the grid turn, basic abilities, and xp on one page.

Characters are saved in your browser only. Use Export on the Characters page to keep a copy or move to another device.

## Status

Levels 0 to 12. Relic details, a party and camp page, Discord play, a GM view and art come later. The look is a placeholder.

## Sources and credits

- ICON and all rules text belong to Massif Press. Rules text here is transcribed from the free ICON 1.5 playtest PDF (June 2023) and the narrative bonds PDF. Page numbers refer to those PDFs. Buy or download ICON from Massif Press: https://massif-press.itch.io/
- Plain-language summaries are written for this project and are not official.
- This is an unofficial fan project, not affiliated with or endorsed by Massif Press.
- No AI-generated art is used.

## Development

```
npm install
npm run dev      # local dev server
npm run build    # static build in dist/
```

The site deploys to GitHub Pages through `.github/workflows/pages.yml`.

Data lives in `src/data/`. The scripts in `tools/` rebuild `bonds.json` and `jobs.json` from the PDFs (needs `pdftotext` and `pdfplumber`); the PDFs are not in this repo.
