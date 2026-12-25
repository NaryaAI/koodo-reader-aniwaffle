// node build.js: writes aniwaffle-voice-plugin.json, the text a user pastes into Koodo Reader.
const { createHash } = require("node:crypto");
const { readFileSync, writeFileSync } = require("node:fs");
const { join } = require("node:path");

const script = readFileSync(join(__dirname, "voice.js"), "utf8");
const plugin = {
  identifier: "aniwaffle-tts-voice-plugin",
  type: "voice",
  displayName: "Aniwaffle",
  icon: "speaker",
  version: script.match(/VERSION = "(.+?)"/)[1],
  autoValue: "",
  langList: {},
  voiceList: [],
  scriptSHA256: createHash("sha256").update(script).digest("hex"),
  script,
  // Last, because the paste box shows the end of the text.
  config: { apiKey: "PASTE_YOUR_KEY_HERE", model: "waffle:0.1-preview" },
};
writeFileSync(join(__dirname, "aniwaffle-voice-plugin.json"), JSON.stringify(plugin, null, 2) + "\n");
