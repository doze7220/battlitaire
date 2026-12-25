/**
 * 責務: 英雄の一覧の窓だけを持つシーン（上から説明1人・アイコンの並び・選ぶボタン・開く側が渡すときだけ外すボタン）。行を読む口・押したときの動き・暗くする条件（題・ボタンの文字・押せる条件・閉じられるかも）を開く側から受け取り、見ている英雄とシルエットの焼き付けを持ち、ポインタ・ホイールを窓へ渡し、閉じるボタン・窓の外・Escape で外す（開く側が閉じられないとしたときは外さない）。update では曲の時計だけを進める（musicFlow.js）。
 * 見た目は heroListView.js・heroIconView.js・heroDetailView.js、配置は heroListLayout.js、文字は heroText.js。記録は持たず、行は描くたびに口から読む。上に積むシーンなので drawDebugModeLayer は呼ばない。
 */
import { Engine, Scene, Ui } from 'oz';
import { HERO_LIST_LAYOUT, heroIconRect } from '../view/heroListLayout.js';
import { HERO_LIST_LOOK, HERO_LIST_LOCKED_LOOK, drawHeroListFrame } from '../view/heroListView.js';
import { MenuPicture } from '../view/menuLook.js';
import { HERO_LIST_TEXT, HERO_SELECTED_LABEL } from '../view/heroText.js';
import { drawHeroIcon } from '../view/heroIconView.js';
import { drawHeroDetail } from '../view/heroDetailView.js';
import { openHeroSilhouette } from '../view/heroFigure.js';
import { updateMusic } from './musicFlow.js';

/**
 * @typedef {Object} HeroListOptions HeroListScene に渡すオプション（使う場所ごとに違うものは開く側が渡す）
 * @property {string} layer 窓を描くレイヤー名
 * @property {function(): import('../rules/heroRecord.js').HeroRecordRow[]} rows 今選ばれている英雄と一覧の行（`HeroRecordRow`。休みのある場所から開くときは行が `rest` も持ち、画面は `rest` が 1 以上の解放済みの英雄に休みを出す。行が `raised` を持つと、説明のレベルが上げた前後の文字になる）を読む口（描くたびに呼ばれ、状態を変えない）
 * @property {string | function(): string} buttonLabel 選ぶボタンの文字（空でない文字か、それを返す関数。関数は描くたびに呼ばれ、状態を変えない。選ばれている英雄を見ているときは「選択中」になる）
 * @property {function(string): void} onPick 選ぶボタンを押したときの動き（引数は見ている英雄の識別子。画面を閉じるかも開く側が決める）
 * @property {function(import('../rules/heroRecord.js').HeroRecordRow): boolean} dimmed 暗くして押せなくする条件（状態を変えない）
 * @property {string | null} [initialId] 最初に説明に出す英雄の識別子（省略・null・行にない識別子なら、選ばれている最初の英雄、なければ先頭）
 * @property {function(import('../rules/heroRecord.js').HeroRecordRow): { badge: string, button: string }} [selectedLabel] 選ばれている行の、アイコンに出す印 `badge` と選ぶボタンの文字 `button`（省略なら両方「選択中」）
 * @property {{ label: string, onPress: function(): void } | null} [clearButton] あれば選ぶボタンの横に押せる「外す」ボタンを出す（出すかどうかは開く側がルール層の答えで決める。このシーンは判断しない。省略・null なら出さない）
 * @property {string} [title] 窓のタイトル（省略なら `HERO_LIST_TEXT.title`）
 * @property {function(import('../rules/heroRecord.js').HeroRecordRow): boolean} [canPress] 選ぶボタンを押せるか（引数は見ている英雄の行。状態を変えない。省略なら、選ばれていなくて `dimmed` でないとき）
 * @property {boolean} [closable] 閉じるボタン・窓の外・Escape で外せるか（省略なら真。偽なら閉じるボタンを描かず、開く側が `close()` を呼んで外す）
 */

/**
 * 選ばれている行の印とボタンの文字の既定（`HERO_SELECTED_LABEL`）。
 * @returns {{ badge: string, button: string }} 印とボタンの文字
 */
function defaultSelectedLabel() {
  return HERO_SELECTED_LABEL;
}

/** 英雄の一覧の窓だけを持つシーン。積んでいる間は下のシーンの update が止まり、入力も届かない */
export class HeroListScene extends Scene {
  /**
   * @param {HeroListOptions} options 描くレイヤー名と、行を読む口・ボタンの文字・押したときの動き・暗くする条件
   */
  constructor({ layer, rows, buttonLabel, onPick, dimmed, initialId = null, selectedLabel = defaultSelectedLabel, clearButton = null, title = HERO_LIST_TEXT.title, canPress, closable = true }) {
    super();
    /** @type {string} 窓を描くレイヤー名 */
    this.layer = layer;
    /** @type {function(): import('../rules/heroRecord.js').HeroRecordRow[]} 行を読む口 */
    this.rows = rows;
    /** @type {string | function(): string} 選ぶボタンの文字 */
    this.buttonLabel = buttonLabel;
    /** @type {function(string): void} 押したときの動き */
    this.onPick = onPick;
    /** @type {function(import('../rules/heroRecord.js').HeroRecordRow): boolean} 暗くする条件 */
    this.dimmed = dimmed;
    /** @type {string | null} 最初に説明に出す英雄の識別子（null なら選ばれている最初の英雄） */
    this.initialId = initialId;
    /** @type {function(import('../rules/heroRecord.js').HeroRecordRow): { badge: string, button: string }} 選ばれている行の印とボタンの文字 */
    this.selectedLabel = selectedLabel;
    /** @type {{ label: string, onPress: function(): void } | null} 外すボタン（null なら出さない） */
    this.clearButton = clearButton;
    /** @type {string} 窓のタイトル */
    this.title = title;
    /** @type {function(import('../rules/heroRecord.js').HeroRecordRow): boolean} 選ぶボタンを押せるか */
    this.canPress = canPress ?? ((row) => !row.selected && !this.dimmed(row));
    /** @type {boolean} 閉じるボタン・窓の外・Escape で外せるか */
    this.closable = closable;
    /** @type {object | null} 窓（init で作る） */
    this.window = null;
    /** @type {boolean} 閉じ済みか（閉じるボタンと Escape が同じフレームで重なっても2回外さないための印） */
    this.closed = false;
    /** @type {string | null} 説明に見ている英雄の識別子（変えるのは view だけ） */
    this.viewedId = null;
    /** @type {Map<string, *>} アイコンのシルエットの焼き付け（識別子 → 焼き付け。init で未解放の行の分だけ作る） */
    this.iconBakes = new Map();
    /** @type {* | null} 説明のシルエットの焼き付け（見ている英雄が未解放のときの1枚だけ） */
    this.detailBake = null;
  }

  /**
   * 識別子から、今の一覧の行を引く（読むたびに `rows()` から取り直す）。
   * @param {string | null} id 英雄の識別子
   * @returns {import('../rules/heroRecord.js').HeroRecordRow | undefined} その英雄の行（なければ undefined）
   */
  rowOf(id) {
    return this.rows().find((r) => r.id === id);
  }

  /**
   * 見る英雄を替える（`init` とアイコンの `onPress` からだけ呼ぶ。`draw`・`read` からは呼ばない）。
   * 同じ英雄なら何もしない。前の説明の焼き付けを手放し、新しい英雄が未解放なら説明の大きさで作り直す。
   * @param {string} id 見る英雄の識別子
   * @returns {void}
   */
  view(id) {
    if (id === this.viewedId) return;
    if (this.detailBake !== null) {
      this.detailBake.dispose();
      this.detailBake = null;
    }
    this.viewedId = id;
    const row = this.rowOf(id);
    if (row !== undefined && !row.unlocked) {
      const picture = HERO_LIST_LAYOUT.detailParts.picture;
      this.detailBake = openHeroSilhouette(id, picture.width, picture.height);
    }
  }

  /**
   * 窓・説明・選ぶボタン・一覧の枠・アイコンの領域を作り、行の順にアイコンの絵と押す所を足す。
   * 未解放の行の分だけアイコンのシルエットを焼き付け（同じ識別子は1回）、最初に見る英雄は `initialId` の英雄（なければ選ばれている最初の英雄、それもなければ先頭）にする。
   * 行の値は描くたびに `rows()` から読む。アイコンを押すと見る英雄が替わり（暗くした英雄も見られる）、選ぶボタンは `canPress` が真の英雄のときだけ押せる（省略なら、選ばれていなくて暗くしない英雄）。
   * `closable` が偽の窓は、閉じるボタンを描かず、閉じるボタンと窓の外で何も起きない。
   * @returns {void}
   */
  init() {
    const rows = this.rows();
    const picture = HERO_LIST_LAYOUT.iconParts.picture;
    for (const row of rows) {
      if (!row.unlocked && !this.iconBakes.has(row.id)) {
        this.iconBakes.set(row.id, openHeroSilhouette(row.id, picture.width, picture.height));
      }
    }
    const first = rows.find((r) => r.id === this.initialId) ?? rows.find((r) => r.selected) ?? rows[0];
    if (first !== undefined) this.view(first.id);

    this.window = Ui.createWindow({
      title: this.title,
      width: HERO_LIST_LAYOUT.window.width,
      height: HERO_LIST_LAYOUT.window.height,
      onClose: () => {
        if (this.closable) this.close();
      },
      look: this.closable ? HERO_LIST_LOOK : HERO_LIST_LOCKED_LOOK,
      ...(this.closable ? {} : { closeOnOutside: false }),
    });
    this.window.addValue({
      ...HERO_LIST_LAYOUT.detail,
      label: '',
      read: () => {
        const row = this.rowOf(this.viewedId);
        return new MenuPicture((ctx, r) => {
          if (row !== undefined) drawHeroDetail(ctx, r, row, this.detailBake);
        });
      },
      format: () => '',
    });
    this.window.addButton({
      ...(this.clearButton === null ? HERO_LIST_LAYOUT.pickButton : HERO_LIST_LAYOUT.pickButtonPair.pick),
      label: () => {
        const row = this.rowOf(this.viewedId);
        if (row?.selected) return this.selectedLabel(row).button;
        return typeof this.buttonLabel === 'function' ? this.buttonLabel() : this.buttonLabel;
      },
      enabled: () => {
        const row = this.rowOf(this.viewedId);
        return row !== undefined && this.canPress(row);
      },
      onPress: () => this.onPick(this.viewedId),
    });
    if (this.clearButton !== null) {
      const clear = this.clearButton;
      this.window.addButton({
        ...HERO_LIST_LAYOUT.pickButtonPair.clear,
        label: () => clear.label,
        onPress: () => clear.onPress(),
      });
    }
    this.window.addValue({
      ...HERO_LIST_LAYOUT.iconFrame,
      label: '',
      read: () => new MenuPicture(drawHeroListFrame),
      format: () => '',
    });
    const area = this.window.addScroll(HERO_LIST_LAYOUT.iconArea);
    rows.map((row) => row.id).forEach((id, i) => {
      const rect = heroIconRect(i);
      area.addValue({
        ...rect,
        label: '',
        read: () => {
          const row = this.rowOf(id);
          return new MenuPicture((ctx, r) => {
            if (row === undefined) return;
            drawHeroIcon(ctx, r, {
              row,
              viewed: id === this.viewedId,
              dimmed: this.dimmed(row),
              badge: row.selected ? this.selectedLabel(row).badge : null,
              silhouette: this.iconBakes.get(id) ?? null,
            });
          });
        },
        format: () => '',
      });
      area.addButton({
        ...rect,
        label: '',
        onPress: () => this.view(id),
      });
    });
  }

  /**
   * このシーンを1回だけ外す。
   * @returns {void}
   */
  close() {
    if (this.closed) return;
    this.closed = true;
    Engine.popScene();
  }

  /**
   * 画面を外すとき（スタックから外れたとき）に1回呼ばれ、焼き付けを全部手放して空にする。
   * @returns {void}
   */
  destroy() {
    for (const bake of this.iconBakes.values()) bake.dispose();
    this.iconBakes.clear();
    if (this.detailBake !== null) {
      this.detailBake.dispose();
      this.detailBake = null;
    }
  }

  /**
   * 曲の時計だけを進める（この窓が最前面の間も、ファンファーレの鳴り終わりを待つため）。
   * @param {number} dt 1ティックの長さ（ミリ秒）
   * @returns {void}
   */
  update(dt) {
    updateMusic(dt);
  }

  /**
   * ポインタを窓へ渡す。種類によらず（'down' に限らず）そのまま渡す。
   * @param {object} pointer エンジンから受けたポインタ
   * @returns {void}
   */
  onPointer(pointer) {
    this.window.onPointer(pointer);
  }

  /**
   * ホイールを窓へそのまま渡す（量の調整・どの領域が動くかは窓の側が行う）。
   * @param {object} wheel エンジンから受けたホイール
   * @returns {void}
   */
  onWheel(wheel) {
    this.window.onWheel(wheel);
  }

  /**
   * Escape で閉じる（`closable` が偽なら何もしない）。ほかのキーは何もしない。
   * @param {string} code 押されたキーのコード
   * @returns {void}
   */
  onKeyDown(code) {
    if (code === 'Escape' && this.closable) this.close();
  }

  /**
   * 窓を描く。
   * @param {CanvasRenderingContext2D} ctx 描画先
   * @param {string} layer レイヤー名
   * @returns {void}
   */
  draw(ctx, layer) {
    if (layer !== this.layer) return;
    this.window.draw(ctx);
  }
}
