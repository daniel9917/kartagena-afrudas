import { Files } from "files-sdk";
import { neon } from "files-sdk/neon";

const bucket = process.env.NEON_OBJECT_STORAGE_BUCKET || "uploads";
const required = ["AWS_ACCESS_KEY_ID", "AWS_SECRET_ACCESS_KEY", "AWS_ENDPOINT_URL_S3", "AWS_REGION"];
const missing = required.filter((k) => !process.env[k]);
if (missing.length) {
  console.error(`Missing env vars: ${missing.join(", ")}`);
  process.exit(1);
}

const files = new Files({ adapter: neon({ bucket }) });
const key = `smoke/hello-${Date.now()}.txt`;
const content = "hello from kartagena-afrudas";

await files.upload(key, content, { contentType: "text/plain; charset=utf-8" });
const listed = await files.list({ prefix: "smoke/" });
const names = (listed?.items ?? listed ?? []).map((x) => x.key ?? x.name ?? x).filter(Boolean);
const found = names.includes(key);
const downloaded = await files.download(key);
const text = await downloaded.text();

console.log(JSON.stringify({
  bucket,
  uploadedKey: key,
  listedCount: names.length,
  foundInList: found,
  downloadedMatches: text === content,
  content: text,
}, null, 2));

if (!found || text !== content) process.exit(2);
