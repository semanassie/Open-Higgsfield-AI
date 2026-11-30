# v2-integraatio

[v2](https://github.com/agentnativeinc/v2) (MIT) on ulkoinen CLI videoprojektien versionhallintaan. Sama kuvio kuin vork: Electron spawnsaa virallisen binäärin, selain ei säilytä mediaa. Binääriä ei vendoroida.

## Rajaukset

| Aihe | Päätös |
|---|---|
| Binääri | Etsitään `V2_BIN`, tallennetusta polusta, `~/.local/bin/v2`, PATH. Windowsilla automaattinen WSL-tunnistus (`wsl::<polku>`). |
| Windows | Viralliset releaset ovat macOS/Linux. Windowsilla `v2` ajetaan WSL:n kautta (`wsl.exe --cd <kansio> -- /usr/local/bin/v2 ...`), ja `v2 diff --no-open` avaa osoitteen Windows-selaimessa. |
| Ensimmäinen viipale | Status, probe, project pick, init, log, save, restore, import, diff, push. |
| Save UI | Agentti / bridge JSON — ei lomaketta studion ensimmäisessä viipaleessa. |

## Tiedostosaumat

1. `electron/lib/v2Paths.js` — binäärihaku
2. `electron/lib/v2Provider.js` — IPC / bridge handlers
3. `electron/preload.js` + `electron/main.js`
4. `src/lib/v2Client.js` + `src/components/V2Studio.js`
5. `scripts/local-studio-bridge.js` — `/v1/v2/*` (alias: `vork:bridge`)
6. `skills/v2/SKILL.md` — agentille
7. `tests/v2Provider.test.js`

Asetukset: `userData/local-ai/v2.json`. Oletusprojekti: `userData/local-ai/v2/projects/default/`.
