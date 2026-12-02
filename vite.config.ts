import { Preset } from "@schnau/oxlint";
import { defineConfig } from "vite-plus";

import interstage from "./src/vite.ts";

const agentTooling = [
  ".agent/**",
  ".agents/**",
  ".claude/**",
  ".codex/**",
  ".continue/**",
  ".cursor/**",
  ".gemini/**",
  ".opencode/**",
  ".pi/**",
  ".roo/**",
  ".windsurf/**",
];

const generated = [
  "dist",
  "examples/dist",
  "examples/.contract",
  "examples/.alchemy",
  "pnpm-lock.yaml",
];

// Projects as interstage's users write them, which the tests compile. Their markers and expected
// positions follow the text as it is.
const fixtures = ["test/fixtures/**", "test/.tmp/**"];

export default defineConfig({
  // runtime.test.ts imports shaders, as an app built with the Vite plugin does.
  plugins: [interstage()],
  fmt: {
    ignorePatterns: [...generated, ...fixtures, ...agentTooling],
    sortPackageJson: {},
  },
  lint: {
    extends: [
      Preset.base({
        ownPackages: ["interstage"],
        // Vite plugins are default exports, and the README tells users to import it that way.
        defaultExports: ["src/vite.ts"],
        // check.ts reads ORIGIN and CHROME from CI's shell, and typeCheck hands the test's
        // environment to the compiler it starts.
        configModules: ["examples/scripts/check.ts", "test/helpers.ts"],
      }),
    ],
    ignorePatterns: [...Preset.ignorePatterns, ...generated, ...fixtures, ...agentTooling],
    rules: {
      // Stylesheets are imported for their side effect, which Vite bundles.
      "import/no-unassigned-import": ["error", { allow: ["**/*.css"] }],

      // Indexes in range by construction, mostly the parser's and evaluator's token cursors, and
      // lookups of the demos' own markup: 117 findings, 58 in src/. Checked access is a refactor of
      // the compiler and every demo.
      // https://oxc.rs/docs/guide/usage/linter/rules/typescript/no-non-null-assertion.html
      "typescript/no-non-null-assertion": "off",

      // compile() turns what the parser and constant evaluator throw into diagnostics. Node's
      // loader hook fails a load by throwing, and the tests assert with node:assert. 71 findings,
      // 44 in src/; returning failures is a rewrite of the parser and the evaluator.
      // https://github.com/HaukeSchnau/projects-sdk/blob/main/packages/oxlint/src/rules/no-throwing-errors.ts
      "schnau/no-throwing-errors": "off",

      // The evaluator's Value union narrows by `ty` rather than a tag (18 in src/). Elsewhere:
      // replies over postMessage and JSON-RPC, a method picked from a union, Object.fromEntries,
      // FileReader.result and server.address() (7). Removing them is a redesign of each.
      // https://oxc.rs/docs/guide/usage/linter/rules/typescript/no-unsafe-type-assertion.html
      "typescript/no-unsafe-type-assertion": "off",

      // Scalar values are `number | boolean` whatever their type, and the content mapper checks
      // the `validate` option it reads from tsconfig.json: 3 findings. Values tagged by their
      // scalar type are the same Value redesign.
      // https://github.com/dmmulroy/anti-slop/blob/13909c9/src/rules/no-runtime-typeof.ts
      "anti-slop/no-runtime-typeof": "off",

      // Error handlers and the replies of the two RPC clients (test/lsp.ts and the editor's
      // checker worker) receive values whose type isn't known yet: 6 findings.
      // https://github.com/dmmulroy/anti-slop/blob/13909c9/src/rules/no-unknown-parameters.ts
      "anti-slop/no-unknown-parameters": "off",

      // test/lsp.ts sends JSON-RPC messages whose params differ per method: 2 findings.
      // https://github.com/dmmulroy/anti-slop/blob/13909c9/src/rules/no-object-parameters.ts
      "anti-slop/no-object-parameters": "off",

      // The editor's capture mode hands TypeGPU a stand-in canvas context that has only
      // getCurrentTexture(), which is all TypeGPU reads: 1 finding.
      // https://github.com/dmmulroy/anti-slop/blob/13909c9/src/rules/no-chained-type-assertions.ts
      "anti-slop/no-chained-type-assertions": "off",

      // It reads every postMessage as window.postMessage. Its one finding is a Worker's, which
      // takes no target origin.
      // https://oxc.rs/docs/guide/usage/linter/rules/unicorn/require-post-message-target-origin.html
      "unicorn/require-post-message-target-origin": "off",

      // The editor's stand-in for vscode-jsonrpc (examples/src/editor/no-rpc.ts) must export the
      // class that ts-content-mapper constructs. 1 finding.
      // https://oxc.rs/docs/guide/usage/linter/rules/typescript/no-extraneous-class.html
      "typescript/no-extraneous-class": "off",
    },
    overrides: [
      {
        // A shader module exports WGSL's own names, such as `layout0` and `main`, which two shaders
        // in one file share, so these files import each shader as a namespace. The rule takes every
        // relative import for one of our TypeScript modules: 14 findings, all `.wgsl` imports.
        files: ["examples/src/**", "test/runtime.test.ts"],
        rules: { "schnau/module-shape": "off" },
      },
      {
        // The demos import their own source as text (`./main.ts?raw`), which Vite exports as the
        // default. The rule looks for a default export in main.ts itself: 5 findings.
        files: ["examples/src/**"],
        rules: { "import/default": "off" },
      },
    ],
  },
  test: {
    include: ["test/*.test.ts"],
    // The tests start the published content mapper, dist/mapper.js, through `node_modules/interstage`.
    globalSetup: ["test/build.setup.ts"],
  },
});
