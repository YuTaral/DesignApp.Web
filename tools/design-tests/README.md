# Design tests

Scripts that test what the room builder and the photo AI can produce, beyond the e2e passes. They drive the user's
running app (Visual Studio F5, http://localhost:5173) in headless Firefox through `../../e2e/ff.mjs`. Run them from
this folder: `node <script> ...`.

**PAID** scripts use the real AI and cost money: get the user's OK with a cost estimate first. Typical costs: a FLUX 3
Klein photo about 1 cent, a 360° photo a few cents, reading a photo into a plan with Claude about 2 cents.

| Script | Paid | What it does |
|---|---|---|
| `build3d.mjs <plans.js> <out>` | no | Builds rooms by hand from a plans script (as a user would place them) and saves each plan's 3D guide to `<out>/kitchen<n>-3d.png`. Check these before paying for photos. |
| `kitchens.js` | – | The plans script for Houzz's top-5 kitchens of 2026; copy it per room type. Runs inside the page: it ends with `JSON.stringify(made)`. Positions in cm: x across from the left wall, y down from the back wall. |
| `newrooms.mjs <out> [RoomType]` | yes | One Realistic run (own view + next wall) of each newer room type, or just one. |
| `realistic.mjs <out>` | yes | A furnished living room and bedroom: Realistic run of two views and the 360°, to check that the views match. |
| `views.mjs <out> [--yes]` | yes with `--yes` | Same rooms, separate runs vs one run, to compare matching. Without `--yes` it only builds. |
| `recreate.mjs <refs> <out> <name>...` | yes | Upload reference photos, read them into plans (Build in 3D), one Realistic photo each. |
| `photograph.mjs _ <out> <name>=<planId>...` | yes | Generate only, for plans read in an earlier run (see below). |
| `ui-sweep.mjs <out> [light\|dark]` | no | Full-page screenshots of every page, desktop and phone, both themes; prints any sideways overflow. |
| `ui-dialogs.mjs <out>` | no | The dialogs at their top and bottom, desktop and phone, both themes. See `DESIGN.md`. |

## The design recreation test

For each room type: research its top 5 current designs, write them as a plans script (like `kitchens.js`), run
`build3d.mjs` and check the guides, then photograph the plans with a Realistic run (with the user's OK). Send the user
a sheet per room type, original | 3D build | photo (made with Python + Pillow), and an evaluation: what matches and
what the app can't do yet.

## Things to know

- Plans must be created with `POST /api/plans?ai=Real` (or the Real AI switch in the app), or the "photo" is the fake
  AI's copy of the guide and the paid run proves nothing.
- Each Firefox run is a new guest. `photograph.mjs` hands plans from an earlier guest to the new one by updating
  `room_plans.owner_id` in the local database with `docker exec ... psql`; set `DESIGNAPP_PG` to the Aspire postgres
  container's name (`docker ps`) if it isn't the default.
- Keep reference photos and outputs out of the repo (pass an outside folder as `<out>`).
