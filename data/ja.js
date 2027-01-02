// Japanese, for the MSX pages only: the other pages it leads to are the English ones, and say so.
export const ja = {
  lang: 'ja',
  locale: 'ja_JP',
  label: '日本語',
  paths: {
    home: '/',
    amiga: '/amiga',
    msx: '/ja/msx',
    privacy: '/privacy',
    'msx-play': '/ja/msx/play'
  },
  skip: '本文へ移動',
  foods: {},
  critters: {},
  footer: {
    home: 'Dinoshark（英語）',
    amiga: 'Amiga 1200（英語）',
    msx: 'MSX2++',
    privacy: '記録していること（英語）',
    more: 'keepcalm.funのほかのゲーム（英語）'
  },
  keyboard: {
    title: 'キーボード',
    or: 'または',
    names: { Space: 'スペース' },
    does: {
      walk: '歩く。タイトル画面では難しさを選ぶ',
      jump: 'ジャンプ。タイトル画面ではスタート',
      open_map: 'ワールドマップを開く',
      sound: '音のオン・オフ',
      open_settings: '設定',
      to_title: 'タイトル画面に戻る',
      quit: 'ゲームを終わる（確認あり）'
    }
  },
  pages: {
    msx: {
      title: 'MSX版Dinoshark：V9968対応の新作アクションをブラウザで',
      description:
        '小さな子どものための新作アクションゲーム「Dinoshark（ディノシャーク）」のMSX版。映像チップV9968を使ったビーチと森の全10面を、ブラウザ上のエミュレーターで無料で遊べます。',
      heading: 'MSX版 Dinoshark',
      lead: '恐竜とサメが半分ずつのディノシャークが、野菜や果物を食べながら進むゲームです。80年代生まれのMSXと、新しい映像チップV9968で動きます。まだ開発中ですが、ビーチと森はここで遊べます。',
      alt: 'MSX版のビーチ。ディノシャークがカニの上を飛びこえ、カタツムリに向かってジャンプしている。',
      day: {
        title: 'ビーチの一日',
        text: '遊んでいるうちに、空の色が朝から夕焼けへと変わります。そのあとは、おやすみの時間です。',
        steps: ['朝', '午後', '夕方']
      },
      made: {
        title: 'しくみ',
        text: [
          'プログラムはRustで書かれ、1MBのカートリッジに収まっています。',
          'ディノシャーク、生き物、食べ物は、V9968のスプライトです。空の色はドットごとに混ぜ合わせ、朝から夕方へと変えています。',
          'V9968は、本体に内蔵されていても、カートリッジでも使えます。'
        ]
      },
      runs: {
        title: '今できること',
        list: [
          'タイトル画面と、その音楽。',
          'ビーチと森が一日ごとに交代し、それぞれ5面ずつ。食べ物、生き物、効果音も入っています。',
          'V9968を内蔵したMSX2+、またはV9968カートリッジを挿したMSX2+で動きます。動きのなめらかさは、Amiga版に及びません。'
        ]
      },
      missing: {
        title: 'まだできていないこと',
        list: [
          '雪の面。',
          'セーブ機能。電源を切ると、最初の日に戻ります。',
          'V9968の実機での確認。今のところ、エミュレーターでしか動かしていません。',
          'ROMのダウンロード。準備ができたらここに置きます。時期は未定です。'
        ]
      },
      note: '画像は、動作確認に使っているエミュレーターの画面です。',
      play: 'MSX版で遊ぶ',
      playNote: 'ブラウザ上のエミュレーターで動きます。インストールは必要ありません。',
      whole: 'ほかの面も遊べるブラウザ版はこちら。',
      sibling: 'Amiga版もあります（英語）。'
    },
    'msx-play': {
      title: 'MSX版Dinosharkで遊ぶ',
      description:
        'MSX版Dinosharkのビーチと森を、ブラウザ上のV9968搭載MSXエミュレーターで遊べます。',
      heading: 'MSX版 Dinoshark',
      note: 'スマートフォンでは、画面の下にボタンが出ます。',
      back: 'MSX版について'
    }
  }
};
