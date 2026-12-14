import { describe, it, expect } from "vitest";
import { CatalogValidator } from "./validate.js";

const en = {
  App: { title: "Genesis", signIn: "Sign in" },
  Errors: { notFound: "Page not found" },
};

describe("CatalogValidator", () => {
  // @req FR:i18n/strings.missing
  // @req FR:i18n/$catalog
  it("passes when the catalog contains every key present in English", () => {
    const fr = {
      App: { title: "Genesis FR", signIn: "Se connecter" },
      Errors: { notFound: "Page introuvable" },
    };
    expect(() => CatalogValidator.validate("fr", fr, en)).not.toThrow();
  });

  // @req FR:i18n/strings.missing
  it("throws listing every key the catalog omits", () => {
    const fr = { App: { title: "Genesis FR" } };
    expect(() => CatalogValidator.validate("fr", fr, en)).toThrowError(
      /App\.signIn/,
    );
    expect(() => CatalogValidator.validate("fr", fr, en)).toThrowError(
      /Errors\.notFound/,
    );
  });

  // @req FR:i18n/strings.missing
  it("throws when a nested container is entirely absent", () => {
    const fr = {
      App: { title: "Genesis FR", signIn: "Se connecter" },
    };
    expect(() => CatalogValidator.validate("fr", fr, en)).toThrowError(/fr/);
  });

  // @req FR:i18n/strings.missing
  it("ignores extra keys the catalog adds beyond English", () => {
    const fr = {
      App: { title: "Genesis FR", signIn: "Se connecter", extra: "Bonus" },
      Errors: { notFound: "Page introuvable" },
    };
    expect(() => CatalogValidator.validate("fr", fr, en)).not.toThrow();
  });
});
