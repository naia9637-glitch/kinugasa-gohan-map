# 衣笠ごはんマップ

**衣笠で見つける、私らしい「おいしい」**

Webデザイン基礎(A) 12班の制作物です。立命館大学 衣笠キャンパスに来たばかりの新入生に向けて、上回生がすすめる衣笠周辺のお店を「毎日開くアプリ」の形で見られるサイトです。

- はじめの5問で「わたしのタイプ」（16タイプ）が決まり、毎日「今日のおすすめ」が出ます。
- マップ、しぼりこみ、お店の詳細、「行った」の記録、保存とリスト、「どっち派？」（好みを育てる）、月まとめの画像、先輩向けの「お店とご飯の投稿」があります。
- 記録はすべて**その端末の中（localStorage）**にだけ置きます。アカウント、サーバー、外部への送信はありません。
- フレームワークなしの静的サイト（HTML／CSS／素の JavaScript）。ビルドはいりません。GitHub Pages にそのまま置けば動きます。
- 絵（料理の写真やイラスト）が1枚も無くても、全画面が動きます。絵はあとから足せます（「絵を足す」）。

---

## 1. 使い方

### 手元で開く

`index.html` をダブルクリックで開くと、データの読み込みとアイコンが動きません。かんたんなサーバーを立てて開いてください。

```
npx serve .
```

または

```
python -m http.server 8000
```

開いたあと、`http://localhost:8000/` のように開きます。

- 手元では `config.json` がないので、地図の代わりに「地図を表示できません」の表示と「Googleマップで開く」リンクが出ます。お店はリストから探せます。地図まで確かめたいときは、下の「手元で地図を確かめる」を見てください。
- **`?sample=1`** を付けると、テスト用の架空の店（`test/shops.sample.json`、12店）を読み込みます。
  例：`http://localhost:8000/?sample=1#today`
  付けないときは、本番の `shops.json` だけを読み込みます。`shops.json` が空（`[]`）のときは、各画面に「まだお店が登録されていません」と出ます。
- 画面の切り替えは URL の `#` で行います。ブラウザの「戻る」で前の画面に戻れます。

| URL | 画面 |
|---|---|
| `#welcome` | はじめの5問（初めて開いた人だけ。2回目からは `#today`） |
| `#type` | わたしのタイプ（結果をもう一度見る） |
| `#today` | 今日（ホーム） |
| `#map` | マップ（シート「少し」） |
| `#list` | マップのシートを半分まで開いた状態（PC では左の一覧） |
| `#filter` | しぼりこみ |
| `#shop=店のid` | お店の詳細 |
| `#visit=店のid` | 行った記録 |
| `#saved` | 保存（行きたい／行った） |
| `#compare` | どっち派？（好みを育てる） |
| `#me` | わたし |
| `#month` | 月まとめカード |
| `#post` | お店とご飯を投稿する（先輩向け） |

### 手元で地図を確かめる（一時的に localhost を許可する）

公開用のキーは、公開サイト（`https://naia9637-glitch.github.io/kinugasa-gohan-map/*`）でしか使えないように制限してあります。手元で地図を出したいときだけ、次のようにします。

1. Google Cloud コンソール →「Google Maps Platform」→「鍵と認証情報」→ 公開用のキーを開く。
2. 「ウェブサイトの制限」に `http://localhost:8000/*` を **一時的に** 追加して保存する（反映まで数分かかることがある）。
3. `config.example.json` をコピーして `config.json` を作り、キーと Map ID を入れる。
   `config.json` は `.gitignore` に入っているので、コミットされません。**絶対に `git add -f` しないでください。**
4. `python -m http.server 8000` で開き、`http://localhost:8000/?sample=1#map` で確かめる。
5. 確かめ終わったら、手順2で足した `http://localhost:8000/*` を **消して保存** する。手元の `config.json` も消しておく。

### `shops.json` の書き方

1店を1つの `{ }` にして、`[ ]` の中にカンマでつなげて並べます。**架空の店は入れないでください。**（動作確認は `test/shops.sample.json` と `?sample=1` で行います）

```json
[
  {
    "id": "kinugasa-shokudo",
    "name": "店名",
    "genre": "定食",
    "group": "gt",
    "appetite": "がっつり",
    "staple": "ご飯",
    "style": "定食",
    "cafe": false,
    "picks": [
      { "item": "品名", "price": 800, "note": "先輩のひと言", "image": "" },
      { "item": "2品目（なくてもよい）", "price": 900, "note": "", "image": "" }
    ],
    "specialty": "名物",
    "budget": 900,
    "hours": "11:00〜15:00 / 17:00〜21:00",
    "openHours": {
      "mon": [["11:00", "15:00"], ["17:00", "21:00"]],
      "tue": [],
      "wed": [["11:00", "15:00"]]
    },
    "closed": "火曜",
    "solo": true,
    "party": true,
    "payment": "現金のみ",
    "studentDiscount": "",
    "lat": 35.03, "lng": 135.72,
    "address": "",
    "comment": "先輩のコメント",
    "by": "K.T.（3回生）",
    "checkedAt": "2026-12",
    "types": []
  }
]
```

| 項目 | 書き方 |
|---|---|
| `id` | 店ごとにちがう英数字。URL に使われる（`#shop=kinugasa-shokudo`）。あとから変えると、保存や記録とずれるので、決めたら変えない |
| `name` | 店名 |
| `genre` | ジャンル（詳細のチップに出る。自由に書いてよい） |
| `group` | **店の味のグループ**。`gb` `gt` `ab` `at` のどれか（下の表）。ピンの色と、今日のおすすめに使う。分からなければ書かない（ピンは生成りのグレー） |
| `appetite` | 量。`がっつり`／`ふつう`／`かるめ` |
| `staple` | 主食。`ご飯`／`麺`／`パン`／`その他` |
| `style` | 種類。`定食`／`丼`／`麺`／`カフェ`／`その他`。しぼりこみの「今の気分」と、今日の気分のチップに使う。書かないときは `genre` からおおまかに決める |
| `cafe` | カフェとして使えるなら `true`（`style` が `カフェ` なら書かなくてよい） |
| `picks` | 先輩の推し。1〜2品（3品目以降は出ない）。`price` は数字（円）だけ。`image` は絵のパス（「絵を足す」）。空なら絵の代わりの面 |
| `specialty` | 名物 |
| `budget` | 1人あたりの目安の金額。**数字だけ**（`"900円"` ではなく `900`）。しぼりこみの「予算」はこの数字で判断する（書いていない店は、金額を選ぶと出ない） |
| `hours` | 画面に出す営業時間の文 |
| `openHours` | 「営業中」の判断に使う（下の説明） |
| `closed` | 定休日の文 |
| `solo` | ひとりで入りやすいか。`true` か `false`。分からなければ書かない |
| `party` | 4人以上でも入れるか（大人数OK）。`true` か `false`。分からなければ書かない。前の版の `group: true/false` も、そのまま `party` として読む |
| `payment` / `studentDiscount` | 支払い方法／学割（学割があれば、その内容を書く） |
| `lat` / `lng` | 緯度・経度。Googleマップで店を右クリックすると出る数字 |
| `comment` / `by` | 先輩のコメントと、イニシャル＋学年 |
| `checkedAt` | 調べた年月（`2026-12` または `2026-12-15`）。詳細の下に「情報は2026年12月時点」と出る |
| `types` | 今は空 `[]` のまま。画面には出ない |

**味のグループ（`group`）**

| 値 | 意味 | 色（`tokens.css`） |
|---|---|---|
| `gb` | 肉（ガッツリ）× 関西・京都で出会う味（冒険） | トマト `--c-tomato` |
| `gt` | 肉（ガッツリ）× 地元でも食べてきた味（定番） | サン `--c-sun` |
| `ab` | 魚・野菜（あっさり）× 関西・京都で出会う味（冒険） | ミント `--c-mint` |
| `at` | 魚・野菜（あっさり）× 地元でも食べてきた味（定番） | ピンク `--c-pink` |

- 1文字目は主役の素材（`g`＝肉、`a`＝魚・野菜）、2文字目は味の出どころ（`b`＝関西・京都に来て出会う味、`t`＝地元でも食べてきた味）。
- **空の項目（`""`・書かない）は、詳細ページで行ごと出ません。** どの項目も無くても動きます。
- 徒歩何分は、キャンパスからの直線距離 × 1.3 ÷ 分速80m で自動計算します。
- キャンパスの位置は `js/campus.js` の `CAMPUS`（北緯35度02分02.9秒・東経135度43分28.7秒）です。

### `openHours` の書き方

- 曜日は `mon` `tue` `wed` `thu` `fri` `sat` `sun`。
- 1つの曜日に、`["開く時刻", "閉まる時刻"]` を並べます。昼と夜で分かれているときは2つ書きます。
- **休みの曜日は `[]`**（空の配列）。
- **書かなかった曜日は「不明」** として扱います（「いま営業中だけ」で絞り込んでも消えません）。
- 日付をまたぐときは `["18:00", "02:00"]` のように書けば、翌日の 2:00 まで営業中になります。
- `openHours` 自体が無い店は「営業時間は詳細へ」と出て、「いま営業中だけ」で絞り込んでも消えません。
- 閉まっている店は、一覧で薄くなり、下に回ります。地図のピンは灰色で「準備中」と出ます。
- 時刻は日本時間で判断します。祝日は考えていません。

### 絵を足す

絵が入る場所（料理の面）は、すべて1つの部品 `dish`（`js/ui/dish.js` と `css/components/dish.css`）で描いています。

1. 画像を `assets/dishes/` に置く。**推奨：透過の WebP、正方形、800px。** 例：`assets/dishes/kinugasa-don.webp`
2. `shops.json` のその品の `picks[].image` にパスを書く。
   ```json
   { "item": "衣笠丼", "price": 800, "note": "…", "image": "assets/dishes/kinugasa-don.webp" }
   ```
3. それだけで、今日のカード・一覧・詳細・保存・地図の選んだピン・月まとめの、その品の面が絵に変わります（`alt` は品名）。

- 絵が無いときの面は、色の無い生成りのグレー（`--c-surface-2`）の角丸です。中に文字は入れません。飾りなので読み上げには出しません。
- 店名や写真（料理の面）の所には、グループの色を付けていません。グループは店名の近くの小さな色の点で表しています。

### おすすめの点数の重みを変える

「今日のおすすめ」の順番は `js/recommend.js` の先頭の `WEIGHTS` の1か所だけで決まります。

| 重み | 意味 |
|---|---|
| `moodAppetite` / `moodStyle` | 気分のチップに合う（大きく加点） |
| `typeMain` / `typeOrigin` | わたしのタイプの1・2文字目と店のグループが同じ |
| `overBudget` | 予算の上限を超える（減点） |
| `open` | 営業中（閉まっている店は、点数に関係なく下に回す） |
| `nearMax` / `nearRangeMin` / `far` | 近いほど少し加点。徒歩15分を超えたら減点 |
| `again` / `notForMe` | 行った記録が「また行く」（加点）／「合わなかった」（大きく減点） |
| `prefPerPoint` | 「どっち派？」で育った好み1点あたり |
| `yesterday` | 前の日の「今日のいちばん」と同じ店（少し減点） |

### 端末に保存しているもの（localStorage）

記録はその端末のブラウザの中だけに保存しています。サーバーには送りません。

| キー | 中身 |
|---|---|
| `kinugasa-gohan:saved` | 保存した店の id |
| `kinugasa-gohan:lists` | 自分のリスト（名前・色・店の id） |
| `kinugasa-gohan:visits` | 行った記録（店・日時・評価・食べたもの・ひとこと） |
| `kinugasa-gohan:profile` | はじめの5問の結果（タイプ・予算の上限） |
| `kinugasa-gohan:prefs` | 「どっち派？」で育った好みの点（GA／BT／SW／CR、それぞれ ±10 まで） |
| `kinugasa-gohan:meta` | 帯を出したか、前の日のおすすめ など |
| `kinugasa-gohan:post-draft` | 投稿の書きかけ |

**消し方**

- アプリの中で：「わたし」→「記録をすべて消す」。上の全部が消え、はじめの5問に戻ります（元に戻せません）。
- ブラウザで：開発者ツール →「Application」（アプリケーション）→「Local Storage」→ サイトのアドレス → `kinugasa-gohan:` で始まるキーを消す。
- プライベートモードなどで保存できない端末でも、画面は動きます（その場合は「記録を残せませんでした」と出ます）。

### お店とご飯を投稿する（先輩向け）

「わたし」→「お店とご飯を投稿する」、または「今日」の一番下のリンクから開きます（`#post`）。

- 店名、推しのご飯と値段、ひとこと、種類、味のグループ、Googleマップのリンク、営業時間などを入れると、その場で `shops.json` の1件分（JSON）ができます。Googleマップのリンクに `@35.03,135.72` のような緯度・経度があれば、自動で読み取ります。
- **店名を入れると、Googleマップのリンクが自動で入ります。**
  - いつでも：店名＋「京都市北区 衣笠」の Googleマップ検索のリンクを作ります（API は使わないので、お金はかかりません）。
  - Places API（New）が使えるとき（公開サイトで、キーに Places API が許可されているとき）：2文字目から、**衣笠キャンパスのまわり（南北・東西それぞれ約4km）だけ**の候補を最大5件出します。選ぶと、その店のリンク・緯度・経度・住所が入ります。打ち終わってから0.4秒待って探すので、1文字ごとには呼びません。候補を選んだときだけ、緯度・経度と住所を1回取ります（いちばん安い Essentials の項目だけ）。
  - 間違っていることもあるので、「Googleマップで確かめる」で開いて確かめてください。違うときは、リンク欄を正しい共有リンクに貼り替えれば、そちらが使われます（自分で貼ったリンクは、店名を変えても上書きしません）。「選び直す」で候補からやり直せます。
  - 範囲や待ち時間は `js/places.js` の `SEARCH_AREA`・`SEARCH_DELAY_MS` で変えられます。Places API が使えないとき（手元・API が無効など）は、自動で検索リンクだけになり、地図などには影響しません。
- **サーバーは使いません。アプリが勝手に送ることもありません。** 班に届ける方法は、押した人が次の3つから選びます。
  1. **コピー**：JSON をコピーして、班の LINE などに貼る。
  2. **ファイルで保存**：`post-日付-xxxxx.json` を保存して、班に渡す。
  3. **GitHub の Issue で送る**：このリポジトリの「New issue」の画面が、題名と本文が入った状態で開く。送るのは GitHub の画面で本人が押したとき（GitHub のアカウントが必要）。
- 届いたら、班で内容を確かめ、`shops.json` に貼って `id` を整えてから push してください。写真は投稿できないので、写真があるときは直接受け取り、「絵を足す」の手順で入れてください。
- 書きかけは端末に残ります（`kinugasa-gohan:post-draft`）。「入力を消す」で消せます。

### 衣笠キャンパスのピンの位置を合わせる

キャンパスのピン（墨色の札「衣笠キャンパス」）は、地図にもとからある「立命館大学」の文字に**少しだけ重なる**ように置きます。地図の文字を消さないように、ピンの `collisionBehavior` は `REQUIRED`（何も指定しないときと同じ）にしています。

位置は `js/campus.js` の定数で決まります。

| 定数 | 意味 |
|---|---|
| `CAMPUS` | 徒歩の計算の起点。変えない |
| `CAMPUS_PIN` | ピンを置く緯度・経度（最初は `CAMPUS` と同じ） |
| `CAMPUS_PIN_OFFSET` | 札をずらす量（px）。札の右下の角が、地点から右へ `x`、下へ `y` の位置に来る（最初は `{ x: 20, y: 6 }`） |
| `CAMPUS_LABEL_MIN_ZOOM` | この拡大率（15）より引いたら、札をやめて小さな丸にする |

**合わせ方**（手元ではキーが使えないので、公開サイトで行います）

1. 公開サイトに `?pinedit=1` を付けて開く：`https://naia9637-glitch.github.io/kinugasa-gohan-map/?pinedit=1#map`
2. 地図を拡大して、キャンパスのピンを指（マウス）で動かす。札は、画面の下の箱の矢印で 2px ずつずらせる。
   目安：札を「立命館大学」の文字の少し左上に置き、札の右下の角が学校の印と「立」の字に軽くかかるようにする。「立命館大学」の文字は読める程度に残す。
3. 「コピー」を押すと、次のような2行がコピーされる。
   ```js
   export const CAMPUS_PIN = { lat: 35.034139, lng: 135.724639 };
   export const CAMPUS_PIN_OFFSET = { x: 20, y: 6 };
   ```
4. `js/campus.js` の同じ2行と入れ替えて、commit・push する。

**学校の名前の文字が地図に出ているか確かめる（Map ID のスタイル）**

1. Google Cloud コンソール →「Google Maps Platform」→「マップのスタイル」→ `kinugasa-gohan-quiet` を開く。
2. 左の一覧（対象物）で「スポット」（Points of interest）の中の学校・教育（School／Education）の項目を選ぶ。
3. 「ラベル」の表示が「オフ（非表示）」になっていないかを見る。下の「3.」の JSON は飲食・買い物・サービス・宿・娯楽だけを消していて、学校は消していません。
4. もし消えていたら、そのラベルを「オン（表示）」にして保存する。項目の名前は画面の表記に合わせてください。
5. 数分後、公開サイトで「立命館大学」の文字が出ていることを確かめてから、上の位置合わせをする。

---

## 2. Google Cloud で Maps JavaScript API のキーを作る

地図を出すには APIキーが必要です。キーが空のままでも、サイトはリストと「Googleマップで開く」リンクで動きます。

1. https://console.cloud.google.com/ を開き、大学か自分の Google アカウントでログインする。
2. 上の「プロジェクトを選択」→「新しいプロジェクト」。名前は `kinugasa-gohan-map` などにして作成する。
3. 左のメニュー「Google Maps Platform」を開く（はじめて使うときは、支払い方法の登録を求められる。**登録は班のメンバーが自分で行う**。下の「5」を参照）。
4. 「API とサービス」→「ライブラリ」で **Maps JavaScript API** を検索して「有効にする」。
5. 「Google Maps Platform」→「キーと認証情報」（または「API とサービス」→「認証情報」）→「認証情報を作成」→「API キー」。
6. できたキーの名前を押して、制限をかける：
   - **アプリケーションの制限**：「ウェブサイト」を選び、公開URLだけを追加する。
     - `https://<GitHubのユーザー名>.github.io/<リポジトリ名>/*`（公開URL）
     - 手元で確かめるときだけ、一時的に `http://localhost:8000/*` を足す（「1. 使い方」の「手元で地図を確かめる」）。ふだんは入れない。
   - **API の制限**：「キーを制限」を選び、**Maps JavaScript API だけ** にチェックを入れる。
   - 保存する（反映まで数分かかることがある）。
7. キーは **リポジトリに入れません**。GitHub の Secrets に登録します（「6. GitHub Pages で公開する」）。

公開のたびに GitHub Actions が Secrets から `config.json` を作って、公開サイトに載せます。地図のキーは、公開サイトを開いた人のブラウザからは見えます（地図のキーはそういうもの）。だからこそ、上の「ウェブサイトの制限」と「API の制限」を必ずかけてください。制限があれば、ほかのサイトでは使えません。

---

## 3. Map ID を作り、地図の色を落とす

ピン（`AdvancedMarkerElement`）を使うには Map ID が必要です。Map ID が空だと Google の見本の ID（`DEMO_MAP_ID`）で動きますが、色は落ちません。

1. 「Google Maps Platform」→「マップ管理」（Map management）→「マップ ID を作成」。
   - 名前：`kinugasa-gohan`
   - 地図の種類：**JavaScript**、**ベクター**
2. 「Google Maps Platform」→「マップのスタイル」（Map styles）→「スタイルを作成」。
3. 「JSON」タブを開き、下の JSON を貼って「カスタマイズ」→「保存」（名前：`kinugasa-gohan-quiet`）。
   地図の色を落として、このサイトの生成りの地とピンの色が目立つようにし、飲食店・お店・宿などの Google のアイコンを消して、このサイトのピンと混ざらないようにしています。

| 対象（id） | 色・設定 |
|---|---|
| 地図の地（backgroundColor / natural.land） | `#ECE9E3` |
| 市街地（infrastructure.urbanArea） | `#E7E3DC` |
| 建物（infrastructure.building） | `#E1DDD5`、縁 `#D6D1C8` |
| 公園（pointOfInterest.recreation.park） | `#DCDDD2` |
| 水（natural.water） | `#CED6D8` |
| 道路（infrastructure.roadNetwork.road） | `#FFFFFF`、縁 `#D9D4CC` |
| 大きな道路（road.arterial / road.highway） | `#F7F5F1`、縁 `#CFC9BF` |
| 線路（infrastructure.railwayTrack） | `#D2CDC4` |
| 文字 | `#66625B`、ふち `#F4F2EE` |
| 施設のアイコン（pointOfInterest） | 灰色 `#B9B4AB` |
| 飲食・買い物・サービス・宿・娯楽のアイコン | 非表示 |

```json
{
  "variant": "light",
  "backgroundColor": "#ECE9E3",
  "styles": [
    { "id": "natural.land", "geometry": { "fillColor": "#ECE9E3" } },
    { "id": "infrastructure.urbanArea", "geometry": { "fillColor": "#E7E3DC" } },
    { "id": "infrastructure.building", "geometry": { "fillColor": "#E1DDD5", "strokeColor": "#D6D1C8" } },
    { "id": "pointOfInterest.recreation.park", "geometry": { "fillColor": "#DCDDD2" } },
    { "id": "natural.water", "geometry": { "fillColor": "#CED6D8" }, "label": { "textFillColor": "#66625B", "textStrokeColor": "#F4F2EE" } },
    { "id": "infrastructure.roadNetwork.road", "geometry": { "fillColor": "#FFFFFF", "strokeColor": "#D9D4CC" }, "label": { "textFillColor": "#66625B", "textStrokeColor": "#F4F2EE" } },
    { "id": "infrastructure.roadNetwork.road.arterial", "geometry": { "fillColor": "#F7F5F1", "strokeColor": "#CFC9BF" } },
    { "id": "infrastructure.roadNetwork.road.highway", "geometry": { "fillColor": "#F7F5F1", "strokeColor": "#CFC9BF" } },
    { "id": "infrastructure.railwayTrack", "geometry": { "fillColor": "#D2CDC4" } },
    { "id": "pointOfInterest", "label": { "textFillColor": "#66625B", "textStrokeColor": "#F4F2EE", "pinFillColor": "#B9B4AB", "pinGlyphColor": "#FFFFFF", "pinOutlineColor": "#B9B4AB" } },
    { "id": "pointOfInterest.foodAndDrink", "label": { "visible": false } },
    { "id": "pointOfInterest.retail", "label": { "visible": false } },
    { "id": "pointOfInterest.service", "label": { "visible": false } },
    { "id": "pointOfInterest.lodging", "label": { "visible": false } },
    { "id": "pointOfInterest.entertainment", "label": { "visible": false } }
  ]
}
```

4. 手順1の Map ID を開き、「地図のスタイル」の「ライトモード」の鉛筆 → `kinugasa-gohan-quiet` を選んで「完了」→「保存」。
5. Map ID を GitHub の Secrets の `MAPS_MAP_ID` に登録する（「6. GitHub Pages で公開する」）。反映まで数分かかることがある。

---

## 4. お金がかからないようにする設定

Maps JavaScript API の地図の読み込み（Dynamic Maps）は、**月1万回まで無料** です。1日の上限を300回にしておけば、31日 × 300回 = 9,300回 で無料の範囲に収まります。

このサイトは地図を1つだけ作って使い回すので、**1回ページを開くと地図の読み込みは1回** です。地図はマップか詳細を開いたときだけ読み込みます（スマホで「今日」「保存」「わたし」だけを見ているときは読み込みません。PC では左に一覧・右に地図の画面で読み込みます）。

### 4-1. 1日の地図の読み込みを300回に下げる（割り当て／Quotas）

1. Google Cloud コンソールで「API とサービス」→「有効な API とサービス」→ **Maps JavaScript API** を開く。
2. 「割り当てとシステム上限」（Quotas & System Limits）タブを開く。
3. 「**Map loads per day**」（1日あたりの地図の読み込み）の行を選び、鉛筆のボタン（割り当てを編集）を押す。
4. 新しい値に **300** を入れて保存する。
5. 念のため、次の割り当ても下げておく（今の設定）。

| 割り当て | 値 | 理由 |
|---|---|---|
| Map loads per day | 300 | 1か月で無料の範囲（1万回）に収まる |
| Map loads per minute | 20 | 短い時間に何度も読み込まれても増えにくくする |
| Map loads per minute per user | 10 | 1人が何度も読み込んでも増えにくくする |
| 3D Map loads（per day / per minute / per minute per user） | 0 | このサイトは3D地図を使わない |
| Maps Grounding Widget（per day / per minute / per minute per user） | 0 | 使わない |

APIキーは **Maps JavaScript API だけ** に制限してあるので、ほかの有料API（場所の検索・経路など）はこのキーでは呼べません。

上限に達した日は、その日のうちは地図が出なくなります。このサイトは、そのときもエラー画面のままにせず、リストと「Googleマップで開く」リンクを出します。日本時間で夕方ごろ（太平洋時間の0時）に回数が戻ります。

### 4-2. 少額の予算アラートを作る

1. コンソールの「お支払い」（Billing）→「予算と上限」→「新規作成」。
2. 種類は「アラートのみ」。範囲は「すべてのプロジェクト・すべてのサービス」。「コスト削減」のチェックは外す（割引前の金額で知らせるため）。
3. 金額は **月100円**。
4. しきい値は **1%（1円）・90%・100%（実値）と 100%（予測）**。1円でもかかった時点でメールが届く。
5. 「メール通知アラートを課金管理者とユーザーに送信する」にチェックを入れたまま保存する。

（今の設定：予算名 `kinugasa-gohan-map 予算アラート`。「利用額上限の適用」は対象サービスに Maps Platform が含まれず使えなかったので、使っていません。）

> **大事：予算アラートは「メールで知らせる」だけで、使用を止めてはくれません。**
> 使いすぎを実際に止める役は、4-1 の **割り当て（1日300回）の上限** です。必ず両方設定してください。

---

## 5. 支払い方法（カード）の登録

Google Maps Platform を使うには、無料の範囲で使う場合でも、請求先アカウントに支払い方法の登録が必要です。

- **カードの登録は、班のメンバーが自分で行ってください。**
- このサイトを作った Claude Code は、カード情報、パスワード、確認コードを入力しません。

---

## 6. GitHub Pages で公開する

公開は GitHub Actions（`.github/workflows/deploy.yml`）が行います。`main` に push すると、次の順に動きます。

1. Secrets の `MAPS_API_KEY` と `MAPS_MAP_ID` から `config.json` を作る（値はログに出しません）。
2. `actions/upload-pages-artifact` でサイトをまとめ、`actions/deploy-pages` で公開する。

はじめて設定するときの手順：

1. リポジトリの「Settings」→「Secrets and variables」→「Actions」→「New repository secret」で、次の2つを登録する。
   - `MAPS_API_KEY`：APIキー（手順2）
   - `MAPS_MAP_ID`：Map ID（手順3）
2. 「Settings」→「Pages」→「Build and deployment」の Source を **「GitHub Actions」** にする。
   コマンドでするときは `gh api -X PUT repos/<ユーザー名>/<リポジトリ名>/pages -f build_type=workflow`。
3. `main` に push する（または「Actions」タブ →「Deploy to GitHub Pages」→「Run workflow」）。
4. 「Actions」タブで緑のチェックになれば、1〜2分で `https://<ユーザー名>.github.io/<リポジトリ名>/` に出る。
5. この公開URLを、APIキーの「ウェブサイトの制限」に入れておく（手順2の6）。

キーを替えたときは、Secrets の `MAPS_API_KEY` を更新して、もう一度公開（Run workflow）してください。

- `config.json` は `.gitignore` に入っています。リポジトリには、値が空の `config.example.json` だけを置いています。
- Secrets が空のときは、Actions が止まって公開しません（キーなしのサイトが出てしまうのを防ぐため）。

`.nojekyll` は、GitHub Pages にファイルをそのまま出してもらうための空のファイルです。消さないでください。

---

## UIの変え方

見た目を変えるときに、計算やデータの処理（`js/data.js`・`js/state.js`・`js/recommend.js` など）を触らずに済むように分けてあります。

### 色を変える（tokens.css）と、決まり

色・文字の大きさ・余白・角丸・動きの速さは、すべて `css/tokens.css` にあります。ここの色を1つ変えると、画面全体と地図のピンに反映されます（ピンの色は `map.js` が `tokens.css` の値を読んで使います）。

- 4つの色（`--c-tomato` `--c-sun` `--c-mint` `--c-pink`）は「店の味のグループ」と「わたしのタイプ」の意味でだけ使います。飾りには使いません。
- **白い文字は、コバルト（`--c-cobalt`）の上だけ。** ほかの色の上の文字は、いつも墨色（`--c-ink`）にします。トマト色の上の白い文字はコントラストが足りないためです。
- 選んだ状態は、黒い地＋チェックのアイコンで表します。色だけで区別しません。
- 枠線と影は使いません（例外：一覧の区切り線、地図のピンの白い縁、地図の上に浮かぶシートのごく弱い影）。
- 押せる所は44px以上。12pxより小さい字は使いません。
- `prefers-reduced-motion`（動きを減らす設定）のときは、すべての動きを止めます。

### どのファイルを触ればどこが変わるか

| 変えたいもの | 触るファイル |
|---|---|
| 色・文字の大きさ・余白・角丸・動きの速さ | `css/tokens.css` だけ |
| 1つの部品の見た目（ボタン、チップ、料理の面、シート、ピン…） | `css/components/部品名.css` |
| 1つの部品・画面の HTML | `js/ui/部品名.js` のテンプレート関数 |
| 画面の並べ方（スマホ） | `css/layouts/画面名.css` |
| PC の並べ方（X や Instagram の PC 版のように、左にメニュー・真ん中にスマホと同じ画面・右に地図かおすすめのカード） | `css/layouts/wide.css`（列の幅は先頭の `--nav-w`・`--feed-w`）、右のカードは `js/ui/aside.js` |
| スマホ／PC の切り替え幅（900px） | `index.html` の `<link id="bp-wide" media="(min-width: 900px)">` の1か所だけ |
| ボタン名・見出し・空のときの文・エラー文 | `js/strings.js` |
| しぼりこみの条件・マップの上のチップ | `js/filters.js` の `FILTER_SECTIONS` と `QUICK_CHIPS` |
| おすすめの点数の重み | `js/recommend.js` の `WEIGHTS` |
| はじめの5問 | `js/quiz.js`（問いと選択肢の文は `strings.js`） |
| 味のグループと色の対応 | `js/groups.js`（色そのものは `tokens.css`） |
| メニューバーのタブ | `js/tabs.js` の `TABS` |
| アイコン | `assets/icons.svg`（同じ id のまま描き直せば全部変わる。起動時に読み込んでページの中に入れて使う） |
| キャンパスのピンの位置 | `js/campus.js` |
| 地図まわり | `js/map.js`、ピンの HTML は `js/ui/pin.js`、見た目は `css/components/pin.css` |
| 投稿の送り先（GitHub の Issue） | `js/post.js` の `POST_ISSUE_URL` |

決まり：

- 部品の CSS や JS に、色や数値を直接書かない。`tokens.css` の変数を使う。
- クラス名は部品ごとに接頭辞をつける（`.row`、`.row__name`、`.row--closed`）。
- インラインの `style` は使わない（例外：シートを指で引っぱっている間の位置、ピンの色＝`tokens.css` から読んだ値、キャンパスの札をずらす量、好みのバランスの位置、紙ふぶきの飛ぶ方向）。
- `js/data.js`・`js/state.js`・`js/recommend.js`・`js/quiz.js`・`js/compare.js`・`js/stats.js`・`js/post.js` は DOM を触らない。`js/ui/*.js` は受け取ったデータを描画するだけ。
- localStorage の読み書きは `js/state.js` だけで、すべて try/catch で囲む。

### 部品を1つ足す手順

例：「お知らせ」の帯 `notice` を足す。

1. `css/components/notice.css` を作り、`.notice`、`.notice__text` のように接頭辞つきで書く（値は `tokens.css` の変数）。
2. `index.html` の部品の `<link>` の並びに `<link rel="stylesheet" href="css/components/notice.css">` を足す。
3. `js/ui/notice.js` を作り、HTML を返すテンプレート関数を書く（文字は `esc()` を通す）。
4. 文言は `js/strings.js` に足す。
5. 出したい画面のテンプレートか、`js/app.js` の画面の関数で呼ぶ。
6. 押せる部品なら、HTML に `data-action="名前"` を書き、`js/app.js` の `handlers` に同じ名前の関数を足す。

### 画面（タブ）を1つ足す手順

1. `js/ui/画面名.js` にテンプレート関数を書く。
2. `js/app.js` の `SCREENS` に `名前: { view: 'page', render: render画面名 }` を足し、`render画面名(state)` で HTML を返す。
3. タブにするときは `js/tabs.js` に1行足す（文言は `strings.js`、アイコンは `icons.svg`）。

### しぼりこみを1つ足す手順

`js/filters.js` の `FILTER_SECTIONS` の配列に足すだけです。シートと件数の数え直しに自動で出ます。

```js
// スイッチを1つ足す（例：テイクアウトできる）
{ value: 'takeout', label: STR.filter.takeout, test: (s) => s.takeout === true },
```

マップの上のチップにも出したいときは、`QUICK_CHIPS` に `{ id: 'takeout', label: …, set: { takeout: true } }` を足します（シートと同じ状態を使います）。

---

## ファイルの構成

```
index.html
config.example.json    config.json のひな形（値は空）。config.json はリポジトリに入れない
.github/workflows/deploy.yml  Secrets から config.json を作って GitHub Pages に公開する
shops.json             本番の店データ（最初は []）
data/types.json        16タイプ（コード・名前・料理・キャッチ・説明）
data/meanings.json     4つの軸の意味
test/shops.sample.json 動作確認用の架空の店（?sample=1 のときだけ読む）
assets/icons.svg       アイコンのスプライト
assets/dishes/         料理の絵を置く場所（picks[].image にパスを書く）
css/tokens.css         見た目の値（CSS変数）だけ
css/base.css           リセットと土台・色の面（tone--*）
css/components/*.css   部品ごと（button, chip, dish, shop, tile, card, form, tabbar, sheet, pin, empty, fallback, dialog, toast, confetti, aside）
css/layouts/*.css      画面ごと（app, map, today, detail, visit, saved, welcome, compare, me, month, post）と PC 用（wide）
js/app.js              起動と画面の切り替え（ルーティング）、操作のつなぎ込み
js/state.js            状態と、それを変える関数・localStorage（DOMを触らない）
js/data.js             データの読み込みと、徒歩分・営業中・検索・絞り込み・並べ替えの計算（DOMを触らない）
js/campus.js           キャンパスの位置と、キャンパスのピンの位置・ずらす量
js/groups.js           味のグループと色の対応
js/recommend.js        今日のおすすめの点数（重みは先頭の WEIGHTS）
js/quiz.js             はじめの5問と、答えからタイプを決める計算
js/compare.js          どっち派？の問題の作り方と、好みの点の足し方
js/stats.js            わたし・月まとめの数字
js/post.js             投稿の JSON・Googleマップのリンクの読み取り・Issue の URL
js/places.js           店名から Googleマップの候補・リンクを作る（Places API。使えないときは検索リンク）
js/map.js              Googleマップまわりだけ
js/actions.js          data-action を app.js の handlers につなぐ
js/tabs.js             メニューバーのタブの配列
js/filters.js          しぼりこみの条件とマップの上のチップ
js/strings.js          画面に出る文言
js/ui/*.js             部品・画面ごとの描画（dish, row, shop, today, mapview, sheet, filter, detail, visit, saved, welcome, compare, me, month, post, dialog, pin, pinedit, share-image, toast, confetti, empty, tabbar, aside）
```
