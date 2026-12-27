<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.

## What Lovable manages

Rules outside this block are the project's own. Change the pieces below in
Lovable, not by hand. With the [Lovable MCP](https://mcp.lovable.dev)
connected, `send_message` asks Lovable to do it; otherwise ask the user to
use the editor.

- **Database.** Do not add or edit `supabase/migrations/` or `drizzle/`.
  Ask Lovable to change the schema.
- **Generated files.** Do not edit a file whose header says it is automatically
  generated.
- **AI gateway.** Keep model calls on Lovable's gateway, and keep
  `LOVABLE_API_KEY` out of browser code.
- **Connectors.** Lovable provides native connectors. `list_connectors` shows
  which are enabled; `get_connector_setup_url` only returns the dashboard link. When a
  connector is enabled, calls go through the connector gateway and need
  `LOVABLE_API_KEY`. When Lovable does not provide one, users can bring their
  own key and store it in Secrets.
- **Secrets.** Lovable manages them. Do not put secret values in the repo.
<!-- LOVABLE:END -->

## Game architecture
- Game rules are pure functions in `src/game/logic.ts` over a serializable `GameState`; components never mutate state directly. Why: rules stay testable (`src/test/game.test.ts`) and independent of rendering.
- Every visual is looked up in `src/config/assetsConfig.ts` and drawn by `src/components/game/Sprite.tsx` (`imageUrl` -> `<img>`, else placeholder). Never hard-code an emoji or image for a game entity elsewhere. Why: sprites must be swappable without touching logic.
- Persistence is `localStorage` only (`src/game/storage.ts`), read after mount; timers are stored as timestamps so growth continues while the tab is closed. Why: no backend or login by design.
- Sprite images are CDN asset pointers in `src/assets/sprites/<assetKey>.asset.json`, picked up by name through the glob in `assetsConfig.ts`; never commit raw image files. Why: swapping a drawing is replacing one pointer, and the repo stays small.
- Exception (2026-12-27): the second art set for the Sítio (Guilherme's sheets made in Nano Banana, cut from their white background) lives as WebP files in `public/sitio-arte/` (about 870 KB), listed with their scale and offset in `src/config/sitioArt.ts`, because it was added through GitHub with no Lovable credit to upload assets. `NEW_ART_FOR` in `assetsConfig.ts` points the older keys (ground, plots, wheat, strawberry, fence, barn, coop, windmill, cow, icons) at it; each new shop item uses the image of the same name. Tile art (trees, flower beds, buildings on a grass base, crop tiles) has its scale set so the base diamond is one tile wide and `offsetY` of about a tenth of a tile for the base's thickness; free-standing art (animals, fences, machines) has a hand-picked scale. Moving these into Lovable assets later only means changing the URLs in `sitioArt.ts`.
- Shop items added the same day (fruit trees, 23 animals with collection, buildings and decorations) are built from Guilherme's own catalog (prices, levels, XP, times) by the helpers `tree`, `animal` and `thing` in `src/game/data.ts`; the shop has tabs Sementes, Árvores, Animais, Construções and Decorações. `STRUCTURE_ORDER` is sorted by level and price.
- Watering and withering (2026-12-27): the Regador tool (key 3) waters a growing plant once per planting and moves `plantedAt` back by `WATER_SPEEDUP` of its grow time (`WATER_SPEEDUP_TANK` with a Caixa-d'água). A ready plant withers `witherAfterMs(growMs)` (3x its grow time) after it is ready; a withered plant can't be harvested, the foice clears it and 1 Nota Verde revives it. `GameState.witherSince` keeps old saves safe: saves without it get the time they were opened, so nothing withers at once. Unwatered seeds draw `terra_seca`, withered plants draw `trigo_murcho`. Every building in the Construções tab except the barn (which gives its harvest bonus) has a `produce` cycle.
- Machines 2x2 (2026-12-27, Guilherme's request): Trator (level 2) plows, Semeadeira (level 3) plants the chosen seed and Colheitadeira (level 4) harvests the 4 tiles from the tapped corner (`machineCells` keeps them inside the map), each use costing 1 fuel (`FUEL_MAX` 20, +1 every `FUEL_EVERY_MS`, stored as `fuel`/`fuelAt`; old saves start full) plus the normal coin cost per tile. They are tools picked in `MachineDock` (left side), independent of the Trator/Colheitadeira buildings in the shop. Mouse users see the 4 tiles highlighted on hover; on touch the first tap shows the area (`Ghost.at`) and a second tap on it confirms. The Semeadeira art is a single picture Guilherme sent (white background removed, not sliced) in `public/sitio-arte/semeadeira.webp`; it is used on the machine button, the 2x2 preview and the Semeadeira building in the shop (Construções, level 5). The Sítio has no in-game sprite upload screen; art is swapped by replacing files in `public/sitio-arte/`.
- Neighbor visit (2026-12-27): the Vizinho button in the toolbar swaps the map for the Fazendeiro Zé farm (`NEIGHBOR_FARM` in `data.ts`, drawn by `NeighborView` through the same `IsoMap`). `helpNeighbor` spends 1 of `HELPS_MAX` helps (1 back every `HELP_EVERY_MS`), pays `HELP_COINS`/`HELP_XP` and gives `HELP_BONUS` on the 5th help of a round; saved in `GameState.neighbor`.
- Old layout removed (2026-12-27, Guilherme asked for only the new look): `arvore`, `pinheiro` and `cogumelos` are `hidden` in the shop and `LEGACY_KIND` turns saved ones into `laranjeira`, `cerejeira_flor` and `rosas`. Crops without new art (milho, cenoura, tomate, abóbora, girassol, melancia stages 3-4), the Seta/Pá toolbar icons and the `fundo` background still use the old art until new sheets arrive.
- Land expansion (2026-12-27): `GameState.size` (start 10, old saves 12, max `GRID_SIZE` 18). The world is always drawn for 18x18 and the farm grows from the top corner toward +col/+row, so nothing moves; `EXPANSIONS` lists the shop's 📐 Expansões tab. A wooden fence (`fenceOf` in `IsoMap`) follows the border.
- Shelters (2026-12-27): Galinheiro (6 birds) and Estábulo (4 horses), `SHELTERS` in `data.ts`. Tapping one opens `ShelterDialog` to house animals (`houseAnimal` removes them from the map into `FarmObject.housed`) or release them (`releaseAnimal`, nearest free tile). With animals inside the cycle is 60 s and `collect` adds every animal's yield, rolls a mystery egg (`EGGS`: bronze, prata, ouro, platina, the last drawn with the diamond egg art) in the coop and `FOAL_CHANCE` of a Potrinho in the stable.
- Sounds are synthesized in `src/game/audio.ts` (no files; the context starts on the first tap, which iPhone requires). Free-roaming animals get the `animal-idle` CSS animation and turn sides on a timer derived from their id (`alive` in `IsoMap`).
- Balance values (crops, structures, levels, missions) live only in `src/game/data.ts`.
- Chance is drawn by the caller and passed in (`harvest(..., roll)`), and orders derive from their number (`makeOrder`). Why: rules stay pure and testable.
- New save fields need a default in `parseSave`; do not bump `SAVE_VERSION` for them. Why: a version bump discards existing farms.
- Items without a painted sprite are drawn in `src/components/game/FarmArt.tsx`; adding `<assetKey>.asset.json` replaces the drawing.
- Sound is synthesized in `src/game/audio.ts` with Web Audio; no audio files.

## Sitemap architecture
- Derive sitemap paths from router decisions with `src/lib/sitemap.ts`; every route must set `staticData.sitemap`. Why: public pages stay discoverable without manual URL inventories or exposing game saves.

## Site layout
- `/` is a picker with two games and the login panel: `/sitio` (Sítio Pé de Vento, the React game) and `/fazioni` (Fazioni: Mercado e Assadão).
- Each game has its own address, and `/` shows only that game: sitiopedevento.online (and www) shows only the Sítio, jogo.fazioni.app only the Fazioni game, any other host (Lovable preview, localhost) both. The host list is `siteForHost` in `src/lib/site.ts` (tested); the index loader reads the host with `currentHost` (`src/lib/host.ts`), so the first server render is already right. `/sitio`, `/fazioni` and `/painel` still open on every host; only the links are hidden.
- The Fazioni game is one self-contained HTML file, `src/games/fazioni.html`, served at `/jogos/fazioni` by the server route `src/routes/jogos.fazioni.ts` and shown full screen in an iframe by `/fazioni`. The route which adds `[hidden]{display:none!important}` (`src/lib/fazioni.ts`): the game hides its panels with the `hidden` attribute and its own CSS would otherwise keep them on screen. Update it by replacing that file; it saves under its own localStorage key, so it never touches Sítio saves. Link to it with a plain `<a href="/fazioni">`.

## Accounts and cloud saves
- Login is email + password on Lovable Cloud (Supabase auth), in `src/components/account/AccountPanel.tsx`; `src/lib/cloud.ts` wraps Lovable's generated client (`src/integrations/supabase/client.ts`) and turns accounts off when `VITE_SUPABASE_URL` or `VITE_SUPABASE_PUBLISHABLE_KEY` is missing.
- Saves stay in each game's own localStorage key. `CloudGate` (`src/components/account/CloudGate.tsx`) copies the account save onto the device before a game mounts, then copies the device save back every 10 s and when the page is hidden. Why: neither game needed changing, and offline play still works. The decision rules are `planSync` in `src/lib/cloudSave.ts` (tested).
- Table `public.game_saves(user_id, game, data text, updated_at)` (created directly in the database on 2026-12-27, before drizzle was set up; ask Lovable for any schema change), primary key (user_id, game), RLS so each player reads and writes only their own rows; `game` is `sitio` or `fazioni`. A new game needs its id added to the table's check constraint and to `SAVE_KEYS`.
- Signing out saves to the account, then clears both games from the device, so the next person on a shared computer starts clean.
- Master (admin) account: `public.admin_users(user_id)` lists who may see everyone's progress (today only mercadofazioni@gmail.com). `is_admin()` and `admin_players()` are security-definer functions that check that list on the server; `admin_players()` returns every account with its saves summarised (level, money, fama, day, last access) and raises `forbidden` for anyone else. The table itself is closed to players, and `game_saves` RLS is unchanged. Added through Lovable's migration (drizzle/migrations/0000_admin_users_and_admin_players.sql) on 2026-12-27. The read-only screen is `/painel` (`src/routes/painel.tsx`, `src/lib/admin.ts`); the account panel on `/` shows a "Painel do mestre" button only when `is_admin()` is true. To add another master, insert their user id into `admin_users`.
- Test mode for the master: `/fazioni?teste=1` checks `is_admin()` and, only for the master, loads `/jogos/fazioni?teste=1` without `CloudGate`. The game then saves under `fazioni-mercado-assadao-teste` (never synced to the account or shown in `/painel`) and shows a 🛠 button in the top bar with: go to any level, unlock everything, add money, fill shelves, skip an hour, dirty the restrooms, restart the test and leave test mode. Opening `/jogos/fazioni?teste=1` by hand only gives that local test save, so it cannot change anyone's real progress.

- Economy review (2026-12-27, Guilherme's rules): level N to N+1 costs N x 100 XP (`xpForLevel`); saves without `xpCurve: 2` are converted by `convertLegacyXp`, keeping the level and the share of the way to the next one. Each level adds 2 to the fuel tank (`fuelMax`) and a level-up refills fuel and the neighbor helps (the game has no separate energy, so the fuel tank stands for it). Every producing structure (animals, trees, buildings) collects `COLLECT_SHARE` = 25% of its price. Neighbor helps come back every 30 s.
- Visual polish (2026-12-27): the farm is drawn over Guilherme's painted scenery (`public/sitio-arte/fundo.webp`, 864x1152, white removed); the farm diamond covers 95% of the image width and sits on its empty lawn (`sceneryW`/`SCENERY_CENTER` in `IsoMap`), scaling with expansions. With that image there is no tiled ground or grid; the hovered or tapped tile gets a soft white glow. Every standing sprite has a contact shadow. The border fence has the porteira in the middle of the front-right edge, facing the road in the picture. Loose rustic `cerca` pieces from the old look were removed once on load (`fencesCleared`) and refunded; `cerca` is hidden from the shop. On phones the fuel counter sits above the machine buttons so the top bar has room for "Nível".
- Plots and starter farm (2026-12-27): plots are drawn as dug soil in SVG (`PlotGround`: furrows, inner shadow, soft grass rim); crop sprites from the new art get `sunken` in `Sprite`, which clips away the soil block below the tile diamond. Corner posts (`CornerPost`) close the border fence at the 4 vertices. A brand-new farm (`newGame`, used by `loadGame` when there is no save and by Reset) starts with a 3x2 plot block (2 ripe wheat, 2 growing strawberries, 2 empty), a chicken, a sheep, an orange tree (no new apple-tree art exists) and a hay bale, with `witherSince` 30 minutes ahead so nothing withers right away. `createInitialState` stays empty for tests and save parsing.
