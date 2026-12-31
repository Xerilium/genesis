# @xerilium/genesis-core

The Genesis runtime core: the `Context` and the extension point that runtime areas register into.

```ts
import { Genesis, Slot } from "@xerilium/genesis-core";

const greeting = new Slot<string>("greeting");

const context = Genesis.create({
  extensions: [
    {
      name: "greeting",
      install: (builder) => void builder.provide(greeting, "hello"),
    },
  ],
});

context.get(greeting); // 'hello'
```

- Build one `Context` at the composition root. Pass it to classes through their constructors.
- An area (logging, config, errors, i18n) ships a `ContextExtension` and owns its `Slot`.
- Use `builder.provideFactory(slot, (context) => new Service(context))` when a service needs the `Context`. The `Context` runs the factory on the first read.
- In tests, build a fresh `Context` for each test. There is no reset function.

See `.xe/features/runtime-conventions/spec.md` for the pattern every package follows.

## Config

Layered settings and feature flags. Each provider is a flat dict, and a later provider overrides an earlier one.

```ts
import {
  BrowserEnvironment,
  ConfigExtension,
  ConfigSlots,
  Genesis,
} from "@xerilium/genesis-core";

const context = Genesis.create({
  extensions: [
    new ConfigExtension({ environment: new BrowserEnvironment(window) }),
  ],
});

const config = context.get(ConfigSlots.config);
config.load([
  { "app.theme": "light", "$app.locked": true },
  context
    .get(ConfigSlots.domainConfig)
    .load({ staging: { "app.theme": "dark" } }),
  context.get(ConfigSlots.userSettings).load(),
  context.get(ConfigSlots.querystring).load(),
]);

config.get("app.theme"); // 'dark' on the staging host, unless a user setting or `?app.theme=` overrides it
config.isEnabled("app.locked"); // true: a `$` prefix seals a key against every higher provider
```

- `Config` reads text, numbers, dates, and flags. An unknown key returns the zero value.
- `Querystring` mirrors a namespaced `?key=value` into per-tab storage. A bare `?key` is a flag.
- `UserSettings` keeps one store for each account. Call `hydrate(accountKey)` after sign-in and `clear()` after sign-out.
- Sealing locks behavior and is not security. No setting may hold a secret.

See `.xe/features/config-settings/spec.md` for the contract.
