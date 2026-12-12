import assert from "node:assert/strict";
import { readFile, readdir } from "node:fs/promises";
import test from "node:test";

const load = async path => JSON.parse(await readFile(new URL("../" + path, import.meta.url), "utf8"));

test("Marketplace entries resolve the same skills-only Pixmind release", async () => {
  const [portable, claude, cursor, codex] = await Promise.all([
    "plugin.json", ".claude-plugin/plugin.json", ".cursor-plugin/plugin.json", ".codex-plugin/plugin.json"
  ].map(load));
  assert.equal(portable.name, "pixmind");
  assert.match(portable.version, /^\d+\.\d+\.\d+$/);
  for (const manifest of [portable, claude, cursor, codex]) {
    for (const key of ["name", "version", "description", "repository", "license"]) {
      assert.equal(manifest[key], portable[key]);
    }
    assert.doesNotMatch(manifest.description, /\p{Script=Han}/u);
    assert.ok(!manifest.hooks && !manifest.mcpServers);
  }
  assert.deepEqual(portable.extensions["com.openai"].interface, codex.interface);
  assert.equal(codex.skills, "./skills/");
  for (const file of [".claude-plugin/marketplace.json", ".agents/plugins/marketplace.json"]) {
    const {name, plugins} = await load(file);
    assert.equal(name, "pixmind-io");
    assert.deepEqual(plugins.map(plugin => plugin.name), ["pixmind"]);
    assert.equal(plugins[0].source.path ?? plugins[0].source, "./");
  }
  const root = new URL("../skills/", import.meta.url);
  const names = (await readdir(root, {withFileTypes:true})).filter(entry => entry.isDirectory());
  assert.equal(names.length, 30);
  for (const {name} of names) {
    const body = await readFile(new URL(name + "/SKILL.md", root), "utf8");
    assert.equal(body.match(/^name: (.+)$/m)?.[1], name);
  }
});
