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

## Errors

Declare each error code in `codes/{Code}.md`. `pnpm run build:codes` writes the typed module, the catalog, and `locales/en/errors.json`.

```ts
import {
  ErrorRegistryExtension,
  ErrorSlots,
  Genesis,
} from "@xerilium/genesis-core";

const context = Genesis.create({
  extensions: [
    new ErrorRegistryExtension({
      logger: (context, source) => myLogger(context, source),
      translator: (context) => myLocale(context),
    }),
  ],
});

const errors = context.get(ErrorSlots.registry);
throw errors.create("UnhandledError");
```

- `ErrorRegistry` holds the codes of one `Context`. A package registers its own codes with `registerCodes` and `registerMitigations`.
- `AppError` reads its message and next step from the registry it receives. `ExternalError` wraps an error from another system.
- `ErrorBoundary` (`@xerilium/genesis-core/react`) catches render errors, logs them through the `Context`, and renders an alert. React is an optional peer dependency.
- A package outside core builds its own codes with `RegistryBuilder` (`@xerilium/genesis-core/error-registry/build`). Pass `augmentModule: '@xerilium/genesis-core'` so its codes type `AppError`. The build needs `gray-matter`.

See `.xe/features/error-handling/spec.md` and `.xe/features/error-registry/spec.md`.
