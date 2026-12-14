// Builds the CSS from src/css/index.css.
//   node scripts/build-css.mjs                  -> dist/genesis.css (+ dist/fonts, used by "./css")
//   node scripts/build-css.mjs --standalone     -> dist/genesis.standalone.css (fonts embedded)
//   node scripts/build-css.mjs --site <dir>     -> <dir>/<minor>/, <dir>/<major>/, <dir>/latest/, <dir>/fonts/
//     A published <minor> folder never changes: the build fails when it exists.
//     Add --skip-existing to leave an existing <minor> (and the moving folders) as they are.
//     A relative <dir> resolves from the directory where pnpm was started.
import { build } from "esbuild";
import { access, cp, mkdir, readFile, rm, writeFile } from "node:fs/promises";
import { dirname, join, resolve } from "node:path";

// @req FR:devops-build/build.input, FR:devops-build/build.deterministic
const entry = "src/css/index.css";
const args = process.argv.slice(2);
const { name, version } = JSON.parse(await readFile("package.json", "utf8"));
// @req FR:devops-build/version.stamp
const banner = { css: `/*! ${name} v${version} */` };
const exists = (path) =>
  access(path).then(
    () => true,
    () => false,
  );
const write = async (path, contents) => {
  await mkdir(dirname(path), { recursive: true });
  await writeFile(path, contents);
};

// @req FR:devops-build/build.output
if (args.includes("--standalone")) {
  await build({
    entryPoints: [entry],
    bundle: true,
    banner,
    outfile: "dist/genesis.standalone.css",
    loader: { ".woff2": "dataurl", ".woff": "dataurl" },
  });
} else if (args.includes("--site")) {
  // @req FR:devops-release/release.css.@script
  // @req FR:docs-site/css.@css
  // @req FR:docs-site/css.@css.version
  // @req FR:docs-site/css.@css.major
  // @req FR:docs-site/css.@css.latest
  // @req FR:docs-site/css.@font
  const root = resolve(
    process.env.INIT_CWD ?? process.cwd(),
    args[args.indexOf("--site") + 1] ?? "",
  );
  const [major, minor] = version.split(".");
  const dir = join(root, `${major}.${minor}`);
  if (await exists(dir)) {
    // @req FR:devops-release/release.css.skip
    // @req FR:devops-deployment/pages.build.css
    if (args.includes("--skip-existing")) {
      console.log(`css/${major}.${minor} exists; left unchanged`);
      process.exit(0);
    }
    // @req FR:devops-release/release.css.immutable
    // @req FR:docs-site/css.versions.immutable
    console.error(
      `css/${major}.${minor} is published and immutable; raise the version to change the CSS`,
    );
    process.exit(1);
  }
  // @req FR:docs-site/css.versions.files
  // @req FR:docs-site/css.contents
  for (const [name, minify] of [
    ["genesis.css", false],
    ["genesis.min.css", true],
  ]) {
    const result = await build({
      entryPoints: [entry],
      bundle: true,
      minify,
      write: false,
      banner,
      outdir: dir,
      sourcemap: "external",
      sourcesContent: false,
      loader: { ".woff2": "file", ".woff": "file" },
      // @req FR:docs-site/css.fonts.names
      assetNames: "[name]-[hash]",
      // @req FR:docs-site/css.fonts.url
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
  // @req FR:devops-release/release.css.refresh
  // @req FR:docs-site/css.major
  // @req FR:docs-site/css.latest
  for (const alias of [major, "latest"]) {
    await rm(join(root, alias), { recursive: true, force: true });
    await cp(dir, join(root, alias), { recursive: true });
  }
} else {
  await build({
    entryPoints: [entry],
    bundle: true,
    banner,
    outfile: "dist/genesis.css",
    loader: { ".woff2": "file", ".woff": "file" },
    assetNames: "fonts/[name]-[hash]",
  });
}
