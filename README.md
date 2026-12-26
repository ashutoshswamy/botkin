# Botkin

Animated bot avatars for React apps. Pick one of 250, or design your own, and see it idle, listen, think, speak, finish, fail and sleep. Every bot comes in 3D and flat, as one file you copy into your project.

The user guide (props, states, image links, troubleshooting) is the `/docs` page of the site.

## Run it

    npm install
    npm run dev      # http://localhost:3000
    npm test
    npm run lint
    npm run build && npm start

## Pages

| Address | What it is |
|---|---|
| `/` | Landing page |
| `/docs` | User guide |
| `/collections/[slug]` | Browse a collection and copy or download it |
| `/collections/[slug]/download` | ZIP of the collection: two components and 350 SVGs |
| `/avatars/[collection]/[name].svg?state=thinking` | One still picture |
| `/studio` | Editor. The address holds the bot, so any address is a share link |

## Code

| File | What it does |
|---|---|
| `lib/bot.ts` | Shapes, motion (`poseAt`) and flat drawing. Has no imports, because it is pasted into exported components |
| `lib/flat-bot.tsx`, `lib/bot-3d.tsx` | The two renderers. Also exported as they are |
| `lib/collections.ts` | The five collections, fifty bots each |
| `lib/cast.ts` | Colours, share links and component export |
| `lib/pack.ts` | The ZIP |
| `lib/export.ts` | SVG, PNG and video in the browser |
| `lib/highlight.ts` | Shiki. Runs on the server only |
| `components/` | Landing sections, collection picker, studio, code block |

## The npm package

`package/` holds the `botkin` package. It is compiled from the same files in `lib/`, so a new bot or state is in the next build by itself.

    npm run build:package        # writes package/dist and package/images
    cd package && npm publish    # builds first, then publishes

Raise `version` in `package/package.json` before each release. `npm test` builds the package and renders from it.

## Common changes

**Change or replace a bot.** Edit its line in `lib/collections.ts`. Collections must stay the same size and names must be unique. A bot must also stand out from the avatar background. `npm test` checks all three.

**Add a body.** Add its name to `BODIES` in `lib/bot.ts` and its shape to `anatomy`. For a pixel body, use `PIXEL_BODIES` and `SPRITES`. The studio, the docs and the tests pick it up.

**Add a state.** Add it to `STATES` and `poseAt` in `lib/bot.ts`, then to `PAGES` and `STATE_COPY` in `lib/cast.ts` and `WHEN` in `app/docs/page.tsx`. Its motion must end where it starts.

**Show code on a page.** Call `highlight()` in a server component and pass the result to `CodeBlock`. For an example that changes as the user clicks, put a capital word such as `NAME` in it and pass the value in `fill`.

## Before you publish

Image links work for other people only when the site is hosted publicly.

## Licence

MIT. The root `LICENSE` is copied into every ZIP and into the npm package.

See `DESIGN.md` for the visual rules.
