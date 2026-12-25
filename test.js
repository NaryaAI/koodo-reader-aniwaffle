// node --test test.js: runs the built plugin the way Koodo Reader's sandbox does, with a fake network.
const test = require("node:test");
const assert = require("node:assert/strict");
const { createHash } = require("node:crypto");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");

const plugin = JSON.parse(fs.readFileSync(path.join(__dirname, "aniwaffle-voice-plugin.json"), "utf8"));
const config = { apiKey: "awp_test", model: "waffle:0.1-preview", voiceId: "builtin_voice_068" };
const tone = (seconds, hz = 200) => {
  const x = new Int16Array(24000 * seconds);
  for (let i = 0; i < x.length; i++) x[i] = 8000 * Math.sin((2 * Math.PI * hz * i) / 24000);
  return Buffer.from(x.buffer);
};
const json = (status, body, headers = {}) => ({ status, headers, data: Buffer.from(JSON.stringify(body)) });
const list = (...voices) => json(200, { voices });
const ok = (data = tone(1)) => ({ status: 200, headers: {}, data });
const fail = (status, retryable) => ({ status, headers: {}, data: Buffer.from(JSON.stringify({ code: "x", retryable })) });

// A loop without end fails here and does not hang: 60 requests in one test, or 60 seconds for this file.
const endless = (what) => (console.error(`A loop without end: ${what}`), process.exit(1));
setTimeout(endless, 60000, "60 seconds").unref();

const load = (order, get) => {
  let orders = 0;
  const post = (...args) => (++orders > 60 ? endless("60 requests") : order(...args));
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "koodo-"));
  test.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  fs.mkdirSync(path.join(dir, "tts"));
  const fakeRequire = (name) => (name === "axios" ? { post, get } : require(name));
  const log = [];
  const faster = (run, ms) => setTimeout(run, ms / 50); // the waits between two tries
  new Function("require", "module", "exports", "console", "setTimeout", plugin.script)(fakeRequire, {}, {}, { error: (x) => log.push(String(x)) }, faster);
  const { getAudioPath, getTTSVoice } = globalThis;
  return { dir, log, getTTSVoice, say: (text, speed = 0, more) => getAudioPath(text, speed, dir, { ...config, ...more }) };
};
const seconds = (file) => (fs.statSync(file).size - 44) / 48000;
const pitch = (file) => {
  const buf = fs.readFileSync(file).subarray(44);
  const x = new Int16Array(buf.buffer.slice(buf.byteOffset, buf.byteOffset + 24000));
  let ups = 0;
  for (let i = 1; i < x.length; i++) if (x[i - 1] < 0 && x[i] >= 0) ups++;
  return ups / (x.length / 24000);
};

test("the plugin file passes Koodo Reader's check and holds no key", () => {
  assert.equal(createHash("sha256").update(plugin.script).digest("hex"), plugin.scriptSHA256);
  assert.equal(plugin.script, fs.readFileSync(path.join(__dirname, "voice.js"), "utf8"));
  assert.equal(plugin.config.apiKey, "PASTE_YOUR_KEY_HERE");
});

test("lists the voices that Waffle can speak with, each with what it needs", async () => {
  const both = ["pcm_24000", "pcm_48000"];
  const data = list(
    { id: "a", name: "A", capabilities: ["tts"], output_formats: both },
    { id: "b", name: "B", capabilities: [] },
    { id: "old", name: "Old", capabilities: ["tts"] },
    { id: "other", name: "Other", capabilities: ["tts"], output_formats: ["pcm_24000"] }
  );
  const voices = await load(null, async () => data).getTTSVoice({ apiKey: "k", model: "m", more: 1 });
  assert.deepEqual(voices.map((v) => [v.name, v.config]), ["a", "old"].map((id) => [id, { apiKey: "k", model: "m", voiceId: id }]));
});

test("the voices for commercial use come first, but not Kohana at the top, then the rest as they were", async () => {
  const ids = ["builtin_voice_070", "builtin_voice_068", "builtin_voice_067", "builtin_voice_062", "builtin_voice_069", "own"];
  const data = list(...ids.map((id) => ({ id, name: id, capabilities: ["tts"] })));
  const voices = await load(null, async () => data).getTTSVoice(config);
  const order = ["067", "068", "069", "070", "062"].map((n) => `builtin_voice_${n}`);
  assert.deepEqual(voices.map((v) => v.name), [...order, "own"]);
});

test("every call names the plugin and its version", async () => {
  const seen = [];
  const { say, getTTSVoice } = load(
    async (url, body, options) => (seen.push(options.headers), ok()),
    async (url, options) => (seen.push(options.headers), list())
  );
  await say("名前。");
  await getTTSVoice(config);
  assert.deepEqual(seen.map((h) => h["X-Aniwaffle-Client"]), Array(2).fill(`koodo-reader/${plugin.version}`));
});

test("a sentence is paid for once", async () => {
  let calls = 0;
  const { say } = load(async () => (calls++, ok()));
  const file = await say("こんにちは。");
  assert.equal(await say("こんにちは。"), file);
  assert.equal(calls, 1);
});

test("never more than 2 requests at once, never more than 450 characters", async () => {
  let now = 0;
  let most = 0;
  let longest = 0;
  const { say } = load(async (url, body) => {
    most = Math.max(most, ++now);
    longest = Math.max(longest, body.text.length);
    await new Promise((go) => setTimeout(go, 5));
    now--;
    return ok();
  });
  await Promise.all([say("あ".repeat(1000)), ...Array.from({ length: 8 }, (_, i) => say(`文${i}`))]);
  assert.equal(most, 2);
  assert.equal(longest, 450);
});

test("Waffle tags and typed escapes go out untouched, every other bracket is a character", async () => {
  const cases = {
    "[NASA]": "\\[NASA]",
    "Press [Enter]": "Press \\[Enter]",
    "a<b and c>d": "a\\<b and c>d",
    "[笑]": "\\[笑]",
    "[happy] <laughing>": "\\[happy] \\<laughing>",
    "C:\\path": "C:\\\\path",
    "[docs](https://example.org)": "\\[docs](https://example.org)",
    "\\[1] \\<b> \\\\": "\\[1] \\<b> \\\\",
    "<happy><whispering>Hi</whispering></happy>": "<happy><whispering>Hi</whispering></happy>",
    "[laughing]<left:near>Hi</left:near>": "[laughing]<left:near>Hi</left:near>",
  };
  const sent = [];
  const { say } = load(async (url, body) => (sent.push(body.text), ok()));
  for (const text of Object.keys(cases)) await say(text);
  assert.deepEqual(sent, Object.values(cases));
});

test("a refused passage is not sent again in other words", async () => {
  const sent = [];
  const { say } = load(async (url, body) => (sent.push(body.text), fail(400, false)));
  await say("[laughing] 注[1]を見よ。");
  assert.deepEqual(sent, ["[laughing] 注\\[1]を見よ。"]);
});

test("long text is cut at sentence ends or between words, and tags are closed and opened again", async () => {
  const cut = async (text) => {
    const sent = [];
    await load(async (url, body) => (sent.push(body.text), ok())).say(text);
    assert.ok(sent.every((x) => x.length <= 450), String(sent.map((x) => x.length)));
    return sent;
  };
  const sentence = "吾輩は猫である。";
  assert.deepEqual(await cut(sentence.repeat(100)), [sentence.repeat(56), sentence.repeat(44)]);
  assert.equal((await cut("あ[1]".repeat(112))).join(""), "あ\\[1]".repeat(112));
  const words = await cut("extraordinary ".repeat(80));
  assert.equal(words.join(" "), "extraordinary ".repeat(80).trim());
  for (const piece of words) assert.match(piece, /^extraordinary .*extraordinary$/);
  const tagged = await cut(`<happy><whispering>${sentence.repeat(100)}</whispering></happy>[laughing]`);
  assert.equal(tagged.length, 2);
  assert.match(tagged[0], /^<happy><whispering>吾輩.*。<\/whispering><\/happy>$/);
  assert.match(tagged[1], /^<happy><whispering>吾輩.*。<\/whispering><\/happy>\[laughing\]$/);
  assert.equal(tagged.join("").replace(/<.*?>/g, ""), `${sentence.repeat(100)}[laughing]`);
  assert.equal((await cut("👨‍👩‍👧".repeat(100))).join(""), "👨‍👩‍👧".repeat(100));
});

test("readings in brackets are not said twice, other brackets stay", async () => {
  const sent = [];
  const { say } = load(async (url, body) => (sent.push(body.text), ok()));
  await say("吾輩（わがはい）は一番｜獰悪《どうあく》な麦酒《ビール》［＃「麦酒」に傍点］。");
  await say("彼（二十歳）は《こころ》を読む（たぶん）。");
  assert.deepEqual(sent, ["吾輩は一番獰悪な麦酒。", "彼（二十歳）は《こころ》を読む（たぶん）。"]);
  assert.ok(fs.existsSync(await say("［＃改ページ］")));
  assert.equal(sent.length, 2);
});

test("a refused key or an empty account ends the whole queue", async () => {
  for (const status of [401, 402]) {
    let calls = 0;
    const { say } = load(async () => (calls++, await new Promise((go) => setTimeout(go, 5)), fail(status, false)));
    const files = await Promise.all(Array.from({ length: 10 }, (_, i) => say(`文${i}。`)));
    assert.ok(files.every((file) => !fs.existsSync(file)));
    assert.ok(calls <= 2, `${calls} calls after ${status}`);
    await say("次。"); // pressing play again asks again
    assert.equal(calls <= 3, true);
  }
});

test("a 429 pauses every request for the time the server names", async () => {
  const times = [];
  const { say } = load(async () => (times.push(Date.now()), times.length === 1 ? { ...fail(429, true), headers: { "retry-after": "1" } } : ok()));
  const files = await Promise.all([say("一。"), new Promise((go) => setTimeout(go, 50)).then(() => say("二。"))]);
  assert.ok(files.every((file) => fs.existsSync(file)));
  assert.ok(times.slice(1).every((time) => time - times[0] >= 990));
});

test("a request that waits in the queue does not slip out before the pause of a 429", async () => {
  const times = [];
  const { say } = load(async () => {
    const first = times.push(Date.now()) === 1;
    await new Promise((go) => setTimeout(go, first ? 10 : 30));
    return first ? { ...fail(429, true), headers: { "retry-after": "1" } } : ok();
  });
  const files = await Promise.all([say("一。"), say("二。"), say("三。")]);
  assert.ok(files.every((file) => fs.existsSync(file)));
  assert.ok(times.slice(2).every((time) => time - times[0] >= 990), String(times.map((time) => time - times[0])));
});

test("a lost answer, a 429 and a 503 keep one order number; a 410 orders nothing", async () => {
  const run = async (...answers) => {
    const keys = [];
    const { say, log } = load(async (url, body, options) => {
      keys.push(options.headers["Idempotency-Key"]);
      const answer = answers.length > 1 ? answers.shift() : answers[0];
      if (answer instanceof Error) throw answer;
      return answer;
    });
    return { say, keys, log, file: await say("一。") };
  };
  const lost = new Error("socket hang up");
  const good = await run(lost, fail(429, true), fail(503, true), ok());
  assert.ok(fs.existsSync(good.file));
  assert.deepEqual([good.keys.length, new Set(good.keys).size], [4, 1]);

  const gone = await run(lost, fail(410, false), ok());
  assert.ok(!fs.existsSync(gone.file));
  assert.deepEqual([gone.keys.length, new Set(gone.keys).size], [2, 1]);
  assert.match(gone.log[0], /may already have been charged/);
  await gone.say("一。"); // the reader presses play again: a new order
  assert.equal(new Set(gone.keys).size, 2);

  // After no answer, also when a refusal came next: still the same order.
  for (const answers of [[lost, lost, lost, lost, ok()], [lost, fail(402, false), ok()], [lost, fail(400, false), ok()], [ok(Buffer.alloc(0)), ok()]]) {
    const again = await run(...answers);
    assert.ok(!fs.existsSync(again.file));
    assert.ok(fs.existsSync(await again.say("一。")));
    assert.deepEqual([again.keys.length, new Set(again.keys).size], [answers.length, 1]);
  }
});

test("a sentence of three pieces is paid for once, however often a piece fails", async () => {
  const text = Array.from({ length: 130 }, (_, i) => `${1000 + i}番目の猫。`).join("");
  const orders = []; // [piece, number] of every request
  let answers = [];
  const { say, dir } = load(async (url, body, options) => (orders.push([body.text, options.headers["Idempotency-Key"]]), answers.shift() || ok()));
  const play = async (...now) => ((answers = now), fs.existsSync(await say(text)));
  const numbers = () => new Set(orders.map(([, number]) => number)).size;
  assert.equal(await play(ok(), ok(), fail(400, false)), false);
  assert.equal(numbers(), 3);
  assert.equal(await play(ok(), fail(402, false)), false);
  const write = fs.writeFileSync;
  fs.writeFileSync = () => { throw new Error("the disk is full"); };
  try {
    assert.equal(await play(), false);
  } finally {
    fs.writeFileSync = write;
  }
  assert.equal(numbers(), 3); // nothing so far was a new order
  assert.equal(await play(ok(), fail(410, false)), false);
  assert.equal(await play(), true);
  assert.equal(numbers(), 4); // only the piece that expired
  fs.rmSync(path.join(dir, "tts"), { recursive: true });
  fs.mkdirSync(path.join(dir, "tts"));
  assert.equal(await play(), true); // the user deleted the finished audio: three new orders
  assert.equal(numbers(), 7);
});

test("a queue that stays busy gives up before Koodo Reader ends the plugin", async () => {
  const { say, log } = load(async () => ({ ...fail(429, true), headers: { "retry-after": "60" } }));
  const files = await Promise.all([say("一。"), say("二。"), say("三。")]); // 110 seconds, 50 times faster
  assert.ok(files.every((file) => !fs.existsSync(file)));
  assert.deepEqual(log, Array(3).fill("Aniwaffle: Aniwaffle was busy for too long."));
});

test("the same sentence asked for twice at once is ordered once", async () => {
  let calls = 0;
  const { say } = load(async () => (calls++, await new Promise((go) => setTimeout(go, 20)), ok()));
  assert.equal(await Promise.all([say("一。"), say("一。")]).then((files) => new Set(files).size), 1);
  assert.equal(calls, 1);
});

test("audio that is empty or cut is not kept, and a damaged file is made again", async () => {
  for (const data of [Buffer.alloc(0), Buffer.alloc(9)]) {
    const { say, dir } = load(async () => ok(data));
    assert.ok(!fs.existsSync(await say("一。")));
    assert.deepEqual(fs.readdirSync(path.join(dir, "tts")), []);
  }
  let calls = 0;
  const { say } = load(async () => (calls++, ok()));
  const file = await say("一。");
  fs.truncateSync(file, 1000);
  assert.equal(await say("一。"), file);
  assert.equal(calls, 2);
  assert.ok(fs.statSync(file).size > 1000);
});

test("the key is in no error and no log", async () => {
  const secret = { apiKey: "awp_secret", model: "m" };
  const failed = Object.assign(new Error("failed for awp_secret\u001b[31m\n" + "x".repeat(999)), { config: { headers: { Authorization: "Bearer awp_secret" } } });
  const echo = json(402, { code: "x", detail: "awp_secret\n\u0007 " + "x".repeat(999), retryable: false });
  const redirect = { status: 302, headers: { location: "http://x/awp_secret" }, data: "" };
  for (const answer of [() => Promise.reject(failed), async () => echo, async () => redirect]) {
    const sent = [];
    const { say, log, getTTSVoice } = load((_url, _body, options) => (sent.push(options), answer()), (_url, options) => (sent.push(options), answer()));
    const error = await getTTSVoice(secret).then(() => null, (e) => e);
    assert.ok(!fs.existsSync(await say("一。", 0, secret)));
    assert.ok(sent.length && sent.every((o) => o.maxRedirects === 0 && o.maxContentLength > 0 && o.timeout > 0));
    const shown = [error.message, JSON.stringify(error), ...log].join("\n");
    assert.ok(log.length && !shown.includes("secret"), shown);
    assert.ok([error.message, ...log].every((x) => x.length < 330 && !/\p{Cc}/u.test(x)), shown);
  }
  for (const apiKey of ["awp_a b", "awp_a\nb", "awp_é", ""]) {
    let calls = 0;
    const { say, log } = load(async () => (calls++, ok()));
    assert.ok(!fs.existsSync(await say("一。", 0, { apiKey })));
    assert.equal(calls, 0);
    assert.ok(!apiKey || !log.join().includes(apiKey));
  }
});

test("speed changes the length and keeps the pitch", async () => {
  const { say } = load(async () => ok(tone(3)));
  const [normal, fast, slow] = [await say("三。"), await say("三。", 50), await say("三。", -50)];
  assert.ok(Math.abs(seconds(normal) - 3.3) < 0.02);
  assert.ok(Math.abs(seconds(fast) - 2.2) < 0.08);
  assert.ok(Math.abs(seconds(slow) - 6.6) < 0.15);
  for (const file of [normal, fast, slow]) assert.ok(Math.abs(pitch(file) - 200) < 6, String(pitch(file)));
});
