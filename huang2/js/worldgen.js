// Authentic new-game world population from original cd_randName, cd_xingge, cd_name tables

function mulberry32(seed) {
  let a = (Number(seed) || 123456) >>> 0;
  return () => {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function pick(rng, arr, fallback = "") {
  if (!arr || !arr.length) return fallback;
  return arr[Math.floor(rng() * arr.length)];
}

function randInt(rng, lo, hi) {
  return lo + Math.floor(rng() * (hi - lo + 1));
}

function genPersonName(rng, wg, sex, used) {
  const surnames = wg?.surnames || [];
  const g1 = sex === "F" ? (wg?.femaleGiven2 || []) : (wg?.maleGiven1 || []);
  const gPool = wg?.givenPool || [];
  for (let attempt = 0; attempt < 40; attempt++) {
    const sur = pick(rng, surnames, "段");
    let given = "";
    if (rng() < 0.65 && gPool.length) {
      given = pick(rng, gPool, "明");
    } else {
      const c1 = pick(rng, g1, "星");
      const c2 = rng() < 0.5 ? pick(rng, g1, "明") : "";
      given = c1 + c2;
    }
    const full = (sur + given).slice(0, 3);
    if (full.length >= 2 && !used.has(full)) {
      used.add(full);
      return full;
    }
  }
  return pick(rng, surnames, "陈") + pick(rng, g1, "安");
}

function isCleanRealName(name) {
  if (!name || typeof name !== "string") return false;
  if (/[#·0-9A-Za-z]/.test(name)) return false;
  if (/^(鬼仙|否天|焰帝|星魂|魔君|仙尊)/.test(name)) return false;
  return name.length >= 2 && name.length <= 4;
}

const PHYSICIAN_OFFICES = ["太医令", "太医丞", "御医", "吏目", "方士"];
const EUNUCH_OFFICES = ["司礼监掌印", "秉笔太监", "御马监太监", "内官监", "尚宝监", "司设监"];
const GUARD_OFFICES = ["御前侍卫", "大内侍卫", "带刀侍卫"];
const RETAINER_OFFICES = ["东厂档头", "锦衣百户", "锦衣千户"];
const JUEWEI_LIST = ["无", "无", "无", "男爵", "子爵", "伯爵"];
const FACTION_RANKS = ["骨干", "核心", "外围", "党魁"];
const COLD_STATES = ["交易", "高谈阔论", "偷懒", "用斋", "止静", "买枣", "闲逛", "听曲"];

export function populateWorld(state, data, OFFICES) {
  const wg = data?.worldgen || {};
  const rng = mulberry32((state.seed || 123456) ^ ((state.emperorCardId || 0) * 2654435761));
  const used = new Set();
  const xingges = wg.personalities || ["宽和", "聪明", "宽仁", "严谨"];
  const offices67 = wg.offices67 || ["内阁学士", "翰林学士", "吏部侍郎"];

  // 1. Ministers: 36 ordinary officials (4 pages of 9, matching play2/073_zhaojian_dachen.png 1/4)
  //    Original rule: 历史模式 starts WITHOUT cross-era famous 名臣 (名臣 only arrive via 招贤纳士/科举/本纪/训卡).
  const famousSet = new Set((data?.rosters?.ministers || []).map(m => m.name).filter(Boolean));
  for (const fn of famousSet) used.add(fn);
  const hist = data?.maps?.emperorHistory?.[String(state.emperorCardId)] || {};
  const maleById = wg.histRolesById?.male || wg.maleMingrenById || {};
  const femaleById = wg.histRolesById?.female || wg.femaleMingrenById || {};
  const configMinisters = [];
  const configConsorts = [];
  let configDowager = null;
  const configEunuchs = [];
  const configRetainers = [];
  for (const hr of (hist.histRoles || [])) {
    const k = String(hr.mingrenId);
    if (hr.roleType === 1) {
      const info = maleById[k];
      if (info && info.name) configMinisters.push({ ...info, posId: hr.posId, mingrenId: hr.mingrenId });
    } else if (hr.roleType === 4 || hr.roleType === 2) {
      const info = femaleById[k];
      if (info && info.name) configConsorts.push({ name: info.name, rank: hr.roleType === 4 ? "皇后" : "贵妃", mingrenId: hr.mingrenId });
    } else if (hr.roleType === 11) {
      const info = femaleById[k];
      if (info && info.name) configDowager = info.name;
    } else if (hr.roleType === 9) {
      const info = maleById[k];
      if (info && info.name) configEunuchs.push(info.name);
    } else if (hr.roleType === 70) {
      const info = maleById[k];
      if (info && info.name) configRetainers.push(info.name);
    }
  }
  state.configMinisterNames = configMinisters.map(c => c.name);
  state.empressName = configConsorts.find(c => c.rank === "皇后")?.name || null;
  state.empressDowagerName = configDowager;
  if (configConsorts.length && state.harem && Array.isArray(state.harem.consorts)) {
    const empress = configConsorts.find(c => c.rank === "皇后");
    if (empress && !state.harem.consorts.some(c => c.name === empress.name)) {
      const existingQ = state.harem.consorts.find(c => (c.rank || c.weiFenName) === "皇后");
      if (existingQ) {
        existingQ.name = empress.name; existingQ.rank = "皇后"; existingQ.weiFenName = "皇后"; existingQ.meili = 92;
      } else {
        state.harem.consorts.unshift({ id: 9000 + empress.mingrenId, name: empress.name, rank: "皇后", weiFenName: "皇后", meili: 92, chongai: 300, age: 18, gongzi: 9100, status: "正常", palace: "金龙殿" });
      }
    }
  }
  const ministers = [];
  // Exact cd_positions.officerGuanZhi (num > 0) central titles per createOfficer @main.min.js:1679833:
  // 22 central offices + 2*ownCities (知府+总兵) + 5 赋闲 (id=0.num=5) + displaced historical + 1 young 赋闲 = 33 on 明成祖
  const centralTitles = [
    ["chengxiang", "丞相"], [null, "中央将军"], [null, "太傅"],
    ["hubu", "户部尚书"], ["xingbu", "刑部尚书"], ["gongbu", "工部尚书"],
    ["libu2", "礼部尚书"], ["libu", "吏部尚书"], ["bingbu", "兵部尚书"],
    [null, "文渊参事"], [null, "内务参事"], [null, "大理寺卿"],
    [null, "大理少卿"], [null, "大理少卿"], [null, "鸿胪寺卿"],
    [null, "御史大夫"], [null, "御史中丞"],
    [null, "巡查御史"], [null, "巡查御史"], [null, "巡查御史"], [null, "巡查御史"], [null, "巡查御史"],
  ];
  const ownCities = (state.cities || []).filter(c => c.owner === 0);
  const fuxianCount = 5 + Math.min(2, Math.max(1, configMinisters.length) + 1); // 5 base + displaced + 1 young = 7 (33 total on 明成祖)
  const totalMinisters = centralTitles.length + ownCities.length * 2 + fuxianCount;

  for (let i = 0; i < totalMinisters; i++) {
    const cfgM = configMinisters[i] || null;
    const base = cfgM || null;
    const name = cfgM ? cfgM.name : genPersonName(rng, wg, "M", used);
    used.add(name);

    let officeKey = null;
    let officeName = "赋闲";
    let cityIndex = -1;
    if (i < centralTitles.length) {
      officeKey = centralTitles[i][0];
      officeName = centralTitles[i][1];
    } else if (i < centralTitles.length + ownCities.length) {
      officeName = "总兵";
      cityIndex = i - centralTitles.length;
    } else if (i < centralTitles.length + ownCities.length * 2) {
      officeName = "知府";
      cityIndex = i - centralTitles.length - ownCities.length;
    }

    const isYoungFuxian = (i === totalMinisters - 1 && officeName === "赋闲");
    const age = cfgM ? 30 : (isYoungFuxian ? 15 : (30 + randInt(rng, 0, 24))); // createGuanZhi @main.min.js:1679833
    const shiling = (cfgM || isYoungFuxian) ? 0 : Math.max(0, age - randInt(rng, 23, 30)); // createGuanZhi @main.min.js:1679833
    const daode = base?.daode > 0 ? base.daode : randInt(rng, 45, 76);

    const mObj = {
      id: 1000 + i,
      name,
      age,
      shiling,
      office: officeKey,
      officeName,
      wuli: base?.wuli > 0 ? base.wuli : randInt(rng, 38, 82),
      zhihui: base?.zhihui > 0 ? base.zhihui : randInt(rng, 45, 84),
      tongyu: base?.tongyu > 0 ? base.tongyu : randInt(rng, 35, 80),
      zhengzhi: base?.zhengzhi > 0 ? base.zhengzhi : randInt(rng, 46, 82),
      yexin: base?.yexin >= 0 ? base.yexin : randInt(rng, 10, 90),
      daode,
      zhongcheng: base?.zhongcheng > 0 ? base.zhongcheng : randInt(rng, 50, 86),
      meili: base?.meili > 0 ? base.meili : randInt(rng, 42, 76),
      gongxun: randInt(rng, 48, 165),
      qinmi: 0,
      qinmiDelta: 0,
      juewei: "无", // all starting officials have jvewei=0 (play4/025..028)
      xingge: cfgM?.xingge || pick(rng, xingges, "宽仁"),
    };
    ministers.push(mObj);
    if (officeName === "知府" && cityIndex >= 0 && ownCities[cityIndex]) {
      ownCities[cityIndex].zhifuId = mObj.id;
      ownCities[cityIndex].zhifuName = mObj.name;
      ownCities[cityIndex].zhifuDaode = mObj.daode;
    }
  }
  state.ministers = ministers;
  state.offices = {};
  (OFFICES || []).forEach((o, i) => {
    state.offices[o.key] = ministers[i] ? ministers[i].id : null;
  });

  // 2. Court Physicians: TaiYiCreater.createTaiYi @main.min.js:5299392 ([10..1, 0,0,0,0,0] = 10 in-office + 5 赋闲, shiling=0)
  const TAIYI_SLOTS = ["太医令", "太医丞", "御医", "御医", "吏目", "吏目", "吏目", "方士", "方士", "方士", "赋闲", "赋闲", "赋闲", "赋闲", "赋闲"];
  state.physicians = TAIYI_SLOTS.map((officeName, i) => ({
    id: 2000 + i,
    name: genPersonName(rng, wg, "M", used),
    age: randInt(rng, 25, 54),
    shiling: 0, // create @main.min.js:1681394
    officeName,
    yishu: randInt(rng, 1, 4),
    yidao: randInt(rng, 180, 840),
    juewei: "无",
    xingge: pick(rng, xingges, "严谨"),
    status: "正常",
  }));

  // 2b. Veterinarians (兽医表: 7 vets, 1/1, matching play2/245_shouyibiao.png)
  state.vets = Array.from({ length: 7 }, (_, i) => ({
    id: 2500 + i,
    name: genPersonName(rng, wg, "M", used),
    age: randInt(rng, 19, 45),
    role: "兽医",
    yishu: randInt(rng, 2, 5),
    pet: "--",
    xingge: pick(rng, xingges, "善良"),
    status: "正常",
  }));

  // 3. Eunuchs / 内廷表: NeitingRoleCreater.createOfficer @main.min.js:5105176 (11 in-office cd_positions.neitin[11..1] + 1 displaced 赋闲 when historical eunuch e.g. 郑和 takes 司礼监掌印; play4/060..061)
  const NEITIN_SLOTS = ["司礼监掌印", "司礼监秉笔", "内官监掌印", "司设监掌印", "御马监掌印", "尚膳监掌印", "御用监掌印", "直殿监掌印", "印绶监掌印", "尚衣监掌印", "都知监掌印", "赋闲"];
  state.eunuchs = NEITIN_SLOTS.map((officeName, i) => {
    const isHistEunuch = i === 0 && configEunuchs[0];
    const age = isHistEunuch ? 27 : randInt(rng, 16, 35); // matches play4/060..061 ages 16..35
    const shiling = isHistEunuch ? 0 : Math.max(0, age - randInt(rng, 23, 30)); // _create_neiting @main.min.js:5105900
    return {
      id: 3000 + i,
      name: isHistEunuch ? configEunuchs[0] : genPersonName(rng, wg, "M", used),
      age,
      shiling,
      officeName,
      juewei: "无",
      wuli: randInt(rng, 30, 78),
      zhihui: randInt(rng, 45, 88),
      yexin: randInt(rng, 15, 75),
      daode: randInt(rng, 35, 85),
      zhongcheng: randInt(rng, 68, 98),
      zhengzhi: randInt(rng, 40, 85),
    };
  });

  // 4. Guards (侍卫表), Retainers (随从表), Palace Maids (宫女列表)
  state.guards = Array.from({ length: 8 }, (_, i) => ({
    id: 4000 + i,
    name: genPersonName(rng, wg, "M", used),
    age: randInt(rng, 20, 38),
    role: GUARD_OFFICES[i % GUARD_OFFICES.length],
    wuli: randInt(rng, 70, 96),
    zhihui: randInt(rng, 42, 78),
    yexin: randInt(rng, 10, 45),
    daode: randInt(rng, 55, 92),
    zhongcheng: randInt(rng, 75, 98),
  }));

  state.retainers = Array.from({ length: 6 }, (_, i) => ({
    id: 4500 + i,
    name: genPersonName(rng, wg, "M", used),
    age: randInt(rng, 22, 42),
    role: RETAINER_OFFICES[i % RETAINER_OFFICES.length],
    wuli: randInt(rng, 58, 88),
    zhihui: randInt(rng, 55, 90),
    yexin: randInt(rng, 20, 68),
    daode: randInt(rng, 30, 78),
    zhongcheng: randInt(rng, 70, 96),
    zhengzhi: randInt(rng, 48, 85),
    tongyu: randInt(rng, 45, 82),
    status: "待命",
  }));

  state.maids = Array.from({ length: 9 }, (_, i) => ({
    id: 5000 + i,
    name: genPersonName(rng, wg, "F", used),
    age: randInt(rng, 18, 28),
    role: "宫女",
    wuli: randInt(rng, 20, 55),
    zhihui: randInt(rng, 45, 82),
    yexin: randInt(rng, 10, 50),
    daode: randInt(rng, 50, 90),
    meili: randInt(rng, 55, 86),
    palace: i < 3 ? "长乐宫" : i < 6 ? "静雪阁" : "慈宁宫",
    status: pick(rng, COLD_STATES, "闲逛"),
  }));

  // 5. Cold Palace Staff (静心苑 查看人员: 4 太妃 + 3 宫女 + 2 侍卫 + 3 太监 = 12 people, matching play4/057..058) & Laundry (浣衣局: 3 people)
  const COLD_ROLES = ["太妃", "太妃", "太妃", "太妃", "宫女", "宫女", "宫女", "侍卫", "侍卫", "太监", "太监", "太监"];
  state.coldPalaceStaff = COLD_ROLES.map((role, i) => ({
    id: 5500 + i,
    name: genPersonName(rng, wg, (role === "太妃" || role === "宫女") ? "F" : "M", used),
    role,
    age: role === "太妃" ? randInt(rng, 23, 37) : randInt(rng, 18, 24), // hard product age rule: >=18
    xingge: pick(rng, xingges, "圆滑"),
    status: pick(rng, COLD_STATES, "偷懒"),
  }));
  state.laundryStaff = state.coldPalaceStaff.slice(0, 3);

  // 6. East Depot Faction Members (成员表: 14 members = 2 pages, matching play2/141 1/2)
  state.factionMembers = ministers.slice(0, 14).map((m, i) => ({
    id: m.id,
    name: m.name,
    age: m.age,
    role: m.officeName,
    zhangkong: randInt(rng, 20, 85),
    yingxiang: randInt(rng, 30, 140),
    yexin: m.yexin,
    xingge: m.xingge,
    nanshan: randInt(rng, 0, 80),
    donghai: randInt(rng, 0, 80),
    xihu: randInt(rng, 0, 80),
    rank: FACTION_RANKS[i % FACTION_RANKS.length],
  }));

  // 7. Ensure consorts have clean real names, adult ages, and cd_xingge personalities
  if (state.harem?.consorts) {
    state.harem.consorts.forEach(c => {
      if (!isCleanRealName(c.name)) c.name = genPersonName(rng, wg, "F", used);
      if (!c.xingge || !xingges.includes(c.xingge)) c.xingge = pick(rng, xingges, "宽仁");
      c.age = Math.max(18, Number(c.age) || randInt(rng, 18, 24)); // hard product age rule: >=18
    });
  }
  // 8. Royal WangYe per HuangQinCreate.createOfficer @main.min.js:5099050 (cd_wangye.cfg: num=2..8, sgt_num=2..3)
  if (state.harem) {
    const totalWy = randInt(rng, 2, 8);
    const sgtNum = Math.min(totalWy, randInt(rng, 2, 3));
    const surname = (state.emperorName || "朱")[0] || "朱";
    state.harem.wangyes = Array.from({ length: totalWy }, (_, i) => ({
      id: 6000 + i,
      name: surname + genPersonName(rng, wg, "M", used).slice(1),
      shenfen: "王爷",
      age: randInt(rng, 16, 42),
      gongzi: 5000, // cd_positions.shenfen[23]
      status: i < sgtNum ? "思过亭" : "正常",
    }));
  }
}
