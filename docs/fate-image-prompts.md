# fate パック：画像生成プロンプト（蒼の電子海）

`cyber.css`（蒼の電子海）に合わせた背景・カード絵を画像生成AIで作るためのプロンプト集です。
プロンプトは英語のほうが安定するので英語で書き、説明は日本語にしています。
素材の規格は [asset-spec.md](asset-spec.md)、キーの一覧は [fate-assets.md](fate-assets.md) にあります。

## 使い方

1. **共通の画風**と、各素材のプロンプトをつなげて渡します（共通部分を毎回同じにすると、絵の雰囲気がそろう）。
2. 作品名・キャラクター名・既存の絵柄の名前は書かないでください。オリジナルの絵として作らせます。
3. 気に入った1枚ができたら、それを参考画像として添えて「この絵と同じ色と画風で」と頼むと、残りがそろいやすくなります。

### 共通の画風（背景用）

```
Style: high-quality anime game background art, clean cel-shaded shapes with soft painterly lighting, crisp details, cinematic depth.
World: a digital ocean — an underwater virtual world. Deep sapphire and cobalt blue water (#030b2e at the top fading to #0f46b8, brightest around the horizon #3b8ff0), god rays falling from the surface above, small scattered air bubbles, thin glowing cyan (#5fe6ff) circuit lines on structures, a faint translucent holographic grid on the ground.
Mood: calm, quiet, mysterious, a little lonely, sci-fi.
Accents: only small touches of crimson red (#e8344a) and gold (#ffd24a); everything else is blue and cyan.
Do not include: people, characters, creatures, text, letters, logos, user interface, frames, watermarks.
```

### 縦長の背景を作るときの共通の指示

ゲームの背景は **780×1688（縦横比 約1:2.16）** です。画像生成AIはここまで縦長に作れないことが多いので、縦長の最大サイズ（例：1024×1536）で作り、あとで左右を切ります。

```
Vertical portrait composition for a smartphone game screen. Keep all important elements inside the central 65% of the width — the left and right edges will be cropped. Keep the top 6% and bottom 5% free of important details. Leave large calm areas with low detail where the game's UI will sit.
```

---

## 1. 背景

いちばん効果が大きい素材です。背景の絵を設定した画面では、CSSで描いている泡・塔・光の線は自動的に消え、絵だけになります。

### `bg.title`：タイトル・主人公選び（TITLE / CHARSELECT）

画面の中央に主人公の丸い顔、その上にタイトル文字、下3分の1にボタンが載ります。

```
Scene: a vast digital sea seen from the seafloor. High above at the top center, a large floating geometric crystal core — a dark faceted polyhedron with a pale green-white light glowing inside, small dark fragments drifting away from it. On the far left and far right, tall slender black monoliths with glowing cyan circuit lines rise from the seafloor, smaller ones in the distance. A thin horizontal line of bright light runs across the scene at about 60% height, like a lens flare on the horizon. Below it, a wet reflective floor with a faint cyan grid. The middle of the image (from 20% to 60% height) stays relatively empty, deep blue water with soft light rays.
```

### `bg.map`：マップ（MAP）

マップのマスと線が全面に重なるので、**細かい模様を入れず、ぼんやりした絵**にします。下から上へ進み、上にボスがいます。

```
Scene: looking up through a deep, endless underwater abyss. The bottom of the image is brighter, shallow water with light rays and a hint of a glowing seafloor grid; the top of the image is darker and deeper, with an ominous faint glow far above. Sunken black monoliths with dim cyan circuit lines line both edges, fading into the haze. Very low contrast and soft focus in the center so that small icons placed on top stay easy to read. No path, no road, no markers.
```

### `bg.battle`：戦闘・第一幕（BATTLE）

敵は画面の高さ 25〜55% あたりに立ちます。下40%は手札で隠れます。**上半分を暗め**に。

```
Scene: an underwater battle arena on the floor of a digital sea. Submerged rock cliffs and sunken ruins of glowing blocky structures in the background, god rays from above, bubbles. The ground is a wide flat area of large hexagonal or square tiles with thin glowing cyan seams, slightly reflective like a wet surface, stretching toward a bright horizon at about 55% height. The upper half of the image is noticeably darker deep blue so that enemies standing in the middle stay readable. The center of the floor is empty.
```

### `bg.battle_act2`：戦闘・第二層「沈んだ霊子書庫」

第一幕より緑がかった色にして、幕が変わったことが分かるようにします。

```
Scene: a grand library sunken in a digital sea. Enormous bookshelves rise into the dark water on both sides, some books drifting loose, pages glowing faintly. The water is tinted teal-green (#0b4a5a to #1fb5a8) instead of pure blue, with hazy light rays from above. The floor is a flat area of glowing cyan-green tiles, slightly reflective, empty in the center. The upper half of the image is darker so that enemies stay readable.
```

### `bg.battle_act3`：戦闘・第三層「虚数の深海」

今は第二幕の背景を紫に色変えした仮の絵です。第二幕よりさらに深く、紫がかった色にします。

```
Scene: the deepest trench of a digital sea where the data itself starts to break apart. The water is tinted deep violet and indigo (#14062e to #5a1fb5), almost black at the top. Shattered fragments of glowing structures and floating cubes of broken data drift in the water, some edges dissolving into pixels. The floor is a flat area of dark tiles with glowing violet seams, slightly reflective, empty in the center. The upper half of the image is darker so that enemies stay readable.
```

### `bg.boss_act3`：第三層のボス戦

今はボス戦の背景を紫に色変えした仮の絵です。

```
Scene: the core chamber at the bottom of a violet digital abyss. A colossal dark crystalline polyhedron hangs in the background, cracked open, a cold magenta light leaking from inside; rings of broken code orbit it. The water is very dark indigo, nearly black at the top. A wide circular platform of glowing violet tiles in the lower half, empty in the center. Ominous, final atmosphere.
```

第三層の敵（`enemy.x3_*`、`assets/enemy/`）も、今は基本パックの敵の絵を紫に色変えした仮の絵です。差し替えるときは同じファイル名で上書きするか、`assets/manifest.json` のパスを変えてください。

### `bg.boss`：ボス戦

```
Scene: the deepest chamber of the digital sea. A colossal ring-shaped structure of dark metal floats in the background, its inner edge glowing with cyan circuit lines and a few pulsing crimson red warning lights. The water is very dark navy, almost black at the top, with a single strong shaft of light falling into the center. A wide circular platform of glowing tiles in the lower half, empty in the center. Tense, solemn atmosphere.
```

### `bg.rest`：休憩（REST）

学園の要素を入れる、ほっとする画面です。

```
Scene: an empty school classroom at night, quietly submerged in a digital sea. Rows of wooden desks and chairs, a blackboard, tall windows. Soft blue moonlight pours in through the windows, small bubbles rise slowly, a few desks gently float. Thin cyan circuit lines run along the walls like veins of light. Warm, safe, peaceful mood — slightly warmer and softer than the battle backgrounds. The center and lower half are uncluttered.
```

### `bg.shop`：店（SHOP）

左上に店主の小さな絵が出ます。中央から下には商品のカードが並びます。

```
Scene: a school store room inside a digital sea. Shelves of supplies are replaced by translucent holographic display panels glowing cyan, a counter on the left side, hanging lanterns of soft blue light, bubbles drifting. Cozy but mysterious. The center and lower two-thirds of the image are dim and simple, almost empty wall, because many items will be displayed on top.
```

### `bg.event`：「？」マス（EVENT）

上に横長のイベントの絵が別に出て、下は文章と選択肢です。目立たない下地にします。

```
Scene: a long school corridor dissolving into a digital sea. The far end of the corridor fades into deep blue water and floating fragments of data, light rays from windows on one side, bubbles. Very simple and dark in the lower 60% of the image, with soft gradients only.
```

### `bg.result`：勝敗の画面（RESULT）

```
Scene: looking straight up from deep underwater toward the sea surface. The surface far above shimmers, and a large full moon is visible through it, its light breaking into long rays that reach down into the deep blue. Bubbles rise toward the light. Quiet, bittersweet, the feeling of an ending.
```

---

## 2. カードの絵

**640×360（16:9）**。上下左右5%ずつ切れることがあるので、主題は中央80%に。
カードごとの「何を描くか」は [fate-assets.md](fate-assets.md) の「3. カードの絵」の表の「内容」の欄をそのまま英語にして `[SUBJECT]` に入れます。

```
Style: anime game card illustration, dynamic composition, bold clean cel shading, glowing effects. Background: deep blue digital ocean with cyan light particles, small bubbles and faint circuit lines, darker at the edges.
Subject: [SUBJECT]
Color accent by card type: [ACCENT]
Horizontal 16:9. Keep the subject inside the central 80%. No text, no letters, no card frame, no border, no UI, no watermark.
```

`[ACCENT]` に入れるもの：

| カードの種類 | `[ACCENT]` |
| --- | --- |
| アタック | `crimson red (#e8344a) slashes and impact light` |
| スキル | `bright blue (#2f8cff) shields and barriers of light` |
| パワー | `violet (#9a74e8) aura and rising magic circles` |

主人公が写るカードは、主人公の顔の画像（`public/packs/fate/assets/portrait/` の `*_normal.webp`）を参考画像として添え、`The character must match the attached reference image (same face, hair and outfit).` を足すと、顔がそろいやすくなります。

---

## 3. 画像生成AIに頼まないほうがよいもの

- **UIの枠（ボタン・窓などの9スライス画像）**：角の大きさをピクセル単位で合わせる必要があり、画像生成では崩れやすいです。いまのCSSで足りているので、作らなくて構いません。
- **状態・レリックのアイコン**：24px まで縮めて読める太い形が要ります。いまのSVGのままが無難です。

---

## 4. できた画像の仕上げ

1. **背景**：縦長の最大サイズで作った画像の左右を切って、縦横比 1:2.16 にします（1024×1536 なら幅 710 に切る）。そのあと 780×1688 に拡大し、WebP（品質85）で 600KB 以内に保存します。
2. **カードの絵**：640×360 に縮め、WebP（品質85）で保存します。
3. ファイルを `public/packs/fate/assets/bg/`（背景）と `public/packs/fate/assets/card/`（カード）に置き、ファイル名は小文字英数字と `_` だけにします。例：`bg/battle.webp`。
4. `assets/manifest.json` に `"bg.battle": "bg/battle.webp"` のように登録し、`theme.json → backgrounds` に画面ID → キーを書きます。第二幕とボスは `rules.json → acts[].backgrounds` と `encounters.json → bg` で指定します。
5. `npm run check` で「画像がありません」が出ないことを確かめます。
