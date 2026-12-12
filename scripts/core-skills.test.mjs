import test from "node:test";
import assert from "node:assert/strict";
import { mkdtemp, readFile, writeFile, cp, mkdir, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { spawnSync } from "node:child_process";

async function install(t, slug) {
  const root = await mkdtemp(join(tmpdir(), "pixmind standalone "));
  t.after(() => rm(root, { recursive: true, force: true }));
  await cp(new URL("../skills/pixmind-" + slug + "/", import.meta.url), root, { recursive: true });
  const doc = await readFile(join(root, "SKILL.md"), "utf8");
  assert.doesNotMatch(doc.split("\n")[2], /\p{Script=Han}/u);
  await writeFile(
    join(root, "fixture.mjs"),
    `
    const replies=JSON.parse(process.env.REPLIES)
    globalThis.fetch=async (url,opts={})=>{
      console.error('CALL '+JSON.stringify({url,method:opts.method||'GET',body:opts.body&&JSON.parse(opts.body),auth:!!opts.headers?.Authorization}))
      const next=replies.shift()
      if(!next) throw Error('Unexpected network request')
      return Response.json(next,{status:next.http||200})
    }
  `,
  );
  function run(file, args, replies = [], expected = 0) {
    const result = spawnSync(process.execPath, ["--import", "./fixture.mjs", file, ...args], {
      cwd: root,
      env: {
        ...process.env,
        PIXMIND_API_KEY: "fake-test-credential",
        REPLIES: JSON.stringify(replies),
      },
      encoding: "utf8",
      timeout: 8000,
    });
    assert.equal(result.status, expected, result.stdout + result.stderr);
    assert.doesNotMatch(result.stdout + result.stderr, /fake-test-credential/);
    return result.stderr
      .split(/\r?\n/)
      .filter((line) => line.startsWith("CALL "))
      .map((line) => JSON.parse(line.slice(5)));
  }
  return { root, run };
}
const ok = (data) => ({ code: 1000, data });
for (const kind of ["video", "image"])
  test(kind + " previews without network and sends exactly one approved request", async (t) => {
    const { run } = await install(t, kind);
    const file = kind + "-generate.js";
    const args = ["--prompt", "rain", "--image", "https://example.com/asset.png"];
    if (kind === "image") args.push("--quality", "high", "--resolution", "2K");
    assert.deepEqual(run(file, args), []);
    const [catalog] = run(file, ["--models"], [ok([])]);
    assert.equal(catalog.method, "GET");
    assert.match(catalog.url, /\/models$/);
    const sent = run(file, [...args, "--yes"], [ok({ taskId: 123 })]);
    assert.equal(sent.length, 1);
    const { body } = sent[0];
    assert.equal(body.generateType, kind === "image" ? "img2img" : "img2video");
    assert.equal(body.resolution, kind === "image" ? "2K" : "1080p");
    if (kind === "image") assert.equal(body.quality, "high");
    else {
      assert.equal(body.model, "seedance-2.0-pro");
      assert.equal(body.duration, 5);
    }
    const [custom] = run(
      file,
      ["--prompt", "test", "--model", "other", "--yes"],
      [ok({ taskId: 2 })],
    );
    assert.equal(custom.body.model, "other");
    assert.equal(custom.body.resolution, undefined);
    assert.deepEqual(
      run(file, [...args, "--type", kind === "image" ? "text2img" : "text2video", "--yes"], [], 1),
      [],
    );
    assert.equal(
      run(file, [...args, "--yes"], [{ code: 402, message: "insufficient" }], 1).length,
      1,
    );
    assert.equal(
      run("task-status.js", ["--task-id", "123", "--poll"], [ok({ status: "cancelled" })], 1)[0]
        .method,
      "GET",
    );
    assert.equal(run("task-status.js", ["--task-id", "123"], [ok({ status: "ready" })]).length, 1);
  });
test("recursive compression retains layout and skips invalid outputs", async (t) => {
  const { root, run } = await install(t, "image-compress");
  await mkdir(join(root, "in", "sub"), { recursive: true });
  for (const name of ["a", "b"]) await writeFile(join(root, "in", "sub", name + ".png"), "fixture");
  const result = ok({
    base64: "data:image/png;base64,aW1hZ2U=",
    originalSize: 7,
    compressedSize: 5,
  });
  const args = ["-d", "in", "-r", "-o", "out", "--mode", "base64"];
  run("compress.js", args, [result, result]);
  run("compress.js", args, [result, result]);
  assert.equal(await readFile(join(root, "out/sub/a_001.png"), "utf8"), "image");
  const calls = run(
    "compress.js",
    args,
    [ok({ compressedUrl: "https://example.com/a.png" }), { http: 403 }, ok({})],
    1,
  );
  assert.equal(calls.length, 3);
  assert.equal(calls[1].auth, false);
  await assert.rejects(readFile(join(root, "out/sub/a_002.png")));
  assert.deepEqual(run("compress.js", [...args, "--quality", "101"], [], 1), []);
});
test("render-only resumes a WeChat article without a paid step or losing assets", async (t) => {
  const { run } = await install(t, "wechat-creator");
  const project = {
    projectId: "p1",
    revision: 7,
    article: { title: "Demo" },
    manifest: {
      contentHtml: "old",
      theme: "mint",
      layout: "airy",
      coverUrl: "https://example.com/a.png",
      inlineAssets: [{ url: "https://example.com/b.png" }],
    },
  };
  const args = ["--project-id", "p1", "--theme", "ink", "--render-only"];
  const file = "scripts/wechat-creator.js";
  const calls = run(file, args, [ok(project), ok({ ...project, revision: 8 })]);
  assert.equal(calls.length, 2);
  assert.equal(calls[0].method, "GET");
  assert.match(calls[1].url, /\/p1\/render$/);
  assert.equal(calls[1].body.expectedRevision, 7);
  assert.equal(calls[1].body.render.theme, "ink");
  for (const key of ["coverUrl", "inlineAssets", "layout"])
    assert.deepEqual(calls[1].body.render[key], project.manifest[key]);
  assert.deepEqual(run(file, [...args, "--with-images"], [], 1), []);
  assert.deepEqual(run(file, ["--topic", "Test", "--yes", "false"], [], 1), []);
  assert.deepEqual(run(file, ["--topic", "Test", "--layout", "unknown", "--yes"], [], 1), []);
});

test("media helpers remain identical in both standalone packages", async () => {
  for (const file of ["media-client.mjs", "task-status.js"]) {
    const source = (kind) =>
      readFile(new URL("../skills/pixmind-" + kind + "/" + file, import.meta.url), "utf8");
    assert.equal(await source("video"), await source("image"));
  }
});
test("WeChat creation preserves stage identities, approval and saved review state", async (t) => {
  const { run } = await install(t, "wechat-creator");
  const file = "scripts/wechat-creator.js";
  const project = { projectId: "p1", revision: 1 };
  const outline = { ...project, revision: 2, outline: { recommendedTitle: "Example" } };
  const article = { ...outline, revision: 3, article: { title: "Example" } };
  const saved = { ...article, currentStep: "review", error: { message: "review unavailable" } };
  const rendered = { ...saved, revision: 4, manifest: { contentHtml: "<p>Example</p>" } };
  const args = ["--topic", "Demo", "--request-id", "x".repeat(128)];
  assert.deepEqual(
    run(file, args, [ok(project)]).map((c) => c.method),
    ["POST"],
  );
  const calls = run(
    file,
    [...args, "--yes"],
    [ok(project), ok(outline), ok(article), { code: 400, http: 400 }, ok(saved), ok(rendered)],
  );
  assert.deepEqual(
    calls.map((c) => c.url.split("/").at(-1)),
    ["projects", "outline", "article", "review", "p1", "render"],
  );
  const mutations = calls.filter((c) => c.body?.idempotencyKey);
  assert.equal(new Set(mutations.map((c) => c.body.idempotencyKey)).size, 4);
  assert.deepEqual(
    mutations.map((c) => c.body.expectedRevision),
    [1, 2, 3, 3],
  );
});
