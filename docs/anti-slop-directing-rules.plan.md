# Anti-slop directing Productioniin

**Status:** implemented locally (not yet committed)  
**Source:** [AI slop is a directing problem · 24 rules](https://sirlifehacker.github.io/rules-ai-video-breaks/)  
**Queued goal:** commit + push + merge anti-slop directing into main

## Overview

Tuodaan 24 AI video directing -sääntöä Production Studion recipe-/critic-polkuun: yksi frontend-toggle ja takaraivo-injektio LLM-planningiin, beat-prompteihin ja review-criticiin.

## Verdict

Periaatteet sopivat paremmin **Productionin takaraivoon recipe-togglesillä** kuin erilliseen Settings-näkymään 24 checkboxilla.

Sivu on 24 paste-kelpoista ohjetta (Camera / Frame / Light / Performance / Edit / World). Meillä on jo sama kuvio:

- Recipe-chipit → `systemAddon` → LLM ([productionRecipes.js](../packages/studio/src/lib/productionRecipes.js), UI [ProductionStudio.jsx](../packages/studio/src/components/ProductionStudio.jsx))
- Brief `keep` / `avoid` + `beatToGenerationPrompt` ([productionSpec.js](../packages/studio/src/lib/productionSpec.js))
- Critic contact sheetillä (`buildCriticPrompt` / `runCritic`)

## Approach

**Yksi recipe `anti-slop-directing` (oletus OFF)** + sama data criticille ja gen-prompteille.

```mermaid
flowchart LR
  chip[Recipe chip Anti-slop]
  data[directingRules.js 24]
  plan[Spec and story systemAddon]
  gen[beatToGenerationPrompt clause]
  critic[buildCriticPrompt rubric]
  chip --> data
  data --> plan
  data --> gen
  data --> critic
```

## Implementation checklist

- [x] `packages/studio/src/lib/directingRules.js` — 24 sääntöä + addon/rubric/generation helperit
- [x] `productionRecipes.js` — recipe `anti-slop-directing`
- [x] `ProductionStudio.jsx` — chip, details, gen/critic kytkentä
- [x] `productionSpec.js` — `antiSlopClause` + critic `rubric`
- [x] `tests/productionSpec.test.js` — 24 rules + injection tests
- [ ] Commit, push, PR, merge to main

## Files

| File | Role |
|------|------|
| [directingRules.js](../packages/studio/src/lib/directingRules.js) | Vendored 24 rules + helpers |
| [productionRecipes.js](../packages/studio/src/lib/productionRecipes.js) | Recipe chip entry |
| [productionSpec.js](../packages/studio/src/lib/productionSpec.js) | Gen + critic hooks |
| [ProductionStudio.jsx](../packages/studio/src/components/ProductionStudio.jsx) | UI toggle + details |
| [productionSpec.test.js](../tests/productionSpec.test.js) | Tests |

## Out of scope

- Director / Cinema / Video -globaali asetus
- Sivuston SVG/videoiden kopiointi
- Aina-päällä -käyttäytyminen (opt-in only)
