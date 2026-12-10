# @xerilium/genesis-i18n

Localized strings, language and region resolution, and compact date, number, and currency formats. It depends on `i18next` only.

Spec: [`.xe/features/i18n/spec.md`](../../.xe/features/i18n/spec.md)

## Use

```ts
import {
  configureI18n,
  initI18n,
  formatCurrency,
} from "@xerilium/genesis-i18n";

configureI18n({ config, logger }); // your settings reader and logger
await initI18n({
  en: enCatalog,
  loadLanguage: (language) =>
    import(`./locales/${language}.json`).then((m) => m.default),
});

formatCurrency(41871, "USD"); // $41,871
```

- `config` reads `i18n.lang`, `i18n.region`, `i18n.fiscalStart`, and `i18n.enablePseudoLoc`.
- `use: [initReactI18next]` binds React. The package has no UI framework dependency.
- `@xerilium/genesis-i18n/guard` exports `findLocaleBypasses` for a consumer's tests.

## Develop

```sh
pnpm typecheck
pnpm test
pnpm build
```
