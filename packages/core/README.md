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

## Logging

`src/logging` holds the Logger. Install `LoggingExtension`, then create a Logger for each component. See `.xe/features/logging/spec.md`.

```ts
const context = Genesis.create({ extensions: [new LoggingExtension()] });
Logger.init(context, { providers: [new ConsoleProvider()] });
Logger.create(context, 'Checkout').trace('OrderPlaced', { items: 3 });
```
