# Aniwaffle voices for Koodo Reader

[日本語](README.ja.md)

A plugin that lets [Koodo Reader](https://github.com/koodo-reader/koodo-reader) read your e-books aloud in an [Aniwaffle](https://aniwaffle.com) voice.

- **One voice for English and Japanese.** Your narrator stays the same person in both.
- **It reads on by itself.** Koodo Reader highlights each sentence and turns the pages.
- **Your pace.** **Speed** makes the voice faster or slower and keeps its pitch.
- **Your own voices too.** The plugin lists compatible voices available to your key when you add it. Paste the plugin again to refresh the list.

Needs the desktop app from [Koodo Reader's release page](https://github.com/koodo-reader/koodo-reader/releases/latest). Tested with 2.5.1 on Linux.

## Install

**In step 4, your key becomes part of the text you paste.** Never share that text, a picture of it or a Koodo Reader backup.

1. Create an [Aniwaffle API key](https://aniwaffle.com/app/keys).
2. Download [`aniwaffle-voice-plugin.json`](https://github.com/NaryaAI/koodo-reader-aniwaffle/releases/latest/download/aniwaffle-voice-plugin.json), open it in a text editor and copy all of it.
3. In Koodo Reader, open the settings (gear icon) > **Plugins** > **Add custom plugin** and confirm the warning.
4. Paste. In the last lines, replace `PASTE_YOUR_KEY_HERE` with your key and keep the quotation marks. Select **Confirm**.

## Use

1. Open a book, move the mouse to the top edge of the page and select the headphones icon.
2. Set **Language** to **Japanese (Japan)**. All Aniwaffle voices are listed there, also for English books.
3. Set **Voice** to **Kohana (Aniwaffle)** and select play. Playback can take a little while to start.

To stop, open the headphones menu and click either square **Stop** button.

## What is charged

Speech uses the credits of your Aniwaffle plan.

- **Koodo Reader prepares up to 20 sentences ahead.** They use credits even if you stop.
- **Hearing a finished sentence again is free** with the same voice, model and speed, as long as its file is on your computer.
- **If a sentence fails to load, click the square Stop button even if it looks dim, wait two seconds, then press Play.** Keep Koodo Reader open and use the same API key, text, voice, model and speed. For up to 24 hours after the original request, a retry can reuse audio still held by Aniwaffle while the same plugin process is running. If the audio is unavailable or the plugin restarts, unsaved audio can cost credits again. Koodo Reader stops the plugin after about five minutes of inactivity.

The standard Free plan is for personal use. For commercial use, choose Kohana, Miharu or Shiho and check your [eligibility when you make the audio](https://aniwaffle.com/docs/api-reference#billing).

## Privacy

The plugin sends your key and the text, voice and model of each sentence to `aniwaffle.com` only. The header `X-Aniwaffle-Client: koodo-reader/0.1.0` names the plugin. Koodo Reader stores your key as plain text in its data folder and in its backups. See Aniwaffle's [privacy policy](https://aniwaffle.com/privacy).

## Development

Needs Node.js 20 or later and no packages. Change `voice.js`, never the script inside the JSON: Koodo Reader checks it against `scriptSHA256`.

```bash
node build.js         # writes aniwaffle-voice-plugin.json
node --test test.js   # no key and no network needed
```

## License

[MIT](LICENSE). The audio you make follows the licence of the voice and your Aniwaffle plan.
