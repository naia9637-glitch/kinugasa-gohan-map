// strings.js — 画面に出る文言はすべてここに集める
// 関数になっているものは、数字などを差し込んで文を作るもの。

const yen = (n) => `${Number(n).toLocaleString('ja-JP')}円`;

export const STR = {
  siteName: '衣笠ごはんマップ',
  catch: '衣笠で見つける、私らしい「おいしい」',
  campusName: '立命館大学 衣笠キャンパス',
  campusShort: '衣笠キャンパス',

  tabs: {
    navLabel: 'メニュー',
    map: 'マップ',
    list: 'お店一覧',
    saved: '保存した店',
    // shindan: '診断',
  },

  filters: {
    groupLabel: '絞り込み',
    genre: 'ジャンル',
    genreAll: 'すべてのジャンル',
    budget: '予算',
    budgetAll: '予算の指定なし',
    budget800: '〜800円',
    budget1000: '〜1,000円',
    budgetOver: '1,000円より上',
    solo: 'ひとりOK',
    group: '大人数OK',
    openNow: '今営業中',
    clear: '条件をクリア',
  },

  sort: {
    label: '並び順',
    distance: '近い順',
    price: '安い順',
  },

  list: {
    title: 'お店一覧',
    count: (n, total) => (n === total ? `${total}件` : `${total}件中 ${n}件`),
    emptyTitle: '条件に合うお店がありません',
    emptyText: '絞り込みを減らしてみてください。',
    noDataTitle: 'まだお店が登録されていません',
    noDataText: '上回生のおすすめを集めているところです。もう少し待ってね。',
    loadErrorTitle: 'お店の情報を読み込めませんでした',
    loadErrorText: '時間をおいて、ページを読み込み直してください。',
  },

  saved: {
    title: '保存した店',
    hint: 'お店の詳しいページの「保存」で、ここに追加されます。',
    emptyTitle: 'まだ保存したお店はありません',
    emptyText: '気になるお店を見つけたら「保存」を押してみてください。',
    storageError: 'この端末では保存できませんでした（プライベートモードなど）。',
  },

  card: {
    pickLabel: '先輩のおすすめ',
    savedLabel: '保存済み',
  },

  status: {
    open: '営業中',
    closed: '営業時間外',
    unknown: '営業時間は詳細へ',
  },

  walk: (min) => `徒歩 約${min}分`,
  walkFromCampus: (min) => `キャンパスから徒歩 約${min}分`,
  yen,
  budget: (n) => `予算 ${yen(n)}`,
  budgetPerPerson: (n) => `1人 ${yen(n)}くらい`,

  sheet: {
    more: '詳しく見る',
    close: '閉じる',
    expand: 'シートを広げる・縮める',
    pickLabel: '先輩のおすすめ',
  },

  detail: {
    back: '戻る',
    save: '保存する',
    saved: '保存済み',
    picks: '先輩のおすすめ',
    comment: '先輩のコメント',
    info: 'お店の情報',
    specialty: '名物',
    budget: '予算の目安',
    hours: '営業時間',
    closed: '定休日',
    solo: 'ひとりで',
    soloYes: '入りやすい',
    soloNo: '入りにくい',
    group: '大人数',
    groupYes: 'OK',
    groupNo: '向いていない',
    payment: '支払い方法',
    studentDiscount: '学割',
    walk: 'キャンパスから',
    by: (by) => `— ${by}`,
    openInMaps: 'Googleマップで開く',
    route: '経路を見る（キャンパスから徒歩）',
    mapLabel: (name) => `${name}のまわりの地図`,
    note: (date) => (date ? `情報は${date}時点。最新は店にご確認ください` : '最新の情報は店にご確認ください'),
    notFoundTitle: 'お店が見つかりませんでした',
    notFoundText: 'リンクが古いか、お店の情報が消えた可能性があります。',
    toList: 'お店一覧へ',
    savedToast: '保存しました',
    unsavedToast: '保存をやめました',
  },

  checkedAt: (v) => {
    const m = /^(\d{4})-(\d{1,2})(?:-(\d{1,2}))?$/.exec(String(v || '').trim());
    if (!m) return String(v || '').trim();
    return m[3] ? `${m[1]}年${Number(m[2])}月${Number(m[3])}日` : `${m[1]}年${Number(m[2])}月`;
  },

  map: {
    loading: '地図を読み込んでいます…',
    locate: '今いる場所を表示',
    locating: '現在地を探しています…',
    locateDenied: '位置情報が許可されていません。ブラウザの設定から許可できます。',
    locateFailed: '現在地を取得できませんでした。',
    locateUnsupported: 'この端末では現在地を使えません。',
    youAreHere: '現在地',
    fallbackTitle: '地図を表示できません',
    fallbackText: {
      nokey: '地図の準備中です。お店は下の一覧から探せます。',
      loadfail: '地図を読み込めませんでした。通信の状態を確かめてください。お店は下の一覧から探せます。',
      quota: '今日は地図の表示回数の上限に達しました。お店は下の一覧から探せます。',
      auth: '地図を表示できませんでした。お店は下の一覧から探せます。',
    },
    openArea: 'Googleマップで衣笠周辺を開く',
    openShop: 'Googleマップで開く',
  },

  sampleBadge: 'テストデータ表示中',
};
