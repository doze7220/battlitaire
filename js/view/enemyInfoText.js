/**
 * メニューの「敵情報」タブの文字（敵の種類ごとの行動の説明の表・全敵共通の激昂の説明・見出しと強さの行の語・受け継いだ強さの前置き）を凍結した定数で持ち、強さの行と説明の行の文字を作る。
 * 計算はせず、値を並べるだけ。ルール層は実行時に import しない。
 */

import { rageLabelText, learnedPowerText } from './battleText.js';

/**
 * 敵情報の語（見出し・ボスの印・★・HP・攻撃・防御）。
 * @type {Readonly<{ heading: string, boss: string, star: string, hp: string, attack: string, defense: string }>}
 */
export const ENEMY_INFO_LABELS = Object.freeze({
  heading: '― 行動 ―',
  boss: 'BOSS',
  star: '★',
  hp: 'HP',
  attack: '攻撃',
  defense: '防御',
});

/** 強さの行の数（名前と★・HP・ステージの加算・激昂。`enemyStatusLines` はいつもこの数の要素を返す） */
export const ENEMY_STATUS_ROWS = 4;

/** 強さの行と受け継いだ強さの行の中で、語どうしをつなぐ文字（全角の空白） */
const STATUS_GAP = '　';

/** 説明の行の1行の長さの上限（字数。受け継いだ強さの行をこの長さに収まる分ずつ分ける） */
const GUIDE_LINE_CHARS = 15;

/** 受け継いだ強さの行の前に出す1行目の文字 */
const LEARNED_LEAD = '魔王の時に見た戦いぶりで';

/**
 * 敵の種類の識別子 → 行動の説明の行の配列（1要素＝1行。印 `{}`・`|` を使わない平文）。
 * キーは敵の基本データの表（`js/master/enemies.js`）の `id`（`RULES.enemies` のキー）と一致させる。敵を足すときは1行足す（`config.js` の先頭の「足すときに書き足す所（敵の種類）」）。
 * 同じ説明をほかに書かない。行動の決まりを変えたら直す。
 * 設定の数値（攻撃の量・確率・ターン数・周期など）は書かず、「数ターンごとに」「ときどき」のように書く。
 * 1行は窓の幅に収まる長さ（全角でおよそ 15 字まで。長い行は描く側が横に縮めて収める）。
 * @type {Readonly<Record<string, readonly string[]>>}
 */
export const ENEMY_GUIDES = Object.freeze({
  goblins: Object.freeze([
    '毎ターン、攻撃と',
    '防御を同時にする。',
    '数で押してくる軍勢。',
  ]),
  ogres: Object.freeze([
    '毎ターン、攻撃と',
    '防御を同時にする。',
    'ゴブリンより一撃が',
    '重い軍勢。',
  ]),
  wolf: Object.freeze([
    'ふだんは弱い攻撃。',
    'ときどき「溜める」で',
    '力を溜めたあとに',
    '大攻撃をしてくる。',
  ]),
  boar: Object.freeze([
    '親と子の2つに分かれる。',
    '子がいる間は子を守る',
    '防御をすることがある。',
    '子を倒すと親が怒り、',
    '突進してくる。ときどき',
    '怒りを溜めて大突進。',
  ]),
  skeletons: Object.freeze([
    '攻撃か防御の',
    'どちらかをする。',
    'ときどき分厚い',
    '防御をする。',
  ]),
  slime: Object.freeze([
    '毎ターン攻撃だけ。',
    'ダメージを受けると',
    '子スライムが生まれ、',
    '次のターンの攻撃に',
    '加わる。',
  ]),
  imperialSoldiers: Object.freeze([
    '毎ターン、攻撃と',
    '防御を同時にする。',
    '守りの固い兵の群れ。',
    '攻城兵器は使わない。',
  ]),
  demonSoldiers: Object.freeze([
    '毎ターン、攻撃と',
    '防御を同時にする。',
    'ゴブリンより攻撃が',
    '鋭い魔王軍の兵。',
  ]),
  thieves: Object.freeze([
    '毎ターン攻撃だけで、',
    '防御はしない。',
    '城に攻撃が通ると金貨を',
    '持ち去られ、次の',
    'ターンの行動が減る。',
  ]),
  giant: Object.freeze([
    '数ターン振りかぶって',
    '強烈な一撃を放つ。',
    '長く振りかぶるほど',
    '一撃が重い。',
    '振りかぶりの間は',
    '攻撃してこない。',
  ]),
  mushroom: Object.freeze([
    'ふだんは攻撃と防御。',
    '数ターンごとに「混乱」で',
    '強い攻撃か厚い守りを',
    'して、列に混乱の印を',
    '付けてくる。',
  ]),
  necromancer: Object.freeze([
    '毎ターン、攻撃と',
    '防御を同時にする。',
    '攻撃で死んだ盾の兵が',
    '亡者になり、次の',
    'ターンの攻撃に加わる。',
  ]),
  golem: Object.freeze([
    '防御を取って溜め、',
    '余った防御を次の',
    'ターンへ持ち越す。',
    '数回溜めたあと、',
    '身をかがめて体当たり。',
  ]),
  imperials: Object.freeze([
    '毎ターン、攻撃と',
    '防御を同時にする。',
    '攻城兵器を出し、',
    '壊さないと数ターン後に',
    '大ダメージを受ける。',
  ]),
  salamander: Object.freeze([
    'ふだんは爪で攻撃。',
    'ときどき息を吸い込み、',
    '次のターンにブレスで',
    '攻撃して札を燃やす。',
  ]),
  griffon: Object.freeze([
    '飛び立つターンは攻撃が',
    '当たらない。次に強襲で',
    '修理・剣の順に受け止め',
    'ながら城を襲う。',
    '強襲のあとは隙ができる。',
  ]),
  basilisk: Object.freeze([
    '目が光ったら、',
    '次は石化の視線。',
    '陣地の兵が石像になり、',
    'しばらく動けなくなる。',
    '盾の石像は敵の',
    '攻撃を受けて砕ける。',
  ]),
  hydra: Object.freeze([
    '首ごとに狙う先が違う。',
    'ふだんは噛みつき。',
    '構えたあと一斉攻撃。',
    '首が減るほど弱まる。',
    '首が1本になると、',
    '準備のあと全回復する。',
  ]),
  siren: Object.freeze([
    '歌い出した次の',
    'ターンに魅了する。',
    '♫ の列の束が敵の',
    '側についてしまう。',
    'ときどき予告なしに',
    '陣地の兵を奪う。',
  ]),
  goblinKing: Object.freeze([
    '取り巻きを連れた王。',
    '毎ターン攻撃と防御。',
    'ときどき守りを固める。',
    'ときどき穴を掘る。',
    '穴掘りを倒しきれないと、',
    '次のターン城を直接攻撃。',
    '取り巻きを倒すまで、',
    '王に剣が届かない。',
  ]),
  elderLich: Object.freeze([
    'ネクロマンサーの上位。',
    '毎ターン、攻撃と',
    '防御を同時にする。',
    '攻撃で死んだ盾の兵が',
    '亡者になり、次の',
    'ターンの攻撃に加わる。',
    'ときどきデスを詠唱。',
    '詠唱のターンに本体へ',
    '大きな傷を与えると、',
    '詠唱が止まりスタン。',
    '止めないと次のターン、',
    'デスが来る。デスでは',
    '場の兵が全員即死して',
    '寝返り、城へ大きな攻撃が',
    '来る。聖女なら防げる。',
  ]),
  emperor: Object.freeze([
    '自分では守らず、',
    '毎ターン駆けつける',
    '軍勢を盾にする。',
    '軍勢が溜まると総攻撃を',
    '構え、軍勢が攻めてくる。',
    '総攻撃の後は守りが薄い。',
  ]),
  dragon: Object.freeze([
    'サラマンダーの上位。',
    'ふだんは爪で攻撃し、',
    '防御することもある。',
    'ときどき息を吸い込み、',
    '次のターンに',
    'ドラゴンブレスを放つ。',
    '場の札が全部燃える。',
    '控えの札は燃えない。',
    '札がなかった列には',
    '火が残る。',
    '火の列に置いた札は',
    'すぐ燃えて、火は消える。',
    '置かなくても、次の',
    'ターンの終わりに消える。',
  ]),
  blackKnight: Object.freeze([
    '受けたダメージを溜め、',
    'まとめて返す騎士。',
    'ふだんは剣で斬る。',
    '防御はしない。',
    '数ターンごとに、',
    '溜めた分をそのまま',
    '復讐の剣で返す。',
    '溜まった量と来るまでの',
    'ターンは予告に出る。',
    '盾や結界で防げる。',
    '撃つと溜まりはなくなり、',
    'また溜めはじめる。',
    '復讐の剣で城が傷つくと',
    '城の最大HPも減る。',
    '余った修理で戻せる。',
  ]),
  demonLord: Object.freeze([
    'ふだんは攻撃しながら',
    '守りも固める。',
    '数ターンごとに',
    'チャージに入る。',
    'チャージの間は、',
    '攻撃も防御もしない。',
    '終わるとメテオが落ちる。',
    'チャージの間に与えた',
    'ダメージの分だけ、',
    'メテオは弱くなる。',
    'なくなれば不発になり、',
    '次のターンは動けない。',
    'こちらの戦いぶりを',
    'じっと見ている。',
    '何かに備えているようだ。',
  ]),
  darkDragon: Object.freeze([
    '魔王の真の姿。',
    'ふだんは爪で攻撃し、',
    '防御することもある。',
    'ときどき息を吸い込み、',
    '次のターンに',
    '闇のブレスを放つ。',
    '闇のブレスの後、',
    '戦場の持ち場の',
    '1か所に火が残る。',
    'そこへ出た兵は、火1つに',
    '1体ずつ燃えて消える。',
    '燃えた分、火も消える。',
  ]),
});

/**
 * 全敵共通の激昂の説明の行（1要素＝1行）。数値（始まるターン・上がる量）は書かない。
 * @type {readonly string[]}
 */
export const RAGE_GUIDE = Object.freeze([
  '戦闘が長引くと敵が',
  '激昂し、ターンごとに',
  '攻撃が強くなっていく。',
]);

/**
 * ステージの加算の量を表示の文字にする（0.01 刻みの値の浮動小数の誤差を落とすだけで、足し引きはしない）。
 * @param {number} value 加算の量
 * @returns {string} 加算の量の文字（例 3、0.5）
 */
function bonusText(value) {
  return String(Number(value.toFixed(2)));
}

/**
 * 今の敵の見せる値を、強さの行の文字（いつも `ENEMY_STATUS_ROWS` 要素）に並べる。値を並べるだけで、加算・倍率・HP は数え直さない。
 * @param {import('../rules/enemyStatus.js').EnemyStatus} status `enemyStatusOf` の値
 * @returns {string[]} 1行目「名前　★★」（ボスは「名前　BOSS」）・2行目「HP 今 / 最大」・3行目「攻撃 +a　防御 +d」・4行目 激昂の倍率（`rageLabelText`。激昂していなければ空の文字）
 */
export function enemyStatusLines(status) {
  const mark = status.boss || status.star === null ? ENEMY_INFO_LABELS.boss : ENEMY_INFO_LABELS.star.repeat(status.star);
  return [
    `${status.name}${STATUS_GAP}${mark}`,
    `${ENEMY_INFO_LABELS.hp} ${status.hp} / ${status.maxHp}`,
    `${ENEMY_INFO_LABELS.attack} +${bonusText(status.attackBonus)}${STATUS_GAP}${ENEMY_INFO_LABELS.defense} +${bonusText(status.defenseBonus)}`,
    status.ragePercent === null ? '' : rageLabelText(status.ragePercent),
  ];
}

/**
 * 受け継いだ強さの説明の行を作る。前置きの1行の後に、強さの文字（`learnedPowerText`）を全角の空白でつなぎ、`GUIDE_LINE_CHARS` 字に収まる分ずつ1行にする。
 * @param {readonly import('../rules/enemyLearned.js').LearnedRow[]} learned 強くなった量の行
 * @param {string} typeId 敵の種類の識別子（敵ごとの表示名を引く）
 * @returns {string[]} 説明の行。`learned` が空なら空
 */
function learnedGuideLines(learned, typeId) {
  if (learned.length === 0) return [];
  const lines = [];
  for (const row of learned) {
    const text = learnedPowerText(row, typeId);
    const joined = lines.length === 0 ? null : `${lines[lines.length - 1]}${STATUS_GAP}${text}`;
    if (joined !== null && joined.length <= GUIDE_LINE_CHARS) lines[lines.length - 1] = joined;
    else lines.push(text);
  }
  return [LEARNED_LEAD, ...lines];
}

/**
 * 敵の種類の説明の行を返す（見出し・その敵の説明・受け継いだ強さの行・空の行・激昂の説明の順）。表にない種類はその敵の説明を持たない。
 * 識別子で分岐せず、表を引くだけ。量は計算しない。
 * @param {string} typeId 敵の種類の識別子
 * @param {readonly import('../rules/enemyLearned.js').LearnedRow[]} [learned] 変身で受け継いだ強さの行（`enemyStatusOf` の `learned`。空なら何も足さない）
 * @returns {string[]} 説明の行
 */
export function enemyGuideLines(typeId, learned = []) {
  const own = Object.prototype.hasOwnProperty.call(ENEMY_GUIDES, typeId) ? ENEMY_GUIDES[typeId] : [];
  return [ENEMY_INFO_LABELS.heading, ...own, ...learnedGuideLines(learned, typeId), '', ...RAGE_GUIDE];
}

/**
 * 説明の行の最大の数（全種の `enemyGuideLines` の長さの最大。タブを作るときに足す行の数）。
 * 受け継いだ強さの行（最大 3 行）は数に入れないので、受け継ぐ敵の説明は、その行を足してもこの数に収まる長さにする。
 * @returns {number} 説明の行の最大の数
 */
export function enemyGuideLineCapacity() {
  return Math.max(...Object.keys(ENEMY_GUIDES).map((typeId) => enemyGuideLines(typeId).length));
}
