import { readFileSync, writeFileSync } from "node:fs";

const dockerfile = "node_modules/@cdklabs/generative-ai-cdk-constructs/lambda/opensearch-serverless-custom-resources/Dockerfile";
const original = "RUN poetry run pip install --upgrade -t /asset dist/*.whl";
const fixed = original + " certifi==2026.10.18 idna==3.15 requests==2.33.0 urllib3==2.8.0";

const source = readFileSync(dockerfile, "utf8");
const lines = source.split("\n");
if (!lines.includes(fixed)) {
  if (lines.filter((line) => line === original).length !== 1) {
    throw new Error("Review the changed OpenSearch provider build before deploying");
  }
  writeFileSync(dockerfile, lines.map((line) => line === original ? fixed : line).join("\n"));
}
