# botkin

Animated bot avatars for React. 250 characters that idle, listen, think, speak, finish, fail and sleep, in 3D or flat.

    npm i botkin

```tsx
import { Bot } from "botkin";

<Bot name="Lily" state="thinking" size={96} />
```

That one install brings everything: flat bots, 3D bots and picture files. It works with React 18 or newer.

The 3D bot has the same props:

```tsx
import { Bot } from "botkin/3d";
```

## Props

| Prop | Type | Default | What it does |
|---|---|---|---|
| `name` | `BotName` | | One of the 250 bots |
| `config` | `Partial<BotConfig>` | | Your own bot. Use it instead of `name` |
| `state` | `BotState` | `"idle"` | `idle`, `listening`, `thinking`, `speaking`, `done`, `error` or `asleep` |
| `size` | `number` | `96` | Width and height in pixels |
| `follow` | `boolean` | `true` | Head and eyes follow the pointer |
| `offset` | `number` | `0` | Seconds to shift the loop, so several bots do not move in unison |
| `label` | `string` | name and state | Text for screen readers. `""` hides the bot from them |
| `className` | `string` | | Added to the wrapper |

## Your own bot

```tsx
<Bot config={{ body: "frog", eyes: "wide", extra: "hat", color: "#f7a8b8", accent: "#c92f5a" }} />
```

## Pictures

Every bot is also an SVG file in each state, at `images/<state>/<name>.svg`, in lower case.

```tsx
import lily from "botkin/images/thinking/lily.svg";

<img src={lily} alt="Lily" />       // Vite
<img src={lily.src} alt="Lily" />   // Next.js
```

Or copy them all into your public folder:

    cp -r node_modules/botkin/images public/bots

Without a build step, link to one on a CDN:

```html
<img src="https://cdn.jsdelivr.net/npm/botkin/images/thinking/lily.svg" alt="Lily" width="96" height="96" />
```

## Data

```ts
import { bots, collections, states, toSvg } from "botkin";

collections[0].bots;          // names in the first collection
bots.Lily;                    // the config behind a name
toSvg("Lily", "thinking");    // SVG markup, also on a server
```

Colours in a `config` are written into SVG markup as they are. If they come from your users, check that each one is a hex colour first.

Browsers allow about 16 WebGL contexts on a page, and each 3D bot uses one. Use the flat bot in lists.

## Licence

MIT
