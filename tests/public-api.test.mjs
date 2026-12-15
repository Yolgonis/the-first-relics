import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { TFR_PUBLIC_API, TFRSplitApi } from "../src/public-api.js";

const read = file => fs.readFileSync(new URL(`../${file}`, import.meta.url), "utf8");
const sources = ["src/25-hooks.js", "src/28-smoke-test.js", "src/29-bearer-journal.js", "src/30-quick-award.js"].map(read).join("\n");
const readme = read("README.md");
const macros = readme.slice(readme.indexOf("## For macros"), readme.indexOf("## Version"));

test("every supported name is defined exactly once in the list and exists in the code", () => {
  assert.equal(new Set(TFR_PUBLIC_API).size, TFR_PUBLIC_API.length);
  for (const name of TFR_PUBLIC_API) {
    assert.ok(new RegExp(`(^\\s+${name}:|FirstRelics\\.${name} = )`, "m").test(sources), `${name} is not exposed anywhere`);
  }
});

test("the README documents the supported API, all of it and nothing else", () => {
  const documented = [...new Set([...macros.matchAll(/FirstRelics\.([A-Za-z]+)/g)].map(match => match[1]))].filter(name => !["dev", "version"].includes(name));
  assert.deepEqual(documented.sort(), [...TFR_PUBLIC_API].sort());
});

test("everything else goes under dev", () => {
  const api = TFRSplitApi({ openDashboard: 1, auditNative: 2 }, "1.2.3");
  assert.deepEqual(api, { version: "1.2.3", openDashboard: 1, dev: { auditNative: 2 } });
});

test("the module itself only calls supported names or dev helpers", () => {
  const all = fs.readdirSync(new URL("../src", import.meta.url)).filter(file => file.endsWith(".js")).map(file => read(`src/${file}`)).join("\n");
  const used = [...new Set([...all.matchAll(/FirstRelics\??\.([A-Za-z]+)/g)].map(match => match[1]))];
  assert.deepEqual(used.filter(name => !["dev", "version", ...TFR_PUBLIC_API].includes(name)), []);
});
