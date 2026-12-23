/**
 * 責務: 敵の予告の「攻撃の側」「防御の側」「子の側」「溜め（gain）の側」「列の印の札」「当たる順」「空振り」「総攻撃の構えで攻めてくる人数（rally）」「来る攻撃の量（upcoming）」「デス詠唱の準備（chant）」「復讐の剣（revenge）」「メテオ（meteor）」を出すかどうかの判定（予告の札と始まりの文字が共用する）。
 * 純粋な判定だけで、何も import しない。
 */

/**
 * 予告に出す側を決める。予告の札の組み立て（`intentCards.js` の `intentCardsOf`）と始まりの文字（`battleText.js` の `enemyActionText`）が共用する（出す側をほかで決め直さない）。防御の側は防御の量が 0 より大きいとき。子の側は予告の minions が数で 0 より大きいとき（攻撃・防御の側の判定とは独立）。
 * 攻撃の側は、攻撃の量が 0 以下で中の種類（variant）がなく、かつ防御の側が出るときだけ出さない（札が空にならない）。
 * 防御だけの行動（kind が 'guard'）は攻撃の側を出さず、防御の側を必ず出す（量が 0 でも「防御 0」になる）。ただし印 dig が true の行動（穴を掘る）だけは、攻撃の側も出す（札の1段目と始まりの文字に、攻撃の側として行動の名前「穴を掘る」を出すため）。
 * 列の印の札（mark）は、予告の mark がプレーンなオブジェクトなら出す（済んだ印でも出す。ほかの側の判定とは独立）。
 * 首ごとの量（bites）は予告の bites が空でない配列のとき（出すと攻撃の側は出さない。首ごとの噛む先と量が攻撃の側の代わりになる）、全回復の準備（regen）は予告の regenIn が整数のとき（どちらもほかの側の判定とは独立）。
 * 溜め（gain）は、予告の stock がプレーンなオブジェクトで足した量 gain が 0 より大きいとき（防御の側に「+量」を添える。ほかの側の判定とは独立）。
 * 当たる順（strikeOrder）は予告の strikeOrder が空でない配列のとき、空振り（evade）は予告の evade が true のとき（どちらもほかの側の判定とは独立）。
 * 当たる順・空振りは予告の項目（ルール層が決めた値）を読むだけで、決め直さない（既定の並びを補ったり、中の種類から空振りを判定したりしない）。
 * 総攻撃の構えの人数（rally）は予告の rally が整数のとき（ほかの側の判定とは独立。攻めてくる人数は予告の値を読むだけ）。
 * 来る攻撃の量（upcoming）は予告の upcoming がプレーンなオブジェクトのとき（ほかの側の判定とは独立。量は予告の値を読むだけ）。
 * デス詠唱の準備（chant）は予告の chant が true のとき（ほかの側の判定とは独立。予告の印を読むだけ）。
 * 復讐の剣（revenge）は予告の revenge がプレーンなオブジェクトのとき（ほかの側の判定とは独立。溜まった量と残りのターンは予告の値を読むだけ）。
 * メテオ（meteor）は予告の meteor がプレーンなオブジェクトのとき（ほかの側の判定とは独立。量と残りのターンは予告の値を読むだけ）。
 * @param {{ kind: string, amount: number, variant?: string, dig?: true, chant?: true, defense: number, minions?: number, mark?: object, stock?: { gain: number, spent: number }, strikeOrder?: readonly string[], evade?: true, bites?: ReadonlyArray<object>, regenIn?: number, rally?: number, upcoming?: object, revenge?: { stock: number, turnsLeft: number }, meteor?: { power: number|null, turnsLeft: number } }} action 敵の予告
 * @returns {{ attack: boolean, defense: boolean, minions: boolean, mark: boolean, gain: boolean, strikeOrder: boolean, evade: boolean, bites: boolean, regen: boolean, rally: boolean, upcoming: boolean, chant: boolean, revenge: boolean, meteor: boolean }} 各側を出すか
 */
export function intentParts(action) {
  const minions = typeof action.minions === 'number' && action.minions > 0;
  const mark = typeof action.mark === 'object' && action.mark !== null;
  const gain = typeof action.stock === 'object' && action.stock !== null && action.stock.gain > 0;
  const strikeOrder = Array.isArray(action.strikeOrder) && action.strikeOrder.length > 0;
  const evade = action.evade === true;
  const bites = Array.isArray(action.bites) && action.bites.length > 0;
  const regen = Number.isInteger(action.regenIn);
  const rally = Number.isInteger(action.rally);
  const upcoming = typeof action.upcoming === 'object' && action.upcoming !== null;
  const chant = action.chant === true;
  const revenge = typeof action.revenge === 'object' && action.revenge !== null;
  const meteor = typeof action.meteor === 'object' && action.meteor !== null;
  if (action.kind === 'guard') return { attack: action.dig === true, defense: true, minions, mark, gain, strikeOrder, evade, bites, regen, rally, upcoming, chant, revenge, meteor };
  const defense = action.defense > 0;
  const noAttackSide = action.kind === 'attack' && action.amount <= 0 && typeof action.variant !== 'string';
  return { attack: !bites && !(noAttackSide && defense), defense, minions, mark, gain, strikeOrder, evade, bites, regen, rally, upcoming, chant, revenge, meteor };
}
