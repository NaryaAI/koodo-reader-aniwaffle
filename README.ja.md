# Koodo ReaderのためのAniwaffleボイス

[English](README.md)

[Koodo Reader](https://github.com/koodo-reader/koodo-reader)で、手持ちの電子書籍を[Aniwaffle](https://aniwaffle.com)の声で聞くためのプラグインです。

- **英語も日本語も同じ声で読み上げます。**
- **続けて読み進めます。** Koodo Readerが読んでいる文を強調表示し、ページもめくります。
- **速さを変えられます。** 声の高さは変わりません。
- **自分のボイスも使えます。** プラグインを追加した時点で、そのキーで使える対応ボイスが一覧に表示されます。ボイスを追加したら、プラグインをもう一度貼り付けてください。

[Koodo Readerのリリースページ](https://github.com/koodo-reader/koodo-reader/releases/latest)にあるデスクトップ版が必要です。動作確認済みの環境は、Linux版の2.5.1です。

## インストール

**手順4で貼り付ける内容には、自分のキーが入ります。** その内容、その画面の画像、Koodo Readerのバックアップは、人に渡さないでください。

1. [AniwaffleのAPIキー](https://aniwaffle.com/app/keys)を作ります。
2. [`aniwaffle-voice-plugin.json`](https://github.com/NaryaAI/koodo-reader-aniwaffle/releases/latest/download/aniwaffle-voice-plugin.json)をダウンロードし、テキストエディターで開いて、中身をすべてコピーします。
3. Koodo Readerで設定（歯車のアイコン） > **プラグイン** > **カスタムプラグインを追加**を開き、警告を確認します。
4. 貼り付けます。最後の数行にある`PASTE_YOUR_KEY_HERE`を自分のキーに書き換えます。引用符は残してください。**確認**を押します。

## 使い方

1. 本を開き、ページの上端にマウスを動かして、ヘッドホンのアイコンを押します。
2. **言語の選択**を「Japanese (Japan)」にします。英語の本でも、Aniwaffleのボイスはすべてここに入っています。
3. **音声**を「Kohana (Aniwaffle)」にして、再生します。再生が始まるまで少し時間がかかることがあります。

停止するには、ヘッドホンのアイコンを押し、左右どちらかの四角いボタン（**Stop**）を押します。

## クレジット

音声の生成には、Aniwaffleのプランのクレジットを使います。

- **Koodo Readerは、最大20文を先に準備します。** 途中で止めても、準備した分のクレジットは使われます。
- **生成済みの文を聞き直しても、クレジットはかかりません。** ボイス、モデル、速さが同じで、音声ファイルがパソコンに残っている場合です。
- **音声の読み込みに失敗したら、四角い停止ボタン（Stop）が薄く表示されていても押し、2秒待ってから再生してください。** Koodo Readerを閉じずに、同じAPIキー、テキスト、ボイス、モデル、速さで再生します。最初のリクエストから24時間以内で、プラグインが起動したままなら、Aniwaffleに残っている音声を追加のクレジットなしで受け取れます。音声が残っていない場合やプラグインが再起動した場合は、未保存の音声に再度クレジットがかかることがあります。Koodo Readerは、プラグインを約5分間使わないと自動的に終了させます。

通常のFreeプランは個人利用向けです。商用利用にはKohana、Miharu、Shihoのいずれかを選び、[音声を作る時点の利用条件](https://aniwaffle.com/docs/ja/api-reference#billing)を確認してください。

## プライバシー

キーと、各文のテキスト、ボイス、モデルを`aniwaffle.com`だけに送ります。`X-Aniwaffle-Client: koodo-reader/0.1.0`というヘッダーでプラグイン名を伝えます。Koodo Readerは、キーをデータフォルダとバックアップに平文で保存します。Aniwaffleの[プライバシーポリシー](https://aniwaffle.com/privacy)もご覧ください。

## 開発

Node.js 20以降が必要です。追加のパッケージは要りません。変更するのは`voice.js`だけです。JSONの中のスクリプトは、Koodo Readerが`scriptSHA256`と照合するため、直接書き換えないでください。

```bash
node build.js         # aniwaffle-voice-plugin.jsonを作る
node --test test.js   # キーもネットワークも不要
```

## ライセンス

[MIT](LICENSE)です。作った音声には、ボイスのライセンスとAniwaffleのプランの条件が適用されます。
