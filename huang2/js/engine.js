import { populateWorld } from "./worldgen.js";
import { TRAINING, recruitTraining, trainingLimits, tickTraining } from "./training.js";
/**
 * 4399《皇帝成长计划2》原版数据驱动核心引擎 (Milestone 1)
 */
import { initM2State, tickM2MonthEnd, addDeptLog } from "./systems_m2.js";
export * from "./systems_m2.js";
import {
  addEmperorAttr,
  addAllOwnCitiesAttr,
  getOwnCityAvg,
  applyItemAttrList,
  applyOtherAttrList,
  tickModifiers,
  evalCardEventTriggers,
  applyCardEventRewards,
} from "./opcode_engine.js";

export const TIME_SLOTS = ["清晨", "晌午", "晚上", "深夜"];
export const MONTH_NAMES = ["正月", "二月", "三月", "四月", "五月", "六月", "七月", "八月", "九月", "十月", "冬月", "腊月"];
export const SEASON_BY_MONTH = ["春", "春", "春", "夏", "夏", "夏", "秋", "秋", "秋", "冬", "冬", "冬"];
const CN_DIGITS = ["零", "一", "二", "三", "四", "五", "六", "七", "八", "九"];
export function formatChineseYear(n) {
  const y = Math.max(1, Math.floor(Number(n) || 1));
  if (y === 1) return "元年";
  if (y < 10) return CN_DIGITS[y] + "年";
  if (y < 20) return "十" + (y === 10 ? "" : CN_DIGITS[y % 10]) + "年";
  const tens = Math.floor(y / 10);
  const ones = y % 10;
  return (tens < 10 ? CN_DIGITS[tens] : String(tens)) + "十" + (ones ? CN_DIGITS[ones] : "") + "年";
}
export function formatOriginalDate(state) {
  const mIdx = ((state.month || 1) - 1) % 12;
  const season = SEASON_BY_MONTH[mIdx] || "春";
  const mName = MONTH_NAMES[mIdx] || (state.month + "月");
  const slot = TIME_SLOTS[state.timeSlot || 0] || "清晨";
  const prefix = state.dynastyShort ? (state.dynastyShort + " ") : "";
  return prefix + state.eraName + formatChineseYear(state.year) + " (" + season + ") " + mName + " " + slot;
}
export const TAX_LEVELS = [
  { id: 0, name: "免税", mult: 0.0, minxinDelta: +3, desc: "免征赋税，休养生息，民心+3/月" },
  { id: 1, name: "轻税", mult: 0.75, minxinDelta: +1, desc: "轻徭薄赋，税收75%，民心+1/月" },
  { id: 2, name: "中税", mult: 1.0, minxinDelta: 0, desc: "常规税率，税收100%，民心稳定" },
  { id: 3, name: "重税", mult: 1.35, minxinDelta: -2, desc: "加重赋税，税收135%，民心-2/月" },
  { id: 4, name: "强征", mult: 1.75, minxinDelta: -5, desc: "横征暴敛，税收175%，民心-5/月，治安-2/月" },
];

export const OFFICES = [
  { key: "chengxiang", name: "丞相", dept: "内阁", salary: 12000 },
  { key: "libu", name: "吏部尚书", dept: "吏部", salary: 8000 },
  { key: "hubu", name: "户部尚书", dept: "户部", salary: 8000 },
  { key: "libu2", name: "礼部尚书", dept: "礼部", salary: 8000 },
  { key: "bingbu", name: "兵部尚书", dept: "兵部", salary: 8000 },
  { key: "xingbu", name: "刑部尚书", dept: "刑部", salary: 8000 },
  { key: "gongbu", name: "工部尚书", dept: "工部", salary: 8000 },
];

function randInt(rng, min, max) {
  const lo = Math.floor(min);
  const hi = Math.floor(max);
  if (hi <= lo) return lo;
  return lo + Math.floor(rng() * (hi - lo + 1));
}

function makeRng(seed = 123456) {
  let s = seed >>> 0;
  return () => {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

export function createInitialGame(config, data) {
  const { core, cards, court, rosters, benji } = data;
  const rng = makeRng(config.seed ?? Date.now());

  const mode = core.modes.find(m => m.id === (config.modeId ?? 4)) || core.modes[3];
  const diff = core.difficulties.find(d => d.id === (config.difficultyId ?? 2)) || core.difficulties[2];
  const empCard = cards.emperors.find(e => e.id === config.emperorCardId) || cards.emperors[0];
  const selectedXunka = (config.xunkaIds || []).map(id => cards.xunka.find(c => c.id === id)).filter(Boolean);
  const selectedMandates = (config.mandateIds || []).map(id => cards.mandates.find(m => m.id === id)).filter(Boolean);

  // 1. Roll initial emperor attrs from cd_init[mode.initKey]
  const initRows = core.init[mode.initKey] || core.init.free;
  const initVals = {};
  for (const r of initRows) {
    initVals[r.name] = randInt(rng, r.min, r.max);
  }

  // 2. Initialize historical map & cities from cd_card_city / cd_card_country (maps.json)
  const mapsData = data.maps || null;
  const empHist = mapsData?.emperorHistory?.[empCard.id] || null;
  const cityMapKey = empHist?.cityMapKey || "ming";
  const countryMapKey = empHist?.countryMapKey || "";
  const histCitySet = mapsData?.citySets?.[cityMapKey] || null;
  const histCountrySet = (countryMapKey && mapsData?.countrySets?.[countryMapKey]) || null;
  const playerCountry = histCountrySet?.find(c => c.id === 1) || null;

  // Build cityId -> { owner, histName } lookup from historical country map
  const cityOwnerMap = new Map();
  const cityHistNameMap = new Map();
  if (histCountrySet && histCountrySet.length) {
    for (const c of histCountrySet) {
      const ownerId = c.id === 1 ? 0 : c.id;
      (c.lingdi || []).forEach((cid, i) => {
        cityOwnerMap.set(cid, ownerId);
        if (c.cityNames && c.cityNames[i]) cityHistNameMap.set(cid, c.cityNames[i]);
      });
    }
  } else if (playerCountry) {
    // Free / Custom modes: still use the emperor's dynasty historical city map (NOT western-edge 罗马/奇里)
    (playerCountry.lingdi || []).forEach((cid, i) => {
      cityOwnerMap.set(cid, 0);
      if (playerCountry.cityNames && playerCountry.cityNames[i]) cityHistNameMap.set(cid, playerCountry.cityNames[i]);
    });
    for (const c of (histCountrySet || [])) {
      if (c.id === 1) continue;
      (c.lingdi || []).forEach((cid, i) => {
        if (!cityOwnerMap.has(cid)) cityOwnerMap.set(cid, c.id);
        if (c.cityNames && c.cityNames[i] && !cityHistNameMap.has(cid)) cityHistNameMap.set(cid, c.cityNames[i]);
      });
    }
  }

  const typeMap = new Map(core.cityTypes.map(t => [t.type, t]));
  const rawCityList = histCitySet && histCitySet.length ? histCitySet : core.cities;
  const ownCityCountFallback = mode.id === 8 ? 14 : (diff.id >= 4 ? 8 : 12);
  const capitalId = empHist?.capitalId ?? (playerCountry?.capital ?? rawCityList[0]?.id ?? 0);

  const cities = rawCityList.map((c, idx) => {
    const tMeta = typeMap.get(c.type) || core.cityTypes[0];
    const iv = {};
    for (const row of (tMeta?.init_value || [])) {
      iv[row[0]] = randInt(rng, row[1], Math.min(row[2], row[1] * 2 + 120));
    }
    let owner = cityOwnerMap.has(c.id) ? cityOwnerMap.get(c.id) : (cityOwnerMap.size > 0 ? 2 : (idx < ownCityCountFallback ? 0 : (1 + (idx % 6))));
    const isCap = c.id === capitalId;
    if (isCap) owner = 0;
    const finalName = cityHistNameMap.get(c.id) || c.name;
    return {
      id: c.id,
      name: finalName,
      neighbor: c.neighbor || [],
      pos: c.pos || [0, 0],
      type: c.type ?? 0,
      culture: c.culture ?? 1,
      owner,
      isCapital: isCap,
      // CityManager.createCity @main_1798026194522.min.js:3040500 + MathUtils.newPercentGetNum @14574211
      ...(() => {
        const ct = core.cityTypeInit?.[String(c.type || 1)] || core.cityTypeInit?.["1"];
        const out = { chengzhen: 60, nongye: 30, shangye: 30, kuangye: 30, renkou: 400000, zhuangding: 80000 };
        if (ct && Array.isArray(ct.init_value)) {
          ct.init_value.forEach((entry, idx) => {
            const rnd = ct.random?.[idx] || [80, 100];
            const pct = rnd[0] + Math.floor(rng() * Math.max(1, rnd[1] - rnd[0]));
            out[entry[0]] = Math.floor(entry[1] * pct / 100);
          });
        }
        return out;
      })(),
      minxin: 60,
      zhian: 80,
      // CityManager.createCity @3041071: AI city jundui=maxjundui=country._jundui * cd_juqing.difficulty[nandu].junduinum; player city maxjundui=500000
      ...(() => {
        const diffRate = [1, 1.4, 1.7, 2, 2.4, 2.8][diff.id] ?? 1;
        const cObj = (histCountrySet || []).find(hc => (hc.id === 1 ? 0 : hc.id) === owner);
        const baseArmy = cObj?.army ?? 180000;
        const bingzhong = cObj?.bingzhong ?? 71;
        // cd_xingshangsi.city_techan: geshu=[1,2] initial trade goods per city
        const tcCount = 1 + (rng() < 0.55 ? 1 : 0);
        const techans = Array.from({ length: tcCount }, (_, ti) => ((c.id * 7 + ti * 3) % 21) + 1);
        if (owner !== 0) {
          const j = Math.floor(baseArmy * diffRate);
          return { jundui: j, maxjundui: j, bingzhong, techans, zhifu: null, zongbing: null };
        }
        return { jundui: baseArmy, maxjundui: 500000, bingzhong, techans, zhifu: null, zongbing: null };
      })(),
    };
  });

  // Ensure player owns at least 1 city even if map had no id=1
  if (!cities.some(c => c.owner === 0) && cities.length > 0) {
    cities[0].owner = 0;
    cities[0].isCapital = true;
  }

  // Resolve 国号 / 年号 / 起始年 / 首都 from emperorHistory (historical mode strictly uses table)
  const isCustomOrFree = mode.id === 0 || mode.id === 1;
  const resolvedDynastyShort = (isCustomOrFree && config.dynastyName)
    ? config.dynastyName
    : (empHist?.guohao || config.dynastyName || (empCard.name ? empCard.name.slice(0, 1) : "大明"));
  const resolvedEraName = (isCustomOrFree && config.eraName)
    ? config.eraName
    : (empHist?.nianhao || config.eraName || "永乐");
  const resolvedStartYear = isCustomOrFree ? 1 : (empHist?.startYear || 1);
  const resolvedCapitalName = (isCustomOrFree && config.capitalName)
    ? config.capitalName
    : (empHist?.capitalName || cities.find(c => c.isCapital)?.name || "京师");

  // 3. Initial ministers from rosters + card roles
  const pool = rosters?.ministers || [];
  const chosenMinisters = [];
  const usedIds = new Set();
  const pickRole = (rid) => {
    const found = pool.find(m => m.id === rid);
    if (found && !usedIds.has(found.id)) {
      usedIds.add(found.id);
      chosenMinisters.push({ ...found, office: null });
    }
  };
  for (const c of [empCard, ...selectedXunka]) {
    for (const r of (c.roles || [])) {
      const rid = Array.isArray(r) ? r[r.length - 1] : r;
      if (typeof rid === "number") pickRole(rid);
    }
  }
  // Fill up to 12 starting ministers deterministically
  for (let i = 0; i < pool.length && chosenMinisters.length < 12; i++) {
    const idx = (empCard.id * 7 + i * 13) % pool.length;
    const m = pool[idx];
    if (!usedIds.has(m.id)) {
      usedIds.add(m.id);
      chosenMinisters.push({ ...m, office: null });
    }
  }
  // Auto-appoint 7 central offices
  const offices = {};
  OFFICES.forEach((o, i) => {
    if (chosenMinisters[i]) {
      chosenMinisters[i].office = o.key;
      offices[o.key] = chosenMinisters[i].id;
    } else {
      offices[o.key] = null;
    }
  });

  const state = {
    version: "m1-orig-1.0",
    seed: config.seed ?? 123456,
    modeId: mode.id,
    modeName: mode.name,
    difficultyId: diff.id,
    difficultyName: diff.name,
    diffMult: diff,
    emperorCardId: empCard.id,
    emperorName: empCard.name,
    dynastyShort: resolvedDynastyShort,
    dynastyName: resolvedDynastyShort,
    eraName: resolvedEraName,
    year: resolvedStartYear,
    capitalId,
    capitalName: resolvedCapitalName,
    cityMapKey,
    countryMapKey,
    histCountries: (histCountrySet || []).map(c => ({
      ...c,
      lingdi: Array.isArray(c.lingdi) ? [...c.lingdi] : [],
      guanxi: Array.isArray(c.guanxi) ? c.guanxi.map(g => (Array.isArray(g) ? [...g] : [0, 0])) : [],
    })),
    month: 1,
    huihe: 1,
    timeSlot: 0, // 0=清晨早朝, 1=午间, 2=傍晚, 3=深夜
    morningCourtDone: false,
    alive: true,
    awakened: false,
    emperorScore: config.startingScore ?? 500,

    emperor: {
      age: config.initRolls?.age ?? initVals.age ?? 17, // cd_init.free.age [16..18]
      shouming: initVals.shouming ?? 480,
      wenxue: config.initRolls?.wenxue ?? initVals.wenxue ?? 65,
      caiyi: config.initRolls?.caiyi ?? initVals.caiyi ?? 65,
      wuli: config.initRolls?.wuli ?? initVals.wuli ?? 65,
      daode: config.initRolls?.daode ?? initVals.daode ?? 65,
      huangwei: config.initRolls?.huangwei ?? initVals.huangwei ?? 320, // cd_init.free.huangwei [300..340]
      jiankang: initVals.jiankang ?? 100,
      tineng: initVals.tineng ?? 100,
      tili: initVals.tili ?? 100, // cd_init.free.tili
      kuaile: initVals.kuaile ?? 100,
      baoli: 0,
      yexin: 20,
      meili: 70,
      daoshu: 0,
      lingyong: 0,
      influence: 0,
      identity: 0,
    },
    caps: {
      wenxue: 1000, caiyi: 1000, wuli: 1000, daode: 1000,
      huangwei: 1000, jiankang: 100, tineng: 1000, tili: 110, kuaile: 100,
      xunlian: TRAINING.field.max, minxin: 100, zhian: 100,
      nongye: 1500, shangye: 1500, kuangye: 1500, chengzhen: 1500,
    },
    // Base silver from cd_init.free.money [350000..400000] + cd_juqing.difficulty[nandu].money (@main.min.js:5504701); card bonuses applied via applyCardEffects()
    treasury: (config.initRolls?.money ?? initVals.money ?? 375000) + (diff.moneyBonus ?? 1200000), // cd_init.free.money + cd_juqing.difficulty.money
    quarterlyAccrual: 0,
    quarterMonthCount: 0,
    pendingMonthEndCost: 0,
    activeBuildProjects: [],
    craftsmen: initVals.gongjiang ?? 20000,
    craftsmenFree: initVals.gongjiang_keyong ?? 20000,
    prisoners: initVals.fanren ?? 120000,
    treasures: [{ id: 300, qty: 1, identified: true }, { id: 301, qty: 1, identified: true }, { id: 819, qty: 1, identified: true }, { id: 887, qty: 1, identified: true }, { id: 1537, qty: 1, identified: true }],
    giftRecords: [],
    books: [],
    tianlaoPrisoners: [],
    lidanHistory: [],
    capitalTroops: 120000, // baseline garrison from play3/014 & play3/059 (12万名)
    armyTraining: initVals.xunlian,
    strongXunlian: 0,
    equipment: {
      jiazhou: initVals.jiazhou ?? 90000,
      pudao: initVals.pudao ?? 70000,
      zhanma: 20000,
      huopao: 0,
      gongjian: 20000,
      changqiang: 30000,
      zhongjia: 0,
      luotuo: 0,
    },
    inventory: {},
    taxLevel: 2, // 中税
    taxBonusPct: 0,
    tradeBonusPct: 0,
    cityGrowthBonus: { nongye: 0, shangye: 0, kuangye: 0 },
    ministerAttrBonus: 0,
    lastAmnestyYear: 0,
    amnestyUnrestMonths: 0,

    cities,
    ministers: chosenMinisters,
    offices,
    buildings: {}, // buildId -> level
    buildQueue: [], // { buildId, name, targetLv, remainingHuihe, craftsmenUsed }
    unlockedUnits: [1, 2, 3],
    factions: {},

    // Cards & Modifiers
    activeCardIds: [empCard.id, ...selectedXunka.map(c => c.id)],
    activeMandateIds: selectedMandates.map(m => m.id),
    activeCeka: [], // { id, name, expiresAtHuihe, permanent }
    playedCekaThisTurn: [],
    unlockedCardIds: [
      ...cards.ceka.filter(c => c.lv === 0).map(c => c.id),
      ...(config.unlockedCardIds || []),
    ],
    modifiers: {},
    vars: {},
    opStats: { itemAttrsApplied: 0, otherAttrsApplied: 0, unknownOpcodes: {} },

    // Court & Memorials
    pendingZouzhe: [],
    handledZouzheThisMonth: 0,
    lastFinanceReport: null,

    // Benji (历史模式本纪)
    benjiEvents: (benji?.events || []),
    benjiDialogues: (benji?.dialogues || {}),
    benjiPlots: (benji?.plots || {}),
    benjiDone: {}, // eventId -> "success" | "fail"
    benjiTriggerCount: {}, // eventId -> times triggered
    benjiVars: {},
    pendingBenji: null, // currently displayed benji event awaiting choice/dismiss

    logs: [],
  };

  // 4. Apply Emperor Card, Xunka, and Mandates via real opcode engine!
  applyCardEffects(state, empCard, core.items, cards.opCfg, "帝卡:" + empCard.name, 0);
  for (const xk of selectedXunka) {
    applyCardEffects(state, xk, core.items, cards.opCfg, "训卡:" + xk.name, 0);
  }
  for (const md of selectedMandates) {
    applyCardEffects(state, md, core.items, cards.opCfg, "天命:" + md.name, 0);
  }

  // Apply ministerAttrBonus from cards/mandates
  if (state.ministerAttrBonus !== 0) {
    for (const m of state.ministers) {
      for (const k of ["wuli", "zhili", "zhengzhi", "tongyu"]) {
        m[k] = Math.max(10, Math.min(100, m[k] + state.ministerAttrBonus));
      }
    }
  }

  // Compute initial finance preview & morning court memorials
  state.caps.xunlian = trainingLimits(state).max;
  state.armyTraining = Math.max(trainingLimits(state).min, Math.min(state.caps.xunlian, state.armyTraining));

  initM2State(state, data, config);
  state.lastFinanceReport = computeMonthlyFinance(state);
  generateMonthlyZouzhe(state, court, rng);
  
  // Check initial Benji events (month 1)
  checkBenjiEvents(state);

  populateWorld(state, data, OFFICES);
  state.salaries = data?.worldgen?.salaries || null;
  state.lastFinanceReport = computeMonthlyFinance(state);
  syncCountryPowerStats(state, core);
  return state;
}

export function applyCardEffects(state, cardObj, itemsById, opCfg, sourceTag, durationHuihe = 0) {
  applyItemAttrList(state, cardObj.itemAttr, itemsById, sourceTag);
  return applyOtherAttrList(state, cardObj.otherAttr, opCfg, sourceTag, durationHuihe);
}

export function pushLog(state, msg) {
  state.logs.unshift({
    time: state.year + "年" + state.month + "月·" + TIME_SLOTS[state.timeSlot],
    msg,
  });
  if (state.logs.length > 80) state.logs.length = 80;
}

export function zhengWan(val) {
  return Math.ceil(val / 10000); // MathUtils.zhengWan @main_1798026194522.min.js:14572548
}

export function computeMonthlyFinance(state) {
  const own = state.cities.filter(c => c.owner === 0);
  const TAX_PCTS = [0, 10, 15, 20, 30]; // RevenueUI / G_User.shuilv_val @main.min.js:12177966
  const tax = TAX_LEVELS[state.taxLevel] || TAX_LEVELS[2];
  const taxPct = TAX_PCTS[state.taxLevel] ?? 15;
  const u = 0.01 * taxPct;
  const clientHuihe = Math.max(0, (state.huihe || 1) - 1); // UserInfoBase.huihe starts at 0 (@main.min.js:1709813)
  const g = Math.max(0, 2 - (2 / 240) * clientHuihe); // SalaryManager.getEarnings @main.min.js:5753850
  const TYPE_W = [[2.5, 1, 0.5], [1, 2.5, 0.5], [1, 0.5, 0.5], [1.5, 2, 0.5], [0.5, 0.5, 2]]; // @main.min.js:5753920
  const seasonMult = (state.month !== 7 && state.month !== 8 && state.month !== 9) ? 0.66 : 1; // SalaryManager.getCityEarnings @main.min.js:5753283
  const zhifuList = (state.ministers || []).filter(m => m.officeName === "知府");
  const avgZhifuDaode = zhifuList.length ? Math.round(zhifuList.reduce((s, m) => s + (m.daode || 60), 0) / zhifuList.length) : 62;
  const oDefault = 0.2 + 0.01 * avgZhifuDaode; // @main.min.js:5753770

  let agriTax = 0, commTax = 0, mineTax = 0, rawChanZhi = 0;
  for (const c of own) {
    const a = Math.round(((c.nongye || 0) / 1000) * 100) / 100;
    const n = Math.round(((c.shangye || 0) / 1000) * 100) / 100;
    const i = Math.round(((c.kuangye || 0) / 1000) * 100) / 100;
    const r = (c.renkou || 0) + (c.zhuangding || 0); // SalaryManager.getEarnings @5753525 (r = e.renkou + e.zhuangding)
    const o = typeof c.zhifuDaode === "number" ? (0.2 + 0.01 * c.zhifuDaode) : oDefault;
    const w = TYPE_W[(c.type || 1) - 1] || TYPE_W[0];
    const h = 1 + (state.taxBonusPct || 0) / 100;
    const s = r * h * (a * w[0] + n * w[1] + i * w[2]);
    const f = Math.round(s * o * u * (5 + g)) * seasonMult; // exact order: Math.round(...) then * seasonMult (@5753283..5754360)
    rawChanZhi += f;
    const denom = (a * w[0] + n * w[1] + i * w[2]) || 1;
    agriTax += Math.round(f * (a * w[0]) / denom);
    commTax += Math.round(f * (n * w[1]) / denom);
    mineTax += Math.round(f * (i * w[2]) / denom);
  }
  const tradeIncome = 0; // included in shangye per SalaryManager.chanZhi @main.min.js:5753030
  const totalIncome = Math.floor(rawChanZhi); // SalaryManager.shouRu @main.min.js:5753030

  // SalaryManager.getAllOfficerSalary (@main.min.js:5756435) & RoleGuanZhiData.cur_role_salary (@5054458) & salaryReview (@5757698)
  const sal = state.salaries || {};
  const offSal = sal.officer || {};
  const weiSal = sal.weifen || {};
  const neiSal = sal.neitin || {};
  const tySal = sal.taiyi || {};
  const JUEWEI_SAL = { "无": 0, "县男": 200, "男爵": 200, "县子": 400, "子爵": 400, "县伯": 800, "伯爵": 800, "郡伯": 1200, "乡侯": 1600, "县侯": 2600, "郡侯": 3200, "郡公": 4200, "国公": 5000, "郡王": 7000 }; // cd_positions.jveWei
  const SHENFEN_SAL = { "公主": 6000, "庶女": 6000, "庶子": 6000, "嫡子": 7000, "嫡长子": 8000, "太子": 10000, "太孙": 7000, "嫡孙": 6000, "庶孙": 5000, "嫡长孙": 6000, "王爷": 5000, "太后": 10000 }; // cd_positions.shenfen
  const salaryReview = (role) => ((state.year || 1) < 5 ? 1 : Math.floor((role?.shiling || 0) / 5) + 1); // @main.min.js:5757698
  const ministerSal = (state.ministers || []).reduce((acc, m) => acc + ((offSal[m.officeName] ?? 500) + (JUEWEI_SAL[m.juewei] || 0)) * salaryReview(m), 0); // RoleGuanZhiData.cur_role_salary @5054458
  const eunuchSal = (state.eunuchs || []).filter(e => e.officeName && e.officeName !== "赋闲").reduce((acc, e) => acc + ((neiSal[e.officeName] ?? 500) + (JUEWEI_SAL[e.juewei] || 0)) * salaryReview(e), 0); // cd_positions.neitin.gongzi
  const physicianSal = (state.physicians || []).filter(p => p.officeName && p.officeName !== "赋闲").reduce((acc, p) => acc + ((tySal[p.officeName] ?? 600) + (JUEWEI_SAL[p.juewei] || 0)) * salaryReview(p), 0); // cd_positions.taiYiGuanZhi.gongzi
  const officialSalary = Math.floor(ministerSal + eunuchSal + physicianSal); // SalaryManager.getAllOfficerSalary @5756435
  // SalaryManager.getAllHouGongCost (@5755691) + getRolesTotalGongZi (@10500338) using cd_positions.{shenfen,weiFen}
  // Exact role list in SalaryManager.getHouGongNormalCost @main.min.js:5755800:
  // [TaiHou, HUANG_ZI, Huang_Sun, ZENG_SUN, QUEEN, FEI_ZI, Princess, WangYe] (no TaiFei!)
  const dowagerSal = state.empressDowagerName ? SHENFEN_SAL["太后"] : 0; // cd_positions.shenfen[12] 太后 = 10000
  const consortSal = (state.harem?.consorts || []).reduce((a, c) => a + (weiSal[c.rank || c.weiFenName] ?? ((c.rank || c.weiFenName) === "皇后" ? 9100 : 300)), 0); // cd_positions.weiFen.gongzi
  const childSal = (state.harem?.children || []).reduce((a, ch) => a + (SHENFEN_SAL[ch.shenfen] ?? ((ch.sex === "F" || ch.gender === "公主") ? 6000 : 7000)), 0); // cd_positions.shenfen
  const wangyeSal = (state.harem?.wangyes || []).filter(w => w.status !== "已故" && w.state !== "DIE").reduce((a, w) => a + (SHENFEN_SAL[w.shenfen] ?? 5000), 0); // getRoleListByTypeAndState @4951286 includes ON_ZRF_SI_GUO_TING; cd_positions.shenfen[23] 王爷 = 5000
  const haremSalary = Math.floor(dowagerSal + consortSal + childSal + wangyeSal);
  const armyUpkeep = Math.round(state.capitalTroops || 0); // SalaryManager.getUserJunduiCost @main.min.js:5754490 (= userInfo.jundui)
  const artisanUpkeep = Math.floor(2 * (state.craftsmen || 0)); // SalaryManager.getGongjiangCost @main.min.js:5755800 (= 2 * userInfo.gongjiang)
  const dcCostMap = [0, 30000, 80000, 150000]; // cd_dongchang budget tiers
  const dongchangExpense = dcCostMap[state.justice?.dongchangBudget || 0] || 0;
  const totalExpense = Math.round(officialSalary + armyUpkeep + artisanUpkeep + haremSalary + dongchangExpense); // SalaryManager.zhiChu @main.min.js:5754360
  const net = totalIncome - totalExpense; // SalaryManager.shengYu @main.min.js:5753360
  const monthlyNetSilver = net / 3; // ShouZhiTableUI @main.min.js:12179181 (shengYu() / 3)
  const monthlyNetWan = zhengWan(monthlyNetSilver); // MathUtils.zhengWan(shengYu() / 3)

  return {
    taxPct,
    grossOutputWan: zhengWan(totalIncome),
    monthlyNetSilver: Math.round(monthlyNetSilver),
    monthlyNetWan,
    ownCities: own.length,
    taxName: tax.name,
    agriTax, commTax, mineTax, tradeIncome,
    officialSalary, armyUpkeep, artisanUpkeep, haremSalary, dongchangExpense,
    totalIncome, totalExpense, net,
    incomeItems: [
      { label: "农业税(" + tax.name + ")", amount: agriTax },
      { label: "商业税", amount: commTax },
      { label: "矿业税", amount: mineTax },
    ],
    expenseItems: [
      { label: "百官俸禄", amount: officialSalary },
      { label: "军饷粮草", amount: armyUpkeep },
      { label: "工匠维护", amount: artisanUpkeep },
      { label: "后宫位分俸禄", amount: haremSalary },
      { label: "东厂/锦衣卫经费", amount: dongchangExpense },
    ],
  };
}

// Exact client cdr9.addZouZhe (@4582421) + ZouZheManager (@4793640)
function formatClientStr(tpl, args = []) {
  return String(tpl || "").replace(/\{(\d+)\}/g, (_, i) => (args[Number(i)] !== undefined ? String(args[Number(i)]) : ""));
}

export function addZouZhe(state, entry, court = null) {
  state.zouZhe = state.zouZhe || [];
  state.pendingZouzhe = state.pendingZouzhe || [];
  const tbl = (court?.zouzhe || []).find(z => z.id === entry.zouZheId) || null;
  const rec = {
    uid: "zz_" + (state.huihe || 1) + "_" + state.zouZhe.length + "_" + (entry.zouZheId ?? 0),
    zouZheId: entry.zouZheId ?? 0,
    id: entry.zouZheId ?? 0,
    dept: tbl?.desc || "",
    title: tbl?.name || "",
    name: entry.name || "",
    content: entry.content || "",
    text: entry.content || "",
    summary: entry.content || "",
    see: 0,
    pi: 0,
    qianchao: tbl && tbl.isHuihe ? 0 : 1,
    resolved: false,
    readOnly: !(tbl && tbl.type),
    cost: entry.cost ?? 0,
    params: entry.params || null,
  };
  state.zouZhe.push(rec);
  state.pendingZouzhe.push(rec);
  const choiceList = state.zouZhe.filter(z => {
    const t = (court?.zouzhe || []).find(x => x.id === z.zouZheId);
    return t && t.type;
  });
  if (choiceList.length === 1 && !state._zouzheUrgentTipped) {
    state._zouzheUrgentTipped = true;
    const tip = {
      uid: "zz_" + (state.huihe || 1) + "_tip_2",
      zouZheId: 2,
      id: 2,
      qianchao: 1,
      content: "皇上：有紧急奏折需要批复。",
      text: "皇上：有紧急奏折需要批复。",
      summary: "皇上：有紧急奏折需要批复。",
      see: 0,
      pi: 0,
      resolved: false,
      readOnly: true,
    };
    state.zouZhe.push(tip);
    state.pendingZouzhe.push(tip);
  } else if (choiceList.length === 0) {
    state._zouzheUrgentTipped = false;
  }
  return rec;
}

export function addZouZheById(state, zouZheId, args = [], name = "", court = null) {
  const tbl = (court?.zouzhe || []).find(z => z.id === zouZheId);
  if (!tbl) return null;
  if (tbl.repeat === 1 && (state.zouZhe || []).some(z => z.zouZheId === zouZheId)) return null;
  return addZouZhe(state, { zouZheId, name, content: formatClientStr(tbl.content, args) }, court);
}

export function zouZheRoundUpdate(state) {
  state.zouZhe = [];
  state.pendingZouzhe = [];
  state.handledZouzheThisMonth = 0;
  state._zouzheUrgentTipped = false;
}

// Legacy alias kept for callers: emits YangXinDianManager city-cap memorials (zouZheId 34/35 @12471000)
export function generateMonthlyZouzhe(state, court) {
  const own = (state.cities || []).filter(c => c.owner === 0);
  const zdCapNames = [];
  const rkCapNames = [];
  for (const c of own) {
    const rkLim = (c.chengzhen || 60) * 10000;
    if (c.renkou >= rkLim) rkCapNames.push(c.name);
    if (c.zhuangding >= Math.floor(0.3 * c.renkou)) zdCapNames.push(c.name);
  }
  if (zdCapNames.length > 0) {
    addZouZhe(state, {
      zouZheId: 34,
      content: "壮丁数量到上限：" + zdCapNames.slice(0, 3).join("、") + "...的壮丁数量过多，壮丁自然增长停滞，请皇上拨款发展城市。",
    }, court);
  }
  if (rkCapNames.length > 0) {
    addZouZhe(state, {
      zouZheId: 35,
      content: "人口数量到上限：" + rkCapNames.slice(0, 3).join("、") + "...的人口已达到上限，人口自然增长停滞, 请皇上拨款发展城市。",
    }, court);
  }
}

export function resolveZouzhe(state, uid, approve = true) {
  const z = state.pendingZouzhe.find(x => x.uid === uid && !x.resolved);
  if (!z) return { ok: false, msg: "奏折已处理" };
  z.resolved = true;
  state.handledZouzheThisMonth++;
  if (approve) {
    if (state.treasury >= z.cost) {
      state.treasury -= z.cost;
      addEmperorAttr(state, "huangwei", 3);
      addAllOwnCitiesAttr(state, "minxin", 1);
      pushLog(state, "准奏【" + z.title + "】：拨银 " + z.cost.toLocaleString() + " 两，皇威+3，民心+1。");
      return { ok: true, msg: "已准奏" };
    } else {
      addEmperorAttr(state, "huangwei", -2);
      pushLog(state, "国库不足，无法拨付【" + z.title + "】所需 " + z.cost.toLocaleString() + " 两，暂缓办理。");
      return { ok: false, msg: "国库银两不足" };
    }
  } else {
    addEmperorAttr(state, "huangwei", 1);
    pushLog(state, "驳回【" + z.title + "】，留中不发。");
    return { ok: true, msg: "已驳回" };
  }
}

export function holdMorningCourt(state, court) {
  if (state.timeSlot !== 0) return { ok: false, msg: "仅清晨时辰可临朝早朝" };
  if (state.morningCourtDone) return { ok: false, msg: "本月早朝已毕" };
  state.morningCourtDone = true;
  addEmperorAttr(state, "tili", -10);
  addEmperorAttr(state, "huangwei", 5);
  // 内阁献策 probability directly from cd_chaoTang.chaotang_cfg: 70 - difficulty + floor(huangwei/100)
  const adviseProb = Math.min(95, Math.max(20, 70 - state.difficultyId + Math.floor(state.emperor.huangwei / 100)));
  let extra = "";
  if ((state.huihe * 37) % 100 < adviseProb) {
    addAllOwnCitiesAttr(state, "nongye", 3);
    addAllOwnCitiesAttr(state, "shangye", 3);
    extra = " 内阁献策（概率" + adviseProb + "%）奏效：全国农商各+3。";
  }
  pushLog(state, "宣政殿早朝：听政批折，皇威+5，体力-10。" + extra);
  return { ok: true, msg: "早朝完毕" + extra, adviseProb };
}

export function playCeka(state, cekaId, data) {
  const card = data.cards.ceka.find(c => c.id === cekaId);
  if (!card) return { ok: false, msg: "未找到策卡" };
  if (!state.unlockedCardIds.includes(card.id)) return { ok: false, msg: "该策卡尚未解锁（可在图鉴用帝王积分兑换）" };
  if (state.playedCekaThisTurn.includes(card.id)) return { ok: false, msg: "本回合已使用过《" + card.name + "》" };
  if (state.activeCeka.some(a => a.id === card.id)) return { ok: false, msg: "《" + card.name + "》仍在生效中" };

  const isPermanent = (card.longTimeType && card.longTimeType.length > 0) || card.huihe === 0;
  const dur = isPermanent ? 0 : Math.max(1, card.huihe);

  const res = applyCardEffects(state, card, data.core.items, data.cards.opCfg, "策卡:" + card.name, dur);
  state.playedCekaThisTurn.push(card.id);
  state.activeCeka.push({
    id: card.id,
    name: card.name,
    expiresAtHuihe: dur > 0 ? state.huihe + dur : 0,
    permanent: isPermanent,
  });
  state.lastFinanceReport = computeMonthlyFinance(state);
  pushLog(state, "施政策卡《" + card.name + "》" + (isPermanent ? "（永久/单次）" : "（持续" + dur + "回合）") + "。");
  return { ok: true, msg: "已施展《" + card.name + "》", applied: res.applied };
}

export function unlockCardWithScore(state, cardId, cost) {
  if (state.unlockedCardIds.includes(cardId)) return { ok: false, msg: "已解锁" };
  if (state.emperorScore < cost) return { ok: false, msg: "帝王积分不足（需要 " + cost + "）" };
  state.emperorScore -= cost;
  state.unlockedCardIds.push(cardId);
  pushLog(state, "消耗 " + cost + " 帝王积分解锁卡牌#" + cardId + "。");
  return { ok: true, msg: "解锁成功" };
}

// === 六部操作 ===
export function setTaxLevel(state, level) {
  if (![1, 4, 7, 10].includes(state.month)) {
    return { ok: false, msg: "税率只能在1,4,7,10月份，季度开始的时候进行调整" };
  }
  if (level < 0 || level >= TAX_LEVELS.length) return { ok: false, msg: "无效税率" };
  state.taxLevel = level;
  state.lastFinanceReport = computeMonthlyFinance(state);
  pushLog(state, "户部改定税率为【" + TAX_LEVELS[level].name + "】。");
  return { ok: true, msg: "税率已调整为" + TAX_LEVELS[level].name };
}

export function hubuConstruct(state, cityId, buildTypeId, core) {
  const city = state.cities.find(c => c.id === cityId && c.owner === 0);
  const bt = core.cityBuild.find(b => b.id === buildTypeId) || core.cityBuild[0];
  if (!city || !bt) return { ok: false, msg: "城池或建设项无效" };
  const moneyCost = bt.money || 10000;
  const craftCost = Math.min(5000, bt.gongjiang || 2000);
  if (state.treasury < moneyCost) return { ok: false, msg: "国库不足 " + moneyCost.toLocaleString() + " 两" };
  if (state.craftsmenFree < craftCost) return { ok: false, msg: "可用工匠不足" };
  state.treasury -= moneyCost;
  const attr = bt.attr && ["nongye", "shangye", "kuangye", "chengzhen", "minxin"].includes(bt.attr) ? bt.attr : "nongye";
  const rawGain = Array.isArray(bt.num) ? Math.round(((Number(bt.num[0]) || 5) + (Number(bt.num[1]) || 8)) / 2) : (Number(bt.num) || 10);
  const gain = Math.max(2, Number.isFinite(rawGain) ? rawGain : 10);
  city[attr] = Math.min(state.caps[attr] || 1500, (city[attr] || 0) + gain);
  state.lastFinanceReport = computeMonthlyFinance(state);
  pushLog(state, "户部建设【" + city.name + "】" + bt.name + "：耗银 " + moneyCost.toLocaleString() + " 两，" + attr + "+" + gain + "。");
  return { ok: true, msg: city.name + " " + bt.name + "完成" };
}

export function bingbuRecruit(state, amount = 10000, { deferBilling = true } = {}) {
  const own = state.cities.filter(c => c.owner === 0);
  const totalZhuangding = own.reduce((s, c) => s + c.zhuangding, 0);
  const actual = Math.min(Math.max(0, Math.floor(Number(amount) || 0)), totalZhuangding);
  const cost = actual * 1; // 1两/兵 per play3/016 & play3/064
  if (actual <= 0) return { ok: false, msg: "全国壮丁不足" };
  if (state.treasury < cost) return { ok: false, msg: "国库不足 " + cost.toLocaleString() + " 两" };
  if (deferBilling) state.pendingMonthEndCost = (state.pendingMonthEndCost || 0) + cost;
  else state.treasury -= cost;
  let rem = actual;
  for (const c of own) {
    if (rem <= 0) break;
    const take = Math.min(c.zhuangding, Math.ceil(rem / own.length) + 1000);
    const used = Math.min(take, rem);
    c.zhuangding -= used;
    rem -= used;
  }
  recruitTraining(state, actual);
  state.caps.xunlian = trainingLimits(state).max;
  state.lastFinanceReport = computeMonthlyFinance(state);
  const edict = `奉天承运皇帝诏曰：兵部即刻安排招兵计划，各地州府要积极配合。本次招兵数量为${actual}名。钦此`;
  state.lastEdict = { title: "奉天承运皇帝诏曰", text: edict, count: actual, cost };
  pushLog(state, "兵部征兵 " + actual.toLocaleString() + " 人，费用 " + cost.toLocaleString() + " 两。");
  return { ok: true, count: actual, cost, edict, msg: "征兵 " + actual.toLocaleString() + " 人" };
}

// Original UILayer.XunLianUI.confirm: six monthly training turns, no direct silver cost.
export function bingbuTrain(state) {
  if ((state.strongXunlian || 0) > 0) {
    return { ok: false, msg: "回合:" + state.strongXunlian + "，训练：" + state.armyTraining };
  }
  state.strongXunlian = 6;
  pushLog(state, "各地兵营正在组织练兵。");
  return { ok: true, msg: "各地兵营正在组织练兵。" };
}

export function xingbuAmnesty(state) {
  if (state.lastAmnestyYear === state.year) {
    return { ok: false, msg: "大赦天下每年仅可颁行一次（本年已赦）" };
  }
  const cost = 50000;
  if (state.treasury < cost) return { ok: false, msg: "大赦需抚恤银 50,000 两，国库不足" };
  state.treasury -= cost;
  state.lastAmnestyYear = state.year;
  state.amnestyUnrestMonths = 3;
  const released = Math.min(state.prisoners, 12000);
  state.prisoners = Math.max(0, state.prisoners - released);
  const toZhuangding = Math.floor(released * 0.4);
  const own = state.cities.filter(c => c.owner === 0);
  if (own.length > 0) {
    const perCity = Math.floor(toZhuangding / own.length);
    for (const c of own) c.zhuangding += perCity;
  }
  // Real consequences: nationwide治安 drops, 皇威 drops
  addAllOwnCitiesAttr(state, "zhian", -10);
  addAllOwnCitiesAttr(state, "minxin", 4);
  addEmperorAttr(state, "huangwei", -15);
  pushLog(state, "刑部大赦天下：耗银5万两，释囚" + released.toLocaleString() + "人（转壮丁" + toZhuangding.toLocaleString() + "），但全国治安-10、皇威-15，未来3月治安持续承压。");
  return { ok: true, msg: "大赦天下已颁行（本年不可再用）" };
}

export function gongbuStartBuild(state, buildId, core, workersOverride = null) {
  if (typeof buildId === "string" && (!core || !core.buildings)) {
    const workers = Math.min(Number(core) || 10000, state.craftsmenFree || 0);
    if (workers <= 0) return { ok: false, msg: "可用工匠不足" };
    const totalWork = Number(workersOverride) || 40000; // cd_jianzhu 工程总量 (e.g. 陵寝 4万 per play3/024)
    state.craftsmenFree -= workers;
    state.activeBuildProjects = state.activeBuildProjects || [];
    state.activeBuildProjects.push({ name: buildId, totalWork, remainingWork: totalWork, workers });
    pushLog(state, "工部安排建造【" + buildId + "】：派遣 " + workers + " 名工匠建设中（月末按 1两/工匠 结算）。");
    return { ok: true, name: buildId, workers };
  }
  const b = core.buildings.find(x => x.id === buildId);
  if (!b) return { ok: false, msg: "未找到建筑" };
  const curLv = state.buildings[b.id] || 0;
  if (curLv >= b.maxLv) return { ok: false, msg: b.name + "已达最高等级" };
  if (state.buildQueue.some(q => q.buildId === b.id)) return { ok: false, msg: b.name + "正在兴建中" };
  const moneyCost = Math.max(20000, Number(b.money[curLv]) || 50000);
  const craftCost = Math.max(1000, Math.min(state.craftsmen, Number(b.gongjiang[curLv]) || 5000));
  const turns = Math.max(1, Number(b.huihe[curLv]) || 3);
  if (state.treasury < moneyCost) return { ok: false, msg: "国库不足 " + moneyCost.toLocaleString() + " 两" };
  if (state.craftsmenFree < craftCost) return { ok: false, msg: "可用工匠不足（需要 " + craftCost + "）" };
  state.treasury -= moneyCost;
  state.craftsmenFree -= craftCost;
  state.buildQueue.push({
    buildId: b.id,
    name: b.name,
    targetLv: curLv + 1,
    remainingHuihe: turns,
    craftsmenUsed: craftCost,
  });
  pushLog(state, "工部动工兴建【" + b.name + " Lv." + (curLv + 1) + "】：耗银" + moneyCost.toLocaleString() + "两，工期" + turns + "月。");
  return { ok: true, msg: "已动工兴建" + b.name };
}

export function appointMinister(state, officeKey, ministerId) {
  const m = state.ministers.find(x => x.id === ministerId);
  if (!m) return { ok: false, msg: "未找到大臣" };
  const prevId = state.offices[officeKey];
  if (prevId) {
    const prev = state.ministers.find(x => x.id === prevId);
    if (prev) prev.office = null;
  }
  if (m.office && state.offices[m.office] === m.id) {
    state.offices[m.office] = null;
  }
  m.office = officeKey;
  state.offices[officeKey] = m.id;
  pushLog(state, "吏部任免：任命【" + m.name + "】为" + (OFFICES.find(o => o.key === officeKey)?.name || officeKey) + "。");
  return { ok: true, msg: "任命成功" };
}

export function emperorAction(state, actionType) {
  if (state.emperor.tili < 15 && actionType !== "rest") {
    return { ok: false, msg: "体力不足（需15点），请先在养心殿歇息" };
  }
  switch (actionType) {
    case "rest":
      addEmperorAttr(state, "tili", 35);
      addEmperorAttr(state, "jiankang", 3);
      addEmperorAttr(state, "kuaile", 5);
      pushLog(state, "养心殿歇息：体力+35，健康+3，快乐+5。");
      return { ok: true, msg: "歇息完毕" };
    case "study":
      addEmperorAttr(state, "tili", -15);
      addEmperorAttr(state, "wenxue", 8);
      addEmperorAttr(state, "caiyi", 5);
      pushLog(state, "藏书阁研读：文学+8，才艺+5，体力-15。");
      return { ok: true, msg: "研读完毕" };
    case "train":
      addEmperorAttr(state, "tili", -15);
      addEmperorAttr(state, "wuli", 8);
      addEmperorAttr(state, "tineng", 6);
      pushLog(state, "习武场演武：武术+8，体能+6，体力-15。");
      return { ok: true, msg: "演武完毕" };
    case "pray":
      addEmperorAttr(state, "tili", -10);
      addEmperorAttr(state, "daode", 8);
      addAllOwnCitiesAttr(state, "minxin", 2);
      pushLog(state, "礼佛寺祈福：道德+8，全国民心+2，体力-10。");
      return { ok: true, msg: "祈福完毕" };
    default:
      return { ok: false, msg: "未知行动" };
  }
}

// === 历史模式 本纪 (cd_cardevent) ===
export function checkBenjiEvents(state) {
  if (state.pendingBenji || !state.benjiEvents || state.benjiEvents.length === 0) return null;
  for (const ev of state.benjiEvents) {
    const doneTimes = state.benjiTriggerCount[ev.id] || 0;
    const maxTimes = ev.times > 0 ? ev.times : 1;
    if (doneTimes >= maxTimes) continue;
    if (state.benjiDone[ev.id]) continue;
    if (ev.huihe > 0 && state.huihe < ev.huihe) continue;
    if (evalCardEventTriggers(state, ev.trigger)) {
      const dialogueLines = collectDialogueLines(state, ev.dialogue);
      state.pendingBenji = {
        event: ev,
        dialogueLines,
      };
      return state.pendingBenji;
    }
  }
  return null;
}

export function collectDialogueLines(state, startDialogueId) {
  const lines = [];
  let cur = startDialogueId;
  const seen = new Set();
  while (cur && cur > 0 && !seen.has(cur) && lines.length < 12) {
    seen.add(cur);
    const d = state.benjiDialogues[String(cur)] || state.benjiDialogues[cur];
    if (!d) break;
    if (d.text) lines.push(d.text);
    cur = Array.isArray(d.next) && d.next.length > 0 ? d.next[0] : 0;
  }
  return lines;
}

export function resolvePendingBenji(state, choiceIdx = 0) {
  if (!state.pendingBenji) return { ok: false, msg: "无待处理本纪事件" };
  const ev = state.pendingBenji.event;
  let rewardList = ev.reward || [];
  let choiceLabel = "确认";
  let followDialogueId = 0;

  if (Array.isArray(ev.selects) && ev.selects.length > 0) {
    const sel = ev.selects[Math.min(choiceIdx, ev.selects.length - 1)];
    choiceLabel = sel[0] || ("选项" + (choiceIdx + 1));
    const rewKey = sel[1] || ("selectReward" + choiceIdx);
    rewardList = ev[rewKey] || ev["selectReward" + choiceIdx] || ev.reward || [];
    const dlgKey = sel[2] || ("dialogue" + choiceIdx);
    followDialogueId = ev[dlgKey] || 0;
  }

  const { logs, cutscenePlotId } = applyCardEventRewards(state, rewardList);
  state.benjiTriggerCount[ev.id] = (state.benjiTriggerCount[ev.id] || 0) + 1;
  if (!state.benjiDone[ev.id]) state.benjiDone[ev.id] = "success";
  state.emperorScore += 25;

  // Check 历史觉醒 threshold (>= 5 completed benji events, or >= half if emperor has fewer than 10)
  const doneCount = Object.keys(state.benjiDone).length;
  const awakenNeed = Math.min(5, Math.max(2, Math.ceil(state.benjiEvents.length / 2)));
  if (!state.awakened && state.benjiEvents.length > 0 && doneCount >= awakenNeed) {
    state.awakened = true;
    addEmperorAttr(state, "huangwei", 100);
    state.emperorScore += 200;
    pushLog(state, "★ 历史觉醒达成！【" + state.emperorName + "】完成 " + doneCount + " 条本纪，皇威+100，帝王积分+200！");
  }

  const followLines = followDialogueId ? collectDialogueLines(state, followDialogueId) : [];
  const plotLines = cutscenePlotId && state.benjiPlots[String(cutscenePlotId)]
    ? state.benjiPlots[String(cutscenePlotId)].map(p => (p.name ? p.name + "：" : "") + p.text)
    : [];

  pushLog(state, "本纪【" + ev.name + "】(" + choiceLabel + ")：" + (logs.length ? logs.join("，") : "剧情推进") + "。");
  state.pendingBenji = null;
  state.lastFinanceReport = computeMonthlyFinance(state);
  return { ok: true, eventId: ev.id, name: ev.name, logs, followLines, plotLines };
}

/**
 * Advance one time slot (清晨->午间->傍晚->深夜->下月清晨).
 */
export function advanceTimeSlot(state, data) {
  if (!state.alive) return { ok: false, msg: "驾崩已毕" };
  if (state.timeSlot < 3) {
    state.timeSlot++;
    checkBenjiEvents(state);
    return { ok: true, monthEnded: false, timeSlot: state.timeSlot };
  }
  return endMonth(state, data);
}

/**
 * End current month: settle finances, growth, construction, per-turn modifiers, amnesty unrest, and Benji checks.
 */

let _soldierFightCache = null;
// Exact 4399 main_1798026194522.min.js Country.prototype.junshi / jingji / guoli formulas:
//   junshi = sum(cd_soldiers.cfg[city.bingzhong].fight * city.jundui)
//   city.jingji = (nongye + shangye + kuangye) * chengzhen * (techans.length + 1) * city_val(1.5)
//   country.jingji = Math.round(sum(city.jingji) * country_val(100))
//   country.guoli = country.junshi
export function syncCountryPowerStats(state, coreOverride) {
  if (coreOverride?.soldierFight) _soldierFightCache = coreOverride.soldierFight;
  const fightMap = _soldierFightCache || state._soldierFight || null;
  const cities = state.cities || [];
  const list = (state.histCountries && state.histCountries.length) ? state.histCountries : (state.countries || []);
  for (const c of list) {
    const ownerKey = c.id === 1 ? 0 : c.id;
    const owned = cities.filter(ct => ct.owner === ownerKey);
    const cityNum = owned.length;
    let junshi = 0;
    let jingji = 0;
    for (const ct of owned) {
      const bzId = ct.bingzhong ?? c.bingzhong ?? 71;
      const ssf = (fightMap && fightMap[bzId] != null) ? Math.floor(fightMap[bzId]) : 24;
      junshi += ssf * (ct.jundui || 180000);
      const ecoBase = ((ct.nongye || 30) + (ct.shangye || 30) + (ct.kuangye || 30)) * (ct.chengzhen || 60);
      const techanMult = (Array.isArray(ct.techans) ? ct.techans.length : 1) + 1;
      jingji += ecoBase * techanMult * 1.5; // cd_xingshangsi.cfg.city_val = 1.5
    }
    jingji = Math.round(jingji * 100); // cd_xingshangsi.cfg.country_val = 100
    c.cities = cityNum;
    c.cityNum = cityNum;
    c.junshi = Math.floor(junshi);
    c.military = c.junshi;
    c.jingji = Math.round(jingji);
    c.economy = c.jingji;
    c.guoli = c.junshi; // exact client_dec.js: guoli { get() { return this.junshi; } }
  }
  if (state.countries && state.countries !== list) {
    const byId = new Map(list.map(x => [x.id, x]));
    const byName = new Map(list.map(x => [x.name, x]));
    for (const c of state.countries) {
      const src = byId.get(c.id) || byName.get(c.name);
      if (src) {
        c.cities = src.cities; c.cityNum = src.cityNum;
        c.junshi = src.junshi; c.military = src.military;
        c.jingji = src.jingji; c.economy = src.economy;
        c.guoli = src.guoli;
      }
    }
  }
}

export function endMonth(state, data) {
  const trePreM2 = state.treasury;
  tickM2MonthEnd(state, data);
  const m2Delta = state.treasury - trePreM2;
  if (m2Delta !== 0) {
    state.treasury = trePreM2;
    state.quarterlyAccrual = (state.quarterlyAccrual || 0) + m2Delta;
  }
  const fin = computeMonthlyFinance(state);
  // Exact client SalaryManager.updateSalaryMonth (@5750975) + countAveEarn (@5752200):
  // Push [shouRu, zhiChu] each month; on 3rd month-end (entering month 4, 7, 10, 1), book average (sum((r-e)/t)) into treasury & add zouZheId:10
  if (!Array.isArray(state.monthMoneys)) state.monthMoneys = [];
  state.monthMoneys.push([fin.totalIncome, fin.totalExpense]);
  state.quarterlyAccrual = (state.quarterlyAccrual || 0) + (fin.monthlyNetSilver ?? fin.net);
  state.quarterMonthCount = (state.quarterMonthCount || 0) + 1;
  if (state.quarterMonthCount >= 3) {
    const tLen = state.monthMoneys.length;
    const avgNet = Math.floor(state.monthMoneys.reduce((acc, pair) => acc + (pair[0] - pair[1]) / tLen, 0));
    state.treasury = Math.max(0, state.treasury + avgNet);
    state.lastQuarterlyTax = avgNet;
    state.monthMoneys = [];
    state.quarterlyAccrual = 0;
    state.quarterMonthCount = 0;
    const taxZouText = "启奏皇上：\n本季度税收为：" + zhengWan(avgNet) + "万两" + "。\n国库当前银两：" + zhengWan(state.treasury) + "万两。";
    addZouZhe(state, { zouZheId: 10, content: taxZouText }, data?.court);
    pushLog(state, taxZouText);
  }
  // Month-end billing: active construction projects (1两/工匠/月) + deferred recruit costs
  let monthEndExtraCost = state.pendingMonthEndCost || 0;
  state.pendingMonthEndCost = 0;
  for (const proj of (state.activeBuildProjects || [])) {
    if (proj.remainingWork > 0 && proj.workers > 0) {
      monthEndExtraCost += proj.workers * 1;
      proj.remainingWork = Math.max(0, proj.remainingWork - proj.workers);
    }
  }
  state.activeBuildProjects = (state.activeBuildProjects || []).filter(p => p.remainingWork > 0);
  if (monthEndExtraCost > 0) {
    state.treasury = Math.max(0, state.treasury - monthEndExtraCost);
  }
  state.lastFinanceReport = fin;

  // Tax morale effect & natural city growth
  const tax = TAX_LEVELS[state.taxLevel] || TAX_LEVELS[2];
  if (tax.minxinDelta !== 0) addAllOwnCitiesAttr(state, "minxin", tax.minxinDelta);
  if (state.taxLevel === 4) addAllOwnCitiesAttr(state, "zhian", -2);

  // Amnesty unrest aftermath
  if (state.amnestyUnrestMonths > 0) {
    state.amnestyUnrestMonths--;
    addAllOwnCitiesAttr(state, "zhian", -3);
  }

  // City population & zhuangding growth
  const own = state.cities.filter(c => c.owner === 0);
  for (const c of own) {
    const popGain = Math.round(c.renkou * 0.008 * Math.max(0.3, c.minxin / 80));
    c.renkou += popGain;
    c.zhuangding += Math.round(popGain * 0.25);
    if (state.cityGrowthBonus.nongye) c.nongye = Math.min(state.caps.nongye, c.nongye + state.cityGrowthBonus.nongye);
    if (state.cityGrowthBonus.shangye) c.shangye = Math.min(state.caps.shangye, c.shangye + state.cityGrowthBonus.shangye);
  }

  // AI countries monthly economy & military evolution (M32)
  const aiCities = state.cities.filter(c => c.owner !== 0);
  for (const c of aiCities) {
    const seed = ((c.id * 31 + state.huihe * 17) % 11) - 3; // deterministic varied growth [-3..+7]
    c.nongye = Math.max(10, Math.min(600, (c.nongye || 30) + Math.max(1, 2 + (seed % 3))));
    c.shangye = Math.max(10, Math.min(1500, (c.shangye || 30) + Math.max(1, 3 + (seed % 4))));
    c.kuangye = Math.max(10, Math.min(600, (c.kuangye || 30) + Math.max(1, 1 + (seed % 2))));
    c.chengzhen = Math.max(20, Math.min(1000, (c.chengzhen || 60) + (seed > 0 ? 1 : 0)));
    const rec = Math.round((c.renkou || 400000) * 0.004) + (seed * 450);
    c.jundui = Math.max(20000, Math.min(c.maxjundui || 500000, (c.jundui || 180000) + rec));
  }
  syncCountryPowerStats(state);

  // Construction queue progress
  for (let i = state.buildQueue.length - 1; i >= 0; i--) {
    const q = state.buildQueue[i];
    q.remainingHuihe--;
    if (q.remainingHuihe <= 0) {
      state.buildings[q.buildId] = q.targetLv;
      state.craftsmenFree = Math.min(state.craftsmen, state.craftsmenFree + q.craftsmenUsed);
      pushLog(state, "工部竣工：【" + q.name + " Lv." + q.targetLv + "】落成！");
      state.buildQueue.splice(i, 1);
    }
  }

  // Advance calendar
  state.huihe++;
  state.month++;
  if (state.month > 12) {
    state.month = 1;
    state.year++;
    state.emperor.age++;
    for (const m of (state.ministers || [])) { m.age = (m.age || 30) + 1; m.shiling = (m.shiling || 0) + 1; }
    for (const c of (state.harem?.consorts || [])) { c.age = (c.age || 18) + 1; }
    for (const ch of (state.harem?.children || [])) { ch.age = (ch.age || 1) + 1; }
    state.emperorScore += Math.round(50 * state.diffMult.scoreMult);
    pushLog(state, "岁序更迭：" + state.eraName + state.year + "年新春，帝王积分+" + Math.round(50 * state.diffMult.scoreMult) + "。");
  }
  state.timeSlot = 0;
  state.morningCourtDone = false;
  state.playedCekaThisTurn = [];

  // Expire finished Ceka
  state.activeCeka = state.activeCeka.filter(c => c.permanent || c.expiresAtHuihe > state.huihe);

  // Tick per-turn (huihe=1) modifiers from cd_card.cfg
  tickModifiers(state);
  tickTraining(state);
  state.caps.xunlian = trainingLimits(state).max;

  // Monthly stamina recovery & lifespan check
  addEmperorAttr(state, "tili", 25);
  if (state.huihe >= state.emperor.shouming) {
    state.alive = false;
    pushLog(state, "大行皇帝寿终正寝，在位 " + state.year + " 年。");
  }

  // New monthly memorials & Benji trigger check
  generateMonthlyZouzhe(state, data.court);
  checkBenjiEvents(state);

  pushLog(state, "国库当前银两：" + zhengWan(state.treasury) + "万两。");
  return { ok: true, monthEnded: true, finance: fin };
}

export function validateStateNoNaN(state) {
  const issues = [];
  const checkObj = (obj, prefix) => {
    for (const [k, v] of Object.entries(obj)) {
      if (typeof v === "number" && !Number.isFinite(v)) issues.push(prefix + "." + k + "=" + v);
    }
  };
  checkObj(state.emperor, "emperor");
  checkObj(state.equipment, "equipment");
  for (const k of ["treasury", "craftsmen", "craftsmenFree", "capitalTroops", "armyTraining", "emperorScore", "year", "month", "huihe"]) {
    if (!Number.isFinite(state[k])) issues.push(k + "=" + state[k]);
  }
  for (const c of state.cities.slice(0, 20)) {
    checkObj(c, "city[" + c.id + "]");
  }
  return issues;
}

export function endMorningCourt(state) {
  state.emperor.tili = Math.max(0, (state.emperor.tili || 110) - 15);
  state.emperor.jiankang = Math.max(0, (state.emperor.jiankang || 100) - 10);
  state.emperor.kuaile = Math.max(0, (state.emperor.kuaile || 100) - 10);
  state.timeSlot = 1; // 清晨 -> 晌午
  state.morningCourtDone = true;
  pushLog(state, "退朝返回主界面（晌午），体力-15、健康-10、快乐-10。");
  return { ok: true, tili: state.emperor.tili, jiankang: state.emperor.jiankang, kuaile: state.emperor.kuaile };
}

export function sleepWholeDay(state, data) {
  state.emperor.tili = state.caps?.tili ?? 110;
  state.emperor.jiankang = state.caps?.jiankang ?? 100;
  zouZheRoundUpdate(state);
  simulateMonthEndWars(state, data?.court);
  const r = endMonth(state, data);
  state.emperor.tili = state.caps?.tili ?? 110;
  state.emperor.jiankang = state.caps?.jiankang ?? 100;
  return r;
}


export function acquireTreasure(state, treasureId, data) {
  const list = data?.treasures?.list || [];
  const item = list.find(t => t.id === Number(treasureId));
  if (!item) return { ok: false, msg: "珍宝编号无效" };
  state.treasures = state.treasures || [];
  const existing = state.treasures.find(t => t.id === item.id);
  if (existing) existing.qty = (existing.qty || 1) + 1;
  else state.treasures.push({ id: item.id, qty: 1, identified: Boolean(item.jianding) });
  if (item.cangshuge === 1) {
    state.books = state.books || [];
    if (!state.books.includes(item.id)) state.books.push(item.id);
  }
  return { ok: true, item, msg: "获得珍宝：" + item.name };
}

export function removeTreasure(state, treasureId) {
  state.treasures = (state.treasures || []).filter(t => t.id !== Number(treasureId));
  state.books = (state.books || []).filter(id => id !== Number(treasureId));
  return { ok: true };
}


export function swapMinisterOffice(state, officeName, newMinisterId) {
  const mins = state.ministers || [];
  const nextM = mins.find(m => m.id === Number(newMinisterId));
  if (!nextM) return { ok: false, msg: "未找到接任官员" };
  const prevM = mins.find(m => m.officeName === officeName && m.id !== nextM.id);
  const oldName = prevM ? prevM.name : "原任官员";
  if (prevM) {
    prevM.office = null;
    prevM.officeName = "赋闲";
  }
  nextM.officeName = officeName;
  const edict = `奉天承运皇帝诏曰：${oldName}的${officeName}一职由${nextM.name}接任，${oldName}暂安排在${state.capitalName || "燕京"}赋闲，朝廷另有任用。钦此`;
  state.lastEdict = { title: "奉天承运皇帝诏曰", text: edict, oldName, newName: nextM.name, officeName };
  return { ok: true, edict, oldName, newName: nextM.name, officeName };
}




// === FAITHFUL PORT: FightManager (@main_1798026194522.min.js:3122200..3130900) ===
export const COUNTRY_RELATION_TYPE = { NORMAL: 0, LIANMENG: 1, CHENSHU: 2 }; // @4133540
export const Country_DiYi_Relation = { SI_ZHAN: 0, JIAO_ZHAN: 1, YAN_WU: 2, PU_TONG: 3, YOU_SHAN: 4, ZUN_JING: 5 }; // @3062274
export const CD_COUNTRY_DIYI = [
  { id: 0, limit: 950, name: "死战", lianxi: -10 },
  { id: 1, limit: 800, name: "交战", lianxi: -8 },
  { id: 2, limit: 600, name: "厌恶", lianxi: -5 },
  { id: 3, limit: 400, name: "普通", lianxi: -3 },
  { id: 4, limit: 100, name: "友善", lianxi: -2 },
  { id: 5, limit: 0, name: "尊敬", lianxi: -1 },
]; // cd_country.diyi
export const CD_DIFFICULTY_ATKRATE = [0, 3, 6, 9, 12, 15]; // cd_juqing.difficulty[nandu].atkrate

function _indexRandom(n, rng = Math.random) { return Math.floor(rng() * n); } // MathUtils.indexRandom @14571476
function _checkPr(p, rng = Math.random) { return _indexRandom(100, rng) < p; } // MathUtils.checkPr @14571538
function _arrayRandom(arr, rng = Math.random) {
  if (!arr || arr.length < 1) return undefined;
  return arr[Math.floor(rng() * arr.length)];
} // MathUtils.ArrayRandom @14571114
function _gailvArray(items, rng = Math.random) {
  const bag = [];
  for (let n = 0; n < items.length; n++) {
    for (let r = 0; r < items[n]._gailv; r++) bag.push(items[n]._mingcheng);
  }
  return _arrayRandom(bag, rng);
} // MathUtils.gailvArray @14571319

export function getQuanZhongNum(e, t, a) {
  return Math.floor(Math.max(0, e - t) / a);
} // FightManager.getQuanZhongNum @3129330

export function getQuanZhongNum1(e, t, a) {
  return Math.floor(Math.max(0, t - e) / a);
} // FightManager.getQuanZhongNum1 @3129415

export function countryDiYiRelation(diyi) {
  return CD_COUNTRY_DIYI.find(t => diyi >= t.limit) || CD_COUNTRY_DIYI[5];
} // CountryManager.countryDiYiRelation @3074658

export function isCountryRelation(e, t, a) {
  if (!e || !t) return false;
  e.guanxi = e.guanxi || [];
  if (!e.guanxi[t.id]) e.guanxi[t.id] = [0, 0];
  const n = e.guanxi[t.id][0];
  return a !== undefined ? n === a : (n === COUNTRY_RELATION_TYPE.CHENSHU || n === COUNTRY_RELATION_TYPE.LIANMENG);
} // mapModule.isCountryRelation @3259645

export function isNoATKRelation(e, t) {
  return isCountryRelation(e, t);
} // CountryManager.isNoATKRelation @3071488

export function isCountryFight(e, t) {
  return !isNoATKRelation(e, t) && (t?.xingge || "普通") !== "软弱";
} // FightManager.isCountryFight @3129580

export function countryFightNum(xingge = "普通", atkrate = 0, cardBonus = 0) {
  const a = { "软弱": 0, "普通": 3, "不屈": 5, "霸道": 8 };
  let n = a[xingge] ?? 3;
  if (xingge !== "软弱") n += atkrate;
  return n + cardBonus;
} // FightManager.countryFightNum @3122861

export function isCityFight(e, t, diffId = 0, rng = Math.random) {
  const atkrate = CD_DIFFICULTY_ATKRATE[diffId] ?? 0;
  const a = _checkPr(countryFightNum(t?.xingge || "普通", atkrate, 0), rng);
  const n = (e.jundui || 0) > 0.8 * (e.maxjundui || 180000);
  return a && n;
} // FightManager.isCityFight @3122770

export function isNearCity(cityId, targetOwner, cityById) {
  const c = cityById.get(cityId);
  if (!c) return false;
  for (const nid of (c.neighbor || [])) {
    const nb = cityById.get(Number(nid));
    if (nb && nb.owner === targetOwner) return true;
  }
  return false;
} // MapManager.isNearCity @12764300

export function setNearCountryDiYi(e, t, cityById) {
  if (isNearCity(e.id, 0, cityById)) {
    const a = { "霸道": 3, "不屈": 0, "普通": 1, "软弱": 0 };
    t.diyi = (t.diyi ?? 500) + (a[t.xingge || "普通"] ?? 0);
  }
} // FightManager.setNearCountryDiYi @3122620

export function isFightOtherCity(e, t, a, state, countryByOwner) {
  if (!t || t.owner === e.owner) return false;
  if (t.owner === 0 && (state.tujueGongTime || 0) > 0) return false;
  for (const g of (state.otherCountryGongTime || [])) {
    if (t.owner === 0 && g.id === a.id && g.huihe > 0) return false;
  }
  const s = countryDiYiRelation(a.diyi ?? 500);
  const u = s.id === Country_DiYi_Relation.JIAO_ZHAN || s.id === Country_DiYi_Relation.SI_ZHAN;
  const defCountry = countryByOwner.get(t.owner);
  if (!defCountry) return false;
  return (t.owner !== 0 || u) && isCountryFight(a, defCountry);
} // FightManager.isFightOtherCity @3123160

export function getCityFightResult(defCity, zongbing = null, rng = Math.random) {
  const zb = zongbing || defCity?.zongbing || { wuli: 60, zhili: 60 };
  const t = zb.wuli ?? 60;
  const a = zb.zhili ?? 60;
  const jundui = defCity?.jundui ?? 180000;
  const n = 1 + getQuanZhongNum(jundui, 3e5, 1e5) + getQuanZhongNum(a, 80, 10) + getQuanZhongNum(t, 80, 10);
  const i = 2 + getQuanZhongNum1(jundui, 3e5, 1e5) + getQuanZhongNum1(a, 60, 10) + getQuanZhongNum1(t, 60, 10);
  const r = 4 + getQuanZhongNum1(a, 30, 10) + getQuanZhongNum1(t, 30, 10);
  const res = _gailvArray([
    { _gailv: n, _mingcheng: "惨败" },
    { _gailv: i, _mingcheng: "普通" },
    { _gailv: r, _mingcheng: "简单" },
  ], rng);
  if (res === "惨败") return { result: "惨败", conquered: false, keepRatio: 0.6 };
  if (res === "普通") return { result: "普通", conquered: true, keepRatio: 0.7 };
  return { result: "简单", conquered: true, keepRatio: 0.8 };
} // FightManager.getCityFightResult @3128760

export function dealZhiFu(defCity, isPlayerLost, atkCity, state, court = null, rng = Math.random) {
  let msg = "";
  const zf = defCity.zhifu || { name: "—", zhongcheng: 75 };
  if (_indexRandom(100, rng) < 25) {
    msg = (zf.zhongcheng < 70 && _indexRandom(100, rng) < 20)
      ? (defCity.name + "陷落，知府:" + zf.name + "已投降敌军。")
      : (defCity.name + "陷落，知府:" + zf.name + "宁死不屈，被敌人斩首。");
  } else if (isPlayerLost) {
    msg = defCity.name + "陷落，知府:" + zf.name + "逃离战场，正在赶回京城。";
  }
  const oldOwner = defCity.owner;
  defCity.owner = atkCity.owner;
  // Sync histCountries lingdi (changeLingDi @3217811)
  for (const c of (state.histCountries || [])) {
    const cOwner = c.id === 1 ? 0 : c.id;
    if (cOwner === oldOwner && Array.isArray(c.lingdi)) {
      const idx = c.lingdi.indexOf(defCity.id);
      if (idx >= 0) c.lingdi.splice(idx, 1);
    } else if (cOwner === atkCity.owner && Array.isArray(c.lingdi)) {
      if (!c.lingdi.includes(defCity.id)) c.lingdi.push(defCity.id);
    }
  }
  if (isPlayerLost) {
    addZouZhe(state, { zouZheId: 0, content: msg }, court);
    state.loseCityNum = (state.loseCityNum || 0) + 1;
  }
  return msg;
} // FightManager.dealZhiFu @3129660

export function otherCityFight(e, state, court = null, rng = Math.random, ctx = null) {
  const cityById = ctx?.cityById || new Map((state.cities || []).map(c => [c.id, c]));
  const countryByOwner = ctx?.countryByOwner || new Map((state.histCountries || []).map(c => [c.id === 1 ? 0 : c.id, c]));
  const bingbuLines = ctx?.bingbuLines || [];
  const urgentLines = ctx?.urgentLines || [];

  if (e.owner !== 0) {
    const n = countryByOwner.get(e.owner);
    if (n) {
      setNearCountryDiYi(e, n, cityById);
      const canFight = isCityFight(e, n, state.difficultyId ?? 0, rng);
      const targets = [];
      if (canFight) {
        for (const nid of (e.neighbor || [])) {
          const nb = cityById.get(Number(nid));
          if (isFightOtherCity(e, nb, n, state, countryByOwner)) targets.push(nb);
        }
      }
      if (targets.length > 0) {
        const h = _arrayRandom(targets, rng);
        const l = countryByOwner.get(h.owner);
        const p = l ? l.name : "";
        const outcome = getCityFightResult(h, h.zongbing, rng);
        const d = outcome.result;
        let f = "";
        if (h.owner === 0) {
          state.totalFightNum = (state.totalFightNum || 0) + 1;
          if (d === "惨败") {
            e.jundui = Math.ceil(0.6 * (e.jundui || 0));
            h.jundui = Math.ceil(0.6 * (h.jundui || 0));
            f = n.name + "发动猛烈进攻。守备军顽强抵抗，暂时打退了敌人的进攻。";
          } else if (d === "普通") {
            addEmperorAttr(state, "huangwei", -3);
            e.jundui = Math.ceil(0.7 * (e.jundui || 0));
            h.jundui = Math.ceil(0.7 * (h.jundui || 0));
            dealZhiFu(h, true, e, state, court, rng);
            f = n.name + "连续多日强攻州府，州府失守了。";
          } else {
            e.jundui = Math.ceil(0.8 * (e.jundui || 0));
            h.jundui = Math.ceil(0.8 * (h.jundui || 0));
            dealZhiFu(h, true, e, state, court, rng);
            f = h.name + "守备军完全无力招架，州府被占领了。";
          }
          const alertText = "六百里急报，我国州府" + h.name + "正在遭受" + n.name + "部队进犯。\n" + f;
          urgentLines.push(alertText);
          addZouZhe(state, { zouZheId: 0, content: alertText }, court);
        } else {
          if (d === "惨败") {
            e.jundui = Math.ceil(0.6 * (e.jundui || 0));
            h.jundui = Math.ceil(0.6 * (h.jundui || 0));
            f = "战报：" + h.name + "守住了州府。";
          } else if (d === "普通") {
            e.jundui = Math.ceil(0.7 * (e.jundui || 0));
            h.jundui = Math.ceil(0.7 * (h.jundui || 0));
            f = "战报：" + h.name + "被攻下了。";
            dealZhiFu(h, false, e, state, court, rng);
          } else {
            e.jundui = Math.ceil(0.8 * (e.jundui || 0));
            h.jundui = Math.ceil(0.8 * (h.jundui || 0));
            f = "战报：" + h.name + "被攻下了。";
            dealZhiFu(h, false, e, state, court, rng);
          }
          const S = "启禀皇上：" + n.name + "的部队进攻了" + p + "的" + h.name + "。\n" + f;
          bingbuLines.push(S);
          addZouZhe(state, { zouZheId: 0, content: S }, court);
        }
      }
    }
  }
  // Monthly garrison regeneration (@3128350): e.jundui += Math.floor(0.02 * e.maxjundui + 5000 * getQuanZhongNum(tongyu, 70, 10))
  const tongyu = e.zongbing?.tongyu ?? 60;
  const E = 5000 * getQuanZhongNum(tongyu, 70, 10);
  const maxJ = e.maxjundui || 180000;
  e.jundui = Math.max(0, Math.min(maxJ, (e.jundui || 0) + Math.floor(0.02 * maxJ + E)));
} // FightManager.otherCityFight @3124057..@3128760

export function simulateMonthEndWars(state, court = null, rng = Math.random) {
  const cityById = new Map((state.cities || []).map(c => [c.id, c]));
  const countryByOwner = new Map((state.histCountries || []).map(c => [c.id === 1 ? 0 : c.id, c]));
  const bingbuLines = [];
  const urgentLines = [];
  const ctx = { cityById, countryByOwner, bingbuLines, urgentLines };
  // travelOtherCityFight (@12795800): iterate every city on the map
  for (const city of (state.cities || [])) {
    otherCityFight(city, state, court, rng, ctx);
  }
  const report = {
    jizou: urgentLines,
    bingbu: bingbuLines,
    libu: [],
    hubu: [],
    libu2: [],
    gongbu: [],
    xingbu: [],
    neiting: [],
    dongchang: [],
  };
  state.monthEndReport = report;
  return report;
}

export * from "./m16_systems.js";
