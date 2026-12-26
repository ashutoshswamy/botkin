# Design

A mid-century picture book: flat saturated pages, a simple character that always faces you, one plain sentence.

- **Colour belongs to the page.** Each state owns a stage colour (`PAGES` in `lib/cast.ts`), with a fallback when the bot is painted the same hue. Panels stay cool neutral; controls are ink. Never add a UI accent colour.
- **Every avatar sits on one background** (`AVATAR_PAGE`, blue) in tiles, rows, docs and the collection preview. State colours are for the studio stage and the landing page.
- **Code** is highlighted by Shiki on the server, on the neutral well colour, in both themes.
- **Signature:** a state change floods the stage from behind the bot (700ms) and rewrites the caption. Nothing else on the page makes an entrance.
- **Type:** Gabarito only. Monospace is for code.
- **Radii:** controls and tiles 12px, inner segments 8px, stage 28px, colour chips round.
- **Selection** is a 3px ink ring on picture tiles, solid ink on word segments.
- **Options are drawn on the user's own bot**, never as generic icons.
- **Themes:** tokens in `app/globals.css`, following the system setting. Stage colours are the same in both.
- **Motion** lives in `poseAt` (`lib/bot.ts`). 3D, flat and exports all read it. Every state loops in 6 seconds, eyes change shape behind a blink, and reduced motion holds one good frame.
- **Landing page** (`app/page.tsx`): the same pages at full width. Hero yellow, night blue at the end; the states section keeps the flood. Its one entrance is the hero lineup hopping up from below. Every lineup shows one bot per collection, and every collection has the same number of bots.
