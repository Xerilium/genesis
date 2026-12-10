import { describe, it, expect } from "vitest";
import { validateCatalog } from "./validate";

const en = {
  App: { title: "Sample app", signIn: "Sign in" },
  Errors: { notFound: "Page not found" },
};

describe("validateCatalog", () => {
  // @req FR:i18n/strings.missing
  it("passes when the catalog contains every key present in English", () => {
    const fr = {
      App: { title: "Appli exemple", signIn: "Se connecter" },
      Errors: { notFound: "Page introuvable" },
    };
    expect(() => validateCatalog("fr", fr, en)).not.toThrow();
  });

  // @req FR:i18n/strings.missing
  // @req FR:i18n/strings.missing.@function
  // @req FR:i18n/strings.missing.report
  it("throws listing every key the catalog omits", () => {
    const fr = { App: { title: "Appli exemple" } };
    expect(() => validateCatalog("fr", fr, en)).toThrowError(/App\.signIn/);
    expect(() => validateCatalog("fr", fr, en)).toThrowError(
      /Errors\.notFound/,
    );
  });

  // @req FR:i18n/strings.missing
  it("throws when a nested container is entirely absent", () => {
    const fr = {
      App: { title: "Appli exemple", signIn: "Se connecter" },
    };
    expect(() => validateCatalog("fr", fr, en)).toThrowError(/fr/);
  });

  // @req FR:i18n/strings.missing
  it("ignores extra keys the catalog adds beyond English", () => {
    const fr = {
      App: { title: "Appli exemple", signIn: "Se connecter", extra: "Bonus" },
      Errors: { notFound: "Page introuvable" },
    };
    expect(() => validateCatalog("fr", fr, en)).not.toThrow();
  });
});
