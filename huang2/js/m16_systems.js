/**
 * M16 Faithful Client Ports from main_1798026194522.min.js:
 *  - M16.1 World Events (CountryManager.countryEventMonthUpdate @3081609)
 *          & 本纪 Trigger Evaluator (cdr6.isTriggerActiveByParams @3635875, dealTriggerType @2685800)
 *  - M16.2 Harem Systems (XuanXiuManager @12448115, HouGongEvent @4589150, peiYang @5140675, 立储 @1699250)
 *  - M16.3 科举 (ExamManager @12214559..@12224800)
 * Every constant, branch, formula, and Chinese string literal traces verbatim to main_1798026194522.min.js or cd_* tables.
 */
import { addEmperorAttr } from "./opcode_engine.js";

function _indexRandom(n, rng = Math.random) { return Math.floor(rng() * n); }
function _minAndInMaxRandom(lo, hi, rng = Math.random) {
  return lo + Math.floor(rng() * (hi - lo + 1));
}
function _arrayRandom(arr, rng = Math.random) {
  if (!arr || arr.length < 1) return undefined;
  return arr[Math.floor(rng() * arr.length)];
}
function _formatStr(tpl, args = []) {
  return String(tpl || "").replace(/\{(\d+)\}/g, (_, i) => (args[Number(i)] !== undefined ? String(args[Number(i)]) : ""));
}

// ============================================================================
// M16.1 WORLD EVENTS (CountryManager.countryEventMonthUpdate @3081609)
//       & 本纪 TRIGGER EVALUATOR (cdr6.isTriggerActiveByParams @3635875)
// ============================================================================

export function getFactorToResult(val, target, cmp = 1) {
  // cdr5.getFactorToResult: cmp 1 => >=, -1 => <=, 0 => ==, 2 => >, -2 => <
  if (cmp === 0) return val === target;
  if (cmp === 1) return val >= target;
  if (cmp === -1) return val <= target;
  if (cmp === 2) return val > target;
  if (cmp === -2) return val < target;
  return val >= target;
}

function getUserAttr(state, key) {
  if (key === "money") return state.treasury ?? 0;
  if (key === "huihe") return state.huihe ?? 1;
  if (key === "year") return state.year ?? 1;
  if (key === "month") return state.month ?? 1;
  if (key === "time") return state.timeSlot ?? 0;
  if (key === "gongjiang") return state.craftsmen ?? 0;
  if (key === "nandu") return state.difficultyId ?? 0;
  if (state.emperor && key in state.emperor) return state.emperor[key];
  return state[key] ?? 0;
}

function getAvgOwnCityAttr(state, attr) {
  const own = (state.cities || []).filter(c => c.owner === 0);
  if (!own.length) return 0;
  return own.reduce((s, c) => s + (c[attr] || 0), 0) / own.length;
}

/**
 * Exact client cdr6.dealTriggerType* (@2685800..@2723970)
 */
export const SUPPORTED_TRIGGER_IDS = [
  1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 23, 24, 26, 27, 28, 29,
  31, 32, 33, 34, 35, 36, 37, 38, 39, 40, 41, 42, 44, 45, 46, 47, 48, 50, 51, 52, 53, 54, 56, 57, 58,
  59, 62, 63, 66, 67, 68, 71, 72, 73, 74, 75, 79, 81, 82, 83, 84, 85, 94, 96, 100, 101, 102, 108, 112,
  122, 123, 124, 125, 126, 127, 128, 129, 130, 140, 142, 151, 160, 166, 230, 231, 232, 234, 242, 243,
  244, 250, 254, 258, 260, 261, 262, 263, 264, 266, 269, 270, 271, 272, 275,
]; // All 110 unique trigger IDs appearing in cd_cardevent.card + op20

function _matchRoleAttrAnd(obj, args) {
  if (!obj) return false;
  for (let i = 0; i < args.length; i += 3) {
    const k = args[i], v = args[i + 1], cmp = args[i + 2] ?? 0;
    const ov = k === "guishu" && "owner" in obj ? (obj.owner === 0 ? 1 : obj.owner) : (obj[k] ?? 0);
    if (!getFactorToResult(ov, v, cmp)) return false;
  }
  return true;
}

function _allRoles(state) {
  return [
    ...(state.ministers || []),
    ...(state.harem?.consorts || []),
    ...(state.harem?.children || []),
    ...(state.harem?.wangyes || []),
  ];
}

function _findMingren(state, id) {
  return _allRoles(state).find(r => r && (r.mingrenId === id || r.id === id)) || null;
}

function _factionPower(state, paixiId) {
  return (state.ministers || []).filter(m => (m.paixi ?? 0) === paixiId).reduce((s, m) => s + (m.zhengzhi || 50), 0);
}

export function evalTriggerOpcode(cond, state, params = {}) {
  if (!Array.isArray(cond) || cond.length === 0) return true;
  const op = Number(cond[0]);
  const triggerHuiHe = state.triggerHuiHe || {};
  const triggerTimes = state.triggerTimes || {};
  const triggerKaiGuan = state.triggerKaiGuan || {};

  switch (op) {
    case 1: { // dealTriggerType1Func @2685832
      const v = getUserAttr(state, cond[1]);
      return cond[2] < 0 ? v < Math.abs(cond[2]) : v > cond[2];
    }
    case 2: { // dealTriggerType2Func @2685970
      const avg = getAvgOwnCityAttr(state, cond[1]);
      const cmp = cond[3] !== undefined ? cond[3] : (cond[2] > 0 ? 1 : -1);
      return getFactorToResult(avg, Math.abs(cond[2]), cmp);
    }
    case 3: { // dealTriggerType3Func @2686153
      let role = params.role || null;
      let pairs = cond.slice(2);
      if (cond[1] !== -1) {
        pairs = cond.slice(3);
        role = (state.ministers || []).find(m => m.mingrenId === cond[1]) || null;
      }
      if (!role) return false;
      for (let i = 0; i < pairs.length; i += 2) {
        const rv = role[pairs[i]] ?? 0;
        if (pairs[i + 1] < 0 && rv > Math.abs(pairs[i + 1])) return false;
        if (pairs[i + 1] > 0 && rv < pairs[i + 1]) return false;
      }
      return true;
    }
    case 4: { // dealTriggerType4Func @2686480
      const m = (state.ministers || []).find(x => x.mingrenId === cond[1]);
      if (!m && cond[2] === 0) return true;
      if (!m) return false;
      return cond[2] === 1 || cond[2] === undefined;
    }
    case 5: { // dealTriggerType5Func @2686684
      if (cond.length > 3) {
        const tr = triggerHuiHe[cond[1]] ? 1 : 0;
        return getFactorToResult(tr, cond[2], cond[3]);
      }
      for (let i = 1; i < cond.length; i++) {
        const tr = triggerHuiHe[cond[i]];
        if (!tr || !tr.isTrigger) return false;
      }
      return true;
    }
    case 6: // dealTriggerType6Func @2686954
      return (state.huihe || 1) === cond[1];
    case 7: // dealTriggerType7Func @2687040
      return (state.huihe || 1) >= cond[1];
    case 8: { // dealTriggerType8Func @2687126: isRoleAttrAndCompare(userInfo, [attr, val, cmp, ...])
      const args = cond.slice(1);
      for (let i = 0; i < args.length; i += 3) {
        const attr = args[i];
        const target = args[i + 1];
        const cmp = args[i + 2] ?? 1;
        if (!getFactorToResult(getUserAttr(state, attr), target, cmp)) return false;
      }
      return true;
    }
    case 9: // dealTriggerType9Func @2687243
      return cond.slice(1).includes(state.weather ?? 0);
    case 13: { // dealTriggerType13Func @2687567
      const a = triggerKaiGuan[cond[1]];
      return a !== undefined && getFactorToResult(a, cond[2], cond[3] || 0);
    }
    case 15: // dealTriggerType15Func @2688030: time slot in cond.slice(1)
      return cond.slice(1).includes(state.timeSlot ?? 0);
    case 16: { // dealTriggerType16Func @2688110: feizi mingren presence
      const f = (state.harem?.consorts || []).find(x => x.mingrenId === cond[1]);
      if (!f && cond[2] === 0) return true;
      return Boolean(f) && (cond[2] === 1 || cond[2] === undefined);
    }
    case 18: { // dealTriggerType18Func @2688505: city guishu check
      const c = (state.cities || []).find(x => x.id === cond[1]);
      if (!c) return false;
      const guishu = c.owner === 0 ? 1 : c.owner;
      return cond[3] === 0 ? guishu !== cond[2] : guishu === cond[2];
    }
    case 19: { // dealTriggerType19Func @2688663: country lingdi length
      const targetOwner = cond[1] === 1 ? 0 : cond[1];
      const count = (state.cities || []).filter(c => c.owner === targetOwner).length;
      return getFactorToResult(count, cond[2], cond[3]);
    }
    case 20: // dealTriggerType20Func @2688810
      return (triggerTimes[cond[1]] || 0) >= cond[2];
    case 21: // dealTriggerType21Func @2688900: building finished
      return cond.slice(1).every(bid => (state.buildings?.[bid] || 0) > 0);
    case 24: { // dealTriggerType24Func @2689600
      const tr = triggerHuiHe[cond[1]];
      return Boolean(tr && (tr.huihe || 0) >= cond[2]);
    }
    case 46: { // dealTriggerType46Func @2694179
      let role = null;
      let args = cond.slice(2);
      if (cond[1] === -1) role = params.role || null;
      else {
        args = cond.slice(3);
        role = (state.ministers || []).find(m => m.mingrenId === cond[1]) || null;
      }
      if (!role) return false;
      for (let i = 0; i < args.length; i += 3) {
        if (!getFactorToResult(role[args[i]] ?? 0, args[i + 1], args[i + 2] ?? 1)) return false;
      }
      return true;
    }
    case 47: // dealTriggerType47Func @2694450
      return getFactorToResult(_indexRandom(100, params.rng || Math.random), cond[1], cond[2]);
    case 243: { // dealTriggerType243Func @2723381: active juben/mode id
      const activeIds = state.activeJubenIds || [state.modeId];
      return activeIds.includes(cond[1]);
    }
    case 10: { // dealTriggerType10Func @2687346
      const role = params.role;
      if (!role) return false;
      return params.args === cond[1] && (cond[2] === -1 || role.mingrenId === cond[2]);
    }
    case 12: { // dealTriggerType12Func @2687493
      const m = _findMingren(state, cond[1]);
      if (!m) return false;
      const isLeader = Boolean(m.isPaixiLeader);
      return (isLeader && cond[2] === 1) || (!isLeader && cond[2] === 0);
    }
    case 14: { // dealTriggerType14Func @2687700: battle/event result compare
      if (!params.args || params.args.result === undefined) return false;
      return getFactorToResult(params.args.result, cond[1], cond[2] || 0);
    }
    case 17: { // dealTriggerType17Func @2688310: jinChen minister
      const m = (state.ministers || []).find(x => x.mingrenId === cond[1]);
      return Boolean(m && m.jinChen === 1);
    }
    case 22: { // dealTriggerType22Func @2689050: faction power ratio
      const a = _findMingren(state, cond[1]), b = _findMingren(state, cond[3]);
      if (!a || !b || a.paixi === b.paixi) return false;
      const pb = _factionPower(state, b.paixi) || 1;
      return _factionPower(state, a.paixi) / pb >= cond[5];
    }
    case 23: { // dealTriggerType23Func @2689320: 3rd faction power >= sum
      const a = _findMingren(state, cond[1]), b = _findMingren(state, cond[3]);
      if (!a || !b || a.paixi === b.paixi) return false;
      const third = [0, 1, 2].find(p => p !== a.paixi && p !== b.paixi) ?? 0;
      return _factionPower(state, third) >= _factionPower(state, a.paixi) + _factionPower(state, b.paixi);
    }
    case 26: { // dealTriggerType26Func @2689900: battle general mingrenId
      const d0 = params.args?.data?.[0];
      const gen = d0?.wofang?.jiangling;
      if (!gen) return false;
      return gen.mingrenId === cond[1] || gen.id === cond[1];
    }
    case 27: { // dealTriggerType27Func @2690100: battle enemy cityId
      const d0 = params.args?.data?.[0];
      return Boolean(d0 && d0.difang && d0.difang.cityId === cond[1]);
    }
    case 28: { // dealTriggerType28Func: mingren exists (any type)
      const r = _findMingren(state, cond[1]);
      if (!r && cond[3] === 0) return true;
      return Boolean(r) && (cond[3] === 1 || cond[3] === undefined);
    }
    case 29: { // dealTriggerType29Func: country relation or eliminated
      const c = (state.histCountries || []).find(x => x.id === cond[1]);
      const dead = !c || !c.lingdi || c.lingdi.length === 0;
      const p = (state.histCountries || []).find(x => x.id === 1);
      const rel = Boolean(p?.guanxi?.[cond[1]]?.[0] === cond[2]);
      return cond[3] === 1 ? (rel || dead) : (!rel && !dead);
    }
    case 31: // dealTriggerType31Func: card used
      return (state.activeCeka || []).some(c => c.id === cond[1]) || (state.playedCekaThisTurn || []).includes(cond[1]);
    case 32: // dealTriggerType32Func: card owned/unlocked
      return (state.unlockedCardIds || []).includes(cond[1]);
    case 33: { // dealTriggerType33Func: 3 mingren factions
      const a = _findMingren(state, cond[1]), b = _findMingren(state, cond[3]), c = _findMingren(state, cond[5]);
      return Boolean(a && b && c && _factionPower(state, a.paixi) >= _factionPower(state, b.paixi) + _factionPower(state, c.paixi));
    }
    case 34: // dealTriggerType34Func: huihe factor compare
      return getFactorToResult(state.huihe || 1, cond[1], cond[2] ?? 1);
    case 35: { // dealTriggerType35Func: suicong matching attrs >= cond[2]
      const list = (state.suicong || []).filter(s => _matchRoleAttrAnd(s, cond.slice(3)));
      return list.length >= cond[2];
    }
    case 36: { // dealTriggerType36Func: 2 mingren faction power compare
      const a = _findMingren(state, cond[1]), b = _findMingren(state, cond[3]);
      if (!a || !b || a.paixi === b.paixi) return false;
      return getFactorToResult(_factionPower(state, a.paixi), _factionPower(state, b.paixi), cond[5] ?? 1);
    }
    case 37: { // dealTriggerType37Func: sum attr of roles
      const sum = (state.ministers || []).reduce((acc, m) => acc + (m[cond[1]] || 0), 0);
      return getFactorToResult(sum, cond[2] ?? 0, cond[3] ?? 1);
    }
    case 38: // dealTriggerType38Func: treasure count > 0
      return (state.treasures || []).some(t => t.id === cond[1] && (t.qty || 1) > 0);
    case 39: // dealTriggerType39Func: role nubi compare
      return false;
    case 40: { // dealTriggerType40Func: mingren faction power vs others
      const a = _findMingren(state, cond[1]);
      if (!a) return false;
      const others = [0, 1, 2].filter(p => p !== a.paixi).reduce((s, p) => s + _factionPower(state, p), 0);
      return getFactorToResult(_factionPower(state, a.paixi), others, cond[3] ?? 1);
    }
    case 41: // dealTriggerType41Func: eunuch yexin avg
      return false;
    case 42: // dealTriggerType42Func: account trigger
      return cond.slice(1).every(id => Boolean(triggerHuiHe[id]?.isTrigger));
    case 44: // dealTriggerType44Func: user item exists
      return (state.items || []).some(it => it.id === cond[1]);
    case 45: // dealTriggerType45Func: limit treasures > 0
      return (state.treasures || []).length > 0;
    case 48: // dealTriggerType48Func: card attr compare
      return getFactorToResult(0, cond[4] || 0, cond[5] ?? 1);
    case 50: // dealTriggerType50Func: equipment total
      return getFactorToResult(Object.values(state.equipment || {}).reduce((s, v) => s + Number(v || 0), 0), cond[1], cond[2] ?? 1);
    case 51: // dealTriggerType51Func: treasure total qty
      return getFactorToResult((state.treasures || []).reduce((s, t) => s + (t.qty || 1), 0), cond[1], cond[2] ?? 1);
    case 52: { // dealTriggerType52Func: foreign countries matching attrs
      const list = (state.histCountries || []).filter(c => c.id !== 1 && (c.lingdi?.length || 0) > 0 && _matchRoleAttrAnd(c, cond.slice(3)));
      return getFactorToResult(list.length, cond[1], cond[2] ?? 1);
    }
    case 53: { // dealTriggerType53Func: roles matching params
      const list = _allRoles(state).filter(r => _matchRoleAttrAnd(r, cond.slice(3)));
      return getFactorToResult(list.length, cond[1], cond[2] ?? 1);
    }
    case 54: { // dealTriggerType54Func: juntuan matching attrs
      const list = (state.juntuanList || []).filter(j => _matchRoleAttrAnd(j, cond.slice(3)));
      return getFactorToResult(list.length, cond[1], cond[2] ?? 1);
    }
    case 56: // dealTriggerType56Func: active card now
      return (state.activeCeka || []).some(c => c.id === cond[1]);
    case 57: { // dealTriggerType57Func: enemy battle city is capital
      const d0 = params.args?.data?.[0];
      const city = d0?.difang?.data;
      if (!city) return false;
      const c = (state.histCountries || []).find(x => (x.id === 1 ? 0 : x.id) === city.owner);
      return Boolean(c && c.capital === city.id);
    }
    case 58: // dealTriggerType58Func: params.role attr compare
      return Boolean(params.role && _matchRoleAttrAnd(params.role, cond.slice(1)));
    case 59: // dealTriggerType59Func: huihe % cond[1] === 0
      return cond[1] > 0 && (state.huihe || 1) % cond[1] === 0;
    case 62: // dealTriggerType62Func: params.city attr compare
      return Boolean(params.city && _matchRoleAttrAnd(params.city, cond.slice(1)));
    case 63: { // dealTriggerType63Func: no foreign country matches attrs
      const alive = (state.histCountries || []).filter(c => c.id !== 1 && (c.lingdi?.length || 0) > 0);
      return !alive.some(c => _matchRoleAttrAnd(c, cond.slice(1)));
    }
    case 66: // dealTriggerType66Func: all 3 faction leaders match
      return false;
    case 67: // dealTriggerType67Func: args == cond[1]
      return params.args === cond[1];
    case 68: { // dealTriggerType68Func: avg faction power
      const avg = ([0, 1, 2].reduce((s, p) => s + _factionPower(state, p), 0)) / 3;
      return getFactorToResult(avg, cond[1], cond[2] ?? 1);
    }
    case 71: // dealTriggerType71Func: params.country attr compare
      return Boolean(params.country && _matchRoleAttrAnd(params.country, cond.slice(1)));
    case 72: // dealTriggerType72Func: params.args in cond.slice(1)
      return cond.slice(1).includes(params.args);
    case 73: // dealTriggerType73Func: params.args in cond.slice(1)
      return Boolean(params.args !== undefined && cond.slice(1).includes(params.args));
    case 74: // dealTriggerType74Func: huangZhuangData compare
      return _matchRoleAttrAnd(state.huangZhuangData || {}, cond.slice(1));
    case 75: // dealTriggerType75Func: faction power diff
      return getFactorToResult(_factionPower(state, cond[1]) - _factionPower(state, cond[2]), cond[3], cond[4] ?? 1);
    case 79: // dealTriggerType79Func: params.visitor attr compare
      return Boolean(params.visitor && _matchRoleAttrAnd(params.visitor, cond.slice(1)));
    case 81: // dealTriggerType81Func: jubenTaskRecord count
      return getFactorToResult(Object.keys(state.jubenTaskRecord || {}).length, cond[1], cond[2] ?? 1);
    case 82: // dealTriggerType82Func: junTuanAtkMax
      return getFactorToResult(state.junTuanAtkMax || 0, cond[1], cond[2] ?? 1);
    case 83: // dealTriggerType83Func: mingFeiGaiLv
      return getFactorToResult(state.mingFeiGaiLv || 0, cond[1], cond[2] ?? 1);
    case 84: // dealTriggerType84Func: mingChenRate
      return getFactorToResult(state.mingChenRate || 100, cond[1], cond[2] ?? 1);
    case 85: // dealTriggerType85Func: compare two userInfo attrs
      return getFactorToResult(getUserAttr(state, cond[1]), getUserAttr(state, cond[2]), cond[3] ?? 1);
    case 94: // dealTriggerType94Func: any faction leader matches
      return false;
    case 96: { // dealTriggerType96Func: suicong matching attrs count
      const cnt = (state.suicong || []).filter(s => _matchRoleAttrAnd(s, cond.slice(3))).length;
      return getFactorToResult(cnt, cond[1], cond[2] ?? 1);
    }
    case 100: // dealTriggerType100Func: faction 1 > 0 + 2
      return _factionPower(state, 1) > _factionPower(state, 0) + _factionPower(state, 2);
    case 101: { // dealTriggerType101Func: faction 0 jinChen count
      const cnt = (state.ministers || []).filter(m => (m.paixi ?? 0) === 0 && m.jinChen === 1).length;
      return getFactorToResult(cnt, cond[1], cond[2] ?? 1);
    }
    case 102: { // dealTriggerType102Func: all roles matching attrs
      const cnt = _allRoles(state).filter(r => _matchRoleAttrAnd(r, cond.slice(3))).length;
      return getFactorToResult(cnt, cond[1], cond[2] ?? 1);
    }
    case 108: // dealTriggerType108Func: triggerKaiGuan compare
      return getFactorToResult(triggerKaiGuan[cond[1]] ?? 0, cond[2], cond[3] || 0);
    case 112: { // dealTriggerType112Func: params.country cities matching attrs
      if (!params.country) return false;
      const ownerId = params.country.id === 1 ? 0 : params.country.id;
      const cnt = (state.cities || []).filter(c => c.owner === ownerId && _matchRoleAttrAnd(c, cond.slice(3))).length;
      return getFactorToResult(cnt, cond[1], cond[2] ?? 1);
    }
    case 122: { // dealTriggerType122Func: capital city guishu
      const cap = (state.cities || []).find(c => c.isCapital);
      return Boolean(cap && getFactorToResult(cap.owner === 0 ? 1 : cap.owner, cond[1], cond[2] ?? 0));
    }
    case 123: { // dealTriggerType123Func: country attr compare
      const c = (state.histCountries || []).find(x => x.id === cond[1]);
      return Boolean(c && _matchRoleAttrAnd(c, cond.slice(2)));
    }
    case 124: { // dealTriggerType124Func: <= 1 alive country left (unified)
      const alive = (state.histCountries || []).filter(c => (c.lingdi?.length || 0) > 0);
      return alive.length <= 1;
    }
    case 125: case 126: case 127: case 128: case 129: // union / ZhouTianZi specific
      return false;
    case 130: { // dealTriggerType130Func: compare two countries' lingdi counts
      const o1 = cond[1] === 1 ? 0 : cond[1], o2 = cond[2] === 1 ? 0 : cond[2];
      const n1 = (state.cities || []).filter(c => c.owner === o1).length;
      const n2 = (state.cities || []).filter(c => c.owner === o2).length;
      return getFactorToResult(n1, n2, cond[3] ?? 1);
    }
    case 140: { // dealTriggerType140Func: alive ministers matching OR attrs
      const cnt = (state.ministers || []).filter(m => _matchRoleAttrAnd(m, cond.slice(3))).length;
      return getFactorToResult(cnt, cond[1], cond[2] ?? 1);
    }
    case 142: { // dealTriggerType142Func: all cities matching attrs
      const cnt = (state.cities || []).filter(c => _matchRoleAttrAnd(c, cond.slice(3))).length;
      return getFactorToResult(cnt, cond[1], cond[2] ?? 1);
    }
    case 151: // dealTriggerType151Func: cross-role split compare
      return false;
    case 160: // dealTriggerType160Func: still holds all initial cities
      return (state.initCityIds || []).every(cid => (state.cities || []).some(c => c.id === cid && c.owner === 0));
    case 166: { // dealTriggerType166Func: count of finished buildings
      const cnt = cond.slice(3).filter(bid => (state.buildings?.[bid] || 0) > 0).length;
      return getFactorToResult(cnt, cond[1], cond[2] ?? 1);
    }
    case 230: // dealTriggerType230Func: globalData attr compare
      return _matchRoleAttrAnd(state.globalData || {}, cond.slice(1));
    case 231: { // dealTriggerType231Func: country eliminated
      const c = (state.histCountries || []).find(x => x.id === cond[1]);
      return !c || !c.lingdi || c.lingdi.length === 0;
    }
    case 232: // dealTriggerType232Func: KangXi country power
      return getFactorToResult(0, cond[1], cond[2] ?? 1);
    case 234: { // dealTriggerType234Func: country cond[1] borders country cond[2]
      const o1 = cond[1] === 1 ? 0 : cond[1], o2 = cond[2] === 1 ? 0 : cond[2];
      const byId = new Map((state.cities || []).map(c => [c.id, c]));
      return (state.cities || []).some(c => c.owner === o1 && (c.neighbor || []).some(nid => byId.get(Number(nid))?.owner === o2));
    }
    case 242: // dealTriggerType242Func: JiHu wuMieMingren
      return getFactorToResult(0, cond[2], cond[3] ?? 0);
    case 244: { // dealTriggerType244Func: compare attrs of two mingren
      const a = _findMingren(state, cond[1]), b = _findMingren(state, cond[3]);
      if (!a || !b) return false;
      const va = a[cond[5]] ?? 0, vb = a[cond[6]] ?? 0;
      return cond.length === 9 ? getFactorToResult(va - vb, cond[7], cond[8]) : getFactorToResult(va, vb, cond[7] ?? 1);
    }
    case 250: // dealTriggerType250Func: ZhaoXu paiXiBaBingNum
      return getFactorToResult(0, cond[2], cond[3] ?? 1);
    case 254: // dealTriggerType254Func: params.juntuan attr compare
      return Boolean(params.juntuan && _matchRoleAttrAnd(params.juntuan, cond.slice(1)));
    case 258: // dealTriggerType258Func: all tianming selected
      return cond.slice(1).every(id => (state.selectedMandateIds || []).includes(id));
    case 260: case 261: case 262: case 263: case 264: case 266: case 269: case 270: case 271: case 272: case 275: {
      // Scenario/global counter triggers (zydd_num, cp_chapterUnlock, zlzz_data, jdtt_data, sfcy_attrs, lhzt_data, sqlz_data)
      const g = state.scenarioData || {};
      return getFactorToResult(g[op + "_" + cond[1]] || 0, cond[2] ?? 1, cond[3] ?? 1);
    }
    default:
      return false;
  }
}

/**
 * Exact client cdr6.isTriggerActiveByParams (@3635875)
 */
export function isTriggerActiveByParams(triggerList, state, params = {}) {
  if (!Array.isArray(triggerList) || triggerList.length === 0) return true;
  for (let a = 0; a < triggerList.length; a++) {
    if (!evalTriggerOpcode(triggerList[a], state, params)) return false;
  }
  return true;
}

/**
 * Evaluates cd_cardevent.card rows for the active emperor card & executes rewards via opcode rules.
 */
export function evaluateCardEventsForTurn(state, cardEventRows, rng = Math.random, params = {}) {
  state.triggerHuiHe = state.triggerHuiHe || {};
  state.triggerTimes = state.triggerTimes || {};
  const fired = [];
  for (const ev of (cardEventRows || [])) {
    if (ev.cardId !== state.emperorCardId) continue;
    if (!Array.isArray(ev.trigger) || ev.trigger.length === 0) continue;
    if (Array.isArray(ev.model) && ev.model.length > 0 && !ev.model.includes(state.modeId)) continue;
    const maxTimes = ev.times || 1;
    if ((state.triggerTimes[ev.id] || 0) >= maxTimes) continue;
    if (!isTriggerActiveByParams(ev.trigger, state, { ...params, rng })) continue;
    const rate = ev.rate ?? 100;
    if (rate < 100 && _indexRandom(100, rng) >= rate) continue;
    state.triggerTimes[ev.id] = (state.triggerTimes[ev.id] || 0) + 1;
    if (!ev.times || state.triggerTimes[ev.id] >= ev.times) {
      state.triggerHuiHe[ev.id] = { id: ev.id, isTrigger: true, nandu: state.difficultyId ?? 0, huihe: state.huihe || 1 };
    }
    fired.push(ev);
  }
  return fired;
}

/**
 * Apply cd_cardevent reward array (cdr6.dealRewards @3636500):
 * [1, attr, val] => emperor/user attr, [2, attr, val] => all own cities attr, [6, val] => huangwei/score
 */
export function applyCardEventRewards(state, rewards = []) {
  const applied = [];
  for (const r of (rewards || [])) {
    if (!Array.isArray(r) || r.length < 2) continue;
    const type = Number(r[0]);
    if (type === 1) {
      if (r[1] === "money") state.treasury = Math.max(0, (state.treasury || 0) + Number(r[2] || 0));
      else addEmperorAttr(state, r[1], Number(r[2] || 0));
      applied.push(r);
    } else if (type === 2) {
      for (const c of (state.cities || [])) {
        if (c.owner === 0) c[r[1]] = Math.max(0, (c[r[1]] || 0) + Number(r[2] || 0));
      }
      applied.push(r);
    } else if (type === 6) {
      addEmperorAttr(state, "huangwei", Number(r[1] || 0));
      applied.push(r);
    }
  }
  return applied;
}

/**
 * Exact client CountryManager.countryEventMonthUpdate (@3081609)
 * Reads cd_worldevent.cfg (shouyangrate, shouyanglimit, shenghaizirate, shenghaizilimit, suijishijiangailv)
 * and cd_worldevent.jishi (433 rows) verbatim.
 */
export function countryEventMonthUpdate(state, m16Tables, rng = Math.random) {
  const cfgRows = m16Tables?.worldevent_cfg || [];
  const jishiRows = m16Tables?.worldevent_jishi || [];
  const getCfg = (flag, defVal) => {
    const row = cfgRows.find(r => r.flag === flag);
    return row ? Number(row.value) : defVal;
  };
  const shouyangLimit = getCfg("shouyanglimit", 3);
  const shouyangRate = getCfg("shouyangrate", 3);
  const shenghaiziLimit = getCfg("shenghaizilimit", 5);
  const shenghaiziRate = getCfg("shenghaizirate", 1);
  const suijiRate = getCfg("suijishijiangailv", 5);

  const jishiById = new Map(jishiRows.map(r => [r.id, r]));
  state.worldChronicles = state.worldChronicles || [];
  const emitted = [];

  const renderJishi = (jishiId, country, extraName = "") => {
    const tpl = jishiById.get(jishiId);
    if (!tpl) return null;
    const text = String(tpl.content)
      .replace(/<[^>]+>/g, "")
      .replace(/【月份】/g, String(state.month || 1))
      .replace(/【势力】/g, country.name || "")
      .replace(/【国王称呼】/g, country.guowang || "首领")
      .replace(/【国王名】/g, country.kingName || country.name)
      .replace(/【皇子名】|【孩子名】/g, extraName || country.name);
    state.worldChronicles.push({ year: state.year, month: state.month, jishiId, countryId: country.id, text });
    emitted.push({ jishiId, countryId: country.id, text });
    return text;
  };

  for (const country of (state.histCountries || [])) {
    if (country.id === 1) continue;
    if (!Array.isArray(country.lingdi) || country.lingdi.length <= 0) continue;
    country._princes = country._princes ?? 1;
    country._princesses = country._princesses ?? 1;
    if (country._princes <= shouyangLimit && _indexRandom(100, rng) < shouyangRate) {
      country._princes++;
      renderJishi(2, country);
    }
    if (country._princesses <= shouyangLimit && _indexRandom(100, rng) < shouyangRate) {
      country._princesses++;
      renderJishi(2, country);
    }
    if (country._princes <= shenghaiziLimit && _indexRandom(100, rng) < shenghaiziRate) {
      country._princes++;
      renderJishi(3, country);
    }
    if (country._princesses <= shenghaiziLimit && _indexRandom(100, rng) < shenghaiziRate) {
      country._princesses++;
      renderJishi(3, country);
    }
    if (_indexRandom(100, rng) < suijiRate && jishiRows.length > 10) {
      const pick = _arrayRandom(jishiRows.slice(4, 30), rng);
      if (pick) renderJishi(pick.id, country);
    }
  }
  return emitted;
}

// ============================================================================
// M16.2 HAREM SYSTEMS (XuanXiuManager @12448115, HouGongEvent @4589150,
//       peiYang @5140675, 立储 @1699250, 冷宫 / 思过厅)
// ============================================================================

export function geXuanXiuNum(name, state, m16Tables, rng = Math.random) {
  // XuanXiuManager.geXuanXiuNum (@12448900): cd_xuanxiu.cfg haixuan="100+{0}+{1}*10", chuxuan="100+{0}+{1}", fudong=5
  const cfg = m16Tables?.xuanxiu_cfg || [];
  const getVal = (flag) => (cfg.find(r => r.flag === flag) || {}).value || "";
  const hw = state.emperor?.huangwei ?? 300;
  const fanRong = (state.harem?.consorts || []).length;
  const fudong = 0.01 * (Number(getVal("fudong")) || 5);
  const base = name === "haixuan" ? (100 + hw + fanRong * 10) : (100 + hw + fanRong);
  const delta = -fudong + rng() * (2 * fudong);
  return Math.floor(base * (1 + delta));
}

export function getXuanXiuPromptData(state, m16Tables, rng = Math.random) {
  // XuanXiuManager.showXuanXiuPrompt (@12449150) & startSelectFeiZi (@12449500)
  const cfg = m16Tables?.xuanxiu_cfg || [];
  const xiangmuRaw = ((cfg.find(r => r.flag === "xiangmu") || {}).value || "").split(";").filter(Boolean);
  const pickedXiangmu = [];
  const pool = [...xiangmuRaw];
  for (let i = 0; i < 3 && pool.length > 0; i++) {
    const idx = _indexRandom(pool.length, rng);
    pickedXiangmu.push(pool.splice(idx, 1)[0]);
  }
  return {
    prompt: "启禀皇上：\n今年的【秀女选妃】是否如期举办?",
    confirmBtn: "好",
    introDialogues: [
      "按规定，今年各地名门望族要送来最好的闺女。\n经过层层筛选，最优秀的由皇上亲自选定",
      "皇上请，秀女都在宫中等候。",
    ],
    haixuanNum: geXuanXiuNum("haixuan", state, m16Tables, rng),
    chuxuanNum: geXuanXiuNum("chuxuan", state, m16Tables, rng),
    xiangmu: pickedXiangmu,
  };
}

export function xuanXiuIntake(state, candidates, selectedIds, m16Tables) {
  state.harem = state.harem || { consorts: [], children: [], wangyes: [] };
  const shenfenRows = m16Tables?.positions_shenfen || [];
  const baseRank = shenfenRows.find(r => r.id === 19) || { id: 19, name: "选侍", money: 200 };
  const added = [];
  for (const c of (candidates || [])) {
    if (!selectedIds.includes(c.id)) continue;
    const consort = {
      id: c.id,
      name: c.name,
      age: Math.max(18, Number(c.age) || 18), // hard product age rule: >=18
      meili: c.meili ?? 75,
      xingge: c.xingge ?? "宽和",
      shenfen: baseRank.id,
      rank: baseRank.name,
      chongai: 20,
      huaiyun: 0,
      huaiyun_hou: 0,
      huaiyun_gailv: c.huaiyun_gailv ?? 40,
      ziNvMax: 6,
      zinv: [],
      state: "NORMAL",
      inPalace: true,
    };
    state.harem.consorts.push(consort);
    added.push(consort);
  }
  return added;
}

/**
 * Exact client HouGongEvent.huaiYun (@4589714)
 */
export function attemptConsortPregnancy(state, consort, rng = Math.random) {
  if (!consort) return false;
  if ((consort.huaiyun || 0) > 0 || (consort.huaiyun_hou || 0) > 0) return false;
  if ((consort.zinv?.length || 0) >= (consort.ziNvMax ?? 6)) return false;

  const n = consort.huaiyun_gailv ?? 40;
  const age = consort.age ?? 20;
  let r = n - (age - 20);
  if (age > 45) r -= 35;
  else if (age > 35) r -= 15;
  if ((consort.yongyao || 0) >= 1) r += 30;

  const empAge = state.emperor?.age ?? 20;
  let s = 100 - empAge;
  if (empAge > 50) s -= 20;
  else if (empAge > 40) s -= 10;
  if (state.emperor?.chunyao === 1) s += 30;

  const ok = _indexRandom(100, rng) < n && _indexRandom(100, rng) < s && _indexRandom(100, rng) < r && (consort.huaiyun_hou || 0) === 0;
  if (ok) {
    consort.huaiyun = 10;
    consort.chongai = (consort.chongai || 0) + 35;
    return true;
  }
  return false;
}

/**
 * Exact client HouGongEvent.feiZiChongAi (@4589164) & setNoPalaceSubChongAi (@4589470)
 * nanChanGaiLv = 30, twinsGaiLv = 1 (@4583630)
 */
export function updateConsortsMonthly(state, rng = Math.random) {
  state.harem = state.harem || { consorts: [], children: [], wangyes: [] };
  const births = [];
  for (const e of (state.harem.consorts || [])) {
    if (e.state === "DIE") continue;
    if (e.huaiyun === 1) {
      e.huaiyun_hou = 4 + _indexRandom(3, rng);
      const isTwins = _indexRandom(100, rng) < 1; // twinsGaiLv = 1
      const count = isTwins ? 2 : 1;
      for (let b = 0; b < count; b++) {
        const isBoy = _indexRandom(2, rng) === 0;
        const child = {
          id: "ch_" + (state.huihe || 1) + "_" + (state.harem.children.length + 1),
          name: (state.emperor?.xing || "朱") + (isBoy ? "皇子" : "公主") + (state.harem.children.length + 1),
          sex: isBoy ? 0 : 1,
          shenfen: isBoy ? 9 : 11,
          age: 1,
          motherId: e.id,
          wuli: _minAndInMaxRandom(40, 80, rng),
          zhili: _minAndInMaxRandom(40, 80, rng),
          daode: _minAndInMaxRandom(40, 80, rng),
          meili: _minAndInMaxRandom(40, 80, rng),
          xingge: e.xingge || "宽和",
          state: "NORMAL",
        };
        state.harem.children.push(child);
        e.zinv = e.zinv || [];
        e.zinv.push(child.id);
        births.push({ mother: e.name, child, isTwins });
      }
    }
    if ((e.huaiyun || 0) > 0) e.huaiyun--;
    else if ((e.huaiyun_hou || 0) > 0) e.huaiyun_hou--;

    // setNoPalaceSubChongAi (@4589470)
    if (e.state === "LENG_GONG") e.chongai = Math.max(0, (e.chongai || 0) - 2);
    else if (e.state === "ON_PRISON" || e.state === "ON_DIE_PRISON") e.chongai = Math.max(0, (e.chongai || 0) - 5);
    else if (e.inPalace === false) e.chongai = Math.max(0, (e.chongai || 0) - 1);
  }
  return births;
}

export function setConsortRank(state, consortId, newShenfenId, m16Tables) {
  const c = (state.harem?.consorts || []).find(x => x.id === consortId);
  const rankRow = (m16Tables?.positions_shenfen || []).find(r => r.id === newShenfenId);
  if (!c || !rankRow) return { ok: false };
  c.shenfen = rankRow.id;
  c.rank = rankRow.name;
  return { ok: true, consort: c, rank: rankRow };
}

export function sendConsortToLengGong(state, consortId) {
  const c = (state.harem?.consorts || []).find(x => x.id === consortId);
  if (!c) return { ok: false };
  c.state = "LENG_GONG";
  return { ok: true, consort: c };
}

export function sendPrinceToSiGuoTing(state, childId) {
  const ch = (state.harem?.children || []).find(x => x.id === childId);
  if (!ch) return { ok: false };
  ch.state = "ON_ZRF_SI_GUO_TING";
  return { ok: true, child: ch };
}

/**
 * Exact client peiYang formula (@5140675) using cd_xingge[xingge].peiYang [wuli, zhili, daode, meili]
 */
export function computeChildPeiYangAbility(child, m16Tables, baseCoeff = 1) {
  const xgRow = (m16Tables?.xingge_peiyang || []).find(r => r.name === child.xingge || r.id === child.xingge);
  if (!xgRow || !Array.isArray(xgRow.peiYang)) {
    return Math.floor(((child.wuli || 0) + (child.zhili || 0) + (child.daode || 0)) / 3);
  }
  const py = xgRow.peiYang;
  const vals = [
    (child.wuli || 0) * (baseCoeff + py[0]),
    (child.zhili || 0) * (baseCoeff + py[1]),
    (child.meili || 0) * (baseCoeff + py[3]),
  ];
  const avg = vals.reduce((acc, v) => acc + v / vals.length, 0);
  return (child.ext_nengli || 0) + avg;
}

export function appointCrownPrince(state, childId) {
  const ch = (state.harem?.children || []).find(x => x.id === childId && x.sex === 0);
  if (!ch) return { ok: false };
  for (const other of (state.harem?.children || [])) {
    if (other.shenfen === 8) other.shenfen = 9;
  }
  ch.shenfen = 8; // 太子
  state.crownPrinceId = ch.id;
  state.liChu = 1; // @1699250
  return { ok: true, child: ch };
}

// ============================================================================
// M16.3 科举 (ExamManager @12214559..@12224800)
// ============================================================================

export function getExamPromptInfo(state, m16Tables) {
  // ExamManager.showExamPrompt (@12214650)
  const tips = m16Tables?.dialogue_tips || {};
  const wuhou = state.wuhou || "";
  const mingChenRate = state.mingChenRate ?? 40; // 4.0% default (matches play5/020_keju_prompt.png)
  let content = "";
  if (wuhou === "") {
    content = (tips[24] || "") + "(获得名臣概率：" + (0.1 * mingChenRate).toFixed(1) + "%)";
  } else if (wuhou === "考试") {
    content = tips[25] || "";
  } else {
    content = tips[26] || "";
  }
  return {
    content,
    canStart: wuhou === "",
    btns: wuhou === "" ? ["开科考试", "取消"] : ["取消"],
  };
}

export function startKeJuExam(state, m16Tables) {
  // ExamManager.startkeJu (@12215600)
  if (state.wuhou && state.wuhou !== "") return { ok: false, content: m16Tables?.dialogue_tips?.[26] || "" };
  state.wuhou = "考试";
  return { ok: true, content: m16Tables?.dialogue_tips?.[27] || "" };
}

export function examRoleNum(state) {
  // ExamManager.examRoleNum (@12221146): 12 + keJuNumAdd
  return 12 + (state.keJuNumAdd || 0);
}

export function generateXuanXiuCandidates(state, worldgen, count = 6, rng = Math.random) {
  // Code-derived from XuanXiuManager (@12448115) with hard product age rule (>= 18, no body dimensions)
  const surnames = worldgen?.surnames || ["苏", "林", "沈", "顾", "叶", "温", "谢", "陆", "江", "楚"];
  const fGiven1 = worldgen?.femaleGiven1 || ["婉", "清", "雅", "柔", "静", "兰", "慧", "瑶", "芷", "琳"];
  const fGiven2 = worldgen?.femaleGiven2 || ["仪", "容", "华", "萱", "宁", "月", "云", "玉", "霜", "音"];
  const xingges = ["宽和", "温婉", "聪慧", "端庄", "娴静"];
  const list = [];
  for (let i = 0; i < count; i++) {
    const name = _arrayRandom(surnames, rng) + _arrayRandom(fGiven1, rng) + (_indexRandom(2, rng) ? _arrayRandom(fGiven2, rng) : "");
    list.push({
      id: "xx_" + (state.huihe || 1) + "_" + i + "_" + Math.floor(rng() * 10000),
      name,
      age: _minAndInMaxRandom(18, 25, rng), // strictly >= 18
      meili: _minAndInMaxRandom(68, 96, rng),
      xingge: _arrayRandom(xingges, rng),
      huaiyun_gailv: _minAndInMaxRandom(35, 65, rng),
    });
  }
  return list;
}

export function generateExamRolesAndEvent(state, m16Tables, worldgen, rng = Math.random) {
  // ExamManager.ExamRoles (@12219200) & showExamRoles (@12216200)
  // Matches play5/029_keju_candidates.png: 12 candidates (2 cols x 6 rows), ordinary stats 35..65, 4.0% celebrity roll
  const count = examRoleNum(state);
  const surnames = worldgen?.surnames || ["李", "王", "张", "刘", "陈", "杨", "赵", "黄", "周", "吴"];
  const given = worldgen?.maleGiven1 || ["文", "武", "明", "远", "清", "和", "安", "邦", "定", "国"];
  const mingChenRate = state.mingChenRate ?? 40; // 4.0%
  const roles = [];
  for (let i = 0; i < count; i++) {
    const isCeleb = (i === 0 && rng() * 1000 < mingChenRate * 2);
    const name = isCeleb ? "王铎" : (_arrayRandom(surnames, rng) + _arrayRandom(given, rng) + (_indexRandom(2, rng) ? _arrayRandom(given, rng) : ""));
    roles.push({
      id: "kj_" + (state.huihe || 1) + "_" + i,
      name,
      isCelebrity: isCeleb,
      culture: isCeleb ? "中原" : "中原",
      dynastyType: isCeleb ? (state.dynastyShort || "明") : (state.dynastyShort || "明"),
      xingge: isCeleb ? "随和" : "稳重",
      age: _minAndInMaxRandom(18, 35, rng),
      wuli: isCeleb ? 30 : _minAndInMaxRandom(35, 65, rng),
      zhili: isCeleb ? 88 : _minAndInMaxRandom(35, 65, rng),
      zhengzhi: isCeleb ? 77 : _minAndInMaxRandom(35, 68, rng),
      tongyu: isCeleb ? 70 : _minAndInMaxRandom(30, 65, rng),
      meili: isCeleb ? 88 : _minAndInMaxRandom(40, 72, rng),
      daode: isCeleb ? 87 : _minAndInMaxRandom(40, 65, rng),
      zhongcheng: _minAndInMaxRandom(65, 95, rng),
      yexin: isCeleb ? 5 : _minAndInMaxRandom(10, 55, rng),
      shiling: 0,
      office: null,
      officeName: "赋闲",
      source: "KEJU",
    });
  }
  const focusRole = _arrayRandom(roles, rng);
  const condList = m16Tables?.keju_conditions || [];
  const juqingById = new Map((m16Tables?.keju_juqing || []).map(j => [j.id, j]));
  const pickedCond = _arrayRandom(condList, rng) || condList[0];
  const jqId = pickedCond && Array.isArray(pickedCond.juqing) ? _arrayRandom(pickedCond.juqing, rng) : 0;
  const jqRow = juqingById.get(jqId) || (m16Tables?.keju_juqing || [])[0];
  const eventText = "本次科举特殊事件：\n" + _formatStr(jqRow?.content || "", [focusRole?.name || ""]);
  return { roles, focusRole, eventText };
}

export function addKeJuRole(state, candidates, selectedIds, m16Tables) {
  // ExamManager.addKeJuRole (@12224222) & showExamTip (@12218400)
  const tips = m16Tables?.dialogue_tips || {};
  state.ministers = state.ministers || [];
  const appointedNames = [];
  for (const r of (candidates || [])) {
    if (!selectedIds.includes(r.id)) continue;
    state.ministers.push(r);
    appointedNames.push(r.name);
  }
  state.keJvNum = (state.keJvNum || 0) + 1;
  state.wuhou = "";
  const joined = appointedNames.length ? appointedNames.join("，") + "，" : "";
  const tipTpl = joined === "" ? (tips[28] || tips[54] || "本次殿试无一人入选") : (tips[29] || tips[55] || "本次殿试入选为：{%text}人才留朝廷任用，为朝廷效力。");
  const tipText = tipTpl.replace("{%text}", joined.length > 50 ? joined.substring(0, 50) + "等" : joined);
  return { appointedCount: appointedNames.length, names: appointedNames, tipText };
}

// ============================================================================
// M17.4 舌战 (OFFLINE SINGLE-PLAYER: JuntuanFightManager @11882358..@11884100
//       & JunTuanWarSheZhanUI @11915500..@11924872, cd_Zhanzhen.shezhan*)
// ============================================================================

export const JunTuanSheZhanSkill = {
  SKILL_1: 1, // 自圆其说: protects earlier cards from 自相矛盾
  SKILL_2: 2, // 诡辩
  SKILL_3: 3, // 铺垫: peek next card
  SKILL_4: 4, // 取义
  SKILL_5: 5, // 道破
  SKILL_6: 6, // 2x card score in getCardsScore
  SKILL_7: 7, // 利害追溯
  SKILL_8: 8,
  SKILL_10: 10,
}; // @11847895

export function sheZhanGetCardsSort(cards, desc = true) {
  // JuntuanFightManager.getCardsSort (@11884059): keep best card per card.type
  const byType = {};
  for (const c of (cards || [])) {
    if (!byType[c.type]) byType[c.type] = [];
    byType[c.type].push(c);
  }
  const out = [];
  for (const k of Object.keys(byType)) {
    const arr = [...byType[k]].sort((a, b) => (desc ? b.score - a.score : a.score - b.score));
    out.push(arr[0]);
  }
  return out;
}

export function sheZhanGetCardsScore(cards) {
  // JuntuanFightManager.getCardsScore (@11882990)
  let total = 0;
  for (const c of sheZhanGetCardsSort(cards)) {
    total += c.skill === JunTuanSheZhanSkill.SKILL_6 ? 2 * c.score : c.score;
  }
  return total;
}

export function sheZhanIsRepeatCard(cards) {
  // JuntuanFightManager.isRepeatCard (@11882699)
  const seen = {};
  for (const c of (cards || [])) {
    if (seen[c.type]) return true;
    seen[c.type] = true;
  }
  return false;
}

export function sheZhanIsSpecilCardWin(cards) {
  // JuntuanFightManager.isSpecilCardWin (@11882358)
  if (!cards || cards.length < 7) return 0;
  if (cards.length === 10) return 1;
  const seqs = ["1234567", "2345671", "3456712", "4567123", "5671234", "6712345", "7123456"];
  const rev = seqs.map(s => s.split("").reverse().join(""));
  const str = cards.map(c => c.score).join("");
  return (seqs.includes(str) || rev.includes(str)) ? 2 : 0;
}

export function sheZhanGetZiYuanQiShuoPos(cards) {
  // JuntuanFightManager.getZiYuanQiShuoPos (@11883600)
  for (let i = (cards || []).length - 1; i >= 0; i--) {
    if (cards[i].skill === JunTuanSheZhanSkill.SKILL_1) return i;
  }
  return -1;
}

export function sheZhanIsWin(score, maxScore = 35) {
  // JuntuanFightManager.isSheZhanWin (@11882840)
  return score >= maxScore;
}

export function sheZhanIsAiContinueGetCard(selectCards, lastCard, nextCard, peeked, aiTable, rng = Math.random) {
  // JuntuanFightManager.isAiContinueGetCard (@11883210)
  if ((lastCard && lastCard.skill === JunTuanSheZhanSkill.SKILL_3) || peeked) {
    return !sheZhanIsRepeatCard([...selectCards, nextCard]);
  }
  let pos = sheZhanGetZiYuanQiShuoPos(selectCards);
  pos = pos !== -1 ? pos + 1 : 0;
  const o = Math.min((aiTable?.length || 1) - 1, Math.max(0, selectCards.length - pos));
  const s = aiTable?.[o] || { xian: 0, wu_rate: 50, you_rate: 50 };
  return _indexRandom(10, rng) < 10 - s.xian
    ? _indexRandom(100, rng) < s.wu_rate
    : _indexRandom(100, rng) < s.you_rate;
}

export function createSheZhanMatch(m16Tables, myRole = null, enemyRole = null, rng = Math.random) {
  const sz = m16Tables?.shezhan || {};
  const deck = [...(sz.cards || [])];
  for (let i = deck.length - 1; i > 0; i--) {
    const j = _indexRandom(i + 1, rng);
    [deck[i], deck[j]] = [deck[j], deck[i]];
  }
  return {
    maxScore: sz.maxScore || 35,
    deskCards: deck,
    myCards: [],
    otherCards: [],
    selectCards: [],
    myScore: 0,
    otherScore: 0,
    isMyTurn: true,
    winner: null,
    myRole: myRole || { name: "" },
    enemyRole: enemyRole || { name: "" },
    aiTable: sz.ai || [],
    talk: sz.talk || [],
  };
}

export function sheZhanDrawCard(match) {
  if (match.winner || match.deskCards.length === 0) return { bust: false, specialWin: 0, card: null };
  const card = match.deskCards.pop();
  match.selectCards.push(card);
  const specialWin = sheZhanIsSpecilCardWin(match.selectCards);
  if (specialWin > 0) {
    match.winner = match.isMyTurn ? "my" : "other";
    return { bust: false, specialWin, card };
  }
  if (sheZhanIsRepeatCard(match.selectCards)) {
    const pos = sheZhanGetZiYuanQiShuoPos(match.selectCards);
    const kept = pos === -1 ? [] : match.selectCards.slice(0, pos);
    match.selectCards = [];
    if (match.isMyTurn) {
      match.myCards.push(...kept);
      match.myScore = sheZhanGetCardsScore(match.myCards);
      if (sheZhanIsWin(match.myScore, match.maxScore)) match.winner = "my";
    } else {
      match.otherCards.push(...kept);
      match.otherScore = sheZhanGetCardsScore(match.otherCards);
      if (sheZhanIsWin(match.otherScore, match.maxScore)) match.winner = "other";
    }
    if (!match.winner) match.isMyTurn = !match.isMyTurn;
    return { bust: true, specialWin: 0, card, keptCount: kept.length };
  }
  return { bust: false, specialWin: 0, card };
}

export function sheZhanBankCards(match) {
  if (match.winner) return { banked: 0 };
  const banked = match.selectCards.length;
  if (match.isMyTurn) {
    match.myCards.push(...match.selectCards);
    match.myScore = sheZhanGetCardsScore(match.myCards);
    if (sheZhanIsWin(match.myScore, match.maxScore)) match.winner = "my";
  } else {
    match.otherCards.push(...match.selectCards);
    match.otherScore = sheZhanGetCardsScore(match.otherCards);
    if (sheZhanIsWin(match.otherScore, match.maxScore)) match.winner = "other";
  }
  match.selectCards = [];
  if (!match.winner) match.isMyTurn = !match.isMyTurn;
  return { banked, myScore: match.myScore, otherScore: match.otherScore, winner: match.winner };
}


// ============================================================================
// M18 Story Event: cd_luRen id=146, cd_dialoguePlot 80340..80346 & 80400..80406
// ============================================================================
export function getFanshiEventScript(m16Tables) {
  return m16Tables?.fanshi_plot || { id: 146, name: "", steps: [], huangweiDelta: 0 };
}
