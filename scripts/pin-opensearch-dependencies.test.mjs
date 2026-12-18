import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";

const script = fileURLToPath(new URL("./pin-opensearch-dependencies.mjs", import.meta.url));
const install = "RUN poetry run pip install --upgrade -t /asset dist/*.whl";
const expected = install + " certifi==2026.10.18 idna==3.15 requests==2.33.0 urllib3==2.8.0";

function fixture(t, line) {
  const cwd = mkdtempSync(join(tmpdir(), "opensearch-build-"));
  t.after(() => rmSync(cwd, { recursive: true, force: true }));
  const path = join(cwd, "node_modules/@cdklabs/generative-ai-cdk-constructs/lambda/opensearch-serverless-custom-resources/Dockerfile");
  mkdirSync(dirname(path), { recursive: true });
  writeFileSync(path, "RUN poetry build\n" + line + "\n");
  return {
    run: () => spawnSync(process.execPath, [script], { cwd, encoding: "utf8" }),
    contents: () => readFileSync(path, "utf8"),
  };
}

test("pins only the provider installer and leaves a second run unchanged", (t) => {
  const build = fixture(t, install);
  for (let attempt = 0; attempt < 2; attempt++) {
    const result = build.run();
    assert.equal(result.status, 0, result.stderr);
    assert.equal(build.contents(), "RUN poetry build\n" + expected + "\n");
  }
});

test("rejects a changed provider installer without updating it", (t) => {
  const build = fixture(t, "RUN pip install dist/*.whl");
  const before = build.contents();
  const result = build.run();
  assert.equal(result.status, 1);
  assert.match(result.stderr, /Review the changed OpenSearch provider build/);
  assert.equal(build.contents(), before);
});
