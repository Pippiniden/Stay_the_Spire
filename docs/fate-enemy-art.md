# 敵の絵の指示（新しい敵・色違いの差し替え）

ひと目で「何をしてくる敵か」が分かる形にするための、短い指示です。上から順に作ると効果が大きいです。

## 共通の決まり

- 背景は透過。足元を画像の下端中央に置く。影は描かない。
- 高さ: 小 256 / 中 384 / 大 448 / ボス 576（px）。横幅は高さの1.25倍まで。大きめに作って渡してもよい。
- 1体につき光の色は1色。形（シルエット）だけで見分けられるようにする。
- 保存先は `public/packs/fate/assets/enemy/`、形式は webp（png で渡してもよい）。

共通で付ける英文:

> single full-body game enemy, dark purple-black metal body with thin glowing neon lines, sharp cel-shaded anime game art, clean silhouette, front three-quarter view, transparent background, no text, no shadow

## 1. 新しい敵（最優先）

**6体とも完成し、ゲームに入れました（2026-12-24）。**

| 敵 | ファイル名 | 大きさ | 特徴 | 足す英文 | 光の色 |
| --- | --- | --- | --- | --- | --- |
| PROXY（味方をかばう） | `proxy.webp` | 小 | 両腕を広げた、横に広い門番。胴体が大きな門扉で、後ろに誰かを隠せる形 | wide gatekeeper robot, torso is a huge closed gate, arms spread to protect allies behind | 水色 |
| CRON（味方を強化する） | `cron.webp` | 小 | 宙に浮く小さな鐘つき時計。細い腕で鐘を鳴らす。弱そうに見せる | small floating clockwork bell, exposed gears, thin arms ringing the bell, fragile | 金 |
| LOADER（砲台に弾をこめる） | `loader.webp` | 小 | 自分より大きな砲弾を背負って運ぶ、カニのような運搬機 | small crab-like carrier robot hauling an oversized glowing shell on its back | 橙 |
| MORTAR（装填されると大砲を撃つ） | `mortar.webp` | 中 | 脚で地面に固定された、上を向いた太い大砲。砲口が大きく目立つ | heavy stationary mortar cannon anchored by legs, huge open muzzle, no head | 赤橙 |
| BACKUP（倒れた味方を呼び戻す） | `backup.webp` | 中 | 立った棺。半開きのふたの中に、人の形の光が保存されている | upright coffin-shaped data vault, half-open lid, glowing humanoid silhouette stored inside | 緑 |
| MIRROR（2体で痛みを分け合う） | `mirror.webp` | 大 | 割れた鏡の体を持つ細身の剣士。胸から光の糸が横へ伸びる。1枚だけでよい（2体目は同じ絵） | slender swordsman made of cracked mirrors, glowing thread extending sideways from the chest | 白銀 |

## 2. ほかの敵とまったく同じ絵の敵

**6体とも完成し、ゲームに入れました（2026-12-24）。**

| 敵 | ファイル名 | 大きさ | 特徴 | 足す英文 | 光の色 |
| --- | --- | --- | --- | --- | --- |
| SOVEREIGN（最後のボス） | `x4_sovereign.webp` | ボス | 浮かぶ玉座と一体になった王。顔は空洞で、背後に6枚の光の翼 | faceless hollow king fused with a floating throne, six blade-like wings of light | 白金 |
| FLAMEGATE（第四層エリート） | `x4_flamegate.webp` | 大 | 燃える鳥居のような門。中央の炎に目がひとつ | burning gate-shaped monster, single eye inside the flames in the center | 赤 |
| ICEBREAKER（ブロックを砕く） | `x4_icebreaker.webp` | 大 | 巨大な杭打ち機を右腕に持つ、前のめりの巨人 | hunched giant with an enormous pile-driver right arm, frost cracks | 氷の青 |
| OVERLORD（第三層ボス） | `x3_overlord.webp` | ボス | 無数の監視の目が並ぶ、多腕の司令官 | many-armed commander covered with surveillance eyes, long cape of cables | 紫 |
| RANSOM LORD（第三層ボス） | `x3_ransom_lord.webp` | ボス | 錠前と鎖で飾った太った強欲な王。手に大きな鍵 | obese greedy king decorated with padlocks and chains, holding a giant key | 赤紫 |
| ZOMBIE KING（第二層ボス） | `wraith_king.webp` | ボス | 小さな骸が集まってできた巨体。頭に壊れた冠 | towering body formed from many small corpses, broken crown | 暗い赤 |

## 3. 色だけ違うボスとエリート

**エリート5体は完成し、ゲームに入れました（2026-12-24）。残りはボス4体（HEXA CORE・BASTION・VOID KERNEL・ADMIN）です。**

| 敵 | ファイル名 | 大きさ | 特徴 | 足す英文 | 光の色 |
| --- | --- | --- | --- | --- | --- |
| HEXA CORE（第一層ボス） | `hexa_core.webp` | ボス | 六角形の核を、6つの炎の玉が囲んで回る。人型にしない | giant floating hexagonal core orbited by six fire orbs, not humanoid | 緑 |
| BASTION（第二層ボス） | `bastion.webp` | ボス | 丸まって防御できる、重い球体装甲の機械 | massive armored machine that can curl into a sphere, layered round plates | 赤橙 |
| VOID KERNEL（第三層ボス） | `x3_kernel.webp` | ボス | 黒い球の穴。まわりの空間が割れて吸い込まれている | black hole sphere entity, shattered space fragments being pulled in | 赤紫 |
| ADMIN（第三層ボス） | `admin.webp` | ボス | 大剣を持つ傲慢な剣闘士。片側だけのマント | arrogant gladiator with an oversized greatsword, one-sided cape | 黄 |
| CRACKER（力を溜めて大技） | `x3_cracker.webp` | 大 | 背中に大きな蓄電池を背負い、拳を引いて溜めている | brawler charging a fist, large glowing battery on the back | 赤紫 |
| PHANTOM（霊体化する） | `phantom.webp` | 大 | 下半身が消えかけた、大鎌の死神 | half-transparent reaper with a huge scythe, lower body fading away | 薄紫 |
| POLYMORPH（形を変える） | `x3_polymorph.webp` | 大 | 左半身は硬い甲羅、右半身は獣の爪 | asymmetrical creature, left half hard shell, right half clawed beast | 紫 |
| DORMANT（眠っている） | `dormant.webp` | 中 | 膝を抱えて座り込んで眠る巨人。体に苔のような基板 | giant sleeping robot sitting and hugging its knees, circuit moss growing on it | 白 |
| SENTRY（3体並ぶ砲台） | `sentry.webp` | 小 | 三角の台座から光線を出す監視塔 | small triangular watchtower turret with a single beam lens | 黄 |

## 4. 色だけ違う雑魚

**12体とも完成し、ゲームに入れました（2026-12-24）。**

| 敵 | ファイル名 | 大きさ | 特徴 | 足す英文 | 光の色 |
| --- | --- | --- | --- | --- | --- |
| TROJAN（中からBOTNETを出す） | `x3_trojan.webp` | 中 | 腹に扉のある機械の木馬 | mechanical trojan horse with an open hatch in its belly | 赤紫 |
| BOTNET（群れる） | `x3_botnet.webp` | 小 | ケーブルでつながった小さな蜘蛛 | small spider robot trailing network cables | 紫 |
| LOGIC BOMB（爆発する） | `logic_bomb.webp` | 小 | 数字のない目盛りが光る丸い爆弾。短い足つき | round walking bomb with short legs and glowing countdown marks, no numbers | 赤 |
| SENTINEL（かばう・一気に削れない） | `x3_sentinel.webp` | 大 | 何枚もの盾が重なった、塔のような番人 | tower-like guardian made of many overlapping shields | 紫 |
| RANSOMWARE（身代金を要求） | `x3_ransom.webp` | 中 | 錠前の頭を持つ細身の取り立て屋。手に請求書 | thin debt collector with a padlock head, holding a glowing contract | 赤紫 |
| GLITCH（動きが乱れる） | `x3_glitch.webp` | 中 | 体が横にずれて何重にも見える人影 | humanoid figure split into horizontally shifted glitch slices | 紫 |
| SPIKEWALL（棘を撃つ） | `spikewall.webp` | 中 | 棘だらけの丸い壁。ハリネズミのような形 | hedgehog-like wall bristling with long metal spikes | 黄緑 |
| DRONE（印を付ける） | `drone.webp` | 小 | 4つの回転翼と、照準の光を出す目 | quadcopter drone projecting a targeting laser from its eye | 黄 |
| PARASITE（吸血する） | `parasite.webp` | 中 | 大きな口と吸盤を持つ、殻つきの寄生虫 | shelled parasite with a large sucker mouth and hooked tentacles | 青緑 |
| HIJACKER（操って弱らせる） | `hijacker.webp` | 中 | 指先から糸を垂らす操り人形師 | puppeteer figure with glowing strings hanging from long fingers | 緑 |
| FLASH PROCESS（数ターンで消える） | `flash_process.webp` | 中 | 稲妻でできた走る人影。輪郭が崩れている | running humanoid made of lightning, outline dissolving | 青白 |
| HANDSHAKE（攻守を混ぜる） | `handshake.webp` | 中 | 大きな手そのものの敵。5本の指で立つ | monster shaped like a giant mechanical hand standing on its fingers | 緑 |

## そのまま使う敵

FIREWALL、BLACK ICE、ROOT、DAEMON、BITRAT、PHISHER、LEECH、BLOATWARE、ZOMBIE、HEXDUMP、INFERNO、WORM、SPAM は元の絵の持ち主なので、替えなくて大丈夫です。
