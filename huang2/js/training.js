
// Extracted from the original cd_init, cd_user_field, cd_items and cd_jianzhu tables.
import TRAINING from "./training_data.js";

const num = v => typeof v === "number" && Number.isFinite(v);

function condition(state, op, args) {
  switch (op) {
    case 961: return args.slice(0, -1).includes("xunlian") || args[0] === "xunlian";
    case 510: {
      const key = String(args[0] ?? "");
      const cur = key === "strongXunlian" ? (state.strongXunlian || 0)
        : key === "xunlian" ? state.armyTraining
        : key === "jundui" ? state.capitalTroops
        : (state.vars?.[key] ?? state.emperor?.[key] ?? 0);
      const target = Number(args[1]);
      switch (args[2]) {
        case 0: return cur === target;
        case 1: return cur > target;
        case 2: return cur < target;
        case 3: return cur >= target;
        case 4: return cur <= target;
        case 5: return cur !== target;
        default: return args.length <= 2 ? cur >= target : false;
      }
    }
    case 444: return state.huihe >= Number(args[0] ?? 0);
    default: return false;
  }
}

// Return active payload branches for a registered modifier.
export function trainingBranches(state, m, attrFilter = true) {
  let raw = m.raw;
  if (!Array.isArray(raw)) return [];
  while (raw[0] === 888) {
    if (raw[1] !== 0 && raw[1] !== state.modeId) return [];
    raw = raw.slice(2);
  }
  if (raw[1] !== "*") {
    // Unrecognized trailing condition syntax: do not apply blindly.
    if (raw.includes(993) || raw.includes(997)) return [];
    return [raw.slice(1)];
  }
  const out = [];
  let i = 1;
  while (i < raw.length) {
    if (raw[i] !== 993 && raw[i] !== 997) {
      if (raw[i] === "*") i++;
      const start = i;
      while (i < raw.length && raw[i] !== 993 && raw[i] !== 997) i++;
      if (m.raw && raw[i] === undefined && start < i) out.push(raw.slice(start, i));
      break;
    }
    if (raw[i] !== 993) break;
    i++;
    const count = Number(raw[i++]) || 0;
    let ok = true;
    for (let c = 0; c < count; c++) {
      const op = raw[i++];
      const len = Number(raw[i++]) || 0;
      const args = raw.slice(i, i + len);
      i += len;
      if (op === 961 && attrFilter) {
        if (!args.includes("xunlian")) ok = false;
      } else if (!condition(state, op, args)) ok = false;
    }
    const start = i;
    while (i < raw.length && raw[i] !== 993) i++;
    const payload = raw.slice(start, i);
    while (payload.length && payload[payload.length - 1] === "*") payload.pop();
    if (ok) out.push(payload);
  }
  return out;
}

export function trainingValues(state, op, paired = false) {
  const out = [];
  for (const m of state.modifiers?.[op] || []) {
    if (m.expiresAtHuihe > 0 && state.huihe >= m.expiresAtHuihe) continue;
    for (const p of trainingBranches(state, m)) {
      if (paired) {
        for (let i = 0; i + 1 < p.length; i += 2) {
          if (p[i] === "xunlian" && num(p[i + 1])) out.push(p[i + 1]);
        }
      } else if (num(p[0])) out.push(p[0]);
    }
  }
  return out;
}
const sum = a => a.reduce((x, y) => x + y, 0);

export function trainingLimits(state) {
  return {
    min: TRAINING.field.min,
    max: TRAINING.field.max + sum(trainingValues(state, 198, true)),
  };
}

export function setTraining(state, value) {
  const { min, max } = trainingLimits(state);
  state.armyTraining = Math.max(min, Math.min(max, value));
  return state.armyTraining;
}

// Same additive modifiers as original setUserInfo.
export function addTraining(state, delta) {
  return setTraining(state, state.armyTraining + delta + (delta !== 0 ? sum(trainingValues(state, 199, true)) : 0));
}

function builtCount(state, ids, aliasId) {
  const b = state.buildings || {};
  const direct = ids.filter(id => (b[id] || 0) > 0).length;
  const alias = Math.min(ids.length, Math.max(0, Number(b[aliasId]) || 0));
  return Math.max(direct, alias);
}

export function combineTraining(state, soldiers, training) {
  const total = state.capitalTroops + soldiers;
  if (total <= 0) return;
  const value = Math.floor((state.capitalTroops * state.armyTraining + soldiers * training) / total);
  state.capitalTroops = total;
  setTraining(state, value);
}

export function recruitTraining(state, soldiers) {
  // MainManager.xunLianNewSolider + JunTuanManager.addCenterJundui
  const building = builtCount(state, TRAINING.recruitBuildings, TRAINING.recruitAlias) * TRAINING.recruitBuildingValue;
  const newTraining = 5 + building + sum(trainingValues(state, 53));
  combineTraining(state, soldiers, newTraining);
}

export function tickTraining(state) {
  if ((state.strongXunlian || 0) > 0) {
    const yard = builtCount(state, [TRAINING.trainingBuilding], TRAINING.trainingAlias) > 0 ? TRAINING.trainingBuildingValue : 0;
    const gain = 2 + yard + sum(trainingValues(state, 1341));
    addTraining(state, gain);
    if (sum(trainingValues(state, 154))) {
      for (const l of state.military?.legions || []) {
        if (typeof l.training === "number") l.training += gain;
      }
    }
    state.strongXunlian--;
  }
}

export { TRAINING };
