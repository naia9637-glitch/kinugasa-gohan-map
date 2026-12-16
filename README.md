# 衣笠ごはんマップ

**衣笠で見つける、私らしい「おいしい」**

Webデザイン基礎(A) 12班の制作物です。立命館大学 衣笠キャンパスに来たばかりの新入生に向けて、上回生がすすめる衣笠周辺のお店を地図で見られるサイトです。今回は地図とお店の情報だけで、タイプ診断は別に作って後で合体させます。

- フレームワークなしの静的サイト（HTML／CSS／素の JavaScript）。ビルドはいりません。
- GitHub Pages にそのまま置けば動きます。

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

- 手元では `config.json` がないので、地図の代わりに「お店一覧」と「Googleマップで開く」リンクが出ます。地図まで確かめたいときは、下の「手元で地図を確かめる」を見てください。
- **`?sample=1`** を付けると、テスト用の架空の店（`test/shops.sample.json`）を読み込みます。
  例：`http://localhost:8000/?sample=1#list`
  付けないときは、本番の `shops.json` だけを読み込みます。
- 画面の切り替えは URL の `#` で行います。
  `#map`（マップ）／`#list`（お店一覧）／`#saved`（保存した店）／`#shop=店のid`（詳細）

### 手元で地図を確かめる（一時的に localhost を許可する）

公開用のキーは、公開サイト（`https://naia9637-glitch.github.io/kinugasa-gohan-map/*`）でしか使えないように制限してあります。手元で地図を出したいときだけ、次のようにします。

1. Google Cloud コンソール →「Google Maps Platform」→「鍵と認証情報」→ 公開用のキーを開く。
2. 「ウェブサイトの制限」に `http://localhost:8000/*` を **一時的に** 追加して保存する（反映まで数分かかることがある）。
3. `config.example.json` をコピーして `config.json` を作り、キーと Map ID を入れる。
   `config.json` は `.gitignore` に入っているので、コミットされません。**絶対に `git add -f` しないでください。**
4. `python -m http.server 8000` で開き、`http://localhost:8000/?sample=1#map` で確かめる。
5. 確かめ終わったら、手順2で足した `http://localhost:8000/*` を **消して保存** する。手元の `config.json` も消しておく。

### `shops.json` の書き方

1店を1つの `{ }` にして、`[ ]` の中にカンマでつなげて並べます。**架空の店は入れないでください。**

```json
[
  {
    "id": "kinugasa-shokudo",
    "name": "店名",
    "genre": "定食",
    "picks": [
      { "item": "品名", "price": 800, "note": "先輩のひと言" },
      { "item": "2品目（なくてもよい）", "price": 900, "note": "" }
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
    "group": true,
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
| `id` | 店ごとにちがう英数字。URL に使われる（`#shop=kinugasa-shokudo`）。あとから変えると保存した人のデータとずれるので、決めたら変えない |
| `name` | 店名 |
| `genre` | ジャンル。`js/filters.js` の `GENRES` にある名前（定食／ラーメン／カフェ／カレー／中華／丼／洋食／パン・スイーツ）を使うとピンに色がつく。それ以外は灰色 |
| `picks` | 先輩おすすめ。1〜2品（3品目以降は出ない）。`price` は数字（円）だけ |
| `specialty` | 名物 |
| `budget` | 1人あたりの目安の金額。**数字だけ**（`"900円"` ではなく `900`） |
| `hours` | 画面に出す営業時間の文 |
| `openHours` | 「今営業中」の判断に使う（下の説明） |
| `closed` | 定休日の文 |
| `solo` / `group` | ひとりで入りやすいか／大人数OKか。`true` か `false`。分からなければ書かない |
| `payment` / `studentDiscount` | 支払い方法／学割 |
| `lat` / `lng` | 緯度・経度。Googleマップで店を右クリックすると出る数字 |
| `comment` / `by` | 先輩のコメントと、イニシャル＋学年 |
| `checkedAt` | 調べた年月（`2026-12` または `2026-12-15`）。詳細の下に「情報は2026年12月時点」と出る |
| `types` | 診断と合体するときに使う。今は空 `[]` のまま。画面には出ない |

- **空の項目（`""`・書かない）は、詳細ページで行ごと出ません。**
- 徒歩何分は、キャンパスからの直線距離 × 1.3 ÷ 分速80m で自動計算します（「約○分」）。
- キャンパスの位置は `js/data.js` の `CAMPUS`（北緯35度02分02.9秒・東経135度43分28.7秒）です。

### `openHours` の書き方

- 曜日は `mon` `tue` `wed` `thu` `fri` `sat` `sun`。
- 1つの曜日に、`["開く時刻", "閉まる時刻"]` を並べます。昼と夜で分かれているときは2つ書きます。
- **休みの曜日は `[]`**（空の配列）。
- **書かなかった曜日は「不明」** として扱います（「今営業中」で絞り込んでも消えません）。
- 日付をまたぐときは `["18:00", "02:00"]` のように書けば、翌日の 2:00 まで営業中になります（`"26:00"` と書いても同じ）。
- `openHours` 自体が無い店は、カードに「営業時間は詳細へ」と出て、「今営業中」で絞り込んでも消えません。
- 時刻は端末の時計を日本時間に直して判断します。祝日は考えていません。

---

## 2. Google Cloud で Maps JavaScript API のキーを作る

地図を出すには APIキーが必要です。キーが空のままでも、サイトは「お店一覧」と「Googleマップで開く」リンクで動きます。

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
   サイトの地の色（#E9E6E0）になじむように色を落とし、飲食店・お店・宿などの Google のアイコンを消して、このサイトのピンと混ざらないようにしています。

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

このサイトは地図を1つだけ作って使い回すので、**1回ページを開くと地図の読み込みは1回** です。地図はマップか詳細を開いたときだけ読み込みます（スマホで「お店一覧」「保存した店」だけを見ているときは読み込みません）。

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

上限に達した日は、その日のうちは地図が出なくなります。このサイトは、そのときもエラー画面のままにせず、お店一覧と「Googleマップで開く」リンクを出します。日本時間で夕方ごろ（太平洋時間の0時）に回数が戻ります。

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

見た目を変えるときに、計算やデータの処理（`js/data.js`・`js/state.js`）を触らずに済むように分けてあります。

### どのファイルを触ればどこが変わるか

| 変えたいもの | 触るファイル |
|---|---|
| 色・文字の大きさ・余白・角丸・影・動きの速さ | `css/tokens.css` だけ（ピンの色もここ。`--c-genre-…`） |
| 1つの部品の見た目（カード、チップ、シート…） | `css/components/部品名.css` |
| 1つの部品の HTML（並び・中身） | `js/ui/部品名.js` の中のテンプレート関数 |
| 画面の並べ方（スマホ） | `css/layouts/app.css`・`map.css`・`list.css`・`detail.css`・`saved.css` |
| PC の並べ方 | `css/layouts/wide.css` |
| スマホ／PC の切り替え幅（900px） | `index.html` の `<link id="bp-wide" media="(min-width: 900px)">` の1か所だけ |
| ボタン名・見出し・空のときの文・エラー文 | `js/strings.js` |
| 絞り込みのチップ | `js/filters.js` の `FILTERS` |
| ジャンルとピンの色の対応 | `js/filters.js` の `GENRES`（色は `tokens.css`） |
| メニューバーのタブ | `js/tabs.js` の `TABS` |
| アイコン | `assets/icons.svg`（同じ id のまま描き直せば全部変わる） |
| 地図まわり | `js/map.js`、ピンの HTML は `js/ui/pin.js`、見た目は `css/components/pin.css` |

決まり：

- 部品の CSS や JS に、色や数値を直接書かない。`tokens.css` の変数を使う。
- クラス名は部品ごとに接頭辞をつける（`.card`、`.card__title`、`.card--saved`）。要素名や深い入れ子でスタイルをつけない。
- インラインの `style` は使わない（例外：シートを指で引っぱっている間の位置と、ピンの色＝`tokens.css` から読んだ値）。
- `js/data.js` と `js/state.js` は DOM を触らない。`js/ui/*.js` は受け取ったデータを描画するだけ。

### 部品を1つ足す手順

例：「お知らせ」の帯 `notice` を足す。

1. `css/components/notice.css` を作り、`.notice`、`.notice__text` のように接頭辞つきで書く（値は `tokens.css` の変数）。
2. `index.html` の部品の `<link>` の並びに `<link rel="stylesheet" href="css/components/notice.css">` を足す。
3. `js/ui/notice.js` を作り、HTML を返すテンプレート関数を1つだけ書く。
   ```js
   import { esc } from './dom.js';
   export const noticeTemplate = ({ text }) => `<p class="notice"><span class="notice__text">${esc(text)}</span></p>`;
   ```
4. 文言は `js/strings.js` に足す（`notice: '…'`）。
5. 出したい画面のテンプレート（例：`js/ui/list.js`）か `js/app.js` の画面の関数で、`noticeTemplate({ text: STR.notice })` を呼ぶ。
6. 押せる部品なら、HTML に `data-action="名前"` を書き、`js/app.js` の `handlers` に同じ名前の関数を足す。

### タブを1つ足す手順

- **別のページへ飛ぶタブ**（例：診断サイト）：`js/tabs.js` に1行足すだけ。
  ```js
  { route: 'shindan', label: STR.tabs.shindan, icon: 'spark', href: './shindan/' },
  ```
  文言は `js/strings.js` の `tabs` に `shindan: '診断'` を、アイコンは `assets/icons.svg` に `<symbol id="spark">` を足す。
- **このサイトの中に画面を作るタブ**：上の1行から `href` を消し、`js/app.js` の `SCREENS` に `shindan: renderShindan` を足して、画面の HTML を返す関数を書く。

### 絞り込みを1つ足す手順

`js/filters.js` の `FILTERS` 配列に1つ足すだけです。文言は `js/strings.js` の `filters` に足します。

- ON/OFF のチップ（例：学割あり）
  ```js
  { id: 'discount', type: 'toggle', label: STR.filters.discount, test: (s) => !!s.studentDiscount },
  ```
- 選ぶタイプのチップ（例：徒歩）
  ```js
  {
    id: 'walk', type: 'select', label: STR.filters.walk, allLabel: STR.filters.walkAll,
    options: () => [
      { value: '5', label: '5分以内', test: (s) => s.walkMin <= 5 },
      { value: '10', label: '10分以内', test: (s) => s.walkMin <= 10 },
    ],
  },
  ```
- 名前を変える：`strings.js` の文言を変える。減らす：配列からその行を消す。並び順：配列の順番を入れかえる。
- マップと一覧の絞り込みは共通です。どちらにも自動で出ます。

---

## ファイルの構成

```
index.html
config.example.json    config.json のひな形（値は空）。config.json はリポジトリに入れない
.github/workflows/deploy.yml  Secrets から config.json を作って GitHub Pages に公開する
shops.json             本番の店データ（最初は []）
test/shops.sample.json 動作確認用の架空の店（?sample=1 のときだけ読む）
assets/icons.svg       アイコンのスプライト
css/tokens.css         見た目の値（CSS変数）だけ
css/base.css           リセットと土台
css/components/*.css   部品ごと（button, tabbar, appbar, chip, card, sheet, shop-detail, empty, fallback, loading, toast, pin）
css/layouts/*.css      画面ごとの並べ方（app, map, list, detail, saved）と PC 用（wide）
js/app.js              起動と画面の切り替え（ルーティング）
js/state.js            状態と、それを変える関数（DOMを触らない）
js/data.js             shops.json の読み込みと、徒歩分・営業中・絞り込み・並べ替えの計算（DOMを触らない）
js/map.js              Googleマップまわりだけ
js/actions.js          data-action を app.js の handlers につなぐ
js/tabs.js             メニューバーのタブの配列
js/filters.js          絞り込みチップの定義とジャンルの色
js/strings.js          画面に出る文言
js/ui/*.js             部品ごとの描画
```
