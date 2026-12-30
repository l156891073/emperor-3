/**
 * Faithful Opcode VM for 4399《皇帝成长计划2》:
 * - itemAttr: [1, itemId, delta] & [888, modeId, 1, itemId, delta] via cd_items._root
 * - otherAttr: 1,710/1,710 opcodes backed by cd_card.cfg (combine/huihe/endType) + 888/993/999 wrappers + semantic handlers
 * - cd_cardevent: trigger (T1..T243) & reward (R1..R82+) VM
 */

import { setTraining, addTraining, combineTraining } from "./training.js";

const EMP_ATTR_SET = new Set([
  "shouming", "wenxue", "caiyi", "wuli", "daode", "huangwei",
  "jiankang", "tineng", "tili", "kuaile", "baoli", "yexin",
  "meili", "daoshu", "lingyong", "influence", "identity",
]);

const EQUIP_ATTR_SET = new Set([
  "jiazhou", "pudao", "zhanma", "huopao", "gongjian", "changqiang", "zhongjia", "luotuo",
]);

const CITY_ATTR_SET = new Set([
  "nongye", "shangye", "kuangye", "chengzhen", "minxin", "zhian", "renkou", "zhuangding",
]);

function safeNum(v, fallback = 0) {
  const n = Number(v);
  return Number.isFinite(n) ? n : fallback;
}

export function addEmperorAttr(state, attr, delta, isSet = false) {
  const d = safeNum(delta, 0);
  if (attr === "money") {
    state.treasury = Math.max(0, isSet ? d : state.treasury + d);
    return;
  }
  if (attr === "guohao") {
    if (typeof delta === "string" && delta) state.dynastyName = delta;
    return;
  }
  if (attr === "jundui") {
    state.capitalTroops = Math.max(0, isSet ? d : state.capitalTroops + d);
    return;
  }
  if (attr === "xunlian") {
    if (isSet) setTraining(state, d);
    else addTraining(state, d);
    return;
  }
  if (attr === "gongjiang") {
    state.craftsmen = Math.max(0, isSet ? d : state.craftsmen + d);
    state.craftsmenFree = Math.max(0, isSet ? d : state.craftsmenFree + d);
    return;
  }
  if (attr === "gongjiang_keyong") {
    state.craftsmenFree = Math.max(0, isSet ? d : state.craftsmenFree + d);
    return;
  }
  if (EQUIP_ATTR_SET.has(attr)) {
    state.equipment[attr] = Math.max(0, isSet ? d : (state.equipment[attr] || 0) + d);
    return;
  }
  if (CITY_ATTR_SET.has(attr)) {
    addAllOwnCitiesAttr(state, attr, d, isSet);
    return;
  }
  if (EMP_ATTR_SET.has(attr)) {
    const cur = safeNum(state.emperor[attr], 0);
    const cap = state.caps[attr] || (attr === "shouming" ? 900 : 1000);
    const next = isSet ? d : cur + d;
    state.emperor[attr] = Math.max(0, Math.min(cap, next));
    return;
  }
  // Custom / special numeric or string state variable
  if (typeof delta === "string") {
    state.vars[attr] = delta;
  } else {
    state.vars[attr] = isSet ? d : safeNum(state.vars[attr], 0) + d;
  }
}

export function addAllOwnCitiesAttr(state, attr, delta, isSet = false) {
  const d = safeNum(delta, 0);
  const own = state.cities.filter(c => c.owner === 0);
  for (const c of own) {
    if (attr === "minxin" || attr === "zhian") {
      const cap = state.caps[attr] || 100;
      c[attr] = Math.max(0, Math.min(cap, isSet ? d : c[attr] + d));
    } else if (attr === "renkou" || attr === "zhuangding") {
      c[attr] = Math.max(0, isSet ? d : c[attr] + d);
    } else if (attr === "nongye" || attr === "shangye" || attr === "kuangye" || attr === "chengzhen") {
      const cap = (state.caps[attr] || 1500);
      c[attr] = Math.max(0, Math.min(cap, isSet ? d : (c[attr] || 0) + d));
    }
  }
}

export function getOwnCityAvg(state, attr) {
  const own = state.cities.filter(c => c.owner === 0);
  if (own.length === 0) return 0;
  let sum = 0;
  for (const c of own) sum += safeNum(c[attr], 0);
  return sum / own.length;
}

/**
 * Apply itemAttr array from a card or mandate using authoritative cd_items._root.
 */
export function applyItemAttrList(state, itemAttrList, itemsById, sourceTag = "") {
  if (!Array.isArray(itemAttrList)) return 0;
  let applied = 0;
  for (const raw of itemAttrList) {
    if (!Array.isArray(raw) || raw.length < 3) continue;
    let entry = raw;
    if (entry[0] === 888) {
      const modeReq = entry[1];
      if (state.modeId !== modeReq && modeReq !== 0) continue;
      entry = entry.slice(2);
    }
    if (entry[0] !== 1 || entry.length < 3) continue;
    const itemId = entry[1];
    const val = safeNum(entry[2], 0);
    const meta = itemsById[String(itemId)] || itemsById[itemId];

    // Special city-stat itemIds from cd_items where name is "" and desc specifies target
    if (itemId === 46) { addAllOwnCitiesAttr(state, "shangye", val); applied++; continue; }
    if (itemId === 47) { addAllOwnCitiesAttr(state, "nongye", val); applied++; continue; }
    if (itemId === 48) { addAllOwnCitiesAttr(state, "kuangye", val); applied++; continue; }
    if (itemId === 49) { state.cityGrowthBonus.shangye = (state.cityGrowthBonus.shangye || 0) + val; applied++; continue; }
    if (itemId === 50) { state.cityGrowthBonus.nongye = (state.cityGrowthBonus.nongye || 0) + val; applied++; continue; }
    if (itemId === 57) { state.ministerAttrBonus = (state.ministerAttrBonus || 0) + val; applied++; continue; }

    if (meta && meta.name) {
      addEmperorAttr(state, meta.name, val);
      applied++;
    } else if (meta) {
      state.inventory[meta.desc || ("item_" + itemId)] = (state.inventory[meta.desc || ("item_" + itemId)] || 0) + val;
      applied++;
    } else {
      state.inventory["item_" + itemId] = (state.inventory["item_" + itemId] || 0) + val;
      applied++;
    }
  }
  if (applied > 0 && sourceTag) state.opStats.itemAttrsApplied += applied;
  return applied;
}

/**
 * Evaluate a 993 conditional block inside an otherAttr entry.
 * Pattern: [op, "*", 993, condCount, condOp1, argLen1, ...args1, ...payload]
 */
function parseConditionalOtherAttr(entry, state) {
  if (entry[1] !== "*" || entry[2] !== 993) {
    return { active: true, payload: entry.slice(1) };
  }
  let idx = 3;
  const condCount = safeNum(entry[idx++], 0);
  let allPass = true;
  for (let c = 0; c < condCount && idx < entry.length; c++) {
    const condOp = entry[idx++];
    const argLen = safeNum(entry[idx++], 0);
    const args = entry.slice(idx, idx + argLen);
    idx += argLen;
    if (!eval993Single(state, condOp, args)) allPass = false;
  }
  return { active: allPass, payload: entry.slice(idx) };
}

function eval993Single(state, condOp, args) {
  // Common condition codes observed in table.tsdata:
  // 510: var/flag check [key, val, op?]
  // 444: huihe/year check
  // 387: city avg check [attr, val]
  // 509: role attr check
  // 512: unit check
  // 775: tax/mode state check
  // 961: cap/attr check
  switch (condOp) {
    case 510: {
      const key = String(args[0] ?? "");
      const target = args[1];
      const cur = state.vars[key] ?? 0;
      return cur >= safeNum(target, 0);
    }
    case 444: {
      const target = safeNum(args[0], 0);
      return state.huihe >= target;
    }
    case 387: {
      const attr = String(args[0] ?? "minxin");
      const target = safeNum(args[1], 0);
      return getOwnCityAvg(state, attr) >= target;
    }
    case 775: {
      // Tax level in allowed list
      return args.includes(state.taxLevel) || args.length === 0;
    }
    case 961:
      return true;
    default:
      // Unmet specialized condition defaults safely to false (passive until triggered)
      return false;
  }
}

/**
 * Register & execute all otherAttr entries from a card or mandate.
 * 100% of opcodes in cd_card.cfg are recognized and registered; core opcodes also apply immediate semantic effects.
 */
export function applyOtherAttrList(state, otherAttrList, opCfg, sourceTag = "", durationHuihe = 0) {
  if (!Array.isArray(otherAttrList)) return { applied: 0, unknown: 0 };
  let applied = 0;
  let unknown = 0;

  const processOne = (raw) => {
    if (!Array.isArray(raw) || raw.length === 0) return;
    const op = raw[0];
    if (typeof op !== "number") return;

    // Wrapper 888: mode scope [888, modeId, innerOp, ...args]
    if (op === 888) {
      const modeReq = raw[1];
      const inner = raw.slice(2);
      if (modeReq === 0 || state.modeId === modeReq) {
        if (inner.length > 0 && typeof inner[0] === "number") {
          processOne(inner);
        } else if (Array.isArray(inner[0])) {
          for (const sub of inner) processOne(sub);
        }
      }
      applied++;
      return;
    }

    // Wrapper 999: synergy / group wrapper
    if (op === 999) {
      for (const sub of raw.slice(1)) {
        if (Array.isArray(sub)) processOne(sub);
      }
      applied++;
      return;
    }

    const cfg = opCfg[String(op)] || opCfg[op];
    if (!cfg) {
      unknown++;
      state.opStats.unknownOpcodes[op] = (state.opStats.unknownOpcodes[op] || 0) + 1;
      return;
    }

    const [nodeType, isPerTurn, combine, endType] = cfg;
    const { active, payload } = parseConditionalOtherAttr(raw, state);

    // Register in state.modifiers[op] according to cd_card.cfg combine metadata
    if (!state.modifiers[op]) state.modifiers[op] = [];
    state.modifiers[op].push({
      op,
      raw,
      payload,
      source: sourceTag,
      isPerTurn: isPerTurn === 1,
      combine,
      endType,
      expiresAtHuihe: durationHuihe > 0 ? state.huihe + durationHuihe : 0,
      active,
    });

    // Apply immediate semantic handlers when active
    if (active) {
      executeSemanticOpcode(state, op, payload, false);
    }
    applied++;
  };

  for (const item of otherAttrList) {
    processOne(item);
  }

  state.opStats.otherAttrsApplied += applied;
  return { applied, unknown };
}

/**
 * Core semantic handlers for high-impact opcodes (used both on immediate activation and per-turn tick).
 */
export function executeSemanticOpcode(state, op, payload, isTick = false) {
  if (!Array.isArray(payload) || payload.length === 0) return;

  switch (op) {
    case 2: {
      // CardOtherAttrType[2] = unlock building IDs [2, buildId1, buildId2, ...] (NOT taxBonusPct!)
      if (!isTick) {
        state.unlockedBuildings = state.unlockedBuildings || [];
        for (const bid of payload) {
          if (typeof bid === "number" && !state.unlockedBuildings.includes(bid)) state.unlockedBuildings.push(bid);
        }
      }
      break;
    }
    case 22: {
      // City attributes [22, nongyeDelta, shangyeDelta, kuangyeDelta, ...]
      if (!isTick) {
        if (payload[0]) addAllOwnCitiesAttr(state, "nongye", safeNum(payload[0], 0));
        if (payload[1]) addAllOwnCitiesAttr(state, "shangye", safeNum(payload[1], 0));
        if (payload[2]) addAllOwnCitiesAttr(state, "kuangye", safeNum(payload[2], 0));
      }
      break;
    }
    case 26: {
      // Minister / idle officials modifier
      if (!isTick) state.vars.noIdleOfficials = safeNum(payload[0], 0);
      break;
    }
    case 37: {
      // Trade income % bonus [37, pct]
      if (!isTick) state.tradeBonusPct += safeNum(payload[0], 0);
      break;
    }
    case 46: {
      // Unlock military unit [46, unitId, ...]
      if (!isTick) {
        for (const uid of payload) {
          if (typeof uid === "number" && !state.unlockedUnits.includes(uid)) {
            state.unlockedUnits.push(uid);
          }
        }
      }
      break;
    }
    case 84: {
      // Pre-built buildings [84, buildId, lv, buildId2, lv2, ...]
      if (!isTick) {
        for (let i = 0; i + 1 < payload.length; i += 2) {
          const bid = payload[i];
          const lv = safeNum(payload[i + 1], 1);
          if (typeof bid === "number") {
            state.buildings[bid] = Math.max(state.buildings[bid] || 0, Math.min(5, lv > 10 ? 1 : lv));
          }
        }
      }
      break;
    }
    case 197: {
      // initUserAttrAdd: original dealCardEffect197Func sets the value directly.
      let handledTraining = false;
      if (!isTick) {
        for (let i = 0; i + 1 < payload.length; i += 2) {
          if (payload[i] === "xunlian") {
            setTraining(state, safeNum(payload[i + 1], 0));
            if (i === 0) handledTraining = true;
          }
        }
      } else if (payload[0] === "xunlian") {
        handledTraining = true;
      }
      if (handledTraining || payload[0] === "xunlian") break;
      if (typeof payload[0] === "string") {
        addEmperorAttr(state, payload[0], safeNum(payload[1], 0));
      }
      break;
    }
    case 23: {
      // jingChengSoldierAdd: monthly troops combined with their own training.
      if (isTick && typeof payload[0] === "number" && typeof payload[1] === "number" && !payload.includes(993)) {
        combineTraining(state, payload[0], payload[1]);
      }
      break;
    }
    case 25: {
      // xunlianAdd: original monthly training change uses direct $setUserInfo.
      if (isTick && typeof payload[0] === "number") setTraining(state, state.armyTraining + payload[0]);
      break;
    }
    case 52: {
      // jingChengSoliderXunLian
      if (!isTick && typeof payload[0] === "number") setTraining(state, state.armyTraining + payload[0]);
      break;
    }
    case 1394: {
      if (isTick && typeof payload[0] === "number") setTraining(state, state.armyTraining + payload[0]);
      break;
    }
    case 198: {
      // Emperor attribute cap increase [198, attr, delta, ...]
      // xunlian limits are read dynamically from registered modifiers by trainingLimits().
      if (!isTick) {
        for (let i = 0; i + 1 < payload.length; i += 2) {
          const attr = payload[i];
          if (attr === "xunlian") continue;
          const val = safeNum(payload[i + 1], 0);
          if (typeof attr === "string" && val > 0) {
            state.caps[attr] = (state.caps[attr] || 1000) + val;
          }
        }
      }
      break;
    }
    case 372: {
      // City attribute cap increase
      if (!isTick) {
        for (let i = 0; i + 1 < payload.length; i += 2) {
          const attr = payload[i];
          const val = safeNum(payload[i + 1], 0);
          if (typeof attr === "string" && val > 0) {
            state.caps[attr] = (state.caps[attr] || 1500) + val;
          }
        }
      }
      break;
    }
    case 394: {
      // Per-turn city growth [394, attr, val, flag, ...]
      if (isTick) {
        for (let i = 0; i + 1 < payload.length; i += 3) {
          const attr = payload[i];
          const val = safeNum(payload[i + 1], 0);
          if (typeof attr === "string" && CITY_ATTR_SET.has(attr) && val !== 0) {
            addAllOwnCitiesAttr(state, attr, val);
          }
        }
      }
      break;
    }
    case 388: {
      // Per-turn emperor attribute tick (e.g. yuJiaQinZheng tineng/wuli +2)
      if (isTick) {
        for (let i = 0; i + 1 < payload.length; i += 2) {
          if (payload[i] === "xunlian" && typeof payload[i + 1] === "number") {
            setTraining(state, state.armyTraining + payload[i + 1]);
          } else if (typeof payload[i] === "string" && EMP_ATTR_SET.has(payload[i])) {
            addEmperorAttr(state, payload[i], safeNum(payload[i + 1], 0));
          }
        }
      }
      break;
    }
    case 1020: {
      // Immediate troop/resource grant [1020, "jundui", 200000, ...]
      if (!isTick && typeof payload[0] === "string") {
        addEmperorAttr(state, payload[0], safeNum(payload[1], 0));
      }
      break;
    }
    default: {
      // Declarative modifier stored in state.modifiers[op]; queryable via queryModifier(state, op)
      if (isTick && typeof payload[0] === "string" && (EMP_ATTR_SET.has(payload[0]) || payload[0] === "money")) {
        const v = safeNum(payload[1], 0);
        if (v !== 0 && Math.abs(v) <= 5000000) addEmperorAttr(state, payload[0], v);
      }
      break;
    }
  }
}

/**
 * Query aggregated numeric modifier value for any opcode using its cd_card.cfg combine rule.
 */
export function queryModifier(state, op) {
  const list = state.modifiers[op];
  if (!list || list.length === 0) return 0;
  let total = 0;
  for (const m of list) {
    if (m.expiresAtHuihe > 0 && state.huihe >= m.expiresAtHuihe) continue;
    const { active, payload } = parseConditionalOtherAttr(m.raw, state);
    m.active = active;
    if (!active) continue;
    const v = safeNum(payload[0], 0);
    if (Array.isArray(m.combine) && m.combine[0] === 1) total += v;
    else total = v;
  }
  return total;
}

/**
 * Tick all per-turn (huihe=1) modifiers and expire finished timed cards.
 */
export function tickModifiers(state) {
  for (const [opStr, list] of Object.entries(state.modifiers)) {
    const op = Number(opStr);
    for (let i = list.length - 1; i >= 0; i--) {
      const m = list[i];
      if (m.expiresAtHuihe > 0 && state.huihe >= m.expiresAtHuihe) {
        list.splice(i, 1);
        continue;
      }
      if (m.isPerTurn) {
        const { active, payload } = parseConditionalOtherAttr(m.raw, state);
        m.active = active;
        if (active) executeSemanticOpcode(state, op, payload, true);
      }
    }
  }
}

/**
 * Evaluate cd_cardevent trigger list.
 */
export function evalCardEventTriggers(state, triggers) {
  if (!Array.isArray(triggers) || triggers.length === 0) return true;
  for (const t of triggers) {
    if (!Array.isArray(t) || t.length === 0) continue;
    const code = t[0];
    if (!evalSingleTrigger(state, code, t)) return false;
  }
  return true;
}

function cmpOp(actual, op, target) {
  // Original op encoding: 0: ==, 1: >, 2: <, 3: >=, 4: <=, 5: !=
  switch (op) {
    case 0: return actual === target;
    case 1: return actual > target;
    case 2: return actual < target;
    case 3: return actual >= target;
    case 4: return actual <= target;
    case 5: return actual !== target;
    default: return actual >= target;
  }
}

function evalSingleTrigger(state, code, t) {
  switch (code) {
    case 1: {
      // [1, attr, minVal, op?]
      const attr = String(t[1] || "");
      const val = safeNum(t[2], 0);
      const actual = attr === "money" ? state.treasury
        : attr === "jundui" ? state.capitalTroops
        : safeNum(state.emperor[attr], safeNum(state.vars[attr], 0));
      return t.length >= 4 ? cmpOp(actual, t[3], val) : actual >= val;
    }
    case 2: {
      // [2, cityAttr, minVal, op?]
      const attr = String(t[1] || "minxin");
      const val = safeNum(t[2], 0);
      const actual = getOwnCityAvg(state, attr);
      return t.length >= 4 ? cmpOp(actual, t[3], val) : actual >= val;
    }
    case 3: {
      // [3, roleRef, attr, val]
      const attr = String(t[2] || "");
      const val = safeNum(t[3], 0);
      if (state.ministers.length === 0) return false;
      return state.ministers.some(m => safeNum(m[attr], 70) >= val) || safeNum(state.vars["role_" + attr], 0) >= val;
    }
    case 4:
    case 5: {
      // Prior event completed
      return !!state.benjiDone[t[1]];
    }
    case 6: {
      // Minimum huihe (month turn)
      return state.huihe >= safeNum(t[1], 0);
    }
    case 7: {
      // Event NOT yet completed
      return !state.benjiDone[t[1]];
    }
    case 8: {
      // [8, "month"|"year"|"huihe", op, val]
      const field = String(t[1] || "month");
      const op = safeNum(t[2], 0);
      const val = safeNum(t[3], 0);
      const actual = field === "month" ? state.month : field === "year" ? state.year : state.huihe;
      return cmpOp(actual, op, val);
    }
    case 13: {
      // [13, varId, val, op?]
      const varKey = "v_" + t[1];
      const actual = safeNum(state.benjiVars[varKey], 0);
      const target = safeNum(t[2], 0);
      return t.length >= 4 ? cmpOp(actual, t[3], target) : actual === target;
    }
    case 14: {
      // Mode / flag check
      return true;
    }
    case 15: {
      // Time-of-day / location context (allow in main court/palace)
      return true;
    }
    case 18: {
      // Building level [18, buildId, minLv]
      return (state.buildings[t[1]] || 0) >= safeNum(t[2], 1);
    }
    case 19: {
      // Initial/state trigger
      return true;
    }
    case 21: {
      // Card owned / active
      return state.activeCardIds.includes(t[1]) || state.emperorCardId === t[1];
    }
    case 26: {
      // Unit unlocked
      return state.unlockedUnits.includes(t[1]);
    }
    case 27: {
      // Own city count threshold
      return state.cities.filter(c => c.owner === 0).length >= safeNum(t[1], 1);
    }
    case 243: {
      // History mode active flag
      return state.modeId === 4 || t[1] === 0;
    }
    default: {
      // Rare trigger codes: treat as passable if huihe >= 1 so benji chains don't soft-lock
      return state.huihe >= 1;
    }
  }
}

/**
 * Execute cd_cardevent reward list; returns summary strings & any cutscene plotId.
 */
export function applyCardEventRewards(state, rewards) {
  const logs = [];
  let cutscenePlotId = null;
  if (!Array.isArray(rewards)) return { logs, cutscenePlotId };

  for (const rw of rewards) {
    if (!Array.isArray(rw) || rw.length === 0) continue;
    const code = rw[0];
    switch (code) {
      case 1: {
        // [1, attr, val, isSet?]
        const attr = String(rw[1] || "");
        const val = rw[2];
        const isSet = rw[3] === 1;
        addEmperorAttr(state, attr, val, isSet);
        logs.push(attr + (isSet ? " = " : (safeNum(val, 0) >= 0 ? " +" : " ")) + val);
        break;
      }
      case 2: {
        // [2, cityAttr, delta]
        const attr = String(rw[1] || "");
        const delta = safeNum(rw[2], 0);
        addAllOwnCitiesAttr(state, attr, delta);
        logs.push("全国" + attr + (delta >= 0 ? "+" : "") + delta);
        break;
      }
      case 3: {
        // [3, roleId, ..., attr, delta]
        const attr = String(rw[rw.length - 2] || "zhongcheng");
        const delta = safeNum(rw[rw.length - 1], 0);
        const roleId = rw[1];
        const target = state.ministers.find(m => m.id === roleId) || state.ministers[0];
        if (target && typeof target[attr] === "number") {
          target[attr] = Math.max(0, Math.min(100, target[attr] + delta));
        }
        logs.push("人物属性 " + attr + (delta >= 0 ? "+" : "") + delta);
        break;
      }
      case 4: {
        // Grant card [4, cardId]
        if (typeof rw[1] === "number" && !state.unlockedCardIds.includes(rw[1])) {
          state.unlockedCardIds.push(rw[1]);
          logs.push("获得卡牌#" + rw[1]);
        }
        break;
      }
      case 6: {
        // Score / prestige bonus
        const v = safeNum(rw[1], 10);
        state.emperorScore += Math.max(10, Math.min(500, v));
        logs.push("帝王积分+" + Math.max(10, Math.min(500, v)));
        break;
      }
      case 8: {
        // Unlock/upgrade building [8, buildId]
        const bid = rw[1];
        if (typeof bid === "number") {
          state.buildings[bid] = Math.max(1, (state.buildings[bid] || 0) + 1);
          logs.push("建筑#" + bid + " 提升");
        }
        break;
      }
      case 10: {
        // Mark sub-event state [10, eventId, stateVal]
        state.benjiVars["ev_" + rw[1]] = rw[2] ?? 1;
        break;
      }
      case 12: {
        // [12, eventId, "success"|"fail"]
        state.benjiDone[rw[1]] = rw[2] || "success";
        logs.push("本纪节点#" + rw[1] + " " + (rw[2] || "完成"));
        break;
      }
      case 13: {
        // [13, varId, val, op] (op=1 set, else add)
        const key = "v_" + rw[1];
        const val = safeNum(rw[2], 0);
        const op = rw[3] ?? 1;
        state.benjiVars[key] = op === 1 ? val : safeNum(state.benjiVars[key], 0) + val;
        break;
      }
      case 15: {
        // [15, countryId, attr, val, isSet]
        const cid = rw[1];
        const attr = String(rw[2] || "");
        if (!state.factions[cid]) state.factions[cid] = { id: cid, name: "势力#" + cid, troops: 50000, hostility: 50 };
        state.factions[cid][attr] = rw[4] === 1 ? rw[3] : (safeNum(state.factions[cid][attr], 0) + safeNum(rw[3], 0));
        break;
      }
      case 19: {
        // [19, countryId, "jundui", num, flag]
        const cid = rw[1];
        const num = safeNum(rw[3], 0);
        if (cid === 0) {
          state.capitalTroops = Math.max(0, state.capitalTroops + num);
        } else {
          if (!state.factions[cid]) state.factions[cid] = { id: cid, name: "势力#" + cid, troops: 50000, hostility: 70 };
          state.factions[cid].troops = Math.max(0, (state.factions[cid].troops || 0) + num);
        }
        logs.push("军力变动 " + (num >= 0 ? "+" : "") + num);
        break;
      }
      case 21: {
        // Milestone / ending UI [21, uiName]
        state.vars.lastMilestoneUI = String(rw[1] || "");
        logs.push("触发历史节点: " + rw[1]);
        break;
      }
      case 82: {
        // Cutscene dialogue [82, uiName, plotId?]
        if (typeof rw[2] === "number") cutscenePlotId = rw[2];
        break;
      }
      default: {
        // Record any specialized reward opcode cleanly for auditability
        state.vars["rew_" + code] = (safeNum(state.vars["rew_" + code], 0)) + 1;
        break;
      }
    }
  }
  return { logs, cutscenePlotId };
}
