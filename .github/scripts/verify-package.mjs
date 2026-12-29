#!/usr/bin/env node
// Checks the package held in this repository, using only this repository and
// the public registry.
//
//   node .github/scripts/verify-package.mjs
//     Packs the package, installs the packed file into an empty project and
//     loads every entry point, as someone installing it would.
//
//   node .github/scripts/verify-package.mjs --registry-state
//     Prints "absent" when this version is not on the registry, or "identical"
//     when it is there with exactly these files. Fails when the registry holds
//     different files for this version, or cannot be reached. Runs no package
//     code and installs nothing.
//
//   node .github/scripts/verify-package.mjs --wait-published <seconds>
//     Waits for this version to appear on the registry, then requires it to be
//     identical.
//
// Uses only what ships with Node.
import { execFileSync } from "node:child_process";
import {
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  readdirSync,
  rmSync,
  statSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join, relative, resolve } from "node:path";
import { pathToFileURL } from "node:url";

// Used only to check that the type declarations stand on their own.
const TYPECHECK_TOOLS = ["typescript@6.0.3", "@types/node@22.20.1"];

const run = (command, args, options = {}) =>
  execFileSync(command, args, {
    encoding: "utf8",
    stdio: ["ignore", "pipe", "inherit"],
    maxBuffer: 64 * 1024 * 1024,
    ...options,
  });

function filesUnder(root) {
  const out = [];
  const walk = (dir) => {
    for (const entry of readdirSync(dir, { withFileTypes: true })) {
      const path = join(dir, entry.name);
      if (entry.isDirectory()) walk(path);
      else out.push(relative(root, path).split("\\").join("/"));
    }
  };
  walk(root);
  return out.sort();
}

/** Every difference between two unpacked packages: paths and file bytes. */
export function compareTrees(ours, theirs) {
  const differences = [];
  const a = filesUnder(ours);
  const b = new Set(filesUnder(theirs));
  for (const file of a) {
    if (!b.delete(file)) differences.push(`only here: ${file}`);
    else if (
      !readFileSync(join(ours, file)).equals(readFileSync(join(theirs, file)))
    )
      differences.push(`differs: ${file}`);
  }
  for (const file of b) differences.push(`only on the registry: ${file}`);
  return differences;
}

function exportTargets(value, out = []) {
  if (typeof value === "string") out.push(value);
  else if (value && typeof value === "object")
    for (const child of Object.values(value)) exportTargets(child, out);
  return out;
}

/** Problems in a manifest that must be fixed before the package is published. */
export function manifestProblems(pkg, { repository } = {}) {
  const problems = [];
  if (typeof pkg.name !== "string" || typeof pkg.version !== "string")
    problems.push("package.json needs a name and a version");
  // Publishing runs a package's lifecycle scripts. This repository holds
  // finished files, so there must be nothing to run.
  if (pkg.scripts && Object.keys(pkg.scripts).length > 0)
    problems.push("package.json must not declare scripts");
  if (pkg.devDependencies)
    problems.push("package.json must not declare devDependencies");
  if (pkg.private) problems.push("package.json must not be private");
  if (!Array.isArray(pkg.files) || pkg.files.length === 0)
    problems.push("package.json must list its published files");
  for (const field of [
    "dependencies",
    "optionalDependencies",
    "peerDependencies",
  ])
    for (const [name, range] of Object.entries(pkg[field] ?? {}))
      if (
        typeof range !== "string" ||
        /^(workspace|file|link|git|github|https?|npm):|[/\\]/.test(range)
      )
        problems.push(`${field}.${name} is not a registry version: ${range}`);
  // publishConfig can choose the registry, including a per-scope one such as
  // "@scope:registry", or the dist-tag; the publish command sets both itself.
  if (pkg.publishConfig !== undefined)
    problems.push("publishConfig must not be set: the publish command chooses");
  if (repository) {
    // The registry records where a version was published from only when this
    // names the repository doing the publishing, exactly.
    const expected = `git+https://github.com/${repository}.git`;
    if (pkg.repository?.url !== expected)
      problems.push(`repository.url must be ${expected}`);
  }
  return problems;
}

function readManifest(root) {
  return JSON.parse(readFileSync(join(root, "package.json"), "utf8"));
}

/** Pack `root` without running anything, unpack it, and return what is in it. */
export function packAndUnpack(root, work) {
  const [packed] = JSON.parse(
    run(
      "npm",
      ["pack", "--ignore-scripts", "--json", "--pack-destination", work],
      { cwd: root },
    ),
  );
  const tarball = join(work, packed.filename);
  const unpacked = join(work, "unpacked");
  mkdirSync(unpacked);
  run("tar", ["-xzf", tarball, "-C", unpacked, "--strip-components=1"]);
  return { tarball, unpacked, files: filesUnder(unpacked) };
}

export function packedProblems(pkg, files) {
  const problems = [];
  const has = (file) => files.includes(file.replace(/^\.\//, ""));
  for (const required of ["package.json", "README.md", "LICENSE"])
    if (!has(required)) problems.push(`the packed package has no ${required}`);
  for (const file of files)
    if (file.startsWith(".github/") || file === "CONTRIBUTING.md")
      problems.push(`the packed package must not contain ${file}`);
  const targets = [
    pkg.main,
    pkg.module,
    pkg.types,
    ...exportTargets(pkg.exports),
    ...exportTargets(typeof pkg.bin === "string" ? [pkg.bin] : pkg.bin),
  ].filter((target) => typeof target === "string");
  for (const target of new Set(targets))
    if (!has(target))
      problems.push(`package.json points at a missing file: ${target}`);
  return problems;
}

/**
 * An entry point people import only for the global types it declares, such as
 * one that types a framework's request. It has no code and exports nothing, in
 * its types as well as at run time. If the types export anything, the empty
 * code is a broken build.
 */
export function declaresGlobalTypesOnly(code, types) {
  const withoutComments = (text) =>
    text
      .replace(/\/\*[\s\S]*?\*\//g, "")
      .replace(/^\s*\/\/.*$/gm, "")
      .trim();
  const declared = withoutComments(types);
  return (
    /^(export\s*\{\s*\};?)?$/.test(withoutComments(code)) &&
    /\bdeclare\s+global\b/.test(declared) &&
    !/\bexport\b(?!\s*\{\s*\})/.test(declared)
  );
}

function fail(problems) {
  for (const problem of problems) console.error(`::error::${problem}`);
  process.exit(1);
}

function checkConsumer(pkg, tarball, work) {
  const consumer = join(work, "consumer");
  mkdirSync(consumer);
  writeFileSync(
    join(consumer, "package.json"),
    JSON.stringify({ name: "consumer", private: true, type: "module" }),
  );
  const npm = (...args) =>
    run(
      "npm",
      ["install", "--ignore-scripts", "--no-audit", "--no-fund", ...args],
      { cwd: consumer, stdio: ["ignore", "inherit", "inherit"] },
    );
  // Everything the package needs at run time must come from the public
  // registry: nothing else is reachable from here.
  npm(tarball);

  const subpaths = pkg.exports
    ? Object.keys(pkg.exports).filter((key) => key.startsWith("."))
    : ["."];
  const specifiers = subpaths.map((key) => pkg.name + key.slice(1));
  const installed = (file) =>
    readFileSync(join(consumer, "node_modules", pkg.name, file), "utf8");
  for (const [index, specifier] of specifiers.entries()) {
    const entry = pkg.exports?.[subpaths[index]];
    const typesOnly =
      typeof entry?.import === "string" &&
      typeof entry.types === "string" &&
      declaresGlobalTypesOnly(installed(entry.import), installed(entry.types));
    run(
      process.execPath,
      [
        "--input-type=module",
        "-e",
        `const loaded = await import(${JSON.stringify(specifier)});
         if (${!typesOnly} && Object.keys(loaded).length === 0) throw new Error("no exports");`,
      ],
      { cwd: consumer },
    );
    console.log(
      `loaded ${specifier}${typesOnly ? " (global types only)" : ""}`,
    );
  }

  // The type declarations must compile for someone who has only this package.
  npm("--no-save", ...TYPECHECK_TOOLS);
  writeFileSync(
    join(consumer, "check.ts"),
    specifiers
      .map(
        (specifier, index) =>
          `import * as entry${index} from ${JSON.stringify(specifier)};\nvoid entry${index};\n`,
      )
      .join(""),
  );
  writeFileSync(
    join(consumer, "tsconfig.json"),
    JSON.stringify({
      compilerOptions: {
        module: "nodenext",
        moduleResolution: "nodenext",
        target: "es2022",
        lib: ["es2023", "dom", "dom.iterable"],
        strict: true,
        noEmit: true,
        skipLibCheck: false,
        types: ["node"],
      },
      files: ["check.ts"],
    }),
  );
  run(
    process.execPath,
    [join("node_modules", "typescript", "bin", "tsc"), "-p", "tsconfig.json"],
    { cwd: consumer, stdio: ["ignore", "inherit", "inherit"] },
  );
  console.log(
    `type declarations compile for ${specifiers.length} entry points`,
  );
}

const registry = () =>
  (process.env.VERIFY_REGISTRY ?? "https://registry.npmjs.org").replace(
    /\/+$/,
    "",
  );

/**
 * "absent", or "identical" when the registry holds exactly `unpacked` for this
 * version. Different files, or a registry that cannot be read, is an error:
 * an outage must never be read as "not published yet".
 */
export async function registryState(pkg, unpacked, work) {
  const url = `${registry()}/${pkg.name.replaceAll("/", "%2F")}/${pkg.version}`;
  const response = await fetch(url, {
    headers: { accept: "application/json" },
    signal: AbortSignal.timeout(30_000),
  });
  if (response.status === 404) return "absent";
  if (!response.ok)
    throw new Error(`the registry answered ${response.status} for ${url}`);
  const published = await response.json();
  if (published.name !== pkg.name || published.version !== pkg.version)
    throw new Error(`the registry returned a different package for ${url}`);
  const download = await fetch(published.dist.tarball, {
    signal: AbortSignal.timeout(120_000),
  });
  if (!download.ok)
    throw new Error(`could not download ${published.dist.tarball}`);
  const dir = mkdtempSync(join(work, "registry-"));
  const tarball = join(dir, "published.tgz");
  writeFileSync(tarball, Buffer.from(await download.arrayBuffer()));
  const theirs = join(dir, "unpacked");
  mkdirSync(theirs);
  run("tar", ["-xzf", tarball, "-C", theirs, "--strip-components=1"]);
  const differences = compareTrees(unpacked, theirs);
  if (differences.length > 0)
    throw new Error(
      `${pkg.name}@${pkg.version} is on the registry with different files. A published version is never replaced; release a new version.\n  ${differences.join("\n  ")}`,
    );
  return "identical";
}

async function main(argv) {
  const root = resolve(process.cwd());
  if (!existsSync(join(root, "package.json")) || !statSync(root).isDirectory())
    fail(["run this from the repository root"]);
  const pkg = readManifest(root);
  const problems = manifestProblems(pkg, {
    repository: process.env.VERIFY_REPOSITORY ?? process.env.GITHUB_REPOSITORY,
  });
  if (problems.length > 0) fail(problems);

  const work = mkdtempSync(join(tmpdir(), "verify-package-"));
  try {
    const { tarball, unpacked, files } = packAndUnpack(root, work);
    const packed = packedProblems(pkg, files);
    if (packed.length > 0) fail(packed);

    if (argv[0] === "--registry-state") {
      console.log(await registryState(pkg, unpacked, work));
      return;
    }
    if (argv[0] === "--wait-published") {
      const seconds = Number(argv[1]);
      if (!Number.isInteger(seconds) || seconds <= 0)
        fail(["--wait-published needs a number of seconds"]);
      const deadline = Date.now() + seconds * 1000;
      for (;;) {
        const state = await registryState(pkg, unpacked, work);
        if (state === "identical") {
          console.log(`${pkg.name}@${pkg.version} is on the registry`);
          return;
        }
        if (Date.now() >= deadline)
          fail([
            `${pkg.name}@${pkg.version} did not appear on the registry within ${seconds} seconds`,
          ]);
        console.log("not on the registry yet; waiting");
        await new Promise((done) => setTimeout(done, 15_000));
      }
    }
    if (argv.length > 0) fail([`unknown argument ${argv[0]}`]);

    checkConsumer(pkg, tarball, work);
    console.log(`${pkg.name}@${pkg.version}: ${files.length} files verified`);
  } finally {
    rmSync(work, { recursive: true, force: true });
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href)
  await main(process.argv.slice(2));
