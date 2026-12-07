// Builds the CSS from src/css/index.css.
//   node scripts/build-css.mjs                  -> dist/genesis.css (+ dist/fonts, used by "./css")
//   node scripts/build-css.mjs --standalone     -> dist/genesis.standalone.css (fonts embedded)
//   node scripts/build-css.mjs --site <dir>     -> <dir>/<minor>/, <dir>/<major>/, <dir>/latest/, <dir>/fonts/
import { build } from "esbuild";
import { cp, mkdir, readFile, rm, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";

const entry = "src/css/index.css";
const args = process.argv.slice(2);
const write = async (path, contents) => {
  await mkdir(dirname(path), { recursive: true });
  await writeFile(path, contents);
};

if (args.includes("--standalone")) {
  await build({
    entryPoints: [entry],
    bundle: true,
    outfile: "dist/genesis.standalone.css",
    loader: { ".woff2": "dataurl", ".woff": "dataurl" },
  });
} else if (args.includes("--site")) {
  const root = args[args.indexOf("--site") + 1];
  const { version } = JSON.parse(await readFile("package.json", "utf8"));
  const [major, minor] = version.split(".");
  const dir = join(root, `${major}.${minor}`);
  for (const [name, minify] of [
    ["genesis.css", false],
    ["genesis.min.css", true],
  ]) {
    const result = await build({
      entryPoints: [entry],
      bundle: true,
      minify,
      write: false,
      outdir: dir,
      sourcemap: "external",
      sourcesContent: false,
      loader: { ".woff2": "file", ".woff": "file" },
      assetNames: "[name]-[hash]",
      publicPath: "../fonts",
      entryNames: name.replace(/\.css$/, ""),
    });
    for (const f of result.outputFiles) {
      const rel = f.path.split("/").pop();
      const target = /\.(woff2?|ttf)$/.test(rel)
        ? join(root, "fonts", rel)
        : join(dir, rel);
      await write(target, f.contents);
    }
  }
  for (const alias of [major, "latest"]) {
    await rm(join(root, alias), { recursive: true, force: true });
    await cp(dir, join(root, alias), { recursive: true });
  }
} else {
  await build({
    entryPoints: [entry],
    bundle: true,
    outfile: "dist/genesis.css",
    loader: { ".woff2": "file", ".woff": "file" },
    assetNames: "fonts/[name]-[hash]",
  });
}
