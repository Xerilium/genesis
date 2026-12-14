import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { parse } from "node-html-parser";

export const ROOT = join(dirname(fileURLToPath(import.meta.url)), "../..");
export const DOCS = join(ROOT, "docs");

export const read = (rel: string) => readFileSync(join(ROOT, rel), "utf8");
export const page = (rel: string) =>
  parse(read(join("docs", rel)), {
    blockTextElements: {
      script: true,
      noscript: true,
      style: true,
      pre: false,
    },
  });
export const home = () => page("index.html");

/** The inner HTML of the home page body, without scripts. */
export const homeBody = () =>
  /<body[^>]*>([\s\S]*)<\/body>/
    .exec(read("docs/index.html"))![1]
    .replace(/<script[\s\S]*?<\/script>/g, "");

export const words = (text: string) => text.trim().split(/\s+/).filter(Boolean);

/** The decoded text of a `<code id>` snippet in the home page source. */
export const snippet = (id: string) => {
  const m = new RegExp(`<code id="${id}">([\\s\\S]*?)</code>`).exec(
    read("docs/index.html"),
  );
  return (m?.[1] ?? "")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&amp;/g, "&");
};
