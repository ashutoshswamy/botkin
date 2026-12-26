# Botkin

![The word Botkin with a pink bot in a party hat as the letter o](app/opengraph-image.png)

Animated bot avatars for React. 250 characters that idle, listen, think, speak, finish, fail and sleep, in 3D or flat.

[Browse the bots](https://botkin.ashutoshswamy.in/#collections) | [Design your own](https://botkin.ashutoshswamy.in/studio) | [Docs](https://botkin.ashutoshswamy.in/docs) | [npm](https://www.npmjs.com/package/botkin)

## Install

```bash
npm i botkin
```

One install brings the flat bots, the 3D bots and every picture file. It works with React 18 or newer.

## Show a bot

```tsx
import { Bot } from "botkin";

<Bot name="Lily" state="thinking" size={96} />
```

For 3D, change the import. The props stay the same.

```tsx
import { Bot } from "botkin/3d";
```

Each 3D bot uses one WebGL context, and browsers allow about 16 on a page. Use the flat bot in lists.

## Connect it to your agent

Pass the bot whatever your agent is doing. With the AI SDK:

```tsx
import { useChat } from "@ai-sdk/react";
import { Bot } from "botkin";

const STATE = {
  ready: "idle",
  submitted: "thinking",
  streaming: "speaking",
  error: "error",
} as const;

export function Assistant() {
  const { status } = useChat();
  return <Bot name="Pip" state={STATE[status]} />;
}
```

| State | Use it when |
|---|---|
| `idle` | Nothing is happening |
| `listening` | The user is typing or speaking |
| `thinking` | A request is sent and no answer has arrived |
| `speaking` | The answer is streaming or being read aloud |
| `done` | The task finished |
| `error` | Something failed |
| `asleep` | The bot has been inactive for a while |

## Props

| Prop | Type | Default | What it does |
|---|---|---|---|
| `name` | `BotName` | | One of the 250 bots |
| `config` | `Partial<BotConfig>` | | Your own bot. Use it instead of `name` |
| `state` | `BotState` | `"idle"` | One of the seven states above |
| `size` | `number` | `96` | Width and height in pixels |
| `follow` | `boolean` | `true` | Head and eyes follow the pointer |
| `offset` | `number` | `0` | Seconds to shift the loop, so several bots do not move in unison |
| `label` | `string` | name and state | Text for screen readers. `""` hides the bot from them |
| `className` | `string` | | Added to the wrapper |

## Choose a bot

There are five collections of fifty:

| Collection | Style |
|---|---|
| [Regulars](https://botkin.ashutoshswamy.in/collections/regulars) | Friendly shapes for any app |
| [Slants](https://botkin.ashutoshswamy.in/collections/slants) | One solid shape, two sharp eyes |
| [Dots](https://botkin.ashutoshswamy.in/collections/dots) | Round, bubbly and often dressed up |
| [Pixels](https://botkin.ashutoshswamy.in/collections/pixels) | Drawn on a 16 by 16 grid |
| [Critters](https://botkin.ashutoshswamy.in/collections/critters) | Ears, beaks and tentacles |

Names are typed, so your editor suggests them.

## Make your own

Design one in the [studio](https://botkin.ashutoshswamy.in/studio) and copy the code, or write the config yourself:

```tsx
<Bot config={{ body: "frog", eyes: "wide", extra: "hat", color: "#f7a8b8", accent: "#c92f5a" }} />
```

Colours are written into SVG markup as they are. If they come from your users, check that each one is a hex colour first.

## Use the pictures without React

Every bot is also an SVG in each state, at `images/<state>/<name>.svg`, in lower case.

```html
<img src="https://cdn.jsdelivr.net/npm/botkin/images/thinking/lily.svg" alt="Lily" width="96" height="96" />
```

Or copy them all into your project:

```bash
cp -r node_modules/botkin/images public/bots
```

You can also download a whole collection as a ZIP from its page, or export a single bot as SVG, PNG or video from the studio.

## Work with the data

```ts
import { bots, collections, states, toSvg } from "botkin";

collections[0].bots;          // names in the first collection
bots.Lily;                    // the config behind a name
toSvg("Lily", "thinking");    // SVG markup, also on a server
```

## Help

Found a bug or want a new bot? [Open an issue](https://github.com/ashutoshswamy/botkin/issues).

## Licence

[MIT](LICENSE)
