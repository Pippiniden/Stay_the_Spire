# Stay the Spire 見た目を整えるためのアセット一覧

> `public/packs` のデータから作った一覧です（2026-12-02 時点）。サイズ・形式の決まりは [asset-spec.md](asset-spec.md)。
> 今の絵はすべて**仮の SVG**（自動生成の図形・漢字1文字）か、**基本パックの絵の流用**です。音・背景・UIスキンは**まだ1つもありません**（CSS と無音で動いています）。

## まとめ

| 区分 | 点数 | 今の状態 | 優先度 |
| --- | --- | --- | --- |
| 主人公の顔（3人×4表情） | 12 | 仮SVG | ★★★ |
| 主人公選択の大きな絵 | 3 | なし（顔で代用） | ★★★ |
| カードの絵（Fate） | 109 | 基本パックの絵 15種を流用 | ★★（最小構成なら下記 30 枚） |
| 状態アイコン（Fate 独自） | 21 | 漢字1文字の仮アイコン | ★★ |
| 状態アイコン（基本・Fate で使うもの） | 10 | 漢字1文字の仮アイコン | ★ |
| レリック | 15 | 漢字1文字の仮アイコン | ★★ |
| オーブ（エゼルスタンの紋章） | 7 | 仮アイコン | ★★★ |
| 背景 | 9（案） | なし（CSS の単色） | ★★★ |
| UIスキン（窓・ボタン・カード枠など） | 18 | なし（CSS） | ★★ |
| 敵・イベント・場面・マップ・予告・ポーション | 47 | 仮SVG（基本パック） | ★ ※Fate の敵に作り替えるなら一緒に |
| 効果音 | 19 | なし（無音） | ★★ |
| BGM | 8 | なし（無音） | ★★ |

★★★ から順に作ると、少ない点数で「Fate のゲーム」に見えるようになります。

> 基本パックの4人（ウォーリアー・シーフ・モンク・傭兵）は fate パックの `characters.json` で `"locked": true` にして隠しているので、その4人の絵はこの一覧に入れていません。

## 1. 主人公（★★★）

顔は 512×512（中央70%に顔、円形・角丸で切れても欠けない）。選択画面の絵は 768×768（円形に切り抜き、直径90%の円の中に）。ファイルは WebP か PNG。

| キー | 内容 | サイズ | 今 |
| --- | --- | --- | --- |
| `portrait.aethelstan.normal` | エゼルスタン・ほんわかした微笑み | 512×512 | 仮SVG |
| `portrait.aethelstan.hurt` | エゼルスタン・「くっ……！」と耐える | 512×512 | 仮SVG |
| `portrait.aethelstan.pinch` | エゼルスタン・「私は……止まりません……！」と決意 | 512×512 | 仮SVG |
| `portrait.aethelstan.happy` | エゼルスタン・民に向けるような笑顔 | 512×512 | 仮SVG |
| `select.aethelstan` | エゼルスタンの全身か上半身。亜麻色の大きな編み込み、青い瞳、やや儚げな美少女。ピュアホワイトのドレスにロイヤルブルー・ロイヤルレッドの衣。イメージカラー: ピュアホワイト | 768×768 | なし ※`characters.json` の `selectArt` に書く |
| `list.<主人公>`（6人分） | 主人公選択の一覧の小さい顔。顔を大きく寄せた絵 | 512×512 | 済 ※`characters.json` の `listArt` に書く |
| `portrait.raikou.normal` | 源頼光・感情の無い空虚な表情 | 512×512 | 仮SVG |
| `portrait.raikou.hurt` | 源頼光・「ぐうっ……！」 | 512×512 | 仮SVG |
| `portrait.raikou.pinch` | 源頼光・**童子切を抜いた姿**（角・第三の眼・裂けた口・狂気の笑み） | 512×512 | 仮SVG |
| `portrait.raikou.happy` | 源頼光・ふっと緩む、珍しい微笑み | 512×512 | 仮SVG |
| `select.raikou` | 源頼光の全身か上半身。黒髪、紫に近い黒の瞳、女性に等しいほど端正な顔立ちの長身の男性。眼は空虚。イメージカラー: ドス黒き紫 | 768×768 | なし ※`characters.json` の `selectArt` に書く |
| `portrait.connla.normal` | コンラ・元気で真っ直ぐな顔 | 512×512 | 仮SVG |
| `portrait.connla.hurt` | コンラ・「ぐっ！」と歯を食いしばる | 512×512 | 仮SVG |
| `portrait.connla.pinch` | コンラ・「防御が…間に合わない！」と必死 | 512×512 | 仮SVG |
| `portrait.connla.happy` | コンラ・無邪気に喜ぶ満面の笑み | 512×512 | 仮SVG |
| `select.connla` | コンラの全身か上半身。青髪ポニーテール、父と同じ赤い瞳、童女とも見えるあどけない7歳の少年。動きやすい軽装とマント、母の指輪。イメージカラー: 紺碧 | 768×768 | なし ※`characters.json` の `selectArt` に書く |
| `portrait.ieyasu.normal` | 徳川家康・でっぷり太った優しそうな和装のおじいちゃん。のんびりした笑み（通常装備のとき） | 512×512 | 済 |
| `portrait.ieyasu.hurt` | 徳川家康・「あいたた……」と腰を押さえる | 512×512 | 済 |
| `portrait.ieyasu.pinch` | 徳川家康・狸の目が鋭く光る、本気の顔 | 512×512 | 済 |
| `portrait.ieyasu.happy` | 徳川家康・「わっはっは！」と大笑い | 512×512 | 済 |
| `portrait.ieyasu.sekigahara` | 徳川家康・**関ヶ原装備**の金陀美具足（金ピカの鎧に背中の大きなスラスター）。キリッとした顔 | 512×512 | 済 ※状態「関ヶ原装備」の `face` |
| `portrait.ieyasu.sekigahara_hurt` | 徳川家康・関ヶ原装備の被弾の顔（構えの間の `hurt`） | 512×512 | 済 |
| `portrait.ieyasu.sekigahara_pinch` | 徳川家康・関ヶ原装備のHP30%以下の顔（構えの間の `pinch`） | 512×512 | 済 |
| `portrait.ieyasu.sekigahara_happy` | 徳川家康・関ヶ原装備の勝利・回復の顔（構えの間の `happy`） | 512×512 | 済 |
| `portrait.ieyasu.osaka` | 徳川家康・**大阪装備**の金陀美具足（肩の大砲・重装甲）。不敵な笑み | 512×512 | 済 ※状態「大阪装備」の `face` |
| `portrait.ieyasu.osaka_hurt` | 徳川家康・大阪装備の被弾の顔（構えの間の `hurt`） | 512×512 | 済 |
| `portrait.ieyasu.osaka_pinch` | 徳川家康・大阪装備のHP30%以下の顔（構えの間の `pinch`） | 512×512 | 済 |
| `portrait.ieyasu.osaka_happy` | 徳川家康・大阪装備の勝利・回復の顔（構えの間の `happy`） | 512×512 | 済 |
| `select.ieyasu` | 徳川家康の全身か上半身。恰幅のよい狸おじいちゃん、和装、そばに金陀美具足と餅つきの木臼。イメージカラー: 紫 | 768×768 | 済 |

## 2. オーブ・状態・レリックのアイコン（★★〜★★★）

すべて 128×128・透過・PNG（または SVG）。**24px でも見分けられる太い形**にし、数字は入れない。

### エゼルスタンの紋章（オーブ）

| キー | 名前 | 描くもの |
| --- | --- | --- |
| `orb.wessex` | ウェセックスの竜 | 赤い竜（ワイバーン）。縁の色 `#c8463a` |
| `orb.kent` | ケントの白馬 | 赤地に跳ねる白馬。縁の色 `#e9edf2` |
| `orb.essex` | エセックスのサクス | 青地に3本の白いサクス（片刃の短剣）。縁の色 `#3c6fc4` |
| `orb.sussex` | サセックスの燕 | 6羽の金の燕（マートレット）。縁の色 `#2f8a7e` |
| `orb.mercia` | マーシアの金十字 | 青地に金の斜め十字。縁の色 `#2a3f8f` |
| `orb.northumbria` | ノーサンブリアの聖旗 | 金と赤の縞の聖オズワルドの旗。縁の色 `#7a2a5a` |
| `orb.east_anglia` | イースト・アングリアの三冠 | 青地に3つの金の冠。縁の色 `#1f2c52` |

### 状態（Fate 独自）

| キー | 名前 | 持ち主 | 意味 |
| --- | --- | --- | --- |
| `status.royal_authority` | 王威 | エゼルスタン | 竜・サクス・燕・聖旗の紋章の数値がN増える（マイナスなら減る） |
| `status.authority_wane` | 王威の陰り | エゼルスタン | ターン開始時に王威をN失う |
| `status.faith_protection` | 信仰の加護 | エゼルスタン | ターン開始時、いちばん古い紋章の常時効果をさらにN回働かせる |
| `status.sword_forge` | 無尽の剣製 | エゼルスタン | ターン開始時に光の剣をN枚手札に加える |
| `status.sword_return` | 剣の還元 | エゼルスタン | カードが廃棄されるたびにブロックをN得る |
| `status.all_england` | 全イングランド王 | エゼルスタン | ターン開始時に次の王国の紋章をNつ生成する（巡幸） |
| `status.lion_crest` | 獅子の紋章 | エゼルスタン | ターン終了時、紋章が3つ以上並んでいればブロックをN得る |
| `status.douji_sync` | 同調 | 源頼光 | 童子切安綱との同調（N割） |
| `status.thunder_charge` | 雷気 | 源頼光 | 次にアタックを使った時、敵全体にNダメージの雷を落とす |
| `status.mystic_slayer` | 神秘殺し | 源頼光 | 最大HPが50以上の相手（化け物）への攻撃のダメージがN0%増える |
| `status.mugen_buren` | 無窮の武練 | 源頼光 | 同調によってブロックが減らず、HPも失わない |
| `status.oni_form` | 鬼神化 | 源頼光 | ターン開始時に筋力をN得て、同調が1上がる |
| `status.third_eye` | 第三の眼 | 源頼光 | ターン開始時に雷気をN得る |
| `status.taiden` | 帯電 | 源頼光 | 雷気がダメージを与えても、半分（切り捨て）が残る |
| `status.raijin` | 雷神の化身 | 源頼光 | ターン開始時に雷気をN得る |
| `status.shitenno_bond` | 四天王の絆 | 源頼光 | 四天王のカードを使うたびに、敵全体にNダメージを与え、ブロックをN得る |
| `status.shitenno_count` | 四天王参戦 | 源頼光 | この戦闘で四天王が参戦した数（N） |
| `status.progress` | 巡幸 | エゼルスタン | 次に巡る王国: N番目（1竜・2白馬・3サクス・4燕・5金十字・6聖旗・7三冠の順に巡る） |
| `status.stones_thrown` | 投石 | コンラ | この戦闘で投げた石つぶての数（N） |
| `status.burst_shot` | 炸裂弾 | コンラ | 石つぶてを使うたび、敵全体にNダメージ |
| `status.mystic_boat` | 不思議な小舟 | コンラ | ターン開始時に石つぶてをN枚手札に加える |
| `status.geis` | 誓約 | コンラ | 結んだゲッシュの数（N） |
| `status.geis_path` | 道を変えぬ誓約 | コンラ | ターン開始時に引くカードがN枚増える |
| `status.geis_challenge` | 挑戦を拒まぬ誓約 | コンラ | 攻撃してくる相手への攻撃のダメージがN0%増える |
| `status.weak_point` | 弱点を突く | コンラ | 手札からカードを捨てるたびに、ランダムな敵にNダメージを与える |
| `status.mind_eye` | 心眼 | コンラ | 攻撃を受けるたび（ブロックしても）、次のターン開始時にブロックをN得る |

### 状態（基本パックのもので、Fate のカードが使うもの）

`status.after_image`（残像）、`status.artifact`（結界）、`status.dexterity`（敏捷）、`status.draw_next`（準備）、`status.next_block`（次の守り）、`status.nimble`（軽業）、`status.strength`（筋力）、`status.vulnerable`（脆弱）、`status.weak`（弱体）

基本パックの絵を差し替えるときは、fate パックの `assets/manifest.json` に同じキーを書けば上書きできます（基本パックは触らない）。

### マスター

| キー | 名前 | 描くもの |
| --- | --- | --- |
| `master.rinko` | 柿崎凜子 | 帽子をかぶった茶髪の女性。手の甲に令呪 |
| `master.twilight` | トワイライト | 青い差し色の灰色の髪、赤い上着 |
| `master.kiri` | ドクトル・キリ | 赤いフードに白衣、メスを持つ |
| `master.yafune` | 比良坂夜舟 | 光輪と杖、紫の法衣 |
| `master.mikuri` | 公輪未来璃 | 藍色の髪に花の髪飾り、白い着物。指をさして笑う |
| `master.rokugiri` | 霧六岡六霧 | 軍帽に黒い長髪、軍服。狂った笑顔 |
| `master.yammy` | ヤミィ | 黒いリボンで二つに結んだ赤茶の髪、黒いゴシック服。頬に手を当てて笑う |
| `master.emanon` | エマノン・セレカフス | **未作成**。今は `portrait.undecided` を使っている。絵ができたら `portrait/master_emanon.webp` を置いて `manifest.json` に足し、`origins.json` の `art` を `master.emanon` にする |

マスター選択画面で円形に切り抜いて出すので、512×512 の正方形で、顔を上寄りの真ん中に置く。元の絵（縦長のバストアップ）から切り出した。

### 絵が未定のキャラ

`portrait.undecided`（`portrait/undecided.webp`、512×512。黒地に赤い目と「SOUND ONLY」）は、キャラの絵が必要だがまだ決まっていないときに当てはめる共通のダミー。マスターなら `origins.json` の `art`、主人公なら `characters.json` の `portrait` などに、このキーを書く。絵ができたら専用のキーに書き換える。

### レリック

| キー | 名前 | 持ち主 | 描くもの |
| --- | --- | --- | --- |
| `relic.heptarchy_crown` | 七王国の王冠（初期） | エゼルスタン | 七つの宝石をはめた王冠 |
| `relic.aldhelm_scabbard` | 聖アルドヘルムの鞘（コモン） | エゼルスタン | 光が漏れる鞘 |
| `relic.wessex_dragon_banner` | ウェセックスの竜旗（アンコモン） | エゼルスタン | 赤い竜の旗 |
| `relic.alfred_jewel` | アルフレッドの宝珠（レア） | エゼルスタン | アルフレッドの宝珠（金細工の涙形の宝石） |
| `relic.throne_of_england` | 全イングランドの玉座（ボス） | エゼルスタン | 玉座 |
| `relic.mumei_itto` | 無銘一刀（初期） | 源頼光 | 飾り気のない長い刀 |
| `relic.seimei_amulet` | 晴明の護符（コモン） | 源頼光 | 五芒星の護符 |
| `relic.shitenno_banner` | 四天王の旗印（アンコモン） | 源頼光 | 四天王の旗印 |
| `relic.douji_scabbard` | 童子切の鞘（レア） | 源頼光 | 童子切安綱の鞘 |
| `relic.yasutsuna_true` | 童子切安綱・真打（ボス） | 源頼光 | 妖気をまとう童子切安綱 |
| `relic.aife_ring` | アイフェの指輪（初期） | コンラ | 母アイフェの指輪 |
| `relic.golden_oar` | 純金の櫂（コモン） | コンラ | 純金の櫂 |
| `relic.sling_pouch` | スリングの弾袋（アンコモン） | コンラ | スリングと弾袋 |
| `relic.bluebell` | ブルーベル（レア） | コンラ | ブルーベルの花 |
| `relic.shadow_vow` | 影の国の誓い（ボス） | コンラ | 影の国の誓いの印 |
| `relic.dragon_fang` | 竜の牙（コモン） | 共通 | 鋭い竜の牙 |
| `relic.void_dust` | 虚影の塵（コモン） | 共通 | 小瓶に入った影色の塵 |
| `relic.proof_of_hero` | 英雄の証（コモン） | 共通 | 古びた金のメダル |
| `relic.eternal_gear` | 無間の歯車（コモン） | 共通 | 噛み合って回り続ける歯車 |
| `relic.meteor_horseshoe` | 隕蹄鉄（アンコモン） | 共通 | 隕鉄でできた蹄鉄 |
| `relic.fools_chain` | 愚者の鎖（アンコモン） | 共通 | 千切れた鎖 |
| `relic.obsidian_blade` | 黒曜鋭刃（アンコモン） | 共通 | 黒曜石の刃 |
| `relic.forbidden_page` | 禁断の頁（アンコモン） | 共通 | 妖しく光る一枚の頁 |
| `relic.bell_of_amnesty` | 赦免の小鐘（アンコモン） | 共通 | 小さな鐘 |
| `relic.dawnlit_reactor` | 暁光炉心（アンコモン） | 共通 | 朝焼け色に燃える炉心 |
| `relic.ghost_lantern` | ゴーストランタン（アンコモン） | 共通 | 青白い炎のランタン |
| `relic.black_tallow` | 黒獣脂（アンコモン） | 共通 | 黒い獣脂の塊 |
| `relic.everlasting_fruit` | 悠久の実（レア） | 共通 | 金色の果実 |
| `relic.excitation_powder` | 励振火薬（レア） | 共通 | 火花を散らす火薬袋 |
| `relic.heart_of_foreign_god` | 蛮神の心臓（ボス） | 共通 | 脈打つ禍々しい心臓 |
| `relic.egg_of_truth` | 真理の卵（ボス） | 共通 | 白く光る卵 |
| `relic.master` | マスターの礼装（8つ共通） | マスター | 金の地色に星、外側に枠 |
| `relic.regalia_coral` | 珊瑚のレガリア（第四層への証） | 共通 | 青い宝石の銀の指輪 |
| `relic.regalia_flame` | 焔のレガリア（第四層への証） | 共通 | 炎形の赤い宝石の金の指輪 |
| `relic.regalia_iron` | 鉄のレガリア（第四層への証） | 共通 | 鋲を打った鉄の指輪 |

今のレリックの絵は「地色の円＋品物の絵」を重ねて作っています（128×128）。部品は `assets/icon/relic_parts/` にあります。
- 品物の絵（汎用）: `item_star`（星）`item_robe`（上着）`item_chest`（宝箱）`item_armor`（鎧）`item_staff`（杖）`item_crystal`（結晶）`item_skull`（どくろ）`item_trophy`（杯）
- `disk`: 地色の円（色を塗り替えて使う）。`frame`: 外側の枠。枠はマスターの礼装だけに付け、ほかの礼装と見分ける
- 品物の絵は、枠なしなら円の直径の86%、枠ありなら70%の大きさで真ん中に置く

## 3. カードの絵（★★）

640×360（16:9）・WebP。主題は中央80%に（上下左右5%は枠で切れることがある）。
いまは全カードが基本パックの汎用の絵（剣・盾など15種）を共有しています。カードごとに `card.<カードID>` の絵を作り、`cards.json` の `art` をそのキーに変えます。

### 最小構成（30枚）

1枚ずつ全部作る前に、まず1人10枚ずつ描いて似たカードで共有すると、少ない点数で見た目が揃います。

**エゼルスタン**

| 絵 | 使うカード |
| --- | --- |
| 1. 光の剣・単発 | 光剣の一閃、光剣投擲、双光剣、光の薙ぎ払い、光の剣 |
| 2. 光の剣・防御 | 王の守り、受け流し |
| 3. 光の剣が降る・生まれる | 光剣の雨、無尽の剣製、聖アルドヘルムへの祈り、剣の還元 |
| 4. 紋章を招来（汎用） | サクスの冴え、竜鱗の構え、白馬の疾駆、燕の群れ、聖旗掲揚、三冠の宣告、マーシアとの盟約、軍略 |
| 5. 七つの紋章 | 統一の号令、七王国の招集、七王国の招来、七王国の統一、再編 |
| 6. 王（玉座・威光） | 統一王、統一王の威光、全イングランド王、王土の拡張、獅子の紋章 |
| 7. 祈り・炊き出し | 信仰の加護、炊き出し |
| 8. 盾陣破り・戦場 | 盾陣破り、ブルナンブルフの戦い |
| 9. コンスタンティヌスの剣 | コンスタンティヌスの剣 |
| 10. 宝具 統一王の覇光 | 統一王の覇光 |

**源頼光**

| 絵 | 使うカード |
| --- | --- |
| 1. 無銘の大太刀 | 無銘一刀、大業物、二の太刀、薙ぎ斬り、斬り捨て御免 |
| 2. 受け太刀・構え | 受け太刀、構え直し、無窮の武練、理性の楔 |
| 3. 雷 | 雷鳴一閃、雷撃、魔力放出・雷、踏み込み、雷霆 |
| 4. 鬼の力（同調） | 鬼の膂力、童子切・三割、狂笑、鬼脚、捨て身 |
| 5. 化生斬り | 化生斬り、神秘殺し、鬼殺しの覚悟、鬼喰らい |
| 6. 七割同調（鬼神） | 童子切・七割、鬼神の如く、第三の眼 |
| 7. 四天王 | 四天王見参、綱の太刀、金時の鉞、貞光の槍、季武の矢 |
| 8. 大江山・鬼の盃 | 大江山討伐、鬼の盃 |
| 9. 晴明の符・人の心 | 晴明の符、人の心 |
| 10. 宝具 四天招雷・天綱恢々 | 四天招雷・天綱恢々 |

**コンラ**

| 絵 | 使うカード |
| --- | --- |
| 1. 石つぶて・スリング | 石つぶて、スリング、つぶて連打、連続投石、石拾い、お手玉 |
| 2. 礫の雨・炸裂弾 | 礫の雨、ルーン刻印、赤枝狩、太陽弾 |
| 3. 大岩 | 投擲（岩石） |
| 4. 剣 | 無銘の剣、受け流し、影の国の剣技、赤枝の騎士崩し |
| 5. 軽業・跳躍 | 鮭跳びの術、軽業、空中ダッシュ、曲芸、見切り |
| 6. 心眼 | 心眼（偽）、心眼の構え、勇猛 |
| 7. 拳・突撃 | 指輪の拳、勇猛な突撃、全力で行きます！、父との決闘 |
| 8. ゲッシュ | 名を名乗らぬ誓約、道を変えぬ誓約、挑戦を拒まぬ誓約、三つの誓約 |
| 9. 影の国の修行 | 影の国の鍛錬、影の国の教え、大地に残れ、僕の証明 |
| 10. 宝具 小舟・青銅船 | 岩が出てくる不思議な小舟、死出より来たりし青銅船 |

### エゼルスタン（全35枚）

| キー | カード | 種類・レア | 絵の内容 | 今の絵 |
| --- | --- | --- | --- | --- |
| `card.ae_strike` | 光剣の一閃 | アタック・初期 | 光の剣で斬りつける一閃 | `card.sword` |
| `card.ae_defend` | 王の守り | スキル・初期 | 光の剣を盾のように構える | `card.shield` |
| `card.ae_seax` | サクスの冴え | スキル・初期 | 青地に3本の金のサクス（エセックスの紋章）が光る | `card.knife` |
| `card.ae_decree` | 統一の号令 | スキル・初期 | 剣を掲げて号令、紋章が輝く | `card.charge` |
| `card.ae_thrown_blade` | 光剣投擲 | アタック・コモン | 光の剣を投げ放つ | `card.knife` |
| `card.ae_dragon_scale` | 竜鱗の構え | スキル・コモン | 赤い竜の翼に守られる構え | `card.guard` |
| `card.ae_white_horse` | 白馬の疾駆 | スキル・コモン | 白馬が駆け抜ける残光 | `card.wind` |
| `card.ae_martlets` | 燕の群れ | アタック・コモン | 6羽の燕が敵陣へ飛ぶ | `card.sweep` |
| `card.ae_banner` | 聖旗掲揚 | スキル・コモン | 聖オズワルドの旗（金と赤の縞）を掲げる | `card.lantern` |
| `card.ae_three_crowns` | 三冠の宣告 | スキル・コモン | 青地に3つの金冠、宣告する王 | `card.eye` |
| `card.ae_twin_blades` | 双光剣 | アタック・コモン | 両手に光の剣、二刀流 | `card.twin` |
| `card.ae_rain_of_blades` | 光剣の雨 | スキル・コモン | 空から降る無数の光の剣 | `card.flurry` |
| `card.ae_muster` | 七王国の招集 | アタック・コモン | 七つの紋章旗が並ぶ | `card.charge` |
| `card.ae_soup_kitchen` | 炊き出し | スキル・コモン | 炊き出しの大鍋と笑顔の民 | `card.lantern` |
| `card.ae_parry` | 受け流し | スキル・コモン | 光の剣で攻撃を受け流す | `card.guard` |
| `card.ae_heptarchy` | 七王国の招来 | スキル・アンコモン | 七王国の地図に光が灯る | `card.lantern` |
| `card.ae_shieldwall_breaker` | 盾陣破り | アタック・アンコモン | 盾の陣形を一刀で断ち割る | `card.bash` |
| `card.ae_expand_realm` | 王土の拡張 | パワー・アンコモン | 広がるイングランドの地図 | `card.wall` |
| `card.ae_unifying_king` | 統一王 | パワー・アンコモン | 玉座に座る統一王（青と赤の衣） | `card.flame` |
| `card.ae_faith` | 信仰の加護 | パワー・アンコモン | 祈る姿と差し込む光 | `card.lantern` |
| `card.ae_strategy` | 軍略 | スキル・アンコモン | 戦場を見渡す軍略の図 | `card.wall` |
| `card.ae_mercian_union` | マーシアとの盟約 | スキル・アンコモン | 青地に金の十字（マーシア）、握手 | `card.spark` |
| `card.ae_reorganize` | 再編 | スキル・アンコモン | 紋章が入れ替わる光の輪 | `card.eye` |
| `card.ae_sweeping_light` | 光の薙ぎ払い | アタック・アンコモン | 光の剣の横薙ぎ | `card.sweep` |
| `card.ae_lion_crest` | 獅子の紋章 | パワー・アンコモン | 金の獅子の紋章（本人は気づいていない） | `card.guard` |
| `card.ae_aldhelm_prayer` | 聖アルドヘルムへの祈り | スキル・アンコモン | 鞘の中に生まれる新しい剣 | `card.lantern` |
| `card.ae_return` | 剣の還元 | パワー・アンコモン | 消えた光の剣が粒子になって戻る | `card.wind` |
| `card.ae_united_kings_regalia` | 統一王の覇光 | アタック・レア | 【宝具】大出力の光の両手剣で横一文字に両断 | `card.sweep` |
| `card.ae_unification` | 七王国の統一 | スキル・レア | 七つの紋章が一つに重なる | `card.charge` |
| `card.ae_sword_works` | 無尽の剣製 | パワー・レア | 【宝具】手から次々に生まれる光の剣 | `card.flurry` |
| `card.ae_majesty` | 統一王の威光 | パワー・レア | 後光を背負う王の威光 | `card.flame` |
| `card.ae_all_england` | 全イングランド王 | パワー・レア | 戴冠、全イングランド王 | `card.lantern` |
| `card.ae_constantine` | コンスタンティヌスの剣 | アタック・レア | コンスタンティヌスの剣を掲げる | `card.sword` |
| `card.ae_brunanburh` | ブルナンブルフの戦い | アタック・レア | ブルナンブルフの戦場、大軍のぶつかり合い | `card.charge` |
| `card.light_sword` | 光の剣 | アタック・トークン | 光の剣1本（トークン） | `card.knife` |

### 源頼光（全38枚）

| キー | カード | 種類・レア | 絵の内容 | 今の絵 |
| --- | --- | --- | --- | --- |
| `card.rk_strike` | 無銘一刀 | アタック・初期 | 2mを超える大太刀の一閃 | `card.sword` |
| `card.rk_defend` | 受け太刀 | スキル・初期 | 刀で受け止める | `card.shield` |
| `card.rk_raikiri` | 雷鳴一閃 | アタック・初期 | 雷をまとった抜き打ち | `card.spark` |
| `card.rk_odachi` | 大業物 | アタック・コモン | 大業物を振り下ろす | `card.charge` |
| `card.rk_thunderclap` | 雷撃 | アタック・コモン | 刀から落雷、周囲に雷撃 | `card.spark` |
| `card.rk_mana_burst` | 魔力放出・雷 | スキル・コモン | 全身から雷が噴き出す | `card.flame` |
| `card.rk_twin_cut` | 二の太刀 | アタック・コモン | 返す刀の二の太刀 | `card.twin` |
| `card.rk_oni_strength` | 鬼の膂力 | アタック・コモン | 腕の筋肉が膨れ上がる一撃 | `card.bash` |
| `card.rk_monster_cut` | 化生斬り | アタック・コモン | 化生（妖怪）を斬り伏せる | `card.sword` |
| `card.rk_reason` | 理性の楔 | スキル・コモン | 刀の柄を押さえて理性を保つ | `card.guard` |
| `card.rk_reset` | 構え直し | スキル・コモン | 構え直す静かな佇まい | `card.wind` |
| `card.rk_cleave` | 薙ぎ斬り | アタック・コモン | 大振りの薙ぎ斬り | `card.sweep` |
| `card.rk_reckless` | 捨て身 | アタック・コモン | 傷を顧みず踏み込む | `card.charge` |
| `card.rk_gorei` | 号令 | スキル・コモン | 刀を掲げ、四天王に号令をかける | `card.gen_cards` |
| `card.rk_step_in` | 踏み込み | アタック・コモン | 雷の残光を引いて踏み込む | `card.charge` |
| `card.rk_shitenno` | 四天王見参 | スキル・アンコモン | 四天王の幻影が並び立つ | `card.flurry` |
| `card.rk_sync30` | 童子切・三割 | スキル・アンコモン | 童子切を三割抜き、鎧が崩れ落ちる | `card.flame` |
| `card.rk_mystic_slayer` | 神秘殺し | パワー・アンコモン | 数多の化生を葬った証の刀傷 | `card.eye` |
| `card.rk_resolve` | 鬼殺しの覚悟 | パワー・アンコモン | 鬼殺しの覚悟の眼差し | `card.flame` |
| `card.rk_mugen` | 無窮の武練 | パワー・アンコモン | 無窮の武練、隙のない構え | `card.guard` |
| `card.rk_raitei` | 雷霆 | アタック・アンコモン | 天から降り注ぐ雷霆 | `card.spark` |
| `card.rk_mad_laugh` | 狂笑 | スキル・アンコモン | 狂気の笑みと雷 | `card.flame` |
| `card.rk_shitenno_bond` | 四天王の絆 | パワー・アンコモン | 頼光と四天王が背中を預け合う | `card.gen_cards` |
| `card.rk_oni_cup` | 鬼の盃 | スキル・アンコモン | 鬼の盃（酒呑童子の酒） | `card.poison` |
| `card.rk_kirisute` | 斬り捨て御免 | アタック・アンコモン | 斬り捨て御免、背を向けて納刀 | `card.sweep` |
| `card.rk_seimei_charm` | 晴明の符 | スキル・アンコモン | 晴明の護符が光る | `card.lantern` |
| `card.rk_oni_legs` | 鬼脚 | アタック・アンコモン | 獣のような脚で地を蹴る | `card.wind` |
| `card.rk_tenmou` | 四天招雷・天綱恢々 | アタック・レア | 【宝具】四天王の一斉攻撃と特大の稲妻 | `card.spark` |
| `card.rk_oni_form` | 童子切・七割 | パワー・レア | 七割同調、角と第三の眼 | `card.flame` |
| `card.rk_demonlike` | 鬼神の如く | スキル・レア | 鬼神の如き姿 | `card.flame` |
| `card.rk_third_eye` | 第三の眼 | パワー・レア | 額に開くドス黒い第三の眼 | `card.eye` |
| `card.rk_ooeyama` | 大江山討伐 | アタック・レア | 大江山、酒呑童子との決戦 | `card.charge` |
| `card.rk_oni_eater` | 鬼喰らい | アタック・レア | 化生を喰らう刃 | `card.poison` |
| `card.rk_human_heart` | 人の心 | スキル・レア | 刀を置き、姉を想う横顔 | `card.lantern` |
| `card.rk_tsuna` | 綱の太刀 | アタック・トークン | 渡辺綱の太刀（トークン） | `card.sword` |
| `card.rk_kintoki` | 金時の鉞 | アタック・トークン | 坂田金時の鉞（トークン） | `card.bash` |
| `card.rk_sadamitsu` | 貞光の槍 | アタック・トークン | 碓井貞光の槍（トークン） | `card.charge` |
| `card.rk_suetake` | 季武の矢 | アタック・トークン | 卜部季武の矢（トークン） | `card.knife` |

### コンラ（全36枚）

| キー | カード | 種類・レア | 絵の内容 | 今の絵 |
| --- | --- | --- | --- | --- |
| `card.cn_strike` | 無銘の剣 | アタック・初期 | 小ぶりな無銘の剣で斬る | `card.sword` |
| `card.cn_defend` | 受け流し | スキル・初期 | 剣で受け流す | `card.shield` |
| `card.cn_sling` | スリング | アタック・初期 | スリングを振り回す | `card.knife` |
| `card.cn_salmon_leap` | 鮭跳びの術 | スキル・初期 | 鮭跳びの術、高く跳ぶ | `card.wind` |
| `card.cn_pick_stones` | 石拾い | スキル・コモン | 河原で石を拾う | `card.guard` |
| `card.cn_volley` | つぶて連打 | スキル・コモン | 連続で石を投げる | `card.flurry` |
| `card.cn_hail` | 礫の雨 | アタック・コモン | 礫が雨のように降る | `card.sweep` |
| `card.cn_shadow_sword` | 影の国の剣技 | アタック・コモン | 影の国の剣技 | `card.twin` |
| `card.cn_acrobatics` | 軽業 | スキル・コモン | 空中で回転する軽業 | `card.wind` |
| `card.cn_air_dash` | 空中ダッシュ | スキル・コモン | 空中を蹴って加速 | `card.wind` |
| `card.cn_knucklebones` | お手玉 | スキル・コモン | お手玉のように石を投げ上げる | `card.eye` |
| `card.cn_ring_fist` | 指輪の拳 | アタック・コモン | 母の指輪をはめた拳 | `card.bash` |
| `card.cn_boulder` | 投擲（岩石） | アタック・コモン | 大岩を渾身で投げる | `card.charge` |
| `card.cn_false_eye` | 心眼（偽） | スキル・コモン | 心眼、攻撃を見切る | `card.eye` |
| `card.cn_dodge` | 見切り | スキル・コモン | 紙一重でかわす | `card.guard` |
| `card.cn_brave_charge` | 勇猛な突撃 | アタック・コモン | 勇猛に突っ込む少年 | `card.charge` |
| `card.cn_footprint` | 大地に残れ、僕の証明 | スキル・アンコモン | 【宝具】大地に残る足跡、仁王立ち | `card.wall` |
| `card.cn_training` | 影の国の鍛錬 | パワー・アンコモン | 影の国での鍛錬 | `card.flame` |
| `card.cn_rune_bullet` | ルーン刻印 | パワー・アンコモン | ルーンを刻んだ弾丸 | `card.spark` |
| `card.cn_tumbling` | 曲芸 | パワー・アンコモン | 曲芸、逆立ちや宙返り | `card.wind` |
| `card.cn_boat` | 岩が出てくる不思議な小舟 | パワー・アンコモン | 【宝具】岩が湧き出る小舟（呼ぶと来る） | `card.flurry` |
| `card.cn_geis_name` | 名を名乗らぬ誓約 | パワー・アンコモン | 口を閉ざし名を名乗らない | `card.lantern` |
| `card.cn_geis_path` | 道を変えぬ誓約 | パワー・アンコモン | 一本道をまっすぐ進む | `card.lantern` |
| `card.cn_geis_challenge` | 挑戦を拒まぬ誓約 | パワー・アンコモン | 挑戦を受けて構える | `card.lantern` |
| `card.cn_geis_bind` | ゲッシュを結ぶ | スキル・コモン | 誓いを立て、光の鎖が結ばれる | `card.gen_chains` |
| `card.cn_valor` | 勇猛 | スキル・アンコモン | 怯まない勇猛な顔 | `card.guard` |
| `card.cn_predator` | 赤枝の騎士崩し | アタック・アンコモン | 赤枝の騎士を次々と倒す | `card.sword` |
| `card.cn_mind_eye` | 心眼の構え | パワー・アンコモン | 目を閉じて気配を読む | `card.eye` |
| `card.cn_sling_rush` | 連続投石 | アタック・アンコモン | スリングの連射 | `card.knife` |
| `card.cn_red_branch_hunt` | 赤枝狩 | スキル・レア | 【宝具】炸裂弾の乱射 | `card.flurry` |
| `card.cn_tathlum` | 太陽弾 | アタック・レア | 光り輝く太陽弾 | `card.spark` |
| `card.cn_three_geis` | 三つの誓約 | アタック・レア | 三つの誓約が光の環になる | `card.charge` |
| `card.cn_bronze_boat` | 死出より来たりし青銅船 | アタック・レア | 【宝具】青銅の船から岩の弾幕、全弾命中 | `card.sweep` |
| `card.cn_shadow_lessons` | 影の国の教え | パワー・レア | 影の国の師の教え（後ろ姿） | `card.wind` |
| `card.cn_burst` | 全力で行きます！ | スキル・レア | 「全力で行きます！」 | `card.spark` |
| `card.cn_duel` | 父との決闘 | アタック・レア | 父との決闘（父は背中だけ） | `card.charge` |
| `card.cn_stone` | 石つぶて | アタック・トークン | 投げられた石つぶて（トークン） | `card.knife` |

## 4. 背景（★★★）

780×1688・不透明・WebP か JPEG（品質80）・600KB以内。上94px・下68px・左右10%に大事なものを置かない。戦闘は上半分（敵が立つ所）を暗めに。
`theme.json → backgrounds` に画面ID → キーで書きます（幕ごとは `rules.json → acts[].backgrounds`、遭遇ごとは `encounters.json → bg`）。

| キー（案） | 画面 | 内容の案 |
| --- | --- | --- |
| `ui.title_logo` | TITLE | ゲームのロゴ（透過、1170×390） |
| `ui.splash_logo` | 起動時 | 作者ロゴ（透過、白い背景に出す。`rules.json → ui.splash`） |
| `ui.splash_notice` | 起動時 | 二次創作の注意書き（白い線の透過画像、紺の背景に出す） |
| `bg.title` | TITLE・CHARSELECT | タイトル。3人のシルエット、または塔（スパイア） |
| `bg.map` | MAP | マップの下地（古地図・羊皮紙） |
| `bg.battle` | BATTLE（第一幕） | 第一幕「第一幕 灯火の回廊」の戦場 |
| `bg.battle_act2` | BATTLE（第二幕） | 第二幕「第二幕 沈んだ大書庫」の戦場 |
| `bg.boss` | BATTLE（ボス） | ボス戦用 |
| `bg.battle_act4` | BATTLE（第四層） | 「第四層 熾天の玉座」の戦場（今は第三層の絵を仮に使用） |
| `bg.boss_act4` | BATTLE（第四層のボス） | 玉座の間（今は第三層のボスの絵を仮に使用） |
| `bg.rest` | REST | 焚き火を囲む夜 |
| `bg.shop` | SHOP | 店の中 |
| `bg.event` | EVENT | 「？」マスの下地 |
| `bg.result` | RESULT | 勝敗の画面（一枚絵が無い時） |
| `bg.defeat` | RESULT（負けた時） | 赤い水平線と月の、暗い電子の海。`theme.json → backgrounds → DEFEAT` |
| `ending.<主人公>` | RESULT（クリアした時） | 主人公ごとの一枚絵。780×1688、`ending/` にある。元の絵は 1024×1536 で、主役が収まる位置を縦長に切り抜いて使う |

## 5. UIスキン（★★）

9スライスの PNG（@2x、`scale: 2`）。装飾は四隅だけ、辺と中央は伸びても崩れない模様に。`theme.json → skins` に書きます。見本は `public/packs/skin-demo/`。

| キー（案） | 部品 | サイズ / slice |
| --- | --- | --- |
| `ui.button` | 普通のボタン | 96×64 / 24 |
| `ui.button.primary` | 主ボタン（ターン終了・出発） | 96×64 / 24 |
| `ui.button.disabled` | 押せないボタン | 96×64 / 24 |
| `ui.dialog` | ダイアログ・詳細の窓 | 96×96 / 32 |
| `ui.panel` | 画面内の囲み | 96×96 / 24 |
| `ui.topbar` | 上部バー | 64×48 / 下だけ 8 |
| `ui.banner` | 「敵のターン」などの帯 | 128×64 / 左右 40 |
| `ui.reward.item` | 報酬の1行 | 96×64 / 24 |
| `ui.map.node` | マップのノードの台座 | 128×128 / 40 |
| `ui.map.node.boss` | ボスのノードの台座 | 128×128 / 40 |
| `ui.gauge.track` | HPバーの溝 | 64×24 / 左右 10 |
| `ui.gauge.fill` | HPバーの中身 | 64×24 / 左右 10 |
| `ui.energy` | エネルギーの玉 | 128×128 / 0 |
| `ui.card.frame.attack` | カード枠（アタック） | 192×268 / 28 |
| `ui.card.frame.skill` | カード枠（スキル） | 192×268 / 28 |
| `ui.card.frame.power` | カード枠（パワー） | 192×268 / 28 |
| `ui.card.cost` | コストの玉 | 64×64 / 0 |
| `ui.card.panel` | カードの説明文の台紙 | 96×96 / 16 |

状態異常・呪いのカード枠（`card.frame.status` / `card.frame.curse`）は、Fate のカードには出ないので後回しで構いません。

## 6. 音（★★）

効果音は AAC（.m4a）か MP3・2秒以内・ピーク −1 dBTP・頭の無音 10ms 以下。BGM は AAC 128〜160kbps か MP3・約 −18 LUFS・ループ位置は `audio.json → tracks`。

### 効果音

| キー | 鳴る場面 |
| --- | --- |
| `se.click` | ボタン |
| `se.card` | カードを使う |
| `se.draw` | カードを引く |
| `se.shuffle` | シャッフル |
| `se.hit` | 敵に命中 |
| `se.player_hit` | 主人公が被弾 |
| `se.block` | ブロックを得る |
| `se.blocked` | ブロックで防いだ |
| `se.buff` | 強化 |
| `se.debuff` | 弱体 |
| `se.heal` | 回復 |
| `se.death` | 敵が倒れる |
| `se.victory` | 勝利 |
| `se.defeat` | 敗北 |
| `se.coin` | ゴールド |
| `se.relic` | レリック |
| `se.upgrade` | 焚き火で強化 |
| `se.turn` | ターンの切り替え |
| `se.potion` | ポーション |

### BGM

| キー | 流れる画面 |
| --- | --- |
| `bgm.title` | TITLE・CHARSELECT |
| `bgm.map` | MAP・REWARD・EVENT |
| `bgm.rest` | REST |
| `bgm.battle` | battle |
| `bgm.elite` | elite |
| `bgm.boss` | boss |
| `bgm.result` | RESULT |
| `bgm.shop` | SHOP |

キャラ固有の音（光の剣・雷・投石など）を足すときは、`vfx.json` の演出から効果音のキーを呼べます。

## 7. 敵・イベントなど（基本パックの仮の絵）（★）

今の敵・イベントは基本パックのもの（「灯火の回廊」）です。Fate の敵（化生・鬼など）に作り替えるなら、敵のデータと一緒に作るのが効率的です。そのまま使うなら、下の絵を差し替えます。

| 区分 | キー | 規格 |
| --- | --- | --- |
| 敵（15体） | `enemy.slime`（SPAM・高さ256）、`enemy.rat`（BITRAT・高さ256）、`enemy.mushroom`（WORM・高さ384）、`enemy.cultist`（DAEMON・高さ384）、`enemy.golem`（FIREWALL・高さ384）、`enemy.bandit`（PHISHER・高さ384）、`enemy.knight`（BLACK ICE・高さ448）、`enemy.witch`（HEXDUMP・高さ448）、`enemy.dragon`（INFERNO・高さ576）、`enemy.rust_golem`（LEGACY・高さ384）、`enemy.shade`（LEECH・高さ256）、`enemy.bone_archer`（TRACER・高さ384）、`enemy.mire_slug`（BLOATWARE・高さ448）、`enemy.lantern_wraith`（ZOMBIE・高さ448）、`enemy.abyss_warden`（ROOT・高さ576） | 透過、足元を下端中央、影なし |
| イベント（15） | `event.grave`（敗者の墓標）、`event.infirmary`（保健室）、`event.hacker`（霊子ハッカーの残留思念）、`event.glitch_npc`（バグったNPC）、`event.alert`（不正アクセス検知）、`event.library`（月の図書室）、`event.store`（購買部の特売）、`event.rift`（空間の裂け目）、`event.lost_ai`（消去寸前のAI）、`event.rooftop`（屋上の偽りの星空）、`event.broker`（闇の礼装ブローカー）、`event.infected`（感染した礼装）、`event.ghost_servant`（彷徨うサーヴァントの残骸）、`event.moon_terminal`（ムーンセルの観測端末）、`event.cache`（誰かの隠しキャッシュ） | 780×440 不透明、下20%は文章側へ溶ける |
| 場面 | `scene.campfire`（焚き火）、`scene.merchant`（店主） | 400×400 透過 |
| マップのノード | `node.battle` `node.elite` `node.rest` `node.treasure` `node.shop` `node.event` `node.boss` | 128×128 透過 |
| 敵の行動予告 | `intent.attack` `intent.defend` `intent.buff` `intent.debuff` `intent.unknown` | 128×128 透過 |
| コードキャスト（22） | `potion.fire` `potion.explosive` `potion.block` `potion.dexterity` `potion.weak` `potion.fear` `potion.energy` `potion.swift` `potion.strength` `potion.poison` `potion.heal` `potion.fruit` `potion.heal16` `potion.gain_mgi` `potion.view_status` `potion.cure` `potion.gain_luk` `potion.hack` `potion.boost_mp` `potion.repair` `potion.shock64` `potion.heal64` | 128×128 透過（26px で見分けられる瓶の形と色） |

### 第四層（今は仮の絵）

| キー | 名前 | 今の仮の絵 | 描くもの |
| --- | --- | --- | --- |
| `enemy.x4_flamegate` | FLAMEGATE（エリート） | 完成（`enemy/x4_flamegate.webp`） | 炎の壁でできた門番。高さ448 |
| `enemy.x4_icebreaker` | ICEBREAKER（エリート） | 完成（`enemy/x4_icebreaker.webp`） | 槍のような侵入プログラム。高さ448 |
| `enemy.x4_sovereign` | SOVEREIGN（最後のボス） | 完成（`enemy/x4_sovereign.webp`） | 誰も座ったことのない玉座そのもの。高さ576 |
| `event.regalia_gate` | 玉座の門（第四層の始まり） | `event/rift.webp` | 三つのレガリアが共鳴して開く門。780×440 |

### 第一層のボス フレデグンド（絵あり）

kagemiya@ふたばのフリー素材。出典: kagemiya@ふたば「フレデグンド」の記事。

| キー | 名前 | ファイル | 中身 |
| --- | --- | --- | --- |
| `enemy.fredegund` | フレデグンド（ボス） | `enemy/fredegund.webp` | 金髪碧眼のフレンチメイド。高さ576 |
| `enemy.fd_shadow` | 毒刃の影（フレデグンドの使い魔） | `enemy/fd_shadow.webp` | 紫の炎のような影の暗殺者。高さ384 |

### 第二層のボス メムノーン（絵あり）

| キー | 名前 | ファイル | 中身 |
| --- | --- | --- | --- |
| `enemy.memnon` | メムノーン（ボス） | `enemy/memnon.webp` | 褐色の肌に白い髪、青銅の鎧と赤いマント、槍。高さ576 |

## 作ったあと

1. `public/packs/fate/assets/<分類>/` に置き、`public/packs/fate/assets/manifest.json` に論理キー → ファイルを書く（基本パックの絵も、同じキーを書けば fate パック側で上書きできる）
2. カードの絵は `cards.json` の `art` を `card.<カードID>` に変える
3. `npm run check` で「画像がありません」「規格と違うサイズ」が出ないことを確かめる
