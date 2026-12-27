/**
 * Downloads the embedding model into ui/models. The model is committed, so that
 * builds and searches need no outside service. Run this only to replace it:
 * delete ui/models, set MODEL_REVISION, then run `npm run catalog`.
 */
import { existsSync, mkdirSync, renameSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const REPO = "Xenova/all-MiniLM-L6-v2";
const REVISION = process.env.MODEL_REVISION || "751bff37182d3f1213fa05d7196b954e230abad9";
const FILES = ["config.json", "tokenizer.json", "tokenizer_config.json", "onnx/model_quantized.onnx"];

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), "..", "models", REPO);

for (const file of FILES) {
  const target = path.join(root, file);
  if (existsSync(target)) continue;
  const url = `https://huggingface.co/${REPO}/resolve/${REVISION}/${file}`;
  let body;
  for (let attempt = 1; !body; attempt++) {
    try {
      const res = await fetch(url);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      body = Buffer.from(await res.arrayBuffer());
    } catch (err) {
      if (attempt === 4) throw new Error(`Could not download ${url}: ${err.message}`);
      await new Promise((r) => setTimeout(r, attempt * 1500));
    }
  }
  mkdirSync(path.dirname(target), { recursive: true });
  writeFileSync(`${target}.part`, body);
  renameSync(`${target}.part`, target);
  console.log(`model: ${file} (${(body.length / 1e6).toFixed(1)} MB)`);
}
