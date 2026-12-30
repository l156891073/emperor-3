/**
 * 4399《皇帝成长计划2》Milestone 2 全单机扩展系统引擎
 * 覆盖：后宫/21位分/太后/宫斗/选秀/皇子女/太傅/夺嫡/宗人府/东厂/诏狱/大理寺/
 *       工部59建筑227级+6武器作坊/兵部323兵种+67官职+战争+敌国AI回合/
 *       京城/西殿/炼丹/珍宝/狩猎/科举/1092问答/世界事件/全模式演义录/成就
 */
import { addEmperorAttr } from "./opcode_engine.js";

export const EVENT_DEPTS = [
  { key: "jizou", name: "急奏" },
  { key: "bingbu", name: "兵部" },
  { key: "libu", name: "吏部" },
  { key: "hubu", name: "户部" },
  { key: "libu2", name: "礼部" },
  { key: "gongbu", name: "工部" },
  { key: "xingbu", name: "刑部" },
  { key: "neiting", name: "内廷" },
  { key: "dongchang", name: "东厂" },
];

function nextRand(_state) {
  return Math.random();
}
function rInt(state, lo, hi) {
  if (hi <= lo) return lo;
  return lo + Math.floor(nextRand(state) * (hi - lo + 1));
}
function pick(state, arr) {
  if (!arr || !arr.length) return null;
  return arr[Math.floor(nextRand(state) * arr.length)];
}

export function emptyDeptLogs() {
  return { jizou: [], bingbu: [], libu: [], hubu: [], libu2: [], gongbu: [], xingbu: [], neiting: [], dongchang: [] };
}

export function addDeptLog(state, dept, text) {
  if (!state.monthEventLogs) state.monthEventLogs = emptyDeptLogs();
  const key = state.monthEventLogs[dept] ? dept : "jizou";
  state.monthEventLogs[key].push(text);
  if (state.monthEventLogs[key].length > 40) state.monthEventLogs[key].shift();
}

function pushMainLog(state, msg) {
  const MONTHS = ["正月", "二月", "三月", "四月", "五月", "六月", "七月", "八月", "九月", "十月", "冬月", "腊月"];
  const mName = MONTHS[(state.month - 1) % 12] || (state.month + "月");
  const stamp = state.eraName + state.year + "年" + mName;
  state.logs.unshift("[" + stamp + "] " + msg);
  if (state.logs.length > 160) state.logs.length = 160;
}

export function checkAchievements(state, data) {
  if (!state.achievements) return;
  const st = state.achievements.stats;
  const unlock = (id, title) => {
    if (!state.achievements.unlocked[id]) {
      state.achievements.unlocked[id] = { title, year: state.year, month: state.month };
      state.emperorScore = (state.emperorScore || 0) + 50;
      addDeptLog(state, "jizou", "★ 达成成就【" + title + "】，帝王积分+50！");
    }
  };
  if (st.warsWon >= 1) unlock("war_1", "初战告捷");
  if (st.warsWon >= 5) unlock("war_5", "开疆拓土");
  if (st.casesSolved >= 1) unlock("case_1", "明镜高悬");
  if (st.casesSolved >= 5) unlock("case_5", "青天大老爷");
  if (st.kejuHeld >= 1) unlock("keju_1", "开科取士");
  if (st.quizCorrect >= 3) unlock("quiz_3", "博学鸿儒");
  if (st.hunts >= 1) unlock("hunt_1", "秋狝围猎");
  if (st.childrenBorn >= 1) unlock("child_1", "皇嗣绵延");
  if (st.buildingsBuilt >= 3) unlock("build_3", "大兴土木");
  if (st.gongdouSolved >= 1) unlock("gd_1", "清肃六宫");
  if (state.year >= 3) unlock("reign_3", "坐稳江山");
  const ownCities = state.cities.filter(c => c.owner === 0).length;
  if (ownCities >= 25) unlock("cities_25", "一统雏形");
  // Also check original cd_achievement triggers
  const coreAch = data?.modes?.achievements?.core || [];
  for (const a of coreAch) {
    if (a.times <= st.warsWon + st.buildingsBuilt + st.kejuHeld) {
      unlock("orig_" + a.id, a.title);
    }
  }
}

export function initM2State(state, data, opts = {}) {
  const haremData = data?.harem || {};
  const milData = data?.military || {};
  const weiFen = haremData.weiFen || [
    { id: 1, name: "皇后", sort: 1, gongzi: 20000 },
    { id: 2, name: "皇贵妃", sort: 2, gongzi: 15000 },
    { id: 3, name: "贵妃", sort: 3, gongzi: 12000 },
    { id: 4, name: "妃", sort: 4, gongzi: 10000 },
    { id: 5, name: "贵人", sort: 10, gongzi: 4000 },
    { id: 6, name: "才人", sort: 12, gongzi: 2500 },
  ];

  if (!state.dynastyShort) state.dynastyShort = opts.dynastyShort || (state.dynastyName || "大明");
  if (!state.capitalName) state.capitalName = state.cities.find(c => c.isCapital)?.name || state.cities[0]?.name || "燕京";
  state.savePenaltyMode = Boolean(opts.savePenaltyMode);
  state.monthEventLogs = emptyDeptLogs();
  state.lastMonthEventLogs = null;
  state.pendingMonthReport = false;
  state.morningsSkipped = 0;

  // Initial adult (18+) consorts from rosters
  const rosterC = data?.rosters?.consorts || [];
  const initConsorts = [];
  const cleanWF = weiFen.filter(w => w.name && w.name.trim() && w.name.trim() !== "+").sort((a, b) => (b.sort ?? 0) - (a.sort ?? 0));
  const wfQueen = cleanWF.find(w => w.name.includes("皇后")) || cleanWF[0] || { id: 1, name: "皇后", gongzi: 20000 };
  const wfMid = cleanWF.find(w => w.name === "宝林") || cleanWF.find(w => w.name.includes("贵人")) || cleanWF[Math.floor(cleanWF.length / 2)] || { id: 4, name: "宝林", gongzi: 1000 };
  const wfLow = cleanWF.find(w => w.name === "常在") || cleanWF.find(w => w.name.includes("才人")) || cleanWF[cleanWF.length - 1] || { id: 2, name: "常在", gongzi: 300 };

  // Original new-game start: 3 consorts (皇后, 宝林, 常在) per play4/031..034
  const startRanks = [wfQueen, wfMid, wfLow];
  for (let i = 0; i < 3; i++) {
    const src = rosterC[(state.emperorCardId * 7 + i * 13) % Math.max(1, rosterC.length)] || {
      id: i + 1, name: ["徐妙云", "谭悦", "薛静黛", "慕容嫣芹"][i], meili: 86, zhili: 80, caiyi: 82, daode: 84,
    };
    const wf = startRanks[i];
    initConsorts.push({
      id: i + 1,
      name: src.name,
      age: 18 + (i % 5), // strictly consenting adults 18+
      weiFenId: wf.id,
      weiFenName: wf.name,
      gongzi: wf.gongzi || 3000,
      chongai: i === 0 ? 120 : 75 + i * 12,
      meili: src.meili || 84,
      zhili: src.zhili || 78,
      caiyi: src.caiyi || 80,
      daode: src.daode || 82,
      health: 95,
      pregnant: 0,
      inColdPalace: false,
      father: src.name[0] + "氏宗亲",
    });
  }

  // Original new-game start: 0 皇子, 0 公主 (play4/047..050: 皇子表 0/0, 公主表 0/0)
  const initChildren = [];

  state.harem = {
    consorts: initConsorts,
    nextConsortId: initConsorts.length + 1,
    taihou: {
      name: "太后", age: 47, favor: 80, health: 90,
      huihao: (haremData.taihou?.huihaoSample?.[0]) || "慈圣",
      zunhao: (haremData.taihou?.zunhaoSample?.[0]) || "仁寿",
      visitedThisMonth: false,
    },
    children: initChildren,
    nextChildId: initChildren.length + 1,
    gongdou: { activeCases: [], resolvedCount: 0, cluesFound: 0 },
    neiwu: {
      history: ["登基大典礼成，六宫初定。"],
      events: ["皇太后移居慈宁宫，命六宫晨昏定省。"],
      gossip: ["御花园近日花开正盛，各宫妃嫔常往游赏。"],
      letters: [],
    },
    draftPool: [],
  };

  // Justice: 东厂 / 诏狱(天牢) / 大理寺
  state.justice = {
    dongchangBudget: 0, // UserInfoBase.diaochajingfei = 0 (@main.min.js:1709842)
    spies: 4,
    intel: [],
    seizedTotal: 0,
    prisoners: [
      { id: 1, name: "贪墨税吏·周某", origin: "地方押解", crime: "私吞税银五万两", months: 1, health: 85, interrogated: false },
    ],
    nextPrisonerId: 2,
    dalisiSolved: [],
    dalisiActiveIdx: 0,
  };

  // Military: 6 weapons, legions, 19 countries + 30 fanguo, 67 official appointments
  const wuqiList = milData.wuqi || [
    { id: 1, name: "朴刀" }, { id: 2, name: "重甲" }, { id: 3, name: "强弓" },
    { id: 4, name: "战马" }, { id: 5, name: "长枪" }, { id: 6, name: "火炮" },
  ];
  const weapons = {};
  for (const w of wuqiList) weapons[w.id] = 500;

  const defaultSoldier = (milData.soldiers && milData.soldiers[0]) || { id: 1, name: "禁卫步兵", type: 1, level: 1, gongji: 20, fanyu: 20, xueliang: 100 };
  const legions = [
    {
      id: 1, name: "京畿中央军", generalId: state.ministers[0]?.id || null,
      soldierId: defaultSoldier.id, soldierName: defaultSoldier.name, soldierType: defaultSoldier.type || 1,
      count: Math.max(10000, Math.floor((state.capitalTroops || 30000) * 0.5)),
      training: state.armyTraining, cityId: state.cities[0]?.id || 1,
    },
  ];

  // Assign countries from cd_country.free (19 countries)
  const countriesSrc = milData.countries || [];
  const factions = countriesSrc.slice(0, 19).map((c, idx) => ({
    id: idx + 1,
    origId: c.id,
    name: c.name || ("邻国#" + (idx + 1)),
    color: c.color || "#8a5a3a",
    relation: 50 + ((idx * 11) % 35) - 15,
    atWar: idx === 1,
    isVassal: idx >= 14,
    power: Math.round((80 + idx * 12) * (state.diffMult?.enemyMult || 1)),
    soldiers: Math.round((25000 + idx * 4500) * (state.diffMult?.enemyMult || 1)),
  }));

  // Map enemy cities onto factions
  const enemyCities = state.cities.filter(c => c.owner !== 0);
  enemyCities.forEach((c, i) => {
    if (factions.length > 0 && (c.owner == null || c.owner < 0)) c.owner = factions[i % factions.length].id;
  });

  state.military = {
    weapons,
    legions,
    nextLegionId: 2,
    factions,
    fanguoCount: (milData.fanguo || []).length,
    officials67: {}, // officeId -> ministerId
    jianzhuDone: {}, // jianzhuId -> true
    warsWon: 0,
  };

  // Palace bags, alchemy, treasures, keju, quiz, hunting, yanyulu, achievements
  state.palace = {
    danYaoBag: { "长寿丹": 1, "补气丸": 2 },
    zhenBaoBag: (data?.events?.zhenbao?.sample || []).slice(0, 4).map(z => ({ id: z.id, name: z.name, value: z.value || 15000 })),
    herbs: 12,
    willHeirId: null,
    poems: ["《登基咏怀》：万里江山入画图，励精图治定皇都。"],
  };

  state.keju = { heldThisYear: false, totalHeld: 0, lastResult: null };
  state.quiz = { answered: 0, correct: 0, active: null };
  state.hunting = { active: null, totalHunts: 0, trophies: 0 };
  state.yanyulu = { unlockedTalents: [], defeatedEnemies: [], points: state.modeId === 10 ? 5 : 2 };
  state.achievements = {
    unlocked: {},
    stats: { warsWon: 0, casesSolved: 0, kejuHeld: 0, quizCorrect: 0, hunts: 0, childrenBorn: 0, buildingsBuilt: 0, gongdouSolved: 0 },
  };
}

// ================= 后宫与禁苑系统 =================

export function visitTaihou(state, action = "qingan", data = null) {
  const th = state.harem.taihou;
  if (action === "qingan") {
    th.favor = Math.min(100, th.favor + 6);
    th.visitedThisMonth = true;
    addEmperorAttr(state, "daode", 2);
    addEmperorAttr(state, "kuaile", 2);
    addDeptLog(state, "neiting", "皇帝赴慈宁宫向皇太后请安，太后甚慰，道德+2，太后好感+6。");
    return { ok: true, msg: "慈宁宫请安礼成：道德+2，太后好感→" + th.favor };
  }
  if (action === "gift") {
    const cost = 30000;
    if (state.treasury < cost) return { ok: false, msg: "国库不足 3 万两" };
    state.treasury -= cost;
    th.favor = Math.min(100, th.favor + 12);
    th.health = Math.min(100, th.health + 4);
    addEmperorAttr(state, "daode", 4);
    addDeptLog(state, "neiting", "献礼慈宁宫（3万两），太后康健+4、好感+12，道德+4。");
    return { ok: true, msg: "献礼太后成功：太后好感→" + th.favor + "，国库-3万两" };
  }
  if (action === "title") {
    const cost = 50000;
    if (state.treasury < cost) return { ok: false, msg: "国库不足 5 万两" };
    state.treasury -= cost;
    const hh = pick(state, data?.harem?.taihou?.huihaoSample) || "慈圣";
    const zh = pick(state, data?.harem?.taihou?.zunhaoSample) || "昭宪";
    th.huihao = hh;
    th.zunhao = zh;
    th.favor = Math.min(100, th.favor + 15);
    addEmperorAttr(state, "huangwei", 8);
    addDeptLog(state, "neiting", "上太后徽号【" + hh + "】、尊号【" + zh + "】，皇威+8，太后好感+15。");
    return { ok: true, msg: "晋上徽号【" + hh + "】尊号【" + zh + "】，皇威+8" };
  }
  return { ok: false, msg: "未知太后操作" };
}

export function attendBedchamber(state, consortId) {
  const c = state.harem.consorts.find(x => x.id === consortId && !x.inColdPalace);
  if ((state.emperor?.age ?? 18) < 18) return { ok: false, msg: "圣上尚未及冠，暂不宜侍寝。" };
  if (!c) return { ok: false, msg: "未找到可侍寝妃嫔" };
  if ((c.age ?? 0) < 18) return { ok: false, msg: "仅成年妃嫔可侍寝" };
  if (state.emperor.tili < 10) return { ok: false, msg: "体力不足（需≥10），请先在养心殿休息" };
  addEmperorAttr(state, "tili", -10);
  addEmperorAttr(state, "kuaile", 8);
  c.chongai += 18;
  let pregMsg = "";
  if (c.pregnant === 0 && nextRand(state) < 0.35) {
    c.pregnant = 1;
    pregMsg = "，太医诊出喜脉！";
    state.harem.neiwu.events.unshift("【喜讯】" + c.weiFenName + c.name + "有孕在身！");
    addDeptLog(state, "neiting", c.weiFenName + c.name + "侍寝后诊出喜脉！");
  } else {
    addDeptLog(state, "neiting", "宣" + c.weiFenName + c.name + "于金龙殿侍寝，宠爱+18，快乐+8。");
  }
  return { ok: true, msg: "金龙殿宣" + c.name + "侍寝：宠爱→" + c.chongai + "，体力-10，快乐+8" + pregMsg };
}

export function promoteConsort(state, consortId, step, data) {
  const c = state.harem.consorts.find(x => x.id === consortId);
  if (!c) return { ok: false, msg: "未找到妃嫔" };
  const weiFen = (data?.harem?.weiFen || []).filter(w => w.name && w.name.trim() && w.name.trim() !== "+").sort((a, b) => (b.sort ?? 0) - (a.sort ?? 0));
  if (!weiFen.length) return { ok: false, msg: "位分表未加载" };
  const curIdx = Math.max(0, weiFen.findIndex(w => w.id === c.weiFenId));
  // step < 0 promotes toward index 0 (皇后); step > 0 demotes
  const nextIdx = Math.max(0, Math.min(weiFen.length - 1, curIdx + step));
  if (nextIdx === curIdx) return { ok: false, msg: step < 0 ? "已居最高位分" : "已居最低位分" };
  const nw = weiFen[nextIdx];
  const oldName = c.weiFenName;
  c.weiFenId = nw.id;
  c.weiFenName = nw.name;
  c.gongzi = nw.gongzi || 3000;
  c.chongai = Math.max(0, c.chongai + (step < 0 ? 15 : -20));
  const verb = step < 0 ? "晋封" : "降位";
  state.harem.neiwu.history.unshift(c.name + "由" + oldName + verb + "为" + nw.name + "。");
  addDeptLog(state, "neiting", c.name + "由【" + oldName + "】" + verb + "为【" + nw.name + "】。");
  return { ok: true, msg: c.name + verb + "为【" + nw.name + "】" };
}

export function toggleColdPalace(state, consortId) {
  const c = state.harem.consorts.find(x => x.id === consortId);
  if (!c) return { ok: false, msg: "未找到妃嫔" };
  c.inColdPalace = !c.inColdPalace;
  c.chongai = Math.max(0, c.chongai + (c.inColdPalace ? -40 : 10));
  const msg = c.inColdPalace ? c.name + "被打入静心苑冷宫。" : c.name + "获准离开静心苑复位。";
  state.harem.neiwu.history.unshift(msg);
  addDeptLog(state, "neiting", msg);
  return { ok: true, msg };
}

export function giftConsort(state, consortId) {
  const c = state.harem.consorts.find(x => x.id === consortId);
  if (!c) return { ok: false, msg: "未找到妃嫔" };
  const cost = 15000;
  if (state.treasury < cost) return { ok: false, msg: "国库不足 1.5 万两" };
  state.treasury -= cost;
  c.chongai += 20;
  addDeptLog(state, "neiting", "赏赐" + c.name + "锦缎珠翠（1.5万两），宠爱+20。");
  return { ok: true, msg: "赏赐" + c.name + "成功：宠爱→" + c.chongai };
}

export function holdSelectionDraft(state, data) {
  const cost = 40000;
  if (state.treasury < cost) return { ok: false, msg: "选秀需国库 4 万两" };
  state.treasury -= cost;
  const pool = data?.rosters?.consorts || [];
  const owned = new Set(state.harem.consorts.map(c => c.name));
  const cands = [];
  for (let tries = 0; tries < 60 && cands.length < 4; tries++) {
    const r = pick(state, pool);
    if (!r || owned.has(r.name) || cands.some(x => x.name === r.name)) continue;
    cands.push({
      name: r.name, age: rInt(state, 18, 23), // strictly 18+ adults
      meili: r.meili || rInt(state, 75, 98), zhili: r.zhili || rInt(state, 65, 94),
      caiyi: r.caiyi || rInt(state, 65, 96), daode: r.daode || rInt(state, 65, 95),
    });
  }
  state.harem.draftPool = cands;
  addDeptLog(state, "neiting", "储秀阁举办选秀（耗银4万两），遴选 " + cands.length + " 位秀女候旨。");
  return { ok: true, msg: "储秀阁选秀完成，共 " + cands.length + " 位秀女待选", candidates: cands };
}

export function admitCandidate(state, candIdx, data) {
  const cand = state.harem.draftPool[candIdx];
  if (!cand) return { ok: false, msg: "秀女不存在" };
  const weiFen = data?.harem?.weiFen || [];
  const wf = weiFen[Math.min(15, Math.max(0, weiFen.length - 1))] || { id: 6, name: "才人", gongzi: 2500 };
  const nc = {
    id: state.harem.nextConsortId++,
    name: cand.name, age: Math.max(18, cand.age),
    weiFenId: wf.id, weiFenName: wf.name, gongzi: wf.gongzi || 2500,
    chongai: 50, meili: cand.meili, zhili: cand.zhili, caiyi: cand.caiyi, daode: cand.daode,
    health: 95, pregnant: 0, inColdPalace: false, father: cand.name[0] + "氏良家",
  };
  state.harem.consorts.push(nc);
  state.harem.draftPool.splice(candIdx, 1);
  state.harem.neiwu.history.unshift("储秀阁新收" + nc.name + "，册封【" + nc.weiFenName + "】。");
  addDeptLog(state, "neiting", "收录秀女" + nc.name + "入宫，封【" + nc.weiFenName + "】。");
  return { ok: true, msg: "已收录" + nc.name + "，册封【" + nc.weiFenName + "】" };
}

export function investigateGongdou(state, data) {
  const gd = data?.harem?.gongdou || {};
  const active = state.harem.consorts.filter(c => !c.inColdPalace);
  if (active.length < 2) return { ok: false, msg: "后宫在位妃嫔不足两人，暂无宫斗线索" };
  const suspect = pick(state, active);
  const victim = active.find(c => c.id !== suspect.id) || active[0];
  const ev = pick(state, gd.evidence) || { id: 1, note: "宫人呈上可疑香囊一枚", result: "查明实系误会或暗中争宠" };
  const clue = pick(state, gd.clues) || { content: "有宫女在御花园听见低语争执" };
  const newCase = {
    id: Date.now() % 100000 + state.harem.gongdou.activeCases.length,
    suspectId: suspect.id, suspectName: suspect.name,
    victimName: victim.name,
    clueText: clue.content || ev.note,
    evidenceNote: ev.note || "内廷物证",
  };
  state.harem.gongdou.activeCases.push(newCase);
  state.harem.gongdou.cluesFound++;
  state.harem.neiwu.gossip.unshift("御花园传闻：" + suspect.name + "与" + victim.name + "似有龃龉（" + newCase.evidenceNote.slice(0, 24) + "）。");
  addDeptLog(state, "neiting", "御花园查获宫斗线索：涉" + suspect.name + "与" + victim.name + "，请圣裁。");
  return { ok: true, msg: "查获宫斗线索：" + suspect.name + "涉案，可于御花园审理", caseObj: newCase };
}

export function judgeGongdou(state, caseId, verdict, data) {
  const idx = state.harem.gongdou.activeCases.findIndex(x => x.id === caseId);
  if (idx < 0) return { ok: false, msg: "宫斗案不存在" };
  const cObj = state.harem.gongdou.activeCases[idx];
  state.harem.gongdou.activeCases.splice(idx, 1);
  state.harem.gongdou.resolvedCount++;
  state.achievements.stats.gongdouSolved++;
  const suspect = state.harem.consorts.find(x => x.id === cObj.suspectId);
  let resMsg = "";
  if (verdict === "punish" && suspect) {
    suspect.chongai = Math.max(0, suspect.chongai - 30);
    addEmperorAttr(state, "huangwei", 5);
    resMsg = "严惩" + suspect.name + "，后宫肃然，皇威+5。";
  } else if (verdict === "cold" && suspect) {
    suspect.inColdPalace = true;
    addEmperorAttr(state, "huangwei", 8);
    resMsg = "将" + suspect.name + "打入静心苑冷宫，以儆效尤，皇威+8。";
  } else {
    addEmperorAttr(state, "daode", 4);
    resMsg = "宽宥申饬" + cObj.suspectName + "，道德+4。";
  }
  state.harem.neiwu.history.unshift("宫斗圣裁：" + resMsg);
  addDeptLog(state, "neiting", "宫斗结案：" + resMsg);
  checkAchievements(state, data);
  return { ok: true, msg: resMsg };
}

// ================= 皇子女 / 太傅 / 夺嫡 / 宗人府 / 遗诏传位 =================

export function educateChild(state, childId, subject) {
  const ch = state.harem.children.find(x => x.id === childId);
  if (!ch) return { ok: false, msg: "未找到皇子女" };
  const map = { wenxue: "文学", wushu: "武术", caiyi: "才艺", daode: "道德" };
  if (!map[subject]) return { ok: false, msg: "无效科目" };
  const gain = rInt(state, 4, 9);
  ch[subject] = Math.min(100, (ch[subject] || 0) + gain);
  ch.studyProgress = Math.min(100, (ch.studyProgress || 0) + 8);
  ch.favor = Math.min(100, (ch.favor || 50) + 5);
  addDeptLog(state, "neiting", "重华宫督导" + ch.name + "研习" + map[subject] + "，+" + gain + "。");
  return { ok: true, msg: ch.name + "研习" + map[subject] + " +" + gain + "（当前 " + ch[subject] + "）" };
}

export function assignTaifu(state, childId, ministerId) {
  const ch = state.harem.children.find(x => x.id === childId);
  const m = state.ministers.find(x => x.id === ministerId);
  if (!ch || !m) return { ok: false, msg: "皇子女或大臣无效" };
  ch.taifuId = m.id;
  ch.taifuName = m.name;
  addDeptLog(state, "libu", "钦点【" + m.name + "】为" + ch.name + "太傅，每月督学。");
  return { ok: true, msg: "已任命" + m.name + "为" + ch.name + "太傅" };
}

export function setCrownPrince(state, childId) {
  const ch = state.harem.children.find(x => x.id === childId);
  if (!ch) return { ok: false, msg: "未找到皇子女" };
  for (const c of state.harem.children) c.isCrownPrince = false;
  ch.isCrownPrince = true;
  state.palace.willHeirId = ch.id;
  addEmperorAttr(state, "huangwei", 10);
  addDeptLog(state, "jizou", "诏告天下：册立【" + ch.name + "】为皇太子，入主东宫，并书入紫宸殿遗诏！");
  return { ok: true, msg: "已册立【" + ch.name + "】为皇太子（写入遗诏），皇威+10" };
}

export function zongrenAction(state, childId, action) {
  const ch = state.harem.children.find(x => x.id === childId);
  if (!ch) return { ok: false, msg: "未找到宗室子弟" };
  if (action === "lilian") {
    ch.wushu = Math.min(100, ch.wushu + 5);
    ch.wenxue = Math.min(100, ch.wenxue + 4);
    ch.ambition = Math.min(100, (ch.ambition || 20) + 5);
    addDeptLog(state, "neiting", ch.name + "参与宗人府皇室历练，文武皆进。");
    return { ok: true, msg: ch.name + "皇室历练完成：文学+4、武术+5" };
  }
  if (action === "siguo") {
    ch.ambition = Math.max(0, (ch.ambition || 20) - 15);
    ch.daode = Math.min(100, ch.daode + 4);
    addDeptLog(state, "neiting", ch.name + "入思过厅闭门思过，野心-15、道德+4。");
    return { ok: true, msg: ch.name + "思过厅自省：野心-15，道德+4" };
  }
  if (action === "softprison") {
    ch.inSoftPrison = !ch.inSoftPrison;
    addDeptLog(state, "neiting", ch.inSoftPrison ? ch.name + "被圈禁于宗人府软牢。" : ch.name + "获释出宗人府软牢。");
    return { ok: true, msg: ch.inSoftPrison ? ch.name + "已移入软牢" : ch.name + "已释放出软牢" };
  }
  return { ok: false, msg: "未知宗人府操作" };
}

export function abdicateAndSucceed(state) {
  const heir = state.harem.children.find(c => c.id === state.palace.willHeirId)
    || state.harem.children.find(c => c.isCrownPrince)
    || state.harem.children[0];
  if (!heir) return { ok: false, msg: "暂无皇嗣可传位" };
  const oldEmp = state.emperorName;
  state.emperorName = heir.name;
  state.emperor.age = Math.max(16, heir.age);
  state.emperor.wenxue = Math.max(40, heir.wenxue);
  state.emperor.wuli = Math.max(40, heir.wushu);
  state.emperor.caiyi = Math.max(40, heir.caiyi);
  state.emperor.daode = Math.max(40, heir.daode);
  state.emperor.tili = 100;
  state.emperor.jiankang = 100;
  state.eraName = "永昌";
  state.year = 1;
  state.harem.children = state.harem.children.filter(c => c.id !== heir.id);
  state.palace.willHeirId = null;
  state.emperorScore = (state.emperorScore || 0) + 150;
  pushMainLog(state, "★ 传位大典：" + oldEmp + "禅位于" + heir.name + "，改元" + state.eraName + "元年！");
  addDeptLog(state, "jizou", "新帝【" + heir.name + "】登基继承大统，改元" + state.eraName + "，帝王积分+150！");
  return { ok: true, msg: "传位成功！新帝【" + heir.name + "】登基，改元" + state.eraName };
}

// ================= 东厂 / 诏狱(天牢) / 大理寺 =================

export function setDongchangBudget(state, level) {
  const lv = Math.max(0, Math.min(3, Number(level) || 0));
  state.justice.dongchangBudget = lv;
  const names = ["停发(0两)", "常规(3万/月)", "增拨(8万/月)", "全力(15万/月)"];
  addDeptLog(state, "dongchang", "调整东厂/锦衣卫经费档位为：" + names[lv]);
  return { ok: true, msg: "东厂经费已设为：" + names[lv] };
}

export function dongchangAction(state, action, ministerId) {
  const m = state.ministers.find(x => x.id === ministerId) || state.ministers[0];
  if (!m) return { ok: false, msg: "暂无可调查官员" };
  if (action === "investigate") {
    const cost = 20000;
    if (state.treasury < cost) return { ok: false, msg: "调查经费不足 2 万两" };
    state.treasury -= cost;
    const found = nextRand(state) < (0.45 + state.justice.dongchangBudget * 0.15);
    if (found) {
      const item = { id: Date.now() % 100000, ministerId: m.id, ministerName: m.name, crime: "私结朋党、虚报税赋", evidence: true };
      state.justice.intel.unshift(item);
      addDeptLog(state, "dongchang", "东厂密探查获【" + m.name + "】把柄：" + item.crime + "！");
      return { ok: true, msg: "查获【" + m.name + "】把柄！可在东厂下旨抄家或下诏狱" };
    }
    addDeptLog(state, "dongchang", "东厂密查【" + m.name + "】，暂未发现不法。");
    return { ok: true, msg: "密查【" + m.name + "】完毕，暂未发现明显把柄" };
  }
  if (action === "seize") {
    const intelIdx = state.justice.intel.findIndex(x => x.ministerId === m.id);
    if (intelIdx >= 0) state.justice.intel.splice(intelIdx, 1);
    const loot = rInt(state, 80000, 220000);
    state.treasury += loot;
    state.justice.seizedTotal += loot;
    state.justice.prisoners.push({
      id: state.justice.nextPrisonerId++, name: m.name, origin: "东厂抄家",
      crime: "贪墨结党", months: 0, health: 80, interrogated: false,
    });
    // Remove from office if appointed
    for (const k of Object.keys(state.offices || {})) {
      if (state.offices[k] === m.id) state.offices[k] = null;
    }
    state.ministers = state.ministers.filter(x => x.id !== m.id);
    addEmperorAttr(state, "huangwei", 6);
    addDeptLog(state, "dongchang", "东厂查抄【" + m.name + "】家产，充公 " + Math.round(loot / 10000) + " 万两，押入诏狱！");
    return { ok: true, msg: "抄家【" + m.name + "】获银 " + Math.round(loot / 10000) + " 万两，人犯押入诏狱！" };
  }
  return { ok: false, msg: "未知东厂指令" };
}

export function tianlaoAction(state, prisonerId, action, data) {
  const idx = state.justice.prisoners.findIndex(p => p.id === prisonerId);
  if (idx < 0) return { ok: false, msg: "诏狱中无此人犯" };
  const p = state.justice.prisoners[idx];
  const plots = data?.military?.tianlao?.plots?.tianlao || [];
  const plotText = (pick(state, plots)?.text || "人犯在诏狱中俯首认罪。").slice(0, 60);
  if (action === "interrogate") {
    p.interrogated = true;
    p.health = Math.max(10, p.health - 20);
    const loot = rInt(state, 20000, 60000);
    state.treasury += loot;
    addDeptLog(state, "xingbu", "诏狱审讯【" + p.name + "】，追缴赃银 " + Math.round(loot / 10000) + " 万两。（" + plotText + "）");
    return { ok: true, msg: "审讯【" + p.name + "】追缴 " + Math.round(loot / 10000) + " 万两。" + plotText };
  }
  if (action === "release") {
    state.justice.prisoners.splice(idx, 1);
    addEmperorAttr(state, "daode", 4);
    addDeptLog(state, "xingbu", "诏狱开恩释放【" + p.name + "】，道德+4。");
    return { ok: true, msg: "已释放【" + p.name + "】，道德+4" };
  }
  if (action === "execute") {
    state.justice.prisoners.splice(idx, 1);
    addEmperorAttr(state, "huangwei", 5);
    addDeptLog(state, "xingbu", "依法处决诏狱要犯【" + p.name + "】，皇威+5。");
    return { ok: true, msg: "已处决【" + p.name + "】，皇威+5" };
  }
  return { ok: false, msg: "未知诏狱操作" };
}

export function dalisiJudge(state, caseId, suspectIdx, data) {
  const cases = data?.military?.dalisi?.cases || [];
  const c = cases.find(x => x.id === caseId);
  if (!c) return { ok: false, msg: "悬案不存在" };
  if (state.justice.dalisiSolved.includes(caseId)) return { ok: false, msg: "此案已审结" };
  const correct = suspectIdx === c.culprit;
  state.justice.dalisiSolved.push(caseId);
  if (correct) {
    state.achievements.stats.casesSolved++;
    state.treasury += 50000;
    addEmperorAttr(state, "huangwei", 10);
    addEmperorAttr(state, "daode", 6);
    addDeptLog(state, "xingbu", "大理寺明断【" + c.name + "】，真凶伏法！皇威+10，道德+6，赏银5万两。");
    checkAchievements(state, data);
    return { ok: true, correct: true, msg: "断案如神！真凶正是【" + c.suspects[c.culprit] + "】。" + c.analysis };
  } else {
    addEmperorAttr(state, "daode", -3);
    addDeptLog(state, "xingbu", "大理寺审理【" + c.name + "】误判，实情：" + c.analysis);
    return { ok: true, correct: false, msg: "判断有误！真凶实为【" + c.suspects[c.culprit] + "】。" + c.analysis };
  }
}

// ================= 工部 59建筑227级 + 6武器作坊 =================

export function gongbuRecruitCraftsmen(state, delta) {
  if (delta > 0) {
    const cost = delta * 15;
    if (state.treasury < cost) return { ok: false, msg: "国库不足（招募 " + delta + " 工匠需 " + cost + " 两）" };
    state.treasury -= cost;
    state.craftsmen = (state.craftsmen || 0) + delta;
    addDeptLog(state, "gongbu", "工部招募工匠 " + delta + " 人，耗银 " + cost + " 两。");
    return { ok: true, msg: "招募工匠 +" + delta + "（现有 " + state.craftsmen + "）" };
  } else {
    const drop = Math.min(state.craftsmen || 0, Math.abs(delta));
    state.craftsmen = Math.max(0, (state.craftsmen || 0) - drop);
    addDeptLog(state, "gongbu", "工部解雇工匠 " + drop + " 人，节省日常工食。");
    return { ok: true, msg: "解雇工匠 -" + drop + "（现有 " + state.craftsmen + "）" };
  }
}

export function gongbuCraftWeapon(state, wuqiId, amount, data) {
  const w = (data?.military?.wuqi || []).find(x => x.id === wuqiId);
  if (!w) return { ok: false, msg: "武器作坊无效" };
  const qty = Math.max(100, Number(amount) || 500);
  const cost = qty * 40;
  if (state.treasury < cost) return { ok: false, msg: "国库不足（锻造需 " + Math.round(cost / 10000) + " 万两）" };
  state.treasury -= cost;
  state.military.weapons[wuqiId] = (state.military.weapons[wuqiId] || 0) + qty;
  addDeptLog(state, "gongbu", "武器作坊打造【" + w.name + "】" + qty + " 件，耗银 " + Math.round(cost / 10000) + " 万两。");
  return { ok: true, msg: "已锻造【" + w.name + "】+" + qty + "（库存 " + state.military.weapons[wuqiId] + "）" };
}

export function gongbuBuildJianzhu(state, jianzhuId, data) {
  const jz = (data?.military?.jianzhu || []).find(x => x.id === jianzhuId);
  if (!jz) return { ok: false, msg: "建筑档位无效" };
  if (state.military.jianzhuDone[jianzhuId]) return { ok: false, msg: "该工程已竣工" };
  const cost = Math.max(30000, (jz.gongjiang || 1000) * 50);
  if (state.treasury < cost) return { ok: false, msg: "国库不足（需 " + Math.round(cost / 10000) + " 万两）" };
  state.treasury -= cost;
  state.military.jianzhuDone[jianzhuId] = true;
  state.achievements.stats.buildingsBuilt++;
  addEmperorAttr(state, "huangwei", 5);
  addDeptLog(state, "gongbu", "工部兴建【" + jz.name + "】竣工（耗银" + Math.round(cost / 10000) + "万两），皇威+5。");
  checkAchievements(state, data);
  return { ok: true, msg: "【" + jz.name + "】竣工！皇威+5" };
}

// ================= 兵部 323兵种 / 67官职 / 战争 / 礼部外交 / 敌国AI =================

export function appointOfficial67(state, officeId, ministerId, data) {
  const off = (data?.harem?.officerGuanZhi || []).find(o => o.id === officeId);
  const m = state.ministers.find(x => x.id === ministerId);
  if (!off || !m) return { ok: false, msg: "官职或大臣无效" };
  state.military.officials67[officeId] = ministerId;
  addDeptLog(state, "libu", "敕封【" + m.name + "】任【" + off.name + "】（" + (off.pinji || "") + "）。");
  return { ok: true, msg: "已任命【" + m.name + "】为【" + off.name + "】" };
}

export function createLegion(state, name, generalId, soldierId, count, data) {
  if (name && typeof name === "object") {
    const opts = name;
    data = generalId || opts.data;
    name = opts.name;
    generalId = opts.generalId ?? null;
    soldierId = opts.soldierId ?? 0;
    count = opts.count ?? opts.troops ?? 15000;
  }
  const sol = (data?.military?.soldiers || []).find(s => s.id === soldierId) || { id: 1, name: "禁卫步兵", type: 1, gongji: 20, fanyu: 20 };
  const qty = Math.max(5000, Math.min(state.capitalTroops || 5000, Number(count) || 10000));
  if ((state.capitalTroops || 0) < qty) return { ok: false, msg: "现役预备兵力不足" };
  state.capitalTroops -= qty;
  const lg = {
    id: state.military.nextLegionId++,
    name: (name || (sol.name + "军团")).slice(0, 12),
    generalId: generalId || (state.ministers[0]?.id ?? null),
    soldierId: sol.id, soldierName: sol.name, soldierType: sol.type || 1,
    count: qty, training: state.armyTraining, cityId: state.cities[0]?.id || 1,
  };
  state.military.legions.push(lg);
  addDeptLog(state, "bingbu", "组建军团【" + lg.name + "】（" + sol.name + " " + qty + "人）。");
  return { ok: true, msg: "军团【" + lg.name + "】组建完成（" + sol.name + " " + qty + "人）" };
}

export function launchCampaign(state, legionId, targetCityId, data) {
  const lg = state.military.legions.find(l => l.id === legionId);
  const city = state.cities.find(c => c.id === targetCityId && c.owner !== 0);
  if (!lg || !city) return { ok: false, msg: "请选择己方军团与敌国城池" };
  const cost = 40000;
  if (state.treasury < cost) return { ok: false, msg: "出征粮草需 4 万两" };
  state.treasury -= cost;

  const gen = state.ministers.find(m => m.id === lg.generalId);
  const sol = (data?.military?.soldiers || []).find(s => s.id === lg.soldierId) || { gongji: 22, fanyu: 20 };
  const totalWeapons = Object.values(state.military.weapons || {}).reduce((a, b) => a + b, 0);
  const weaponBonus = 1 + Math.min(0.4, totalWeapons / 20000);
  const atkPower = lg.count * (1 + (sol.gongji || 20) / 50) * (0.7 + (gen?.tongyu || 75) / 150) * (0.7 + lg.training / 200) * weaponBonus;
  const defPower = (12000 + (city.nongye || 50) * 120) * (state.diffMult?.enemyMult || 1);

  if (atkPower >= defPower * (0.85 + nextRand(state) * 0.3)) {
    const loss = Math.floor(lg.count * (0.1 + nextRand(state) * 0.15));
    lg.count = Math.max(1000, lg.count - loss);
    lg.cityId = city.id;
    city.owner = 0;
    city.minxin = Math.max(40, city.minxin - 10);
    state.military.warsWon++;
    state.achievements.stats.warsWon++;
    state.emperorScore = (state.emperorScore || 0) + 40;
    addEmperorAttr(state, "huangwei", 15);
    addDeptLog(state, "bingbu", "★ 大捷！【" + lg.name + "】攻克【" + city.name + "】，阵亡 " + loss + " 人，皇威+15！");
    checkAchievements(state, data);
    return { ok: true, won: true, msg: "大捷！攻克【" + city.name + "】（伤亡 " + loss + " 人），皇威+15" };
  } else {
    const loss = Math.floor(lg.count * (0.25 + nextRand(state) * 0.15));
    lg.count = Math.max(1000, lg.count - loss);
    addDeptLog(state, "bingbu", "战报：【" + lg.name + "】强攻【" + city.name + "】未克，折损 " + loss + " 人。");
    return { ok: true, won: false, msg: "强攻【" + city.name + "】受挫，折损 " + loss + " 人，请整军再战" };
  }
}

export function diplomacyAction(state, factionId, action) {
  const f = state.military.factions.find(x => x.id === factionId);
  if (!f) return { ok: false, msg: "未找到势力" };
  if (action === "trade") {
    const profit = rInt(state, 30000, 90000);
    state.treasury += profit;
    f.relation = Math.min(100, f.relation + 5);
    addDeptLog(state, "libu2", "与【" + f.name + "】通商贸易，净赚 " + Math.round(profit / 10000) + " 万两，关系+5。");
    return { ok: true, msg: "与【" + f.name + "】通商获利 " + Math.round(profit / 10000) + " 万两" };
  }
  if (action === "tribute") {
    if (f.relation < 40 && !f.isVassal) return { ok: false, msg: f.name + "关系不足40且非藩属，拒绝朝贡" };
    const trib = rInt(state, 50000, 120000);
    state.treasury += trib;
    addEmperorAttr(state, "huangwei", 6);
    addDeptLog(state, "libu2", "【" + f.name + "】遣使朝贡银 " + Math.round(trib / 10000) + " 万两，皇威+6。");
    return { ok: true, msg: "【" + f.name + "】朝贡 " + Math.round(trib / 10000) + " 万两，皇威+6" };
  }
  if (action === "ally") {
    const cost = 30000;
    if (state.treasury < cost) return { ok: false, msg: "结盟国礼需 3 万两" };
    state.treasury -= cost;
    f.relation = Math.min(100, f.relation + 18);
    f.atWar = false;
    addDeptLog(state, "libu2", "遣使与【" + f.name + "】修好结盟，关系→" + f.relation + "。");
    return { ok: true, msg: "与【" + f.name + "】结盟成功，关系→" + f.relation };
  }
  if (action === "war") {
    f.atWar = true;
    f.relation = Math.max(0, f.relation - 40);
    addDeptLog(state, "bingbu", "向【" + f.name + "】正式宣战！边军进入战备。");
    return { ok: true, msg: "已向【" + f.name + "】宣战" };
  }
  return { ok: false, msg: "未知外交指令" };
}

export function runEnemyFactionTurns(state) {
  const factions = state.military?.factions || [];
  if (factions.length < 2) return;
  const enemyCities = state.cities.filter(c => c.owner !== 0);
  // Simulate 3-5 AI skirmishes each month just like original 048/049 screenshots
  const bouts = Math.min(5, Math.max(2, Math.floor(factions.length / 4)));
  for (let i = 0; i < bouts; i++) {
    if (state.histCountries && state.histCountries.length) {
      addDeptLog(state, "bingbu", "启禀殿下：边境斥候报，四邻诸国军情动向已汇总至兵部。");
      break;
    }
    const atk = pick(state, factions.filter(f => f.id > 1));
    const targetCity = pick(state, enemyCities);
    if (!atk || !targetCity || targetCity.owner === atk.id) continue;
    const def = factions.find(x => x.id === targetCity.owner);
    const captured = nextRand(state) < 0.55;
    if (captured) {
      targetCity.owner = atk.id;
      addDeptLog(state, "bingbu", "启禀殿下：" + atk.name + "的部队进攻了" + (def?.name || "邻国") + "的" + targetCity.name + "。战报：" + targetCity.name + "被攻下了。");
    } else {
      addDeptLog(state, "bingbu", "启禀殿下：" + atk.name + "的部队进攻了" + (def?.name || "邻国") + "的" + targetCity.name + "。战报：" + targetCity.name + "守住了州府。");
    }
  }
}

// ================= 京城 / 西殿 / 炼丹 / 狩猎 / 科举 / 问答 / 演义录 =================

export function capitalAction(state, place, data) {
  if (place === "huangjuesi") {
    addEmperorAttr(state, "daode", 4);
    addEmperorAttr(state, "jiankang", 3);
    addDeptLog(state, "neiting", "微服赴皇觉寺上香祈福，道德+4、健康+3。");
    return { ok: true, msg: "皇觉寺祈福：道德+4，健康+3" };
  }
  if (place === "lihuayuan") {
    const cost = 5000;
    if (state.treasury >= cost) state.treasury -= cost;
    addEmperorAttr(state, "kuaile", 8);
    addEmperorAttr(state, "caiyi", 3);
    return { ok: true, msg: "梨花苑听戏：快乐+8，才艺+3（赏银5千两）" };
  }
  if (place === "yipinlou") {
    const pool = data?.rosters?.ministers || [];
    const owned = new Set(state.ministers.map(m => m.id));
    const cand = pool.find(m => !owned.has(m.id)) || { id: 9000 + state.ministers.length, name: "江湖奇士#" + state.ministers.length, wuli: 82, zhili: 80, zhengzhi: 75, tongyu: 78, zhongcheng: 80 };
    const cost = 20000;
    if (state.treasury < cost) return { ok: false, msg: "一品楼招揽门客需 2 万两" };
    state.treasury -= cost;
    state.ministers.push({ ...cand });
    addDeptLog(state, "libu", "于" + state.capitalName + "一品楼包打听引荐下，延揽名士【" + cand.name + "】入朝。");
    return { ok: true, msg: "一品楼延揽名士【" + cand.name + "】入朝！（耗银2万两）" };
  }
  if (place === "dongshi") {
    const zb = pick(state, data?.events?.zhenbao?.sample) || { id: 1, name: "翡翠玉如意", value: 25000 };
    const cost = Math.min(40000, Math.max(10000, zb.value || 20000));
    if (state.treasury < cost) return { ok: false, msg: "东市购宝需 " + Math.round(cost / 10000) + " 万两" };
    state.treasury -= cost;
    state.palace.zhenBaoBag.push({ id: zb.id, name: zb.name, value: cost });
    return { ok: true, msg: "东市购得珍宝【" + zb.name + "】（" + Math.round(cost / 10000) + "万两），已入珍宝阁" };
  }
  if (place === "xishi") {
    const cost = 15000;
    if (state.treasury < cost) return { ok: false, msg: "西市采买药材需 1.5 万两" };
    state.treasury -= cost;
    state.palace.herbs += 6;
    return { ok: true, msg: "西市采买稀有药材 +6（现存 " + state.palace.herbs + " 份）" };
  }
  if (place === "yiguan") {
    const f = pick(state, state.military.factions);
    if (f) f.relation = Math.min(100, f.relation + 8);
    addEmperorAttr(state, "huangwei", 3);
    return { ok: true, msg: "驿馆接见" + (f ? f.name : "外邦") + "使节：外交关系+8，皇威+3" };
  }
  return { ok: false, msg: "未知京城地点" };
}

export function westPalaceAction(state, place, data) {
  if (place === "taimiao") {
    addEmperorAttr(state, "daode", 5);
    addEmperorAttr(state, "huangwei", 4);
    return { ok: true, msg: "太庙祭祖礼成：道德+5，皇威+4" };
  }
  if (place === "qinyinlou") {
    addEmperorAttr(state, "caiyi", 5);
    addEmperorAttr(state, "kuaile", 4);
    return { ok: true, msg: "琴音楼抚琴：才艺+5，快乐+4" };
  }
  if (place === "cangshuge") {
    addEmperorAttr(state, "wenxue", 5);
    addEmperorAttr(state, "tili", -3);
    return { ok: true, msg: "藏书阁博览群书：文学+5，体力-3" };
  }
  if (place === "xiwuchang") {
    addEmperorAttr(state, "wuli", 5);
    addEmperorAttr(state, "tineng", 2);
    addEmperorAttr(state, "tili", -5);
    return { ok: true, msg: "习武场操练：武术+5，体能+2，体力-5" };
  }
  if (place === "yushanfang") {
    addEmperorAttr(state, "tili", 18);
    addEmperorAttr(state, "jiankang", 6);
    addEmperorAttr(state, "kuaile", 4);
    return { ok: true, msg: "御膳房用膳：体力+18，健康+6，快乐+4" };
  }
  if (place === "taiyilou") {
    addEmperorAttr(state, "jiankang", 15);
    addEmperorAttr(state, "tili", 10);
    return { ok: true, msg: "太医楼调理龙体：健康+15，体力+10" };
  }
  if (place === "qinglufang") {
    if (state.palace.herbs < 3) return { ok: false, msg: "药材不足（炼丹需 3 份，可去西市采买）" };
    state.palace.herbs -= 3;
    const dy = pick(state, data?.events?.danyao?.list) || { name: "益寿延年丹" };
    state.palace.danYaoBag[dy.name] = (state.palace.danYaoBag[dy.name] || 0) + 1;
    addDeptLog(state, "neiting", "青炉房炼成丹药【" + dy.name + "】一枚！");
    return { ok: true, msg: "青炉房开炉炼成【" + dy.name + "】！（剩余药材 " + state.palace.herbs + "）" };
  }
  if (place === "use_danyao") {
    const names = Object.keys(state.palace.danYaoBag).filter(k => state.palace.danYaoBag[k] > 0);
    if (!names.length) return { ok: false, msg: "丹药匣空空如也，请先在青炉房炼丹" };
    const nm = names[0];
    state.palace.danYaoBag[nm]--;
    addEmperorAttr(state, "jiankang", 12);
    addEmperorAttr(state, "tili", 20);
    addEmperorAttr(state, "tineng", 3);
    return { ok: true, msg: "服用【" + nm + "】：健康+12，体力+20，体能+3" };
  }
  return { ok: false, msg: "未知西殿操作" };
}

export function startHunting(state, data) {
  const animals = data?.events?.shoulie?.animals || [{ id: 1, hp: 60, tineng: 10 }];
  const names = ["梅花鹿", "野山猪", "雪狐", "苍狼", "吊睛白额虎", "金雕", "黑熊"];
  const a = pick(state, animals);
  const idx = (a.id || 1) % names.length;
  state.hunting.active = {
    animalId: a.id, name: names[idx], hp: (Number(Array.isArray(a.hp) ? a.hp[0] : a.hp) || 60), maxHp: (Number(Array.isArray(a.hp) ? a.hp[0] : a.hp) || 60), arrowsLeft: 4,
  };
  return { ok: true, msg: "郊外围猎遇【" + names[idx] + "】（血量 " + (a.hp || 60) + "），请放箭！", hunt: state.hunting.active };
}

export function shootHunt(state, arrowIdx, data) {
  const h = state.hunting.active;
  if (!h) return { ok: false, msg: "当前未在狩猎" };
  const arrows = data?.events?.shoulie?.arrows || [{ name: "羽箭", atk: 25, tili: 4 }];
  const ar = arrows[Math.min(arrowIdx || 0, arrows.length - 1)];
  const baseAtk = Number(Array.isArray(ar.atk) ? ar.atk[0] : ar.atk) || 25; const dmg = Math.round(baseAtk * (0.8 + (Number(state.emperor.wuli) || 60) / 100));
  h.hp = Math.max(0, h.hp - dmg);
  h.arrowsLeft--;
  addEmperorAttr(state, "tili", -(ar.tili || 4));
  if (h.hp <= 0) {
    state.hunting.active = null;
    state.hunting.totalHunts++;
    state.hunting.trophies++;
    state.achievements.stats.hunts++;
    addEmperorAttr(state, "wuli", 5);
    addEmperorAttr(state, "kuaile", 10);
    addEmperorAttr(state, "huangwei", 5);
    addDeptLog(state, "neiting", "郊外围猎射杀【" + h.name + "】，武术+5、快乐+10、皇威+5！");
    checkAchievements(state, data);
    return { ok: true, finished: true, won: true, msg: "命中要害！射获【" + h.name + "】，武术+5、快乐+10、皇威+5！" };
  }
  if (h.arrowsLeft <= 0) {
    state.hunting.active = null;
    state.hunting.totalHunts++;
    addEmperorAttr(state, "wuli", 2);
    return { ok: true, finished: true, won: false, msg: "箭矢用尽，【" + h.name + "】逃入深林（武术+2）" };
  }
  return { ok: true, finished: false, msg: "射出" + ar.name + "造成 " + dmg + " 点伤害，猎物剩余血量 " + h.hp + "（余箭 " + h.arrowsLeft + "）" };
}

export function holdKeju(state, data) {
  if (state.keju.heldThisYear) return { ok: false, msg: "本年科举已举办，请待来年" };
  const cost = 50000;
  if (state.treasury < cost) return { ok: false, msg: "举办科举需国库 5 万两" };
  state.treasury -= cost;
  state.keju.heldThisYear = true;
  state.keju.totalHeld++;
  state.achievements.stats.kejuHeld++;

  const plots = data?.events?.keju?.plotsSample || [];
  const plotLine = (pick(state, plots)?.text || "殿试策论毕，天子亲点三甲进士。").replace(/{d+}/g, "士子").slice(0, 80);

  const pool = data?.rosters?.ministers || [];
  const owned = new Set(state.ministers.map(m => m.id));
  const winners = [];
  for (let i = 0; i < pool.length && winners.length < 3; i++) {
    const idx = (state.year * 37 + state.keju.totalHeld * 19 + i * 7) % pool.length;
    const cand = pool[idx];
    if (cand && !owned.has(cand.id)) {
      owned.add(cand.id);
      winners.push({ ...cand });
      state.ministers.push({ ...cand });
    }
  }
  const names = winners.map(w => w.name).join("、");
  state.keju.lastResult = { year: state.year, winners: winners.map(w => w.name), plot: plotLine };
  addEmperorAttr(state, "wenxue", 3);
  addDeptLog(state, "libu", "举办科举大典，钦点三甲【" + names + "】入朝为官！" + plotLine);
  checkAchievements(state, data);
  return { ok: true, msg: "科举放榜！新录三甲：" + names + "。" + plotLine, winners };
}

export function drawQuiz(state, category, data) {
  const qs = data?.events?.questions || {};
  const cat = ["dengmi", "feizi", "luren", "jinchen"].includes(category) ? category : "dengmi";
  const list = qs[cat] || [];
  if (!list.length) return { ok: false, msg: "题库未加载" };
  const q = pick(state, list);
  state.quiz.active = { cat, ...q };
  return { ok: true, question: state.quiz.active };
}

export function answerQuiz(state, optIdx, data) {
  const q = state.quiz.active;
  if (!q) return { ok: false, msg: "当前无问答题目" };
  state.quiz.answered++;
  const correct = Number(optIdx) === Number(q.ans);
  state.quiz.active = null;
  if (correct) {
    state.quiz.correct++;
    state.achievements.stats.quizCorrect++;
    addEmperorAttr(state, "wenxue", 3);
    addEmperorAttr(state, "kuaile", 4);
    state.treasury += 10000;
    checkAchievements(state, data);
    return { ok: true, correct: true, msg: "回答正确！文学+3，快乐+4，赏银1万两。" };
  }
  const rightTxt = q.opts[q.ans] || ("选项" + (q.ans + 1));
  return { ok: true, correct: false, msg: "答错了，正确答案是【" + rightTxt + "】。" };
}

export function unlockYanyuluTalent(state, talentId, data) {
  const t = (data?.modes?.yanyulu?.talents || []).find(x => x.id === talentId);
  if (!t) return { ok: false, msg: "天赋不存在" };
  if (state.yanyulu.unlockedTalents.includes(talentId)) return { ok: false, msg: "该天赋已点亮" };
  if (state.yanyulu.points <= 0) return { ok: false, msg: "演义天赋点不足（通关/攻城可获点数）" };
  state.yanyulu.points--;
  state.yanyulu.unlockedTalents.push(talentId);
  addEmperorAttr(state, "wuli", 4);
  addEmperorAttr(state, "huangwei", 5);
  return { ok: true, msg: "点亮演义天赋【" + t.name + "】，武术+4、皇威+5" };
}

// ================= 月底综合推演钩子 =================

export function tickM2MonthEnd(state, data) {
  if (!state.harem) return;

  // 1. 东厂经费支出
  const dcCostMap = [0, 30000, 80000, 150000];
  const dcCost = dcCostMap[state.justice?.dongchangBudget || 0] || 0;
  if (dcCost > 0) {
    state.treasury -= dcCost;
    addDeptLog(state, "dongchang", "本月拨付东厂/锦衣卫经费 " + Math.round(dcCost / 10000) + " 万两。");
  }

  // 2. 后宫俸禄 + 怀孕生产
  let haremSalary = 0;
  for (const c of state.harem.consorts) {
    haremSalary += (c.gongzi || 2500);
    if (c.pregnant > 0) {
      c.pregnant++;
      if (c.pregnant >= 10) {
        c.pregnant = 0;
        const isBoy = nextRand(state) < 0.55;
        const surname = state.emperorXing || state.setupOptions?.xing || (state.emperorName || "朱")[0];
        const zb = (state.zibei && state.zibei[0]) || (state.setupOptions?.zibei && state.setupOptions.zibei[0]) || "";
        const givenBase = pick(state, ["瞻基", "瞻埈", "祁镇", "祐樘", "厚照", "徽妍", "清宁", "昭华"]) || "安康";
        const given = zb ? (zb + givenBase.slice(-1)) : givenBase;
        const child = {
          id: state.harem.nextChildId++,
          name: surname + given,
          gender: isBoy ? "皇子" : "公主",
          age: 1, motherName: c.name,
          wenxue: rInt(state, 20, 45), wushu: rInt(state, 15, 45),
          caiyi: rInt(state, 20, 45), daode: rInt(state, 25, 50),
          studyProgress: 0, taifuId: null, isCrownPrince: false,
          ambition: rInt(state, 10, 40), favor: 60, inSoftPrison: false,
        };
        state.harem.children.push(child);
        state.achievements.stats.childrenBorn++;
        const zz = pick(state, data?.harem?.zinv?.zhuazhou);
        const zzNote = zz?.pingjia ? "（抓周：" + zz.pingjia.slice(0, 20) + "）" : "";
        addDeptLog(state, "neiting", "★ 喜报！" + c.weiFenName + c.name + "诞下" + child.gender + "【" + child.name + "】！" + zzNote);
        state.harem.neiwu.events.unshift("【诞育】" + c.name + "诞下" + child.gender + child.name + zzNote);
      }
    }
  }
  state.treasury -= haremSalary;
  state.harem.taihou.visitedThisMonth = false;

  // 2b. Setup confirmation rules & harem toggles (M25)
  const rules = state.setupOptions?.rules || {};
  const haremOpts = state.setupOptions?.harem || [];
  const mianchang = Boolean(haremOpts[0]); // 绵长子嗣
  const kangshou = haremOpts[1] !== 0;     // 禁苑康寿
  for (const c of state.harem.consorts) {
    c.age = Math.max(18, Number(c.age || 18)); // Always enforce >= 18
    if (kangshou) {
      c.health = Math.min(100, (c.health || 90) + 2);
    } else if (nextRand(state) < 0.08) {
      c.health = Math.max(40, (c.health || 90) - 3);
    }
    if (mianchang && !c.pregnant && !c.inColdPalace && (c.chongai || 0) >= 60 && nextRand(state) < 0.12) {
      c.pregnant = 1;
      state.harem.neiwu.events.unshift("【有喜】" + c.name + "脉象平稳，喜怀龙裔。");
    }
  }
  if (rules.liuyanOpen && state.harem.consorts.length > 0 && nextRand(state) < 0.35) {
    const rc = pick(state, state.harem.consorts);
    if (rc) {
      state.harem.neiwu.rumors = state.harem.neiwu.rumors || [];
      state.harem.neiwu.rumors.unshift(state.year + "年" + state.month + "月：宫中传闻" + rc.name + "近日颇得圣心。");
    }
  }
  if (rules.gongdouOpen && state.harem.consorts.length >= 2 && nextRand(state) < 0.25) {
    state.harem.gongdou.cluesFound = (state.harem.gongdou.cluesFound || 0) + 1;
    state.harem.neiwu.events.unshift("【宫斗】内廷暗察得新线索一桩。");
  }

  // 3. 皇子女太傅授课 & 夺嫡动向
  const zinvBonus = rules.zinvycOpen ? 1 : 0;
  for (const ch of state.harem.children) {
    if (ch.taifuId) {
      ch.wenxue = Math.min(100, ch.wenxue + 2 + zinvBonus);
      ch.daode = Math.min(100, ch.daode + 1 + zinvBonus);
      if (zinvBonus) ch.caiyi = Math.min(100, (ch.caiyi || 20) + 1);
    }
    if (state.month === 1) ch.age++;
  }
  if (state.month === 1) {
    state.keju.heldThisYear = false;
    state.harem.taihou.age++;
    for (const c of state.harem.consorts) c.age++;
  }

  // 4. 世界事件 (cd_worldevent 915行)
  const wev = pick(state, data?.events?.worldEvents?.jishi);
  if (wev && wev.text) {
    addDeptLog(state, "libu2", "天下传闻：" + wev.text.slice(0, 70));
  }

  // 5. 敌国 AI 回合推演 (048/049 原版战报)
  runEnemyFactionTurns(state);

  // 6. 成就检测与保存月底事件记录快照
  checkAchievements(state, data);
  state.lastMonthEventLogs = JSON.parse(JSON.stringify(state.monthEventLogs));
  state.pendingMonthReport = true;
  state.monthEventLogs = emptyDeptLogs();
}


/**
 * M25: Wire all saved setupOptions into live gameplay state (following client code).
 * Always enforces age >= 18 for all consorts and candidates.
 */
export function applySetupOptions(state, opts, data) {
  if (!state || !opts) return;
  state.setupOptions = opts;
  // 1. Battlefield style (fightSkin)
  state.battlefieldStyle = Number(opts.fightSkin || 0);
  // 2. Surname & generation names (xing, zibei)
  if (opts.xing) state.emperorXing = String(opts.xing).trim();
  state.zibei = Array.isArray(opts.zibei) ? opts.zibei.map(z => String(z || "").trim()).filter(Boolean) : [];
  // 3. Extended portrait/asset pool (kuozhanSucai)
  state.kuozhanSucai = Boolean(opts.kuozhanSucai);
  // 4. Initial consorts (defineFeizi) — enforce >= 18
  const rostersFeizi = data?.rosters?.feizi || [];
  const existingNames = new Set((state.harem?.consorts || []).map(c => c.name));
  const extraCount = Math.min(5, Math.max(0, Number(opts.defineFeizi || 0)));
  for (let i = 0; i < extraCount && i < rostersFeizi.length; i++) {
    const src = rostersFeizi[(i * 7 + (state.emperorCardId || 1)) % rostersFeizi.length];
    if (!src || existingNames.has(src.name)) continue;
    existingNames.add(src.name);
    state.harem.consorts.push({
      id: state.harem.nextConsortId++,
      name: src.name,
      age: Math.max(18, Number(src.age || 19)),
      weiFenName: "贵人",
      gongzi: 4000,
      chongai: 50,
      meili: src.meili || 82,
      zhili: src.zhili || 76,
      caiyi: src.caiyi || 78,
      daode: src.daode || 80,
      health: 95,
      pregnant: 0,
      inColdPalace: false,
      father: (src.name ? src.name[0] : "名") + "氏宗亲",
    });
  }
  // 5. Consort card (feikaId) — enforce >= 18
  if (opts.feikaId != null) {
    state.activeFeikaId = opts.feikaId;
    const feikaList = data?.cards?.feika || [];
    const fk = feikaList.find(c => c.id === opts.feikaId);
    if (fk && fk.name && !existingNames.has(fk.name)) {
      existingNames.add(fk.name);
      state.harem.consorts.push({
        id: state.harem.nextConsortId++,
        name: fk.name,
        age: 20,
        weiFenName: "贵妃",
        gongzi: 12000,
        chongai: 70,
        meili: 90,
        zhili: 84,
        caiyi: 86,
        daode: 84,
        health: 98,
        pregnant: 0,
        inColdPalace: false,
        father: "名门",
      });
    }
  }
  // 6. Confirmation rules & harem flags
  const rules = opts.rules || {};
  if (state.harem) {
    state.harem.oldPalaceLayout = Boolean(rules.jinYuanGeDianOldOpen);
    if (state.harem.taihou) state.harem.taihou.altImg = Boolean(rules.taihouImgOpen);
    // Cold palace taifei toggle
    if (rules.taifeiOpen === false) {
      state.harem.taifei = [];
    } else if (!state.harem.taifei || !state.harem.taifei.length) {
      state.harem.taifei = [
        { id: 1, name: "周太妃", age: 38, favor: 50, health: 85, inColdPalace: true },
        { id: 2, name: "郭太妃", age: 41, favor: 45, health: 82, inColdPalace: true },
      ];
    }
    // Enforce >= 18 across all consorts and draft candidates
    for (const c of state.harem.consorts || []) c.age = Math.max(18, Number(c.age || 18));
    for (const d of state.harem.draftPool || []) d.age = Math.max(18, Number(d.age || 18));
  }
}
