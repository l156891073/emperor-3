import { YANGXIN_BUFFS } from "./yangxin_buffs.js";
import { applySetupOptions } from "./systems_m2.js";
import { TRAINING } from "./training.js";
/**
 * 4399《皇帝成长计划2》Milestone 5 原版完整分离菜单与实拍对齐版
 * - 宣政殿 9 印点击均弹出右侧原版竖排二级木牌菜单（含取消），每项进入各自独立界面
 * - 户部「地图情报」采用手绘历史舆图 + 按 cd_card_city 真实坐标定位的可点击城池标点 + play/027 城池详情弹窗
 * - 24 张手绘人物肖像（大臣/名妃/帝王，均成年端庄朝服）按 ID 确定性绑定
 * - 西殿/东殿/紫宸殿/禁苑/都城全部分离子菜单严格对照 play/ & play2/
 */
import { DataLoader } from "./data_loader.js";
import { renderSetupWizard, renderIntroOverlay, renderFangZhenCarousel, SETUP_MODES, DIFFICULTY_LIST } from "./setup_flow.js";
import { SAVE_STATE, READ_STATE, migrateLegacySave, listSlots, slotLabel, isLocked, getSlot, writeSlot, hasAnySave, shouldAutoSave } from "./saves.js";
import { M9, renderM9ScreenDialog } from "./dialogs_m9.js";
import { M7, renderM7ScreenDialog, renderCutsceneOverlay, renderEnemyTurnMapOverlay, initShezhan, shezhanDraw, shezhanCollect } from "./dialogs_m7.js";
import { renderSceneSvg } from "./scenes.js";
import { loadExmlBundle, hydrateExmlScreens } from "./exml_screens.js";
import { handleSectionAAction } from "./section_a_screens.js";
import {
  TIME_SLOTS, SEASON_BY_MONTH, TAX_LEVELS, OFFICES, EVENT_DEPTS, formatOriginalDate,
  createInitialGame, holdMorningCourt, resolveZouzhe,
  playCeka, setTaxLevel, hubuConstruct,
  bingbuRecruit, bingbuTrain, xingbuAmnesty,
  appointMinister, emperorAction, resolvePendingBenji,
  advanceTimeSlot,
  endMonth, sleepWholeDay,
  visitTaihou, attendBedchamber, promoteConsort, toggleColdPalace,
  holdSelectionDraft, admitCandidate, investigateGongdou, judgeGongdou,
  educateChild, setCrownPrince, zongrenAction, abdicateAndSucceed,
  setDongchangBudget, dongchangAction, tianlaoAction, dalisiJudge,
  gongbuRecruitCraftsmen, gongbuCraftWeapon, gongbuBuildJianzhu,
  createLegion, launchCampaign, diplomacyAction,
  capitalAction, westPalaceAction, startHunting, shootHunt,
  holdKeju, drawQuiz, answerQuiz, acquireTreasure, removeTreasure, swapMinisterOffice, simulateMonthEndWars, endMorningCourt, gongbuStartBuild,
  getExamPromptInfo, startKeJuExam, generateExamRolesAndEvent, addKeJuRole,
  generateXuanXiuCandidates, xuanXiuIntake, getFanshiEventScript,
} from "./engine.js";

const SAVE_KEY = "huang2_orig_m5_save_v1";
const OFFICE_CN = { chengxiang: "丞相", libu: "吏部尚书", hubu: "户部尚书", libu2: "礼部尚书", bingbu: "兵部尚书", xingbu: "刑部尚书", gongbu: "工部尚书" };
const RARITY_CN = ["白卡", "绿卡", "蓝卡", "紫卡", "金卡"];

const loader = new DataLoader("./data");
let DATA = null;
let STATE = null;

// Navigation state
let palacePlace = "main"; // main | xuanzheng | yangxin | zichen | xidian | dongdian | jinyuan | capital
let courtSubMenu = null; // null | ce | li | hu | li2 | bing | xing | gong | jun
let hallSubMenu = null;  // null | taimiao | qinyinlou | cangshuge | xiwuchang | yushanfang | qinglufang | taiyilou | zhenbaoge | hanlin | neiting | dongchang | tianlao | zongren | liushang | mingtang | jiazu
let activeDialog = null; // null | screen:<id> | modal:<name>
let reportDept = "bingbu";
let skillTab = "jingji";
let tripTab = "xingcheng";
let chuxiuStep = "entry"; // entry | wait1 | wait2 | select
let kejuFlow = { step: "prompt", roles: [], selectedIds: new Set(), eventText: "", detailRole: null, edictText: "", page: 0 };
let fanshiFlow = { active: false, stepIdx: 0 };
let neiwuTab = "neiwu";
let tujianBook = null;
let tujianSearch = "";
let selectedCityId = null;
let selectedMinisterId = null;
let selectedEmperorDetailId = null;
let feedHidden = false;
let settingsState = { bgm: true, sfx: true, fastAnim: false, autoSave: true };
let introPhase = null;

const setupState = {
  step: "title", mode: "history", modeId: 4, difficulty: "jinshi", difficultyId: 2,
  punishSave: false, savePenaltyMode: false, emperorId: 2, emperorCardId: 0,
  dynastyTab: "全", cardVer: "std", empSearch: "", favOnly: false,
  confirmTab: "禁苑规章", xunkaName: "默认名臣训卡", feikaName: "历史默认后宫",
  customGuohao: "", customNianhao: "", customXing: "", zibei1: "雅", zibei2: "奋", zibei3: "瑞",
  xunkaIds: [], mandateIds: [], dynastyName: "", eraName: "", capitalName: "",
  search: "", setupTab: "mode",
};

try { setupState.favorites = JSON.parse(localStorage.getItem("huang2_setup_favorites") || "[]"); } catch (_) { setupState.favorites = []; }
const appEl = document.getElementById("app");
const toastEl = document.getElementById("toast");

function showToast(msg) {
  if (!toastEl) return;
  toastEl.textContent = msg;
  toastEl.classList.remove("hidden");
  clearTimeout(showToast._t);
  showToast._t = setTimeout(() => toastEl.classList.add("hidden"), 2200);
}
function hideToast() { if (toastEl) toastEl.classList.add("hidden"); }
function esc(s) { return String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c])); }
function fmtWan(n) { const v = Number(n) || 0; return Math.abs(v) >= 10000 ? Math.round(v / 10000) + "万两" : Math.round(v) + "两"; }

// Deterministic painted portrait helper (adults only, modest court dress)
function portraitFor(kind, id) {
  const n = Math.abs(Number(id) || 0);
  if (kind === "min") return "./img/portraits/min_" + (n % 12) + ".webp";
  if (kind === "con") return "./img/portraits/con_" + (n % 6) + ".webp";
  return "./img/portraits/emp_" + (n % 6) + ".webp";
}

let archiveUi = { state: READ_STATE, choose: 0 };
function archiveTable() { if (!DATA || !DATA.gameArchive) return null; const sub = DATA.gameArchive.subtables; return { cfg: sub.cfg.rows || sub.cfg, save: sub.save.rows || sub.save }; }
function hasSave() { try { migrateLegacySave(); return hasAnySave(); } catch { return false; } }
function openArchive(state) { archiveUi = { state: state, choose: 0 }; activeDialog = "modal:archive"; hideToast(); render(); }
function saveGame() { if (!STATE) return; openArchive(SAVE_STATE); }
function loadGame() { openArchive(READ_STATE); return true; }
function maybeAutoSave(prevHuihe) {
  if (!STATE || !archiveTable()) return;
  if (STATE.huihe === prevHuihe) return;
  const clientHuihe = Math.max(0, (STATE.huihe || 1) - 1);
  if (shouldAutoSave(archiveTable(), clientHuihe, STATE.cunDangHuiHe || 0)) writeSlot(1, STATE, "8.96");
}
function renderArchiveModal() {
  const tbl = archiveTable();
  if (!tbl) return "";
  const rows = listSlots(tbl.cfg, archiveUi.state);
  if (archiveUi.choose >= rows.length) archiveUi.choose = 0;
  const sel = rows[archiveUi.choose];
  const title = archiveUi.state === SAVE_STATE ? "存档" : "读取";
  const items = rows.map((r, i) => {
    const locked = isLocked(r.item);
    const label = slotLabel(r.item, archiveUi.state, r.serverData, locked).replace(/+/g, "  ");
    return '<button class="archive-slot ' + (i === archiveUi.choose ? "selected " : "") + (r.item.style === "special" ? "special " : "") + (locked ? " locked" : "") + (r.serverData ? " filled" : "") + '" data-act="archive-pick" data-v="' + i + '"' + (locked ? " disabled" : "") + '><span>' + esc(label) + '</span>' + (r.item.local > 0 ? '<img class="archive-local" src="./img/m22/dudang_local_png.png" alt="" />' : '') + '</button>';
  }).join("");
  const e = sel && !isLocked(sel.item) ? sel.serverData : null;
  const detail = e ? (
    '<div class="archive-detail-head"><span>【' + esc(e.moshi) + '】</span><span>当前版本:8.96</span></div>' +
    '<div class="archive-detail-grid">' +
      '<div>' + esc(e.time) + '</div><div>档案版本:' + esc(e.data_ver || "8.96") + '</div>' +
      '<div>州府：' + e.zhoufu + '座</div><div>美人：' + e.feizi + '名</div><div>子女：' + e.child + '名</div>' +
      '<div>大臣：' + e.dachen + '位</div><div>宝物：' + e.baowu + '件</div><div>丹药：' + e.danyao + '副</div>' +
    '</div>'
  ) : '<div class="archive-detail-empty"></div>';
  const saving = archiveUi.state === SAVE_STATE;
  return '<div class="modal-backdrop archive-backdrop"><div class="archive-modal" data-screen="archive">' +
    '<img class="archive-frame" src="./img/m22/dudangmianban_png.png" alt="" />' +
    '<div class="archive-title"><img src="./img/m22/' + (saving ? "cundang_png" : "dudang_png") + '.png" alt="' + title + '" /><span class="m22-sr">' + title + '</span></div>' +
    '<img class="archive-guide" src="./img/m22/preload_details_png.png" alt="" />' +
    '<div class="archive-list">' + items + '</div>' +
    '<div class="archive-detail">' + detail + '</div>' +
    '<div class="archive-actions"><button class="archive-ok" data-act="archive-confirm">确定</button><button class="archive-cancel" data-act="close-dialog">取消</button></div>' +
    '</div></div>';
}

async function boot() {
  const statusEl = document.getElementById("loading-status");
  try {
    const [bootData, court, rosters, m2, gameArchive, setupM24] = await Promise.all([
      loader.loadBoot(), loader.loadCourt(), loader.loadRosters(), loader.loadAllM2(), loader.loadJson("cd_gameArchive.json"), loader.loadJson("setup_m24.json"), loadExmlBundle(),
    ]);
    DATA = { ...bootData, court, rosters, ...m2, gameArchive, setupM24 };
    render();
  } catch (err) {
    console.error(err);
    if (statusEl) statusEl.textContent = "加载失败：" + err.message;
  }
}

async function startNewGame(overrideCfg = null) {
  const cfg = overrideCfg || setupState;
  const empId = cfg.emperorCardId ?? setupState.emperorCardId;
  const emp = DATA.cards.emperors.find(e => e.id === empId) || DATA.cards.emperors[0];
  const benji = await loader.loadBenjiForEmperor(emp.id, DATA.benjiIndex);
  STATE = createInitialGame({
    modeId: cfg.modeId ?? setupState.modeId,
    difficultyId: cfg.difficultyId ?? setupState.difficultyId,
    emperorCardId: emp.id,
    xunkaIds: cfg.xunkaIds ?? setupState.xunkaIds,
    mandateIds: (cfg.modeId ?? setupState.modeId) === 1 ? (cfg.mandateIds ?? setupState.mandateIds) : [],
    dynastyName: (cfg.dynastyName ?? setupState.dynastyName).trim() || undefined,
    eraName: (cfg.eraName ?? setupState.eraName).trim() || undefined,
    capitalName: (cfg.capitalName ?? setupState.capitalName).trim() || undefined,
    savePenaltyMode: cfg.savePenaltyMode ?? setupState.savePenaltyMode,
    seed: cfg.seed ?? (Date.now() & 0x7fffffff),
  }, { ...DATA, benji });
  if (!overrideCfg && DATA.setupM24) {
    STATE.setupOptions = {
      fightSkin: setupState.fightSkin || 0,
      xing: setupState.customXing || DATA.maps?.emperorHistory?.[emp.id]?.xing || "",
      zibei: [setupState.zibei1, setupState.zibei2, setupState.zibei3],
      kuozhanSucai: setupState.kuozhanSucai || 0,
      defineFeizi: setupState.defineFeizi || 0,
      feikaId: setupState.feikaChosen ? setupState.feikaId : null,
      rules: Object.fromEntries(DATA.setupM24.setting.map(r => [r.attr, setupState.setupOptions && r.attr in setupState.setupOptions ? setupState.setupOptions[r.attr] : !!r.auto])),
      harem: DATA.setupM24.hg.map((h, i) => setupState.hgOptions && setupState.hgOptions[i] != null ? setupState.hgOptions[i] : h.auto)
    };
    applySetupOptions(STATE, STATE.setupOptions, DATA);
  }
  selectedCityId = STATE.cities.find(c => c.isCapital)?.id ?? STATE.cities.find(c => c.owner === 0)?.id ?? 0;
  palacePlace = "main"; courtSubMenu = null; hallSubMenu = null; activeDialog = null;
  render();
  showToast("登基大典：" + formatOriginalDate(STATE));
}

// ================= EXACT ORIGINAL COURT SUB-MENUS (verbatim from MENUS.json) =================
const COURT_SUBMENUS = {
  ce: [
    ["screen:ce_guoce", "制定国策"],
    ["screen:ce_chengxiang", "丞相政策"],
    ["screen:ce_jilu", "政策记录"],
  ],
  li: [
    ["screen:li_guanzhi", "官职表"],
    ["screen:li_diaohuan", "调换官员"],
    ["screen:li_zhifu", "知府更换"],
    ["screen:li_zongbing", "总兵更换"],
    ["screen:li_fengjue", "官员封爵"],
    ["screen:li_qingli", "清理闲官"],
    ["close-court-sub", "取消"],
  ],
  hu: [
    ["screen:m9_shouzhibiao", "收支表"],
    ["screen:hu_ditu", "地图情报"],
    ["screen:hu_fangzhen", "各地方针"],
    ["screen:hu_hukou", "户口普查"],
    ["screen:hu_shuilv", "税率调整"],
    ["screen:hu_tezheng", "特别征税"],
    ["close-court-sub", "取消"],
  ],
  li2: [
    ["screen:li2_jishi", "他国记事"],
    ["screen:li2_shijian", "世界事件"],
    ["screen:li2_maoyi", "贸易"],
    ["screen:li2_suoyao", "索要"],
    ["screen:li2_lichu", "立储"],
    ["screen:li2_lihou", "立后"],
    ["hall:zichen:mingtang", "明堂"],
    ["screen:li2_jisi", "祭祀"],
    ["screen:li2_shichen", "派出使臣"],
    ["screen:li_keju", "开科考试"],
    ["screen:li2_lianyin", "联姻谱系"],
    ["close-court-sub", "取消"],
  ],
  bing: [
    
    ["screen:bing_jiebing", "借兵"],
    ["screen:bing_zhencha", "侦查他国"],
    ["screen:bing_juntuan", "军团情报"],
    ["screen:jun_zujian", "组建军团"],
    ["screen:jun_chuzheng", "调兵遣将"],
    ["screen:bing_zhengbing", "征召士兵"],
    ["screen:bing_jiejia", "解甲归田"],
  ],
  xing: [
    ["screen:xing_jinyiwei", "锦衣卫经费"],
    ["screen:xing_diaocha", "调查经费"],
    ["screen:xing_dashe", "大赦天下"],
    ["close-court-sub", "取消"],
  ],
  gong: [
    ["screen:gong_bingqi", "武器制造"],
    ["screen:gong_jianzhu", "建筑情报"],
    ["screen:gong_yingzao", "安排建造"],
    ["screen:gong_gongjiang", "招募工匠"],
    ["screen:gong_jiegu", "解雇工匠"],
    ["close-court-sub", "取消"],
  ],
  jun: [
    ["screen:jun_anquan", "安全检视"],
    ["screen:bing_lianbing", "加强训练"],
    ["close-court-sub", "取消"],
  ],
};

// ================= EXACT ORIGINAL HALL SUB-MENUS (verbatim from MENUS.json) =================
const HALL_SUBMENUS = {
  mingtang: [
    ["screen:mt_fengqi", "社稷风气"],
    ["screen:mt_wanguo", "万国来朝"],
    ["hallsub:mingtang_fangke", "来朝访客"],
    ["screen:mt_paiming", "文化排名"],
    ["close-hall-sub", "返回"],
  ],
  mingtang_fangke: [
    ["screen:mt_fangke_lingren", "伶人"],
    ["screen:mt_fangke_shangdui", "商队"],
    ["screen:mt_fangke_shijie", "使节"],
    ["screen:mt_fangke_xuesheng", "学生"],
    ["hallsub:mingtang", "返回"],
  ],
  taimiao: [
    ["screen:xd_taimiao", "享殿"],
    ["screen:xd_taimiao_jizu", "祭祖"],
    ["screen:xd_taimiao_zimingtang", "子明堂"],
    ["screen:xd_mingdeng", "明灯阁"],
    ["screen:xd_taimiao_xipeidian", "享殿西配殿"],
    ["close-hall-sub", "离开"],
  ],
  qinyinlou: [
    ["screen:xd_qinyin", "独自抚琴"],
    ["screen:xd_huajian", "花间阁"],
    ["close-hall-sub", "离开"],
  ],
  cangshuge: [
    ["screen:xd_quanxue", "劝学他人"],
    ["screen:xd_dushu", "独自读书"],
    ["screen:xd_cangshu_weihu", "藏书维护"],
    ["screen:xd_shugui", "查看书柜"],
    ["screen:xd_shufa", "修习书法"],
    ["screen:xd_shushu", "修习术数"],
    ["screen:xd_gudian", "修习古典"],
    ["screen:xd_jingdian", "修习经典"],
    ["close-hall-sub", "离开"],
  ],
  xiwuchang: [
    ["screen:xd_xiwu", "独自习武"],
    ["screen:xd_guanmo", "观摩武学"],
    ["screen:xd_lianjian", "练剑室"],
    ["screen:xd_yuma", "御马场"],
    ["screen:xd_bachang", "靶场"],
    ["close-hall-sub", "离开"],
  ],
  yushanfang: [
    ["screen:xd_yushan", "修习厨艺"],
    ["screen:xd_yanqing", "宴请大臣"],
    ["close-hall-sub", "离开"],
  ],
  qinglufang: [
    ["screen:xd_lianyao_jingfei", "炼药经费"],
    ["screen:xd_yaogui", "查看药柜"],
    ["screen:xd_liandan", "炼制丹药"],
    ["close-hall-sub", "离开"],
  ],
  taiyilou: [
    ["screen:xd_jiuzhen", "就诊"],
    ["screen:xd_fengchai", "奉差"],
    ["screen:xd_bamai", "把脉"],
    ["screen:xd_yuyibiao", "御医表"],
    ["screen:xd_zhaomu_taiyi", "招募太医"],
    ["screen:xd_qingli_taiyi", "清理太医"],
    ["screen:xd_qindian_yuyi", "钦点御医"],
    ["screen:xd_jiuzhenjilu", "就诊记录"],
    ["close-hall-sub", "离开"],
  ],
  zhenbaoge: [
    ["screen:xd_fuku", "珍宝府库"],
    ["screen:xd_zhenpin", "真品收藏室"],
    ["screen:xd_yanpin", "赝品收藏室"],
    ["screen:xd_lidan", "礼单留档室"],
    ["close-hall-sub", "离开"],
  ],
  hanlin: [
    ["screen:dd_liezhuan", "帝成列传"],
    ["screen:dd_xiushu", "修书"],
    ["screen:dd_luce", "录册史官"],
    ["screen:dd_hanlin_shezhan", "舌战演武"],
    ["close-hall-sub", "离开"],
  ],
  neiting: [
    ["screen:dd_neitingbiao", "内廷"],
    ["screen:dd_huangzhuang", "皇庄兑银"],
    ["screen:dd_zashiwu", "杂实务"],
    ["screen:dd_shixi", "世系"],
    ["close-hall-sub", "东殿"],
  ],
  dongchang: [
    ["screen:dd_shilibiao", "势力表"],
    ["screen:dd_shiweibiao", "侍卫"],
    ["screen:dd_zhaomu_suicong", "招募随从"],
    ["screen:dd_suicongbiao", "随从表"],
    ["screen:dd_qingli_suicong", "清理随从"],
    ["screen:dd_anjian", "案件调查"],
    ["screen:dd_zhiling", "下达指令"],
    ["close-hall-sub", "离开"],
  ],
  tianlao: [
    ["screen:dd_silao", "死牢犯人"],
    ["screen:dd_tianlao", "查看犯人"],
    ["close-hall-sub", "离开"],
  ],
  zongren: [
    ["screen:dd_ruanlao", "软牢"],
    ["screen:dd_taifu", "太傅列表"],
    ["screen:dd_jicheng", "继承列表"],
    ["screen:dd_zongren", "宗人列表"],
    ["screen:dd_siguoting", "思过厅"],
    ["screen:dd_tarenfuyang", "他人抚养"],
    ["screen:dd_lilian", "皇室历练"],
    ["close-hall-sub", "离开"],
  ],
  liushang: [
    ["hallsub:ls_shanggongju", "尚宫局"],
    ["hallsub:ls_gongzhengsi", "宫正司"],
    ["hallsub:ls_shanggongju_gong", "尚功局"],
    ["hallsub:ls_shangyiju", "尚仪局"],
    ["hallsub:ls_shangshiju", "尚食局"],
    ["screen:dd_ls_sizhenju", "司珍局"],
    ["close-hall-sub", "离开"],
  ],
  ls_shanggongju: [
    ["screen:ls_intro_shanggong", "人物介绍"],
    ["screen:ls_xianyi", "举办宫廷献艺"],
    ["screen:ls_xianhua", "举办学徒献画"],
    ["screen:jy_chuxiu", "秀女列表"],
    ["screen:ls_meirenjishi", "美人记事"],
    ["screen:ls_xianliao", "闲聊"],
  ],
  ls_gongzhengsi: [
    ["screen:ls_intro_gongzheng", "人物介绍"],
    ["screen:ls_gongnv", "宫女列表"],
    ["screen:ls_gongnv_gongguo", "宫女功过记录"],
    ["screen:ls_tanqin", "外家探亲"],
    ["screen:ls_xianliao", "闲聊"],
  ],
  ls_shanggongju_gong: [
    ["screen:ls_intro_shanggong_gong", "人物介绍"],
    ["screen:ls_meiren_yongdu", "美人用度"],
    ["screen:ls_huangzi_yongdu", "皇子用度"],
    ["screen:ls_gongzhu_yongdu", "公主用度"],
    ["screen:xd_fuku", "产出珍宝"],
    ["screen:ls_jiaofangdian", "椒房殿"],
    ["screen:ls_xingningfang", "兴宁坊"],
    ["screen:ls_beiquejiadi", "北阙甲第"],
    ["screen:ls_xianliao", "闲聊"],
  ],
  ls_shangyiju: [
    ["screen:ls_intro_shangyi", "人物介绍"],
    ["screen:ls_bandu", "伴读"],
    ["screen:ls_siji", "司籍"],
    ["screen:ls_gongzhudasai", "公主大赛"],
    ["screen:jy_jinlong", "美人册封"],
    ["screen:ls_xianliao", "闲聊"],
  ],
  ls_shangshiju: [
    ["screen:ls_intro_shangshi", "人物介绍"],
    ["screen:xd_yushan", "厨艺"],
    ["screen:ls_gaijin_yushan", "改进御膳房"],
    ["screen:ls_zhaomu_momo", "招募嬷嬷"],
    ["screen:ls_jiesheng_momo", "接生嬷嬷"],
    ["screen:ls_zhaomu_naima", "招募奶妈"],
    ["screen:ls_naimabiao", "奶妈表"],
    ["screen:ls_shizhou", "施粥"],
    ["screen:ls_xianliao", "闲聊"],
  ],
  chuxiuge: [
    ["screen:jy_xiunv_list", "秀女列表"],
    ["chuxiu-recommend", "推荐美人"],
    ["close-hall-sub", "离开"],
  ],
  zhonghuagong: [
    ["screen:jy_zinvjice", "子女籍册"],
    ["screen:jy_huangzibiao", "查看皇子"],
    ["screen:jy_gongzhubiao", "查看公主"],
    ["screen:jy_peiyang_huangzi", "培养皇子"],
    ["screen:jy_zhaojian_gongzhu", "召见公主"],
    ["close-hall-sub", "离开"],
  ],
  dongshi: [
    ["screen:dd_dalisi", "大理寺"],
    ["screen:mt_shijie", "鸿胪寺"],
    ["screen:li_guanzhi", "御史台"],
    ["screen:xd_cangshu_shugui", "集贤院"],
    ["close-hall-sub", "燕京"],
  ],
  xishi: [
    ["screen:dd_dalisi", "衙门"],
    ["screen:xd_zhenbao_fuku", "胭脂铺"],
    ["screen:xd_zhenbao_fuku", "玉销记"],
    ["screen:xd_taiyi_yuyi", "济世堂"],
    ["screen:cap_yipinlou", "草市"],
    ["screen:gong_jianzhu", "铁匠铺"],
    ["screen:cap_yipinlou", "品茗轩"],
    ["screen:xd_zhenbao_fuku", "拍卖行"],
    ["close-hall-sub", "燕京"],
  ],
  jingxinyuan: [
    ["screen:jy_jxy_renyuan", "查看美人"],
    ["screen:jy_jxy_renyuan", "查看人员"],
    ["screen:jy_huanyiju", "浣衣局"],
    ["screen:jy_jxy_detail", "冷宫用饭"],
    ["close-hall-sub", "禁苑"],
  ],
  cininggong: [
    ["screen:jy_cining", "请安"],
    ["hallsub:cining_xiangqing", "详情"],
    ["screen:jy_cining_chayi", "茶艺比试"],
    ["screen:jy_cining_jishi", "日常记事"],
    ["screen:jy_cining_nubi", "奴婢"],
    ["close-hall-sub", "禁苑"],
  ],
  cining_xiangqing: [
    ["screen:jy_cining_info", "详细信息"],
    ["screen:jy_cining_caiyi", "彩衣娱亲"],
    ["screen:xd_yuyibiao", "安排御医"],
    ["screen:jy_cining_yongdu", "调整用度"],
    ["hallsub:cininggong", "慈宁宫"],
  ],
};

function renderSetup() {
  return renderSetupWizard(setupState, DATA, portraitFor, hasSave) + (activeDialog ? renderActiveDialog() : "");
}
function _legacyRenderSetupUnused() {
  const modes = DATA.core.modes;
  const diffs = DATA.core.difficulties;
  const selMode = modes.find(m => m.id === setupState.modeId) || modes[3];
  const selDiff = diffs.find(d => d.id === setupState.difficultyId) || diffs[2];
  const selEmp = DATA.cards.emperors.find(e => e.id === setupState.emperorCardId) || DATA.cards.emperors[0];
  const empHist = DATA.maps?.emperorHistory?.[selEmp.id];

  let leftHtml = "";
  if (setupState.setupTab === "mode") {
    leftHtml = `
      <div class="sec-title"><span>选择模式</span></div>
      <div class="card-grid">
        ${modes.map(m => `<div class="card-item ${m.id === setupState.modeId ? "sel" : ""}" data-act="pick-mode" data-id="${m.id}"><div class="cn">${esc(m.name)}</div></div>`).join("")}
      </div>
      ${(setupState.modeId === 0 || setupState.modeId === 1) ? `
        <div class="sec-card" style="margin-top:8px;">
          <div class="sec-title"><span>自定义国号 / 年号 / 首都</span></div>
          <div class="row-wrap">
            <input class="inp" id="inp-dynasty" placeholder="国号" value="${esc(setupState.dynastyName)}" style="width:100px" />
            <input class="inp" id="inp-era" placeholder="年号" value="${esc(setupState.eraName)}" style="width:100px" />
            <input class="inp" id="inp-capital" placeholder="首都" value="${esc(setupState.capitalName)}" style="width:100px" />
          </div>
        </div>` : `
        <div class="sec-card" style="margin-top:8px;">
          <div class="sec-title"><span>史实开局预览</span></div>
          <div>国号：<b style="color:var(--gold)">${esc(empHist?.guohao || "—")}</b> · 年号：<b style="color:var(--gold)">${esc(empHist?.nianhao || "—")}</b>（第${empHist?.startYear || 1}年）· 首都：<b>${esc(empHist?.capitalName || "—")}</b>（${empHist?.cityCount || 2}城）</div>
        </div>`}
    `;
  } else if (setupState.setupTab === "emperor") {
    const q = setupState.search.trim();
    const list = DATA.cards.emperors.filter(e => !q || e.name.includes(q));
    leftHtml = `
      <div class="sec-title"><span>选择帝卡（${list.length} / ${DATA.cards.emperors.length}）</span></div>
      <input class="inp" id="inp-emp-search" placeholder="搜索帝王名..." value="${esc(setupState.search)}" style="width:100%;margin-bottom:6px;" />
      <div class="card-grid" style="max-height:200px;overflow-y:auto;">
        ${list.slice(0, 120).map(e => {
          const h = DATA.maps?.emperorHistory?.[e.id];
          return `<div class="card-item ${e.id === setupState.emperorCardId ? "sel" : ""}" data-act="pick-emp" data-id="${e.id}"><div class="cn"><img class="portrait-sm" src="${portraitFor("emp", e.id)}" alt="" />${esc(e.name)}</div><div class="cm">${esc(h?.guohao || "")} · ${esc(h?.nianhao || "")}</div></div>`;
        }).join("")}
      </div>
    `;
  } else if (setupState.setupTab === "cards") {
    leftHtml = `
      <div class="sec-title"><span>训卡（已选 ${setupState.xunkaIds.length}/3）</span></div>
      <div class="card-grid" style="max-height:110px;overflow-y:auto;margin-bottom:8px;">
        ${DATA.cards.xunka.slice(0, 60).map(c => `<div class="card-item ${setupState.xunkaIds.includes(c.id) ? "sel" : ""}" data-act="toggle-xunka" data-id="${c.id}"><div class="cn">${esc(c.name)}</div></div>`).join("")}
      </div>
      <div class="sec-title"><span>自定义天命（已选 ${setupState.mandateIds.length}）</span></div>
      <div class="card-grid" style="max-height:100px;overflow-y:auto;">
        ${DATA.cards.mandates.slice(0, 48).map(m => `<div class="card-item ${setupState.mandateIds.includes(m.id) ? "sel" : ""}" data-act="toggle-mandate" data-id="${m.id}"><div class="cn">${esc(m.name)}</div><div class="cm">费${m.cost}</div></div>`).join("")}
      </div>
    `;
  } else {
    leftHtml = `
      <div class="sec-title"><span>难度选择</span></div>
      <div class="diff-list">
        ${diffs.map(d => `<div class="card-item ${d.id === setupState.difficultyId ? "sel" : ""}" data-act="pick-diff" data-id="${d.id}"><div class="cn">${esc(d.name)}</div><div class="cm">税${Math.round(d.taxMult * 100)}% 敌${Math.round(d.enemyMult * 100)}%</div></div>`).join("")}
      </div>
      <div class="sec-card" style="margin-top:8px;">
        <div style="color:var(--muted);">${esc(selDiff.desc || "")}</div>
        <label style="display:block;margin-top:6px;color:var(--gold);"><input type="checkbox" id="chk-penalty" ${setupState.savePenaltyMode ? "checked" : ""} /> 存/读惩罚模式</label>
      </div>
    `;
  }

  return `
    <div class="setup-wrap">
      <div class="setup-header">
        <h1>皇帝成长计划2</h1>
        <div class="row-wrap">
          <button class="btn sm ${setupState.setupTab === "mode" ? "active" : ""}" data-act="setup-tab" data-v="mode">1. 模式</button>
          <button class="btn sm ${setupState.setupTab === "emperor" ? "active" : ""}" data-act="setup-tab" data-v="emperor">2. 帝卡(${DATA.cards.emperors.length})</button>
          <button class="btn sm ${setupState.setupTab === "cards" ? "active" : ""}" data-act="setup-tab" data-v="cards">3. 训卡/天命</button>
          <button class="btn sm ${setupState.setupTab === "difficulty" ? "active" : ""}" data-act="setup-tab" data-v="difficulty">4. 难度</button>
          <button class="btn sm gold" data-act="open-dialog" data-v="modal:tujian">图鉴·史册</button>
        </div>
      </div>
      <div class="setup-body">
        <div class="setup-panel">${leftHtml}</div>
        <div class="setup-panel">
          <div class="sec-title"><span>登基总览</span></div>
          <div class="sec-card portrait-row">
            <img class="portrait-img" src="${portraitFor("emp", selEmp.id)}" alt="" />
            <div>
              <div>模式：<b style="color:var(--gold)">${esc(selMode.name)}</b> · 难度：<b style="color:var(--gold)">${esc(selDiff.name)}</b></div>
              <div>帝王：<b style="color:var(--gold)">${esc(selEmp.name)}</b>（${esc(empHist?.guohao || "")} · ${esc(empHist?.nianhao || "")} · 首都 ${esc(empHist?.capitalName || "—")}）</div>
              <div style="color:var(--muted);font-size:11px;margin-top:4px;">${esc((selEmp.desc || selEmp.desc1 || "").replace(/<[^>]+>/g, "").slice(0, 140))}</div>
            </div>
          </div>
        </div>
      </div>
      <div class="setup-footer">
        <div></div>
        <div class="row-wrap">
          ${hasSave() ? '<button class="btn" data-act="load-save">读取存档</button>' : ''}
          <button class="btn gold" data-act="start-game">确认登基 · 开始游戏</button>
        </div>
      </div>
    </div>
    ${activeDialog ? renderActiveDialog() : ""}
  `;
}

// ================= TOP-LEFT HUD CLUSTER =================
function renderHudCluster(showFiveIcons = true) {
  const e = STATE.emperor;
  return `
    <div class="hud-cluster">
      <div class="hud-left-col">
        <div class="hud-box">
          <div class="hud-date-bar" id="hud-date-line">« ${esc(formatOriginalDate(STATE))} »</div>
          <div class="hud-stats">
            <div>文学: <span class="st-val">${e.wenxue}</span></div>
            <div>武术: <span class="st-val">${e.wuli}</span></div>
            <div>才艺: <span class="st-val">${e.caiyi}</span></div>
            <div>道德: <span class="st-val">${e.daode}</span></div>
            <div>体能: <span class="st-val">${e.tineng}</span></div>
            <div>年龄: <span class="st-val">${e.age}</span></div>
            <div>体力: <span class="st-val">${e.tili}</span></div>
            <div>健康: <span class="st-val">${e.jiankang}</span></div>
            <div>快乐: <span class="st-val">${e.kuaile}</span></div>
          </div>
          <div class="hud-bottom-stats">
            <div>国库: <b>${fmtWan(STATE.treasury)}</b></div>
            <div>皇威: <b>${e.huangwei}</b></div>
          </div>
        </div>
        ${showFiveIcons ? `
          <div class="hud-row-icons">
            <button class="icon-mini" data-act="toggle-feed"><span>📜</span><span>朝闻</span></button>
            <button class="icon-mini" data-act="open-dialog" data-v="modal:settings"><span>⚙</span><span>设置</span></button>
            <button class="icon-mini" data-act="open-dialog" data-v="modal:skin"><span>👘</span><span>皮肤</span></button>
            <button class="icon-mini" data-act="open-dialog" data-v="modal:xingcheng"><span>🗺</span><span>行程</span></button>
          </div>
        ` : ""}
      </div>
      <div class="hud-side-icons">
        <button class="icon-sq" data-act="open-dialog" data-v="modal:tujian"><span class="ic-glyph">📖</span><span>图鉴</span></button>
        <button class="icon-sq" data-act="open-dialog" data-v="modal:changjing"><span class="ic-glyph">🏯</span><span>场景</span></button>
      </div>
    </div>
  `;
}

function renderSceneFeed() {
  if (feedHidden) return "";
  const logs = (STATE.logs || []).slice(0, 3);
  return `<div class="scene-feed">${logs.map(l => `<div class="feed-line"><span class="feed-tag"></span>${esc(typeof l === "string" ? l : (l.msg || l.text || ""))}</div>`).join("")}</div>`;
}

// ================= MAIN SCENES =================
function renderMenuBtn([v, lbl]) {
  if (v === "chuxiu-recommend") return `<button class="plaque-btn" data-act="chuxiu-recommend">${lbl}</button>`;
  if (v === "close-hall-sub") return `<button class="plaque-btn leave" data-act="close-hall-sub">${lbl}</button>`;
  if (v === "close-court-sub") return `<button class="plaque-btn cancel" data-act="close-court-sub">${lbl}</button>`;
  if (v.startsWith("hallsub:")) return `<button class="plaque-btn" data-act="open-hall-sub" data-v="${v.slice(8)}">${lbl}</button>`;
  if (v.startsWith("hall:")) {
    const [, p, sub] = v.split(":");
    return `<button class="plaque-btn" data-act="go-hall-sub" data-p="${p}" data-v="${sub}">${lbl}</button>`;
  }
  return `<button class="plaque-btn" data-act="open-dialog" data-v="${v}">${lbl}</button>`;
}

const SUBROOM_DIALOGUE = {
  zongren: "参见殿下，有什么安排",
  chuxiuge: "参见殿下",
  mingtang: "欢迎殿下光临明堂",
  mingtang_fangke: "参见殿下，各邦来朝访客已候于明堂。",
  taimiao: "参见殿下",
  qinyinlou: "参见殿下",
  cangshuge: "参见殿下",
  xiwuchang: "参见殿下",
  yushanfang: "参见殿下",
  qinglufang: "参见殿下",
  taiyilou: "参见殿下",
  zhenbaoge: "参见殿下",
  hanlin: "参见殿下",
  neiting: "参见殿下",
  dongchang: "参见殿下",
  tianlao: "参见殿下",
  liushang: "参见殿下",
  cininggong: "参见太后",
  zhonghuagong: "参见殿下",
  jingxinyuan: "太后：想当初宠冠后宫的贵妃，如今只能在冷宫里苟延残喘，真是唏嘘。",
};
const LS_BUREAU_META = {
  ls_shanggongju: { name: "宋若莘", title: "尚宫局", pid: 0 },
  ls_gongzhengsi: { name: "宋若昭", title: "宫正司", pid: 1 },
  ls_shanggongju_gong: { name: "宋若伦", title: "尚功局", pid: 2 },
  ls_shangyiju: { name: "宋若宪", title: "尚仪局", pid: 3 },
  ls_shangshiju: { name: "宋若荀", title: "尚食局", pid: 4, bio: "尚食局掌管宫中膳食、御膳房改进、招募嬷嬷与奶妈及施粥赈济等事。" },
};

function renderScene() {
  if (palacePlace === "xuanzheng") return renderCourtScene();
  const showFiveIcons = palacePlace === "main" || palacePlace === "xidian" || palacePlace === "dongdian" || palacePlace === "jinyuan" || palacePlace === "capital";
  const isSubRoom = !!(hallSubMenu && HALL_SUBMENUS[hallSubMenu]);
  const isLsBureau = !!(hallSubMenu && LS_BUREAU_META[hallSubMenu]);
  const subDlgText = isSubRoom && !isLsBureau ? (SUBROOM_DIALOGUE[hallSubMenu] || "") : "";

  let plaquesHtml = "";
  let extraSceneHtml = "";
  if (isLsBureau) {
    const bm = LS_BUREAU_META[hallSubMenu];
    const btns = HALL_SUBMENUS[hallSubMenu];
    extraSceneHtml = `
      <div class="orig-npc-overlay" style="z-index:14;">
        <div class="orig-npc-card" data-menu-screen="${hallSubMenu}">
          <button class="orig-npc-close" data-act="close-hall-sub">✕</button>
          <div class="orig-npc-portrait-box">
            <img src="${portraitFor("con", bm.pid)}" alt="" />
            <div class="orig-npc-vbadge">${bm.title}</div>
          </div>
          <div class="orig-npc-right">
            <div class="orig-npc-meta">
              <span>姓名：${bm.name}</span><span>性别：女</span><span>类型：【NPC】</span>
            </div>
            ${bm.bio ? `<div class="orig-npc-bio">${esc(bm.bio)}</div>` : ""}
            <div class="orig-npc-grid">
              ${btns.map(([act, label]) => {
                if (act.startsWith("screen:")) return `<button class="orig-crimson-btn" data-act="open-dialog" data-v="${act}">${label}</button>`;
                if (act.startsWith("hallsub:")) return `<button class="orig-crimson-btn" data-act="open-hall-sub" data-v="${act.slice(8)}">${label}</button>`;
                return `<button class="orig-crimson-btn" data-act="${act}">${label}</button>`;
              }).join("")}
            </div>
          </div>
        </div>
      </div>
    `;
  } else if (isSubRoom && hallSubMenu === "zongren") {
    plaquesHtml = `<div class="plaque-col zongren-col" data-menu-screen="zongren">${HALL_SUBMENUS.zongren.map((item) => {
      const html = renderMenuBtn(item);
      return item[1] === "皇室历练" ? html.replace('class="plaque-btn', 'class="plaque-btn detached-lilian-btn') : html;
    }).join("")}</div>`;
  } else if (isSubRoom && hallSubMenu === "mingtang") {
    extraSceneHtml = `<div class="exml-mount" data-exml="mingtang" style="position:absolute;inset:0;z-index:12;"></div>`;
    plaquesHtml = `<div class="plaque-col" data-menu-screen="mingtang" style="z-index:16;">${HALL_SUBMENUS.mingtang.map(renderMenuBtn).join("")}</div>`;
  } else if (isSubRoom && hallSubMenu === "mingtang_fangke") {
    extraSceneHtml = `<div class="exml-mount" data-exml="mingtang_fangke" style="position:absolute;inset:0;z-index:12;"></div>`;
    plaquesHtml = `<div class="plaque-col" data-menu-screen="mingtang_fangke" style="z-index:16;">${HALL_SUBMENUS.mingtang_fangke.map(renderMenuBtn).join("")}</div>`;
  } else if (isSubRoom) {
    plaquesHtml = `<div class="plaque-col" data-menu-screen="${hallSubMenu}">${HALL_SUBMENUS[hallSubMenu].map(renderMenuBtn).join("")}</div>`;
  } else if (palacePlace === "main") {
    plaquesHtml = `<div class="plaque-col" data-menu-screen="palace_main">
      <button class="plaque-btn" data-act="go-place" data-v="xuanzheng">宣政殿</button>
      <button class="plaque-btn" data-act="go-place" data-v="yangxin">养心殿</button>
      <button class="plaque-btn" data-act="go-place" data-v="zichen">紫宸殿</button>
      <button class="plaque-btn" data-act="go-place" data-v="xidian">西殿</button>
      <button class="plaque-btn" data-act="go-place" data-v="dongdian">东殿</button>
      <button class="plaque-btn" data-act="go-place" data-v="jinyuan">禁苑</button>
      <button class="plaque-btn" data-act="go-place" data-v="capital">${esc(STATE.capitalName)}</button>
    </div>`;
  } else if (palacePlace === "yangxin") {
    plaquesHtml = `<div class="plaque-col"><button class="plaque-btn leave" data-act="go-place" data-v="main">离开</button></div>
    <div class="plaque-col">
      <button class="plaque-btn" data-act="yangxin-rest">殿内休息</button>
      <button class="plaque-btn" data-act="sleep-day">睡上一整天</button>
      <button class="plaque-btn" data-act="open-dialog" data-v="screen:zou">查看奏折</button>
      <button class="plaque-btn" data-act="open-dialog" data-v="screen:zhaojian">召见大臣</button>
      <button class="plaque-btn" data-act="open-dialog" data-v="screen:jun_chuzheng">御驾亲征</button>
      <button class="plaque-btn" data-act="open-dialog" data-v="screen:ce_chengxiang">丞相辅政</button>
      <button class="plaque-btn" data-act="go-place" data-v="capital">出游</button>
      <button class="plaque-btn" data-act="open-dialog" data-v="modal:skills">查看技能</button>
      <button class="plaque-btn" data-act="open-dialog" data-v="screen:cangshigui">藏诗柜</button>
    </div>`;
    extraSceneHtml = `<button class="corner-badge-btn fanshi-tile ${STATE.fanshiDone ? "done" : ""}" data-act="open-dialog" data-v="screen:fanshi_laifang"><img src="${portraitFor("min", 146)}" alt="" /><span>番使来访</span></button>`;
  } else if (palacePlace === "zichen") {
    plaquesHtml = `<div class="plaque-col">
      <button class="plaque-btn" data-act="clear-save">存档清理</button>
      <button class="plaque-btn leave" data-act="go-place" data-v="main">离开</button>
    </div><div class="plaque-col">
      <button class="plaque-btn" data-act="open-dialog" data-v="screen:xunyou">浩荡巡游</button>
      <button class="plaque-btn" data-act="open-dialog" data-v="screen:li_guanzhi">官职表</button>
      <button class="plaque-btn" data-act="open-dialog" data-v="screen:yizhao">遗诏</button>
      <button class="plaque-btn" data-act="save-game">游戏存档</button>
      <button class="plaque-btn" data-act="back-setup">主界面</button>
      <button class="plaque-btn" data-act="load-save">读档</button>
      <button class="plaque-btn" data-act="open-dialog" data-v="screen:jianyi_fankui">建议反馈</button>
      <button class="plaque-btn" data-act="open-dialog" data-v="screen:jz_zonglan">自定义家族</button>
      <button class="plaque-btn" data-act="open-hall-sub" data-v="mingtang">明堂</button>
    </div>`;
  } else if (palacePlace === "xidian") {
    plaquesHtml = `<div class="plaque-col">
      <button class="plaque-btn" data-act="open-hall-sub" data-v="taimiao">太庙</button>
      <button class="plaque-btn" data-act="open-hall-sub" data-v="qinyinlou">琴音楼</button>
      <button class="plaque-btn" data-act="open-hall-sub" data-v="cangshuge">藏书阁</button>
      <button class="plaque-btn" data-act="open-hall-sub" data-v="xiwuchang">习武场</button>
      <button class="plaque-btn" data-act="open-hall-sub" data-v="yushanfang">御膳房</button>
      <button class="plaque-btn" data-act="open-hall-sub" data-v="qinglufang">青炉房</button>
      <button class="plaque-btn" data-act="open-hall-sub" data-v="taiyilou">太医楼</button>
      <button class="plaque-btn" data-act="open-hall-sub" data-v="zhenbaoge">珍宝阁</button>
      <button class="plaque-btn leave" data-act="go-place" data-v="main">前朝</button>
    </div>`;
  } else if (palacePlace === "dongdian") {
    plaquesHtml = `<div class="plaque-col">
      <button class="plaque-btn" data-act="open-hall-sub" data-v="hanlin">翰林院</button>
      <button class="plaque-btn" data-act="open-dialog" data-v="screen:dd_wuzisuo">物资所</button>
      <button class="plaque-btn" data-act="open-hall-sub" data-v="neiting">内廷</button>
      <button class="plaque-btn" data-act="open-hall-sub" data-v="dongchang">东厂</button>
      <button class="plaque-btn" data-act="open-hall-sub" data-v="tianlao">诏狱</button>
      <button class="plaque-btn" data-act="open-hall-sub" data-v="zongren">宗人府</button>
      <button class="plaque-btn" data-act="open-hall-sub" data-v="liushang">六尚局</button>
      <button class="plaque-btn" data-act="open-dialog" data-v="screen:yizhao">太子东宫</button>
      <button class="plaque-btn leave" data-act="go-place" data-v="main">前朝</button>
    </div>`;
  } else if (palacePlace === "jinyuan") {
    plaquesHtml = `<div class="plaque-col">
      <button class="plaque-btn" data-act="open-dialog" data-v="screen:jy_jinlong">金龙殿</button>
      <button class="plaque-btn" data-act="open-dialog" data-v="screen:jy_gedian">禁苑各殿</button>
      <button class="plaque-btn" data-act="open-hall-sub" data-v="cininggong">慈宁宫</button>
      <button class="plaque-btn" data-act="open-dialog" data-v="screen:jy_yuhuayuan">御花园</button>
      <button class="plaque-btn" data-act="open-hall-sub" data-v="chuxiuge">储秀阁</button>
      <button class="plaque-btn" data-act="open-dialog" data-v="screen:yizhao">重华宫</button>
      <button class="plaque-btn" data-act="open-dialog" data-v="screen:jy_jingxin">静心苑</button>
      <button class="plaque-btn" data-act="open-dialog" data-v="screen:jy_neiwu">禁苑内务</button>
      <button class="plaque-btn leave" data-act="go-place" data-v="main">前朝</button>
    </div>`;
  } else if (palacePlace === "capital") {
    plaquesHtml = `<div class="plaque-col">
      <button class="plaque-btn" data-act="open-dialog" data-v="screen:cap_huangjue">皇觉寺</button>
      <button class="plaque-btn" data-act="open-dialog" data-v="screen:cap_lihua">梨花苑</button>
      <button class="plaque-btn" data-act="open-dialog" data-v="screen:cap_shoulie">郊外</button>
      <button class="plaque-btn" data-act="open-dialog" data-v="screen:cap_yipin">一品楼</button>
      <button class="plaque-btn" data-act="open-dialog" data-v="screen:cap_dongshi">东市</button>
      <button class="plaque-btn" data-act="open-dialog" data-v="screen:cap_xishi">西市</button>
      <button class="plaque-btn" data-act="open-dialog" data-v="screen:cap_yiguan">驿馆</button>
      <button class="plaque-btn leave" data-act="go-place" data-v="main">紫禁城</button>
    </div>`;
  }

  return `
    <div class="scene-stage ${subDlgText ? "scene-subroom-dlg" : ""}" data-scene="${palacePlace}">
      ${renderSceneSvg(palacePlace, STATE.timeSlot, hallSubMenu)}
      ${(isSubRoom || hallSubMenu === "jingxin") ? "" : renderHudCluster(showFiveIcons)}
      <div class="right-plaques">${plaquesHtml}</div>
      ${subDlgText ? `<div class="orig-sub-dialogue"><div class="orig-sub-dialogue-text">${esc(subDlgText)}</div></div>` : ""}
      ${hallSubMenu === "cining_xiangqing" ? (() => {
        const th = STATE.harem?.taihou || {};
        const age = th.age ?? 49;
        const xingge = th.xingge || "宽仁";
        const yongdu = th.yongdu || "标准(1万两/月)";
        const mood = STATE.harem?.taihouFavor ?? 77;
        const health = th.health ?? 50;
        const yuyi = th.yuyi || "空缺中";
        return `<div style="position:absolute;left:44px;top:64px;display:flex;align-items:stretch;gap:6px;z-index:12;font-family:var(--font-serif,serif);">
          <div style="width:206px;height:278px;border:2px solid #d4af5a;box-shadow:0 4px 16px rgba(0,0,0,0.65);overflow:hidden;background:#221814;">
            <img src="${portraitFor("con", 5)}" alt="太后" style="width:100%;height:100%;object-fit:cover;object-position:top center;" />
          </div>
          <div style="width:308px;padding:18px 22px;background:rgba(48,38,34,0.72);border:1px solid rgba(186,154,96,0.45);color:#f3e6cc;font-size:16px;line-height:2.15;box-sizing:border-box;">
            <div style="font-size:18px;font-weight:700;color:#f8e6b8;margin-bottom:2px;">太后</div>
            <div>年龄：${age}岁</div>
            <div>性格：${esc(xingge)}</div>
            <div>慈宁宫用度：${esc(yongdu)}</div>
            <div>心情：愉悦(${mood})</div>
            <div>健康：${health}</div>
            <div>奉差御医：${esc(yuyi)}</div>
          </div>
        </div>`;
      })() : ""}
      ${hallSubMenu === "jingxin" ? `
        <div style="position:absolute;left:50%;bottom:118px;transform:translateX(-50%);z-index:11;pointer-events:none;">
          <div style="position:relative;width:236px;height:316px;overflow:hidden;border:1px solid rgba(196,162,96,0.5);box-shadow:0 6px 20px rgba(0,0,0,0.65);">
            <img src="${portraitFor("con", 5)}" alt="太后" style="width:100%;height:100%;object-fit:cover;object-position:top center;" />
            <div style="position:absolute;right:8px;bottom:14px;writing-mode:vertical-rl;background:rgba(140,24,24,0.92);border:1px solid #d4af5a;color:#f7e5b4;padding:6px 4px;font-size:14px;font-weight:700;letter-spacing:2px;">太后</div>
          </div>
        </div>
        <div class="orig-sub-dialogue" style="z-index:12;"><div class="orig-sub-dialogue-text">太后：想当初宠冠后宫的贵妃，如今只能在冷宫里苟延残喘，真是唏嘘。</div></div>
      ` : ""}
      ${extraSceneHtml}
      ${renderSceneFeed()}
      ${STATE.pendingBenji && STATE.pendingBenji.text && !String(STATE.pendingBenji.text).includes("历史事件待圣裁") && !activeDialog && palacePlace === "main" ? renderBenjiDialog() : ""}
      ${activeDialog ? renderActiveDialog() : ""}
      ${introPhase ? renderIntroOverlay(introPhase, STATE, DATA, portraitFor) : ""}
      ${M7.cutscene ? renderCutsceneOverlay(M7.cutscene) : ""}
      ${M7.enemyAnim?.active ? renderEnemyTurnMapOverlay(M7.enemyAnim) : ""}
      ${fanshiFlow.active ? renderFanshiOverlay() : ""}
    </div>
  `;
}

// ================= 早朝 宣政殿 + RIGHT-SIDE VERTICAL SUB-MENU =================

function renderFanshiOverlay() {
  const script = getFanshiEventScript(DATA.m16Tables);
  const step = script.steps[fanshiFlow.stepIdx] || script.steps[script.steps.length - 1] || { speaker: "", text: "" };
  const hasChoices = Array.isArray(step.choices) && step.choices.length > 0;
  const showEnvoy = step.speaker === "番使";
  return `
    <div class="orig-fanshi-vn" data-screen="story_event_fanshi">
      ${renderSceneSvg("xuanzheng", "morning")}
      <div class="orig-fanshi-top">
        <button class="orig-fanshi-skip" data-act="fanshi-skip">跳过 ◆</button>
      </div>
      ${hasChoices ? `
        <div class="orig-fanshi-choice-wrap" data-footer="story_event_fanshi_choice">
          ${step.choices.map((ch, idx) => `<button class="orig-fanshi-choice-btn" data-act="fanshi-choose" data-id="${idx}">${esc(ch.label)}</button>`).join("")}
        </div>
      ` : '<div style="flex:1;z-index:2;" data-act="fanshi-next"></div>'}
      <div class="orig-fanshi-dlg" data-act="${hasChoices ? "" : "fanshi-next"}" style="${showEnvoy ? "" : "padding-left:64px;"}">
        ${showEnvoy ? `<img class="orig-fanshi-avatar" src="${portraitFor("min", 146)}" alt="" />` : ""}
        ${step.speaker ? `<div class="orig-fanshi-speaker">${esc(step.speaker)}</div>` : ""}
        <div class="orig-fanshi-text">${esc(step.text)}</div>
      </div>
    </div>
  `;
}

function renderCourtScene() {
  const mIdx = ((STATE.month || 1) - 1) % 12;
  const season = SEASON_BY_MONTH[mIdx] || "春";
  const seals = [
    ["ce", "策"], ["zou", "奏"], ["li", "吏"], ["hu", "户"], ["li2", "礼"],
    ["bing", "兵"], ["xing", "刑"], ["gong", "工"], ["jun", "军"], ["tui", "退"],
  ];
  const activeCeka = (STATE.activeCeka || []).slice(-1)[0];
  const subItems = courtSubMenu && COURT_SUBMENUS[courtSubMenu];

  return `
    <div class="scene-stage" data-scene="xuanzheng">
      ${renderSceneSvg("xuanzheng", STATE.timeSlot)}
      <div class="court-topbar">
        <div class="season-badge">${season}</div>
        <div class="court-date-pill">
          <div class="cd-top" id="hud-date-line">${esc(formatOriginalDate(STATE))}</div>
          <div class="cd-sub">国库：${fmtWan(STATE.treasury)}</div>
        </div>
        <button class="court-trip-btn" data-act="open-dialog" data-v="modal:xingcheng">行程</button>
      </div>
      <div class="court-lanterns">
        <div class="lantern-badge">国策<br/><b>${activeCeka ? esc(activeCeka.name.slice(0, 4)) : "无国策"}</b></div>
        <div class="lantern-badge">科举<br/><b>${STATE.keju?.lastYear === STATE.year ? "已开科" : "暂未科举"}</b></div>
      </div>
      <div class="court-right-tabs">
        <button class="vert-tab" data-act="open-dialog" data-v="modal:court_settings">设置</button>
        <button class="vert-tab" data-act="open-dialog" data-v="modal:court_quick">快捷操作</button>
      </div>
      ${subItems && !activeDialog ? `
        <div class="court-submenu ${subItems.length > 9 ? "two-col" : ""}" data-submenu="${courtSubMenu}">
          ${subItems.map(renderMenuBtn).join("")}
        </div>
      ` : ""}
      <div class="court-seals-bar">
        ${seals.map(([k, ch]) => `
          <button class="seal-tile ${courtSubMenu === k ? "active" : ""}" data-act="court-seal" data-v="${k}">${ch}</button>
        `).join("")}
      </div>
      ${activeDialog ? renderActiveDialog() : ""}
    </div>
  `;
}

// ================= SCROLL DIALOG WRAPPER =================
function wrapScroll(title, bodyHtml, footerHtml = "") {
  return `
    <div class="modal-backdrop">
      <div class="scroll-dialog">
        <div class="scroll-header">
          <div class="scroll-title">${esc(title)}</div>
          <button class="scroll-close" data-act="close-dialog">✕</button>
        </div>
        <div class="scroll-body">${bodyHtml}</div>
        ${footerHtml ? `<div class="scroll-footer">${footerHtml}</div>` : ""}
      </div>
    </div>
  `;
}

function renderBenjiDialog() {
  const b = STATE.pendingBenji;
  return wrapScroll("★ 历史本纪 · " + b.event.name, `
    <div class="p-card">${esc(b.event.desc || b.dialogueLines?.[0] || "历史事件待圣裁")}</div>
    <div class="row-wrap">${(b.event.selects?.length ? b.event.selects : [["遵旨推行"]]).map((s, idx) =>
      `<button class="btn gold" data-act="benji-choice" data-id="${idx}">${esc(Array.isArray(s) ? s[0] : s)}</button>`
    ).join("")}</div>
  `);
}

function renderActiveDialog() {
  if (!activeDialog) return "";
  if (activeDialog.startsWith("screen:")) return renderScreenDialog(activeDialog.slice(7));
  if (activeDialog.startsWith("modal:")) return renderModalDialog(activeDialog.slice(6));
  return "";
}

// ================= ALL DEDICATED SEPARATE SCREENS (NO MERGED DASHBOARDS!) =================
function renderScreenDialog(sc) {
  const m9Html = renderM9ScreenDialog(sc, STATE, DATA, wrapScroll, portraitFor);
  if (m9Html !== null) return m9Html;
  const m7Html = renderM7ScreenDialog(sc, STATE, DATA, wrapScroll, portraitFor);
  if (m7Html !== null) return m7Html;
  const ownCities = STATE.cities.filter(c => c.owner === 0);
  const fin = STATE.lastFinanceReport || { totalIncome: 0, totalExpense: 0, net: 0, incomeItems: [], expenseItems: [] };
  const mins = STATE.ministers || [];
  const countries = STATE.military?.countries || [];

  // --- 策 (3 separate screens) ---
  if (sc === "ce_guoce") {
    return wrapScroll("制定国策（策卡库 " + DATA.cards.ceka.length + " 张）", `
      <div class="grid3">${DATA.cards.ceka.slice(0, 36).map(c => `<button class="btn ghost sm" data-act="play-ceka" data-id="${c.id}">${esc(c.name)}</button>`).join("")}</div>
    `);
  }
  if (sc === "ce_chengxiang") {
    return `<div class="modal-backdrop fs-backdrop"><div class="exml-mount" data-exml="chengxiang_zhengce" style="position:absolute;inset:0;"></div></div>`;
  }
    if (sc === "ce_jilu") {
    const act = STATE.activeCeka || [];
    return wrapScroll("政策记录", act.length ? act.map(c => `<div class="p-card"><b>${esc(c.name)}</b> · 生效中</div>`).join("") : '<div class="p-card">当前尚无已施用国策记录。</div>');
  }

  // --- 奏 ---
  if (sc === "zou") {
    const list = (STATE.pendingZouzhe || []).filter(z => !z.resolved);
    return wrapScroll("批阅奏折（待批 " + list.length + " 份）", list.length ? list.map(z => `
      <div class="p-card">
        <div class="p-title"><span>【${esc(z.dept || "六部")}】${esc(z.title || "臣工奏折")}</span><span>需银 ${fmtWan(z.cost || 0)}</span></div>
        <div style="margin-bottom:6px;">${esc(z.summary || "")}</div>
        <div class="row-wrap">
          <button class="btn gold sm" data-act="zou-act" data-id="${z.uid}" data-v="1">准奏</button>
          <button class="btn ghost sm" data-act="zou-act" data-id="${z.uid}" data-v="0">驳回</button>
        </div>
      </div>
    `).join("") : '<div class="p-card">今日暂无待批奏折。</div>');
  }

  // --- 吏 (7 separate screens + minister detail) ---
  if (sc === "li_guanzhi") {
    const sel = selectedMinisterId != null ? mins.find(m => m.id === selectedMinisterId) : null;
    if (sel) {
      return wrapScroll("官员详情 · " + sel.name, `
        <div class="p-card portrait-row">
          <img class="portrait-img" src="${portraitFor("min", sel.id)}" alt="" />
          <div style="flex:1;">
            <div style="font-weight:800;font-size:14px;">${esc(sel.name)}（${esc(sel.officeName || OFFICE_CN[sel.office] || sel.office || "闲官")}）</div>
            <div>武力:${sel.wuli} 智慧:${sel.zhili} 道德:${sel.daode} · 统御:${sel.tongyu} 政治:${sel.zhengzhi} 魅力:${sel.meili || 60} · 忠诚:${sel.zhongcheng}</div>
            <div style="margin-top:8px;"><button class="btn sm ghost" data-act="pick-min" data-id="-1">← 返回官职表</button></div>
          </div>
        </div>
      `);
    }
    return wrapScroll("官职表（共 " + (DATA.military?.guanZhi?.length || 67) + " 官职）", `
      <table class="tbl">
        <thead><tr><th>名字</th><th>官职</th><th>武力</th><th>智慧</th><th>统御</th><th>政治</th><th>忠诚</th><th>操作</th></tr></thead>
        <tbody>${mins.slice(0, 12).map(m => `<tr>
          <td><img class="portrait-sm" src="${portraitFor("min", m.id)}" alt="" /><b>${esc(m.name)}</b></td>
          <td>${esc(m.officeName || OFFICE_CN[m.office] || m.office || "闲官")}</td>
          <td>${m.wuli}</td><td>${m.zhili}</td><td>${m.tongyu}</td><td>${m.zhengzhi}</td><td>${m.zhongcheng}</td>
          <td><button class="btn sm" data-act="pick-min" data-id="${m.id}">查看</button></td>
        </tr>`).join("")}</tbody>
      </table>
    `);
  }
  if (sc === "li_diaohuan" || sc === "li_zhifu" || sc === "li_zongbing" || sc === "li_fengjue" || sc === "li_qingli") {
    const titles = { li_diaohuan: "调换官员", li_zhifu: "知府更换", li_zongbing: "总兵更换", li_fengjue: "官员封爵", li_qingli: "清理闲官" };
    return wrapScroll(titles[sc], `
      <table class="tbl">
        <thead><tr><th>大臣</th><th>官职</th><th>政治</th><th>统御</th><th>忠诚</th><th>操作</th></tr></thead>
        <tbody>${mins.slice(0, 10).map(m => `<tr>
          <td><img class="portrait-sm" src="${portraitFor("min", m.id)}" alt="" /><b>${esc(m.name)}</b></td>
          <td>${esc(m.officeName || OFFICE_CN[m.office] || m.office || "闲官")}</td><td>${m.zhengzhi}</td><td>${m.tongyu}</td><td>${m.zhongcheng}</td>
          <td><button class="btn sm gold" data-act="appoint-m" data-id="${m.id}">执行</button></td>
        </tr>`).join("")}</tbody>
      </table>
    `);
  }
  if (sc === "li_keju") {
    const libu2 = (STATE.ministers || []).find(m => m.office === "libu2") || { id: 2, name: "贾敬楠" };
    if (kejuFlow.step === "ready") {
      return `
        <div class="modal-backdrop" style="background:transparent;pointer-events:auto;">
          <div class="orig-keju-modal" data-screen="li_keju_ready" style="width:420px;margin-right:180px;">
            <div class="orig-keju-inner">
              <div class="orig-keju-portrait">
                <img src="${portraitFor("min", libu2.id)}" alt="" />
                <div style="color:#ffe498;font-weight:700;font-size:12px;">${esc(libu2.name)}</div>
              </div>
              <div class="orig-keju-text">各地学子已在${esc(STATE.capitalName || "燕京")}准备。\n午后参加科举殿试。</div>
            </div>
            <div class="orig-keju-btns">
              <button class="orig-keju-btn" data-act="keju-enter-exam">关闭</button>
            </div>
          </div>
        </div>
      `;
    }
    if (kejuFlow.step === "special") {
      return `<div class="modal-backdrop fs-backdrop"><div class="m29-scene-fs" data-screen="li_keju_special" style="background-image:url(./img/m25/scenes/zijincheng_keju.webp);"><div class="m29-scene-dlg" data-act="keju-show-jinbang"><div>本次科举特殊事件：</div><div>${esc(kejuFlow.eventText || "举子们都说做好事是为了博得美名。")}</div></div></div></div>`;
    }
    if (kejuFlow.step === "detail" && kejuFlow.detailRole) {
      const r = kejuFlow.detailRole;
      const liuwei = (r.wuli || 0) + (r.zhili || 0) + (r.meili || 0) + (r.tongyu || 0) + (r.zhengzhi || 0) + (r.daode || 0);
      return `
        <div class="orig-keju-scroll-overlay" data-screen="li_keju_detail" style="background:url(./img/m40/level_image1229_2.jpg) center/cover no-repeat;">
          <div style="position:absolute;top:0;left:0;right:0;height:40px;display:flex;align-items:center;justify-content:center;gap:28px;background:rgba(16,10,8,0.65);border-bottom:1px solid rgba(186,154,96,0.45);color:#f3e1b6;font-family:var(--font-serif,serif);">
            <span style="font-size:13px;opacity:0.75;">查看全部历史名人</span>
            <span style="font-size:21px;font-weight:800;letter-spacing:3px;color:#f7e4b4;">金榜题名</span>
            <span style="font-size:13px;opacity:0.75;">查看详情</span>
          </div>
          <div style="position:relative;width:940px;height:460px;margin-top:24px;background:url(./img/m39/public_juanzhou.png) center/100% 100% no-repeat;display:flex;align-items:center;justify-content:center;padding:34px 58px 36px;box-sizing:border-box;">
            <button type="button" data-act="keju-back-list" style="position:absolute;left:18px;top:36px;background:rgba(232,208,162,0.92);border:1.5px solid #8a6432;color:#3d2410;font-size:14px;font-weight:800;padding:4px 10px;border-radius:3px;cursor:pointer;z-index:5;">←</button>
            <div style="position:relative;width:100%;height:100%;background:linear-gradient(125deg,rgba(46,58,52,0.88),rgba(82,78,60,0.82),rgba(44,54,58,0.9));border:1.5px solid #5c4b34;display:flex;align-items:center;gap:18px;padding:18px 24px;box-sizing:border-box;overflow:hidden;">
              <div style="position:relative;width:244px;height:100%;display:flex;flex-direction:column;align-items:center;justify-content:space-between;flex-shrink:0;">
                <div style="position:relative;width:230px;height:316px;overflow:hidden;border:1.5px solid rgba(206,174,106,0.65);box-shadow:0 4px 16px rgba(0,0,0,0.6);">
                  <img src="${portraitFor("min", r.id || 10)}" alt="" style="width:100%;height:100%;object-fit:cover;object-position:top center;" />
                  <div style="position:absolute;left:8px;bottom:28px;writing-mode:vertical-rl;background:rgba(36,28,22,0.9);border:1.5px solid #d4af5a;color:#f7e4b4;padding:8px 5px;font-size:16px;font-weight:800;letter-spacing:2px;">${esc(r.name)}</div>
                </div>
                <div style="background:rgba(20,14,10,0.86);color:#f6e7c3;padding:4px 14px;border-radius:3px;font-size:13px;border:1px solid #b58d42;white-space:nowrap;">
                  文化：${esc(r.culture || "中原")} &nbsp;&nbsp; 类型：${esc(r.dynastyType || STATE.dynastyShort || "明")}
                </div>
              </div>
              <div style="flex:1;height:100%;background:rgba(38,26,22,0.82);border:1px solid rgba(186,154,96,0.45);padding:16px 20px;display:flex;flex-direction:column;gap:12px;color:#f2e2be;font-family:var(--font-serif,serif);box-sizing:border-box;">
                <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:8px 14px;font-size:14.5px;border-bottom:1px solid rgba(186,154,96,0.35);padding-bottom:10px;">
                  <div>武力 <b style="color:#f5d88c;">${r.wuli}</b> (+0)</div>
                  <div>统御 <b style="color:#f5d88c;">${r.tongyu}</b> (+0)</div>
                  <div>ID <b style="color:#f5d88c;">${r.id || 2880}</b></div>
                  <div>智慧 <b style="color:#f5d88c;">${r.zhili}</b> (+0)</div>
                  <div>政治 <b style="color:#f5d88c;">${r.zhengzhi}</b> (+0)</div>
                  <div>姓氏 <b style="color:#f5d88c;">${esc((r.name || "").slice(0, 1))}</b></div>
                  <div>野心 <b style="color:#f5d88c;">${r.yexin}</b> (+0)</div>
                  <div>道德 <b style="color:#f5d88c;">${r.daode}</b> (+0)</div>
                  <div>性格 <b style="color:#f5d88c;">${esc(r.xingge || "随和")}</b></div>
                  <div>魅力 <b style="color:#f5d88c;">${r.meili}</b> (+0)</div>
                  <div>六维 <b style="color:#f5d88c;">${liuwei}</b> (+0)</div>
                  <div>性别 <b style="color:#f5d88c;">男</b></div>
                </div>
                <div style="display:flex;gap:10px;flex:1;overflow:hidden;font-size:14px;line-height:1.75;color:#efe0be;">
                  <div style="writing-mode:vertical-rl;background:rgba(130,30,30,0.88);border:1px solid #d4af5a;color:#f7e4b4;padding:8px 4px;font-size:13px;font-weight:700;height:fit-content;letter-spacing:2px;">简介</div>
                  <div style="flex:1;overflow-y:auto;">${esc(r.bio || (r.name + "，科举登第之才，文武兼修，待授朝廷要职。"))}</div>
                </div>
              </div>
            </div>
          </div>
        </div>
      `;
    }
    if (kejuFlow.step === "edict") {
      return `
        <div class="orig-edict-backdrop" data-screen="li_keju_edict">
          <div class="orig-edict-scroll" style="position:relative;width:820px;height:462px;background:url(./img/m39/shengzhi_mianban.png) center/100% 100% no-repeat;border:none;box-shadow:0 10px 32px rgba(0,0,0,0.75);padding:0;">
              <button type="button" data-act="keju-close" title="点击收旨" style="position:absolute;left:108px;bottom:108px;width:48px;height:68px;background:rgba(160,120,70,0.22);border:1px solid #9a7a48;cursor:pointer;"></button>
              <div style="position:absolute;right:154px;top:96px;bottom:84px;writing-mode:vertical-rl;font-family:var(--font-serif,serif);font-size:15px;line-height:1.9;color:#2b1a0c;letter-spacing:2px;max-width:210px;overflow:hidden;">${esc(kejuFlow.edictText)}</div>
            </div>
        </div>
      `;
    }
    if (kejuFlow.step === "candidates") {
      const roles = kejuFlow.roles || [];
      const maxWu = Math.max(...roles.map(r => r.wuli || 0), 1);
      const maxWen = Math.max(...roles.map(r => r.zhili || 0), 1);
      const maxDe = Math.max(...roles.map(r => r.daode || 0), 1);
      const left = roles.slice(0, 6);
      const right = roles.slice(6, 12);
      const renderStat = (val, isMax, isCeleb) =>
        `<span class="jb-stat-wrap ${isCeleb ? "celeb-stat" : ""}">${isMax ? '<i class="jb-hat"></i>' : ""}<span>${val}</span></span>`;
      const renderCol = (arr) => `
        <table class="jb-tbl">
          <thead><tr><th style="width:28%;">名字</th><th>武科</th><th>文科</th><th>人品</th><th style="width:18%;">选择</th></tr></thead>
          <tbody>${arr.map(r => {
            const sel = kejuFlow.selectedIds.has(r.id);
            return `<tr>
              <td><button class="jb-name-btn ${r.isCelebrity ? "celeb" : ""}" data-act="keju-detail" data-id="${esc(r.id)}">${esc(r.name)}</button></td>
              <td>${renderStat(r.wuli, r.wuli === maxWu, r.isCelebrity)}</td>
              <td>${renderStat(r.zhili, r.zhili === maxWen, r.isCelebrity)}</td>
              <td>${renderStat(r.daode, r.daode === maxDe, r.isCelebrity)}</td>
              <td><button class="jb-circle-btn ${sel ? "sel" : ""}" data-act="keju-toggle" data-id="${esc(r.id)}" aria-label="选择"></button></td>
            </tr>`;
          }).join("")}</tbody>
        </table>`;
      return `
        <div class="orig-fs-page" data-screen="li_keju_jinbang">
          <div class="orig-fs-header">
            <button class="jb-pill-btn" data-act="m7-toast" data-v="查看全部历史名人">查看全部历史名人</button>
            <div class="orig-fs-title">金榜题名</div>
            <button class="jb-detail-btn" data-act="keju-detail-first">查看详情 🔍</button>
          </div>
          <div class="orig-fs-body">
            <div class="jb-board">${renderCol(left)}${renderCol(right)}</div>
            <div class="jb-hint-bar">点击名臣姓名，查看详情和技能</div>
          </div>
          <div class="orig-fs-footer" data-footer="li_keju_jinbang">
            <button class="jb-gold-btn" data-act="keju-page" data-v="prev">上一页</button>
            <button class="jb-gold-btn" data-act="keju-select-all">一键全选</button>
            <button class="jb-gold-btn" data-act="keju-confirm">确定</button>
            <button class="jb-gold-btn" data-act="keju-page" data-v="next">下一页</button>
          </div>
        </div>
      `;
    }
    const ratePct = (0.1 * (STATE.mingChenRate ?? 40)).toFixed(1);
    return `
      <div class="modal-backdrop">
        <div class="orig-keju-modal" data-screen="li_keju_prompt">
          <div class="orig-keju-inner">
            <div class="orig-keju-portrait">
              <img src="${portraitFor("min", libu2.id)}" alt="" />
              <div style="color:#2ca82c;font-weight:800;font-size:12px;">礼部尚书</div>
              <div style="color:#b8861e;font-weight:700;font-size:12px;">${esc(libu2.name)}</div>
            </div>
            <div class="orig-keju-text">启奏殿下：\n科举考试，可以从民间选拔优秀人才。(获得名臣概率：${ratePct}%)</div>
          </div>
          <div class="orig-keju-btns" data-footer="li_keju_prompt">
            <button class="orig-keju-btn" data-act="hold-keju">开科考试</button>
            <button class="orig-keju-btn" data-act="close-dialog">取消</button>
          </div>
        </div>
      </div>
    `;
  }

  // --- 户 (6 SEPARATE screens matching play/024-027!) ---
  if (sc === "hu_shouzhibiao") {
    return wrapScroll("收支表（" + STATE.dynastyShort + " 月度国库明细）", `
      <div class="grid2">
        <div class="p-card">
          <div class="p-title"><span>收入明细</span><span>共 ${fmtWan(fin.totalIncome)}</span></div>
          ${(fin.incomeItems || []).map(x => `<div style="display:flex;justify-content:space-between;padding:2px 0;"><span>${esc(x.label || x.name || "税赋")}</span><b>${fmtWan(x.amount)}</b></div>`).join("")}
        </div>
        <div class="p-card">
          <div class="p-title"><span>支出明细</span><span>共 ${fmtWan(fin.totalExpense)}</span></div>
          ${(fin.expenseItems || []).map(x => `<div style="display:flex;justify-content:space-between;padding:2px 0;"><span>${esc(x.label || x.name || "俸禄")}</span><b>${fmtWan(x.amount)}</b></div>`).join("")}
        </div>
      </div>
      <div class="p-card" style="text-align:center;font-weight:800;">本月预计净结余：${fin.net >= 0 ? "+" : ""}${fmtWan(fin.net)} · 当前国库：${fmtWan(STATE.treasury)}</div>
    `);
  }
  if (sc === "hu_ditu") {
    // Painted historical map (play/026_map.png) + exact cd_card_city coordinates!
    const mapImg = ["zhanguo", "xinzhanguo", "shangzhou", "daji"].includes(STATE.cityMapKey) ? "./img/map_zhanguo.webp" : "./img/map_china.webp";
    const sampleEnemies = STATE.cities.filter(c => c.owner !== 0 && c.pos?.[0] > 0).filter((_, i) => i % 4 === 0).slice(0, 26);
    const pins = [...ownCities.slice(0, 35), ...sampleEnemies];
    return wrapScroll("地图情报 · " + STATE.dynastyShort + "（" + esc(STATE.cityMapKey || "ming") + " 历史舆图 · 本朝 " + ownCities.length + " 城）", `
      <div class="map-wrap">
        <img class="map-bg-img" src="${mapImg}" alt="" />
        ${pins.map(c => {
          const left = Math.max(4, Math.min(96, ((c.pos?.[0] || 3000) / 6000) * 100)).toFixed(1);
          const top = Math.max(7, Math.min(93, ((c.pos?.[1] || 1750) / 3500) * 100)).toFixed(1);
          const cls = c.isCapital ? "cap" : (c.owner === 0 ? "own" : "enemy");
          return `<button class="map-pin ${cls}" style="left:${left}%;top:${top}%;" data-act="open-city" data-id="${c.id}">${esc(c.name)}${c.isCapital ? "★" : ""}</button>`;
        }).join("")}
      </div>
      <div style="margin-top:6px;font-size:11px;color:#5a3b20;">点击地图上任意城池标点即可查看城池详情（农/商/矿/城镇/民心/治安/人口/壮丁）并下达建设指令。</div>
    `);
  }
  if (sc === "hu_city_detail") {
    const c = (STATE.cities || []).find(x => x.id === selectedCityId) || (STATE.cities || [])[0] || { id: 16, name: "燕京", x: 0, y: 0, renkou: 4400000, zhuangding: 130000, nongye: 28, shangye: 135, kuangye: 28, chengzhen: 87, zhian: 80, minxin: 80 };
    const ownerName = c.owner === 0 ? (STATE.countryName || "明") : ((DATA.core?.countries || []).find(x => x.id === c.owner)?.name || "邻国");
    const popWan = Math.round((c.renkou ?? c.population ?? c.pop ?? 4400000) / 10000);
    const zdRaw = c.zhuangding ?? c.manpower ?? 130000;
    const zdWan = Math.max(1, Math.round(zdRaw / 10000));
    const mins = STATE.ministers || [];
    const realGov = mins.find(m => m.officeName === "知府" && (m.cityId === c.id || m.cityName === c.name)) || (c.owner === 0 ? mins.find(m => m.officeName === "知府") : null);
    const realGen = mins.find(m => m.officeName === "总兵" && (m.cityId === c.id || m.cityName === c.name)) || (c.owner === 0 ? mins.find(m => m.officeName === "总兵") : null);
    const rawGov = (typeof c.zhifu === "object" ? c.zhifu?.name : c.zhifu) || (typeof c.governor === "object" ? c.governor?.name : c.governor);
    const rawGen = (typeof c.zongbing === "object" ? c.zongbing?.name : c.zongbing) || (typeof c.general === "object" ? c.general?.name : c.general);
    const cleanName = (nm) => (!nm || /知府$|总兵$/.test(nm)) ? "" : nm;
    const gov = realGov?.name || cleanName(rawGov) || "—";
    const gen = realGen?.name || cleanName(rawGen) || "—";
    const goods = c.techansName || c.specialty || "茶草";
    const cType = c.cityType || "商业型";
    const seqStr = `${c.gridX ?? c.x ?? 0}_${c.gridY ?? c.y ?? 0}`;
    return `<div class="modal-backdrop fs-backdrop m30-city-backdrop" data-act="close-dialog"><img src="./img/m25/resource_assets_items_map_yazhouditu.jpg.webp" alt="" style="position:absolute;inset:0;width:100%;height:100%;object-fit:cover;opacity:0.32;pointer-events:none;" /><div class="m30-city-card" data-screen="hu_city_detail" onclick="event.stopPropagation()"><div class="m30-city-photo"><img class="m30-city-photo-img" src="./img/m25/scenes/city_default_bg.webp" alt="" /><img class="m30-city-photo-frame" src="./img/m25/exml/country_info_2_png.png" alt="" /><div class="m30-city-econ">经济：普通</div></div><div class="m30-city-grid"><div class="c-gold">序号: ${seqStr}</div><div class="c-gold">${c.id || 16}: ${esc(c.name || "燕京")}</div><div class="c-pink">文化圈: 中原</div><div class="c-cyan">类型: [${esc(cType)}]</div><div class="c-green">归属: ${esc(ownerName)}</div><div class="c-pink">知府: ${esc(gov)}</div><div class="c-green">民心: ${c.minxin ?? c.loyalty ?? 80}</div><div class="c-green">治安: ${c.zhian ?? c.order ?? 80}</div><div class="c-cyan">人口：${popWan}万</div><div class="c-cyan">壮丁: ${zdWan}万</div><div class="c-yellow">城镇: ${c.chengzhen ?? c.defense ?? 87}/1000</div><div class="c-yellow">农业: ${c.nongye ?? c.agri ?? 28}/600</div><div class="c-yellow">商业: ${c.shangye ?? c.comm ?? 135}/1500</div><div class="c-yellow">矿业: ${c.kuangye ?? c.mine ?? 28}/600</div><div class="c-cyan">守军: ${c.garrison ?? 10}万</div><div class="c-pink">总兵: ${esc(gen)}</div><div class="c-green m30-city-full">交易品: ${esc(goods)}</div></div></div></div>`;
  }
  if (sc === "guojia_fangzhen" || sc === "hu_fangzhen") {
    return renderFangZhenCarousel(STATE, DATA, false);
  }
  if (sc === "hu_hukou") {
    const pop = ownCities.reduce((a, c) => a + (c.renkou || 0), 0);
    const zd = ownCities.reduce((a, c) => a + (c.zhuangding || 0), 0);
    return wrapScroll("户口普查", `<div class="p-card">本朝在籍城池 <b>${ownCities.length}</b> 座 · 总人口 <b>${pop.toLocaleString()}</b> 人 · 可征壮丁 <b>${zd.toLocaleString()}</b> 人</div>`);
  }
  if (sc === "hu_shuilv") {
    return '<div class="modal-backdrop fs-backdrop"><div class="exml-mount" data-exml="sa_shuishou" style="position:absolute;inset:0;"></div></div>';
  }
  if (sc === "_unused_hu_shuilv") {
    return wrapScroll("税率调整（当前：" + TAX_LEVELS[STATE.taxLevel]?.name + "）", `
      <div class="p-card row-wrap">${TAX_LEVELS.map(t => `<button class="btn ${STATE.taxLevel === t.id ? "gold" : "ghost"}" data-act="set-tax" data-id="${t.id}">${t.name}</button>`).join("")}</div>
      <div class="p-card">${esc(TAX_LEVELS[STATE.taxLevel]?.desc || "")}</div>
    `);
  }
  if (sc === "hu_tezheng") {
    return wrapScroll("特别征税", `<div class="p-card"><div style="margin-bottom:8px;">临时加征军饷（国库立即增加，全国民心-3）。</div><button class="btn gold" data-act="special-tax">下旨特别征税</button></div>`);
  }

  // --- 礼 (5 separate screens) ---
  if (sc === "li2_waijiao" || sc === "li2_maoyi") {
    return wrapScroll(sc === "li2_maoyi" ? "他国贸易" : "各国外交（" + countries.length + " 国）", `
      <table class="tbl"><thead><tr><th>国家</th><th>城池</th><th>兵力</th><th>关系</th><th>操作</th></tr></thead>
      <tbody>${countries.slice(0, 12).map(c => `<tr>
        <td><b>${esc(c.name)}</b>${c.vassal ? ' <span class="pill ok">藩属</span>' : ''}</td><td>${c.cities}</td><td>${(c.army || 0).toLocaleString()}</td><td>${c.relation}</td>
        <td class="row-wrap"><button class="btn sm" data-act="dip-act" data-id="${c.id}" data-v="trade">贸易</button><button class="btn sm" data-act="dip-act" data-id="${c.id}" data-v="gift">交好</button><button class="btn sm" data-act="dip-act" data-id="${c.id}" data-v="vassal">劝降</button></td>
      </tr>`).join("")}</tbody></table>
    `);
  }
  if (sc === "li2_shijie" || sc === "li2_shijian") return '<div class="modal-backdrop fs-backdrop"><div class="exml-mount" data-exml="sa_shijian" style="position:absolute;inset:0;"></div></div>';
  if (sc === "li2_lianyin") return '<div class="modal-backdrop fs-backdrop"><div class="exml-mount" data-exml="sa_lianyin" style="position:absolute;inset:0;"></div></div>';
  if (sc === "bing_zhengbing") return '<div class="modal-backdrop fs-backdrop"><div class="exml-mount" data-exml="sa_zhengbing" style="position:absolute;inset:0;"></div></div>';
  if (sc === "li2_jishi" || sc === "li2_shijian" || sc === "li2_lianyin") {
    const titles = { li2_jishi: "他国记事", li2_shijian: "世界事件", li2_lianyin: "联姻谱系" };
    return wrapScroll(titles[sc], `<div class="p-card">${((STATE.lastMonthEventLogs && STATE.lastMonthEventLogs.libu2 && STATE.lastMonthEventLogs.libu2.length) ? STATE.lastMonthEventLogs.libu2 : (STATE.monthEventLogs?.libu2 || [])).slice(0, 8).map(l => `<div style="padding:2px 0;">${esc(typeof l === "string" ? l : (l.msg || l.text || ""))}</div>`).join("") || "暂无新录。"}</div>`);
  }

  // --- 兵 / 军 / 刑 / 工 (each separate!) ---
  if (sc === "bing_zhengbing") return wrapScroll("兵部 · 征兵", `<div class="p-card">当前京营兵力：<b>${(STATE.capitalTroops || 0).toLocaleString()}</b><div style="margin-top:8px;"><button class="btn gold" data-act="recruit-troops">征召 20,000 精兵</button></div></div>`);
  if (sc === "bing_lianbing") return wrapScroll("兵部 · 练兵", `<div class="p-card">当前全军训练度：<b>${STATE.armyTraining || 0}</b><p>${TRAINING.prompt.replaceAll("\n", "")}</p>${STATE.strongXunlian > 0 ? `<p>剩余训练回合：${STATE.strongXunlian}</p>` : ""}<div style="margin-top:8px;"><button class="btn gold" data-act="train-troops">确定加强训练</button></div></div>`);
  if (sc === "bing_juntuan" || sc === "jun_zujian" || sc === "jun_chuzheng" || sc === "jun_bufang") {
    const legions = STATE.military?.legions || [];
    const enemies = countries.filter(c => !c.vassal && c.cities > 0);
    return wrapScroll(sc === "jun_zujian" ? "组建军团" : "军团出征与情报（" + legions.length + " 支）", `
      <div class="p-card"><button class="btn gold sm" data-act="make-legion">组建新军团（15,000 人）</button></div>
      ${legions.map(l => `<div class="p-card row-wrap"><b>${esc(l.name)}</b>（${esc(l.soldierName)} ×${(l.troops || 0).toLocaleString()}）${enemies.slice(0, 3).map(en => `<button class="btn sm" data-act="attack-country" data-id="${l.id}" data-v="${en.id}">攻伐${esc(en.name)}</button>`).join("")}</div>`).join("") || '<div class="p-card">尚未组建出征军团。</div>'}
    `);
  }
  if (sc === "bing_bingzhong") return wrapScroll("兵种图谱（共 " + (DATA.military?.soldiers?.length || 323) + " 种）", `<div class="grid3">${(DATA.military?.soldiers || []).slice(0, 36).map(s => `<div class="p-card"><b>${esc(s.name)}</b> 攻${s.atk} 防${s.def}</div>`).join("")}</div>`);
  if (sc === "xing_dashe") return wrapScroll("刑部 · 大赦天下", `<div class="p-card"><button class="btn gold" data-act="xing-amnesty">下旨大赦天下（全国民心+5，皇威+10）</button></div>`);
  if (sc === "xing_jinyiwei" || sc === "xing_diaocha" || sc === "dd_dc_budget") {
    return wrapScroll("东厂 / 锦衣卫月度经费", `<div class="p-card row-wrap">${[0, 1, 2, 3].map(lv => `<button class="btn ${STATE.justice?.dongchangBudget === lv ? "gold" : "ghost"}" data-act="dc-budget" data-id="${lv}">${["停发", "3万两/月", "8万两/月", "15万两/月"][lv]}</button>`).join("")}</div>`);
  }
  if (sc === "gong_jianzhu" || sc === "gong_yingzao") {
    return wrapScroll("工部 · 建筑情报与营造（59 建筑 / 227 级）", `<div class="grid2">${(DATA.military?.buildings || DATA.military?.buildingsFull || []).map(b => `<button class="btn ghost sm" data-act="build-jz" data-id="${b.id}">${esc(b.name)} (Lv.${STATE.military?.buildingLevels?.[b.id] || 0})</button>`).join("")}</div>`);
  }
  if (sc === "gong_bingqi") return wrapScroll("工部 · 兵器作坊（6 大作坊）", `<div class="row-wrap">${(DATA.military?.weapons || []).slice(0, 6).map(w => `<button class="btn gold" data-act="craft-wp" data-id="${w.id}">打造 ${esc(w.name)}</button>`).join("")}</div>`);
  if (sc === "gong_gongjiang") return wrapScroll("工部 · 招募工匠", `<div class="p-card">现有工匠：<b>${STATE.craftsmen}</b> 人<div style="margin-top:8px;"><button class="btn gold" data-act="hire-craftsmen">招募 1,000 工匠</button></div></div>`);

  // --- 养心 / 紫宸 / 西殿 / 东殿 / 禁苑 / 都城 独立子页 ---
  if (sc === "zhaojian") return wrapScroll("召见大臣", `<table class="tbl"><thead><tr><th>大臣</th><th>官职</th><th>忠诚</th><th>操作</th></tr></thead><tbody>${mins.slice(0, 10).map(m => `<tr><td><img class="portrait-sm" src="${portraitFor("min", m.id)}" alt="" /><b>${esc(m.name)}</b></td><td>${esc(m.officeName || OFFICE_CN[m.office] || m.office || "臣")}</td><td>${m.zhongcheng}</td><td><button class="btn sm gold" data-act="summon-m" data-id="${m.id}">慰勉</button></td></tr>`).join("")}</tbody></table>`);
  if (sc === "cangshigui") return wrapScroll("藏诗柜", `<div class="p-card"><button class="btn gold sm" data-act="write-poem">即兴赋诗</button>${(STATE.poems || []).map(p => `<div style="margin-top:4px;">《${esc(p.title)}》 — ${esc(p.date)}</div>`).join("")}</div>`);
  if (sc === "xunyou") return wrapScroll("浩荡巡游", `<div class="p-card"><button class="btn gold" data-act="capital-act" data-v="tour">启驾巡视州府</button></div>`);
  if (sc === "yizhao") {
    const kids = STATE.harem?.children || [];
    return wrapScroll("遗诏 / 重华宫 · 储君传位", kids.length ? kids.map(k => `<div class="p-card row-wrap"><b>${esc(k.name)}</b>（${k.age}岁${k.isCrownPrince ? " · ★皇太子" : ""}）<button class="btn sm" data-act="edu-kid" data-id="${k.id}">教导</button><button class="btn sm gold" data-act="set-heir" data-id="${k.id}">立太子</button>${k.isCrownPrince ? `<button class="btn sm" data-act="abdicate" data-id="${k.id}">禅位</button>` : ""}</div>`).join("") : '<div class="p-card">尚无皇嗣。</div>');
  }
  if (sc === "mt_wanguo" || sc === "mt_wenhua" || sc === "mt_fangke" || sc === "mt_paiming") {
    const titles = { mt_wanguo: "明堂 · 万国来朝", mt_wenhua: "文化等级（门单户薄→欣欣向荣→闻名遐迩→鸾翔凤集）", mt_fangke: "来朝访客（伶人/商队/使节/学生）", mt_paiming: "天下文化排名" };
    return wrapScroll(titles[sc], `<div class="p-card">皇威 ${STATE.emperor.huangwei} · 藩属国 ${countries.filter(c => c.vassal).length} 国</div><div class="p-card grid2">${countries.slice(0, 10).map((c, i) => `<div>${i + 1}. <b>${esc(c.name)}</b>（${c.cities}城）</div>`).join("")}</div>`);
  }
  if (sc === "jz_zonglan" || sc === "jz_xinwu") return wrapScroll(sc === "jz_xinwu" ? "家族信物" : "自定义家族 · 三族气运", `<div class="p-card">皇室姓氏：<b>${esc(DATA.maps?.emperorHistory?.[STATE.emperorCardId]?.xing || STATE.dynastyShort)}</b> · 信物：金辐璎珞环 / 兰羽凤仪 / 武神翎刃</div>`);

  // 西殿独立子页
  if (sc.startsWith("xd_")) {
    const map = { xd_taimiao: ["太庙 · 祭祖", "taimiao"], xd_mingdeng: ["太庙 · 明灯阁", "taimiao"], xd_qinyin: ["琴音楼 · 独自抚琴", "qinyin"], xd_huajian: ["琴音楼 · 花间阁", "qinyin"], xd_dushu: ["藏书阁 · 独自读书", "cangshu"], xd_shugui: ["藏书阁 · 书柜（法/道/兵/武/他）", "cangshu"], xd_xiwu: ["习武场 · 独自习武", "xiwu"], xd_yuma: ["习武场 · 御马场/靶场", "xiwu"], xd_yushan: ["御膳房", "yushan"], xd_liandan: ["青炉房 · 炼制丹药（144丹药/54配方）", "alchemy"], xd_yaogui: ["青炉房 · 查看药柜", "alchemy"], xd_jiuzhen: ["太医楼 · 就诊把脉", "taiyi"], xd_yuyibiao: ["太医楼 · 御医表", "taiyi"], xd_jiuzhenjilu: ["太医楼 · 就诊记录", "taiyi"], xd_fuku: ["珍宝阁 · 珍宝府库（1,401珍宝）", "zhenbao"], xd_zhenpin: ["珍宝阁 · 真品收藏室", "zhenbao"], xd_yanpin: ["珍宝阁 · 赝品收藏室", "zhenbao"], xd_lidan: ["珍宝阁 · 过往礼单留档室", "zhenbao"] };
    const [t, actV] = map[sc] || ["西殿", "cangshu"];
    return wrapScroll(t, `<div class="p-card"><button class="btn gold" data-act="west-act" data-v="${actV}">执行本殿行程</button></div>`);
  }

  // 东殿独立子页
  if (sc === "dd_wuzisuo") {
    const items = ["稀世木料","稀世石材","稀世矿石","稀世字画","稀世珠宝","稀世花草","名贵木料","名贵石材","名贵矿石","名贵字画","名贵珠宝","名贵花草","绝妙图纸","精致陈设","名贵家具"];
    return wrapScroll("物资所", `<div class="grid3">${items.map((n, i) => `<div class="p-card">${i + 1}: ${n} ×0</div>`).join("")}</div>`);
  }
  if (sc === "dd_hanlin_quiz") {
    const q = STATE.quiz?.current;
    return wrapScroll("翰林院 · 殿试问答（1,092 原版题）", q ? `<div class="p-card"><b>${esc(q.question)}</b><div class="row-wrap" style="margin-top:8px;">${(q.options || []).map((o, i) => `<button class="btn sm ghost" data-act="quiz-ans" data-id="${i}">${esc(o)}</button>`).join("")}</div></div>` : '<div class="p-card"><button class="btn gold" data-act="quiz-draw">抽取考题</button></div>');
  }
  if (sc === "dd_dalisi") {
    return wrapScroll("大理寺 · 21 宗悬案", (STATE.justice?.dalisiCases || []).slice(0, 5).map(c => `<div class="p-card"><div class="p-title"><span>${esc(c.name)}</span><span>${c.solved ? "已结" : "待审"}</span></div>${!c.solved ? `<button class="btn gold sm" data-act="dls-judge" data-id="${c.id}">升堂断案</button>` : ""}</div>`).join(""));
  }
  if (sc === "dd_silao" || sc === "dd_tianlao") {
    const pris = STATE.justice?.prisoners || [];
    return wrapScroll(sc === "dd_silao" ? "诏狱 · 死牢" : "诏狱 · 天牢（大臣/美人/侍卫/皇室）", pris.length ? pris.map(p => `<div class="p-card row-wrap"><b>${esc(p.name)}</b>（${esc(p.crime)}）<button class="btn sm" data-act="tl-act" data-id="${p.id}" data-v="interrogate">审讯</button><button class="btn sm ghost" data-act="tl-act" data-id="${p.id}" data-v="release">释放</button></div>`).join("") : '<div class="p-card">当前在押犯人 0 人。</div>');
  }
  if (sc.startsWith("dd_")) {
    const tMap = { dd_liezhuan: "翰林院 · 帝成列传", dd_xiushu: "翰林院 · 文渊阁修书（50/100/200万两）", dd_luce: "翰林院 · 录册史官", dd_shezhan: "翰林院 · 舌战演武", dd_neitingbiao: "内廷 · 内廷表（司礼监掌印 郑和）", dd_huangzhuang: "内廷 · 皇庄兑银", dd_zashiwu: "内廷 · 杂实务", dd_shixi: "内廷 · 皇室世系", dd_shilibiao: "东厂 · 势力表", dd_shiweibiao: "东厂 · 侍卫表", dd_suicongbiao: "东厂 · 随从表", dd_anjian: "东厂 · 案件与下达指令", dd_ruanlao: "宗人府 · 软牢", dd_taifu: "宗人府 · 太傅列表", dd_jicheng: "宗人府 · 继承列表", dd_zongren: "宗人府 · 宗人列表", dd_siguoting: "宗人府 · 思过厅", dd_lilian: "宗人府 · 皇室历练（游历/家书/皇子/皇孙）", dd_shanggong: "六尚局 · 尚宫局", dd_xiunv: "六尚局 · 秀女列表", dd_meirenjishi: "六尚局 · 美人记事", dd_gongzheng: "六尚局 · 宫正司" };
    return wrapScroll(tMap[sc] || "东殿", `<div class="p-card row-wrap"><button class="btn gold sm" data-act="dc-act" data-v="investigate">派遣执事办理</button><button class="btn sm" data-act="zr-act" data-v="train">宗人府历练</button></div>`);
  }

  // 禁苑 (18+ 成年，含手绘端庄宫装肖像)
  if (sc === "jy_jinlong" || sc === "jy_jingxin") {
    const list = (STATE.harem?.consorts || []).filter(c => sc === "jy_jingxin" ? c.coldPalace : !c.coldPalace);
    const empUnder18 = (STATE.emperor?.age ?? 18) < 18;
    return wrapScroll(sc === "jy_jingxin" ? "静心苑 · 冷宫" : "金龙殿 · 后宫嫔妃（21 级位分）", `
      ${empUnder18 && sc === "jy_jinlong" ? '<div class="p-card" style="padding:6px 10px;margin-bottom:6px;color:#8a221b;font-weight:700;">圣上尚未及冠，暂不宜侍寝。</div>' : ""}
      <table class="tbl"><thead><tr><th>芳名</th><th>位分</th><th>年龄</th><th>魅力</th><th>宠爱</th><th>操作</th></tr></thead>
      <tbody>${list.slice(0, 10).map(c => `<tr>
        <td><img class="portrait-sm" src="${portraitFor("con", c.id)}" alt="" /><b>${esc(c.name)}</b></td><td>${esc(c.weiFenName || c.rankName || "才人")}</td><td>${Math.max(18, c.age || 18)}</td><td>${c.meili}</td><td>${c.chongai ?? c.favor ?? 60}</td>
        <td class="row-wrap">${!c.coldPalace ? `<button class="btn sm gold" data-act="bed-c" data-id="${c.id}" ${empUnder18 ? 'disabled title="圣上尚未及冠，暂不宜侍寝。"' : ""}>侍寝</button><button class="btn sm" data-act="prom-c" data-id="${c.id}">晋位</button>` : ""}<button class="btn sm ghost" data-act="cold-c" data-id="${c.id}">${c.coldPalace ? "复宠" : "冷宫"}</button></td>
      </tr>`).join("")}</tbody></table>
    `);
  }
  if (sc === "jy_cining") return wrapScroll("慈宁宫 · 请安太后", `<div class="p-card portrait-row"><img class="portrait-img" src="${portraitFor("con", 5)}" alt="" /><div><div>太后好感：<b>${STATE.harem?.taihouFavor ?? 60}</b></div><div style="margin-top:8px;"><button class="btn gold" data-act="visit-taihou">向母后请安</button></div></div></div>`);
  if (sc === "jy_chuxiu") {
    if (chuxiuStep === "wait1") {
      return `
        <div class="orig-scene-dlg" data-screen="jy_chuxiu_wait1">
          ${renderSceneSvg("jinyuan", STATE.timeSlot, "jy_chuxiu")}
          <div class="orig-scene-dlg-bar" data-act="chuxiu-wait2">请殿下稍等,美人一会就送过来。</div>
        </div>
      `;
    }
    if (chuxiuStep === "wait2") {
      return `
        <div class="orig-scene-dlg" data-screen="jy_chuxiu_wait2">
          ${renderSceneSvg("jinyuan", STATE.timeSlot, "jy_chuxiu")}
          <div class="orig-scene-dlg-bar" data-act="chuxiu-show-cands">等待...</div>
        </div>
      `;
    }
    if (chuxiuStep === "select") {
      const cands = (STATE.harem?.candidates || []).filter(c => (c.age ?? 0) >= 18);
      return `
        <div class="orig-fs-page" data-screen="jy_chuxiu_select">
          <div class="orig-fs-header">
            <div class="orig-fs-title">储秀阁 · 秀女选妃</div>
          </div>
          <div class="orig-fs-body">
            <table class="jb-tbl" style="max-width:860px;border:2px solid #b88c3a;">
              <thead><tr><th>芳名</th><th>年龄</th><th>魅力</th><th>性格</th><th>操作</th></tr></thead>
              <tbody>${cands.map(c => `<tr>
                <td><img class="portrait-sm" src="${portraitFor("con", c.id)}" alt="" /> <b>${esc(c.name)}</b></td>
                <td>${c.age}</td><td>${c.meili}</td><td>${esc(c.xingge || "宽和")}</td>
                <td><button class="btn sm gold" data-act="admit-cand" data-id="${esc(c.id)}">册封</button></td>
              </tr>`).join("")}</tbody>
            </table>
          </div>
          <div class="orig-fs-footer">
            <button class="jb-gold-btn" data-act="chuxiu-reset">返回</button>
          </div>
        </div>
      `;
    }
    return `
      <div class="orig-scene-dlg" data-screen="jy_chuxiu_entry">
        ${renderSceneSvg("jinyuan", STATE.timeSlot, "jy_chuxiu")}
        <div class="orig-scene-dlg-right" data-footer="jy_chuxiu_entry">
          <button class="plaque-btn" data-act="open-dialog" data-v="screen:jy_xiunv_list">秀女列表</button>
          <button class="plaque-btn" data-act="chuxiu-recommend">推荐美人</button>
          <button class="plaque-btn" data-act="close-dialog">离开</button>
        </div>
        <div class="orig-scene-dlg-bar">参见殿下</div>
      </div>
    `;
  }
  if (sc === "jy_yuhuayuan") return wrapScroll("御花园 · 宫斗查办", `<div class="p-card"><button class="btn gold" data-act="gd-inv">查访宫斗线索</button></div>${(STATE.harem?.gongdouCases || []).slice(0, 4).map(c => `<div class="p-card row-wrap"><span>${esc(c.summary)}</span>${!c.resolved ? `<button class="btn sm" data-act="gd-judge" data-id="${c.id}">惩处</button>` : ""}</div>`).join("")}`);

  // 都城
  if (sc === "ce_chengxiang_tujian") {
    return wrapScroll("丞相图鉴", `<div class="grid2">${(DATA.cards?.xunka || []).slice(0, 24).map(c => `<div class="p-card"><img class="portrait-sm" src="${portraitFor("min", c.id)}" alt="" /><b>${esc(c.name)}</b></div>`).join("")}</div>`);
  }
  if (sc === "fanshi_laifang") {
    return wrapScroll("番使来访", `<div class="p-card">邻国使臣前来朝贡致意。当前邦交国：${(STATE.factions || []).slice(0, 6).map(f => esc(f.name)).join("、")}。<div style="margin-top:8px;"><button class="btn gold sm" data-act="open-dialog" data-v="screen:li2_maoyi">组织贸易</button></div></div>`);
  }
  if (sc === "jianyi_fankui") {
    return wrapScroll("建议反馈（单机版）", `<div class="p-card">当前为纯单机版《皇帝成长计划2》，已关闭联网反馈提交。本地版本：M6。</div>`);
  }
  if (sc === "mt_fengqi") {
    return wrapScroll("社稷风气", `<div class="p-card">当前风气制度：<b>崇文重武</b>（文学/武术修习加成 +10%）。<div style="margin-top:8px;"><button class="btn gold sm" data-act="emp-act" data-v="study">更换风气</button></div></div>`);
  }
  if (sc.startsWith("mt_fangke_")) {
    const mapLbl = { mt_fangke_lingren: "伶人", mt_fangke_shangdui: "商队", mt_fangke_shijie: "使节", mt_fangke_xuesheng: "学生" };
    return wrapScroll("来朝访客 · " + (mapLbl[sc] || "使节"), `<div class="p-card">万国来朝访客（${mapLbl[sc] || "使节"}）：当前有 ${(STATE.factions || []).length} 国通好，欢迎礼遇增进文化威望。</div>`);
  }
  if (sc === "li2_suoyao" || sc === "li2_lichu" || sc === "li2_lihou" || sc === "li2_jisi" || sc === "li2_shichen") {
    const tMap = { li2_suoyao: "礼部 · 索要", li2_lichu: "礼部 · 立储", li2_lihou: "礼部 · 立后", li2_jisi: "礼部 · 祭祀", li2_shichen: "礼部 · 派出使臣" };
    return wrapScroll(tMap[sc], `<div class="p-card">本朝 <b>${esc(STATE.dynastyShort)}</b> 礼制典仪。可执行外交索贡、祭祀宗庙、派遣使臣或册立中宫/储君。<div class="row-wrap" style="margin-top:8px;"><button class="btn gold sm" data-act="emp-act" data-v="study">颁行礼典</button></div></div>`);
  }
  if (sc === "bing_bingqi" || sc === "bing_jiebing" || sc === "bing_zhencha" || sc === "bing_jiejia" || sc === "gong_jiegu" || sc === "jun_anquan") {
    const tMap = { bing_bingqi: "兵部 · 兵棋推演", bing_jiebing: "兵部 · 借兵", bing_zhencha: "兵部 · 侦查他国", bing_jiejia: "兵部 · 解甲归田", gong_jiegu: "工部 · 解雇工匠", jun_anquan: "军事 · 安全检视" };
    return wrapScroll(tMap[sc], `<div class="p-card">京营兵力：${(STATE.capitalTroops || 0).toLocaleString()} · 训练度：${STATE.armyTraining || 0} · 工匠：${STATE.craftsmen || 0} 人。<div class="row-wrap" style="margin-top:8px;"><button class="btn gold sm" data-act="train-troops">执行军务</button></div></div>`);
  }
  if (sc === "jy_gedian") {
    return '<div class="modal-backdrop fs-backdrop"><div class="exml-mount" data-exml="sa_gedian" style="position:absolute;inset:0;"></div></div>';
  }
  if (sc === "_unused_jy_gedian") {
    return wrapScroll("禁苑各殿", `
      <div class="grid3" data-menu="jy_gedian_list">
        <button class="btn gold" data-act="open-dialog" data-v="screen:jy_changle">长乐宫</button>
        <button class="btn gold" data-act="open-dialog" data-v="screen:jy_jingxue">静雪阁</button>
        <button class="btn gold" data-act="open-dialog" data-v="screen:jy_liuchun">留春殿</button>
        <button class="btn gold" data-act="open-dialog" data-v="screen:jy_chuxiu">储秀阁</button>
        <button class="btn gold" data-act="open-dialog" data-v="screen:jy_chonghua">重华宫</button>
        <button class="btn gold" data-act="open-dialog" data-v="screen:jy_jingxin">静心苑</button>
      </div>
    `);
  }
  if (false && sc === "jy_gedian") {
    const palaces = ["静雪阁", "长乐宫", "留春殿"];
    return wrapScroll("禁苑各殿", `<div class="grid3">${palaces.map((p, i) => `<div class="p-card"><b>${p}</b><div>共 ${i === 1 ? (STATE.harem?.consorts?.length || 1) : 0} 人</div><div style="margin-top:6px;"><button class="btn sm gold" data-act="open-dialog" data-v="screen:jy_jinlong">搬入妃子</button></div></div>`).join("")}</div>`);
  }
  if (sc === "jy_neiwu") {
    return `<div class="modal-backdrop fs-backdrop"><div class="exml-mount" data-exml="neiwu" style="position:absolute;inset:0;"></div></div>`;
  }
  if (sc.startsWith("jy_cining_") || sc.startsWith("ls_")) {
    return wrapScroll("宫廷事务", `<div class="p-card">已进入对应宫署事务界面（单机完整版）。<div style="margin-top:8px;"><button class="btn gold sm" data-act="visit-taihou">办理本项事务</button></div></div>`);
  }
  if (sc === "cap_dongshi" || sc === "cap_xishi") {
    return wrapScroll(sc === "cap_dongshi" ? "东市" : "西市", `<div class="p-card">京城${sc === "cap_dongshi" ? "东市" : "西市"}商贾云集，可采买珍宝或体察民情。<div style="margin-top:8px;"><button class="btn gold sm" data-act="capital-act" data-v="market">微服逛市</button></div></div>`);
  }

  if (sc === "cap_shoulie") {
    const act = STATE.hunting?.active;
    return wrapScroll("郊外狩猎", `<div class="p-card">${act ? `<div>猎物：<b>${esc(act.name)}</b> 气血 ${act.hp}/${act.maxHp} 箭${act.arrows}</div><button class="btn gold" style="margin-top:6px;" data-act="hunt-shoot">张弓射箭</button>` : '<button class="btn gold" data-act="hunt-start">策马入林围猎</button>'}</div>`);
  }
  const capMap = { cap_huangjue: ["皇觉寺礼佛", "temple"], cap_lihua: ["梨花苑听曲", "opera"], cap_yipin: ["一品楼访贤", "tavern"], cap_dongxishi: ["东西市采买", "market"], cap_yiguan: ["驿馆接见番使", "tour"] };
  const [ct, cv] = capMap[sc] || [STATE.capitalName, "tour"];
  return wrapScroll(STATE.capitalName + " · " + ct, `<div class="p-card"><button class="btn gold" data-act="capital-act" data-v="${cv}">前往${ct}</button></div>`);
}

// ================= GLOBAL MODALS =================
function renderModalDialog(name) {
  if (name === "archive") return renderArchiveModal();
  if (name === "tujian") {
    if (!tujianBook) {
      return '<div class="modal-backdrop fs-backdrop"><div class="exml-mount" data-exml="shice_enter" style="position:absolute;inset:0;"></div></div>';
    }
    if (false) {
      return wrapScroll("史册 · 单机图鉴", `
        <div class="shice-shelf">
          <div class="shice-book b1" data-act="tujian-book" data-v="zhengshi"><div class="book-label">帝王正史</div></div>
          <div class="shice-book b2" data-act="tujian-book" data-v="zhanji"><div class="book-label">群皇战纪</div></div>
          <div class="shice-book b3" data-act="tujian-book" data-v="jiali"><div class="book-label">三千佳丽</div></div>
          <div class="shice-book b4" data-act="tujian-book" data-v="suiji"><div class="book-label">随机图鉴</div></div>
          <div class="shice-book b5" data-act="tujian-book" data-v="zhangong"><div class="book-label">战功簿</div></div>
        </div>
      `, `<span>帝卡 ${DATA.cards.emperors.length} · 名臣图鉴 ${DATA.rosters?.meta?.tujianMingChenCount || 0} · 名妃图鉴 ${DATA.rosters?.meta?.tujianMingFeiCount || 0} · 训卡 ${DATA.cards.xunka.length} · 策卡 ${DATA.cards.ceka.length}</span>`);
    }
    const q = tujianSearch.trim();
    let rowsHtml = "";
    if (tujianBook === "zhengshi") {
      rowsHtml = DATA.cards.emperors.filter(e => !q || e.name.includes(q)).slice(0, 48).map(e => {
        const h = DATA.maps?.emperorHistory?.[e.id];
        return `<div class="p-card"><img class="portrait-sm" src="${portraitFor("emp", e.id)}" alt="" /><b>${esc(e.name)}</b>（${esc(h?.guohao || "")} · ${esc(h?.nianhao || "")}）</div>`;
      }).join("");
    } else if (tujianBook === "zhanji") rowsHtml = DATA.cards.ceka.slice(0, 48).map(c => `<div class="p-card"><b>${esc(c.name)}</b></div>`).join("");
    else if (tujianBook === "jiali") rowsHtml = (DATA.rosters?.consorts || []).filter(c => c.inTujian && (!q || c.name.includes(q) || (c.era || "").includes(q))).slice(0, 48).map(c => `<div class="p-card"><img class="portrait-sm" src="${portraitFor("con", c.id)}" alt="" /><b>${esc(c.name)}</b>（${esc(c.era || "")} · 魅力${c.meili}）</div>`).join("");
    else if (tujianBook === "suiji") rowsHtml = (DATA.rosters?.ministers || []).filter(m => m.inTujian && (!q || m.name.includes(q) || (m.era || "").includes(q))).slice(0, 48).map(m => `<div class="p-card"><img class="portrait-sm" src="${portraitFor("min", m.id)}" alt="" /><b>${esc(m.name)}</b>（${esc(m.era || "")} · 武${m.wuli}/智${m.zhili}/政${m.zhengzhi}）</div>`).join("");
    else {
      const rawAch = DATA.modes?.achievements;
      const achs = (Array.isArray(rawAch) ? rawAch : Object.values(rawAch || {}).flat()).slice(0, 36);
      rowsHtml = achs.map(a => `<div class="p-card"><b>${esc(a.name || a.title || "成就")}</b></div>`).join("");
    }
    return wrapScroll("史册", `<div class="row-wrap" style="margin-bottom:6px;"><button class="btn sm ghost" data-act="tujian-book" data-v="back">← 返回史册</button><input class="inp" id="inp-tujian-q" placeholder="名字查找..." value="${esc(tujianSearch)}" style="flex:1" /></div><div class="grid2">${rowsHtml}</div>`);
  }
  if (name === "changjing") {
    const scenes = [["main","紫禁城"],["xuanzheng","宣政殿"],["yangxin","养心殿"],["zichen","紫宸殿"],["xidian","西殿"],["dongdian","东殿"],["jinyuan","禁苑"],["capital",STATE?.capitalName || "燕京"]];
    return wrapScroll("场景图鉴", `<div class="grid2">${scenes.map(([k,l]) => `<div class="p-card row-wrap" style="justify-content:space-between;"><b>${esc(l)}</b>${STATE ? `<button class="btn sm gold" data-act="go-place" data-v="${k}">前往</button>` : ""}</div>`).join("")}</div>`);
  }
  if (name === "xingcheng") {
    return '<div class="modal-backdrop fs-backdrop"><div class="exml-mount" data-exml="qintianjian" style="position:absolute;inset:0;"></div></div>';
  }
  if (name === "_unused_xingcheng") {
    let body = tripTab === "xingcheng" ? `<div class="p-card">${(STATE.eventLog || []).slice(-3).map(e => esc(typeof e === "string" ? e : e.text || "")).join(" · ") || "本月暂无特殊行程"}</div>` : tripTab === "chaxun"
      ? `<div class="p-card">本朝 <b>${esc(STATE.dynastyShort)}</b> · ${esc(formatOriginalDate(STATE))} · 疆域 ${STATE.cities.filter(c=>c.owner===0).length} 城</div>`
      : tripTab === "kuaijie"
        ? `<div class="p-card row-wrap"><button class="btn sm" data-act="go-place" data-v="xuanzheng">宣政殿</button><button class="btn sm" data-act="go-place" data-v="yangxin">养心殿</button><button class="btn sm" data-act="go-place" data-v="xidian">西殿</button><button class="btn sm" data-act="go-place" data-v="dongdian">东殿</button><button class="btn sm" data-act="go-place" data-v="jinyuan">禁苑</button></div>`
        : `<div class="p-card">${(STATE.logs || []).slice(-10).reverse().map(l => `<div>${esc(typeof l === "string" ? l : (l.msg || l.text || ""))}</div>`).join("")}</div>`;
    return `
      <div class="modal-backdrop">
        <div class="orig-report-modal" data-screen="qintianjian">
          <div class="orig-report-hdr">钦天监 · ${esc(formatOriginalDate(STATE))}</div>
          <div class="orig-report-body">
            <div class="orig-report-tabs" data-tabs="qintianjian">
              <button class="orig-report-tab ${tripTab === "xingcheng" ? "active" : ""}" data-act="trip-tab" data-v="xingcheng">行程</button>
              <button class="orig-report-tab ${tripTab === "chaxun" ? "active" : ""}" data-act="trip-tab" data-v="chaxun">查询</button>
              <button class="orig-report-tab ${tripTab === "kuaijie" ? "active" : ""}" data-act="trip-tab" data-v="kuaijie">快捷键</button>
              <button class="orig-report-tab ${tripTab === "shijian" ? "active" : ""}" data-act="trip-tab" data-v="shijian">事件</button>
            </div>
            <div class="orig-report-log">
              <div style="display:grid;grid-template-columns:repeat(4,1fr);gap:8px;margin-bottom:12px;">
                <div style="background:#5a1d17;color:#fae7bd;padding:8px;border:1.5px solid #c99b44;border-radius:4px;text-align:center;">春·正月</div>
                <div style="background:#46221b;color:#dfd0b2;padding:8px;border:1px solid #9d7b3a;border-radius:4px;text-align:center;">夏·四月</div>
                <div style="background:#46221b;color:#dfd0b2;padding:8px;border:1px solid #9d7b3a;border-radius:4px;text-align:center;">秋·七月</div>
                <div style="background:#46221b;color:#dfd0b2;padding:8px;border:1px solid #9d7b3a;border-radius:4px;text-align:center;">冬·十月</div>
              </div>
              ${body}
            </div>
          </div>
          <div class="orig-report-foot"><button class="orig-crimson-btn" data-act="close-dialog" style="min-width:128px;height:38px;">关闭</button></div>
        </div>
      </div>
    `;
  }
  if (name === "skills") {
    const tabs = [["jingji","经济"],["junshi","军事"],["wenhua","文化"],["gongneng","功能"],["juese","角色"]];
    const category = Math.max(0, tabs.findIndex(([k]) => k === skillTab));
    const rows = [];
    const seen = new Set();
    const add = (id, desc) => {
      if (typeof desc !== "string") return;
      const text = desc.replace(/<[^>]+>/g, "").trim();
      if (!text || seen.has(text)) return;
      seen.add(text);
      rows.push({ id: id ?? "", text });
    };
    const extra = [STATE.fangzhenBuffs, STATE.buffs, STATE.activeBuffs].filter(Array.isArray).flat();
    for (const entry of [...YANGXIN_BUFFS.common, ...extra]) {
      const id = entry && typeof entry === "object" ? (entry.id ?? entry.buffId) : entry;
      const buff = YANGXIN_BUFFS.buffs[String(id)];
      if (buff) {
        if (buff.type === category) add(buff.id, buff.desc);
      } else if (entry && typeof entry === "object" && Number(entry.type) === category) {
        add(id, entry.desc || entry.description);
      }
    }
    if (category === 4) {
      const present = new Set((STATE.ministers || []).filter(m => m && !m.dead && m.alive !== false).map(m => m.name));
      for (const buff of YANGXIN_BUFFS.roles) {
        if (buff.who.some(n => present.has(n))) add(buff.id, buff.desc);
      }
    }
    return `<div class="modal-backdrop m42-skills-backdrop">
      <div class="scroll-dialog m42-skills">
        <div class="row-wrap m42-skills-tabs">
          ${tabs.map(([k, l]) => `<button type="button" data-act="skill-tab" data-v="${k}" class="${skillTab===k?"active":""}">${[...l].map(ch=>'<span class="m42-tab-char">'+ch+'</span>').join('')}</button>`).join("")}
        </div>
        <div class="m42-skills-main">
          <div class="m42-skills-panel">
            <div class="m42-skills-top"></div>
            <div class="m42-skills-list">
              ${rows.map(r => `<div class="m42-skills-row" data-buff-id="${esc(String(r.id))}">${esc(r.text)}</div>`).join("")}
            </div>
          </div>
          <button type="button" class="m42-skills-close" data-act="close-dialog">关闭</button>
        </div>
      </div>
    </div>`;
  }
  if (name === "youxiang") return wrapScroll("邮箱", '<div class="p-card">暂无新邮件。</div>');
  if (name === "settings" || name === "court_settings") return wrapScroll("个人设置", '<div class="p-card row-wrap"><label><input type="checkbox" checked /> 背景音乐</label><label><input type="checkbox" checked /> 按钮音效</label><label><input type="checkbox" checked /> 月底自动存档</label></div>');
  if (name === "court_quick") return wrapScroll("快捷操作", '<div class="p-card row-wrap"><button class="btn gold sm" data-act="recruit-troops">一键征兵</button><button class="btn sm" data-act="train-troops">一键操练</button><button class="btn sm" data-act="hire-craftsmen">一键募匠</button><button class="btn sm" data-act="xing-amnesty">一键大赦</button></div>');
  if (name === "skin") return wrapScroll("本局皮肤", `<div class="p-card portrait-row"><img class="portrait-img" src="${portraitFor("emp", STATE.emperorCardId)}" alt="" /><div>当前帝王：<b>${esc(STATE.emperorName)}</b></div></div>`);
  if (name === "report") {
    const allLogs = STATE.monthlyDeptLogs || {};
    if (!(allLogs[reportDept] || []).length) {
      const firstNonEmpty = EVENT_DEPTS.find(d => (allLogs[d.key] || []).length > 0);
      if (firstNonEmpty) reportDept = firstNonEmpty.key;
    }
    const logs = allLogs[reportDept] || [];
    return `
      <div class="modal-backdrop">
        <div class="orig-report-modal" data-screen="month_end_report">
          <div class="orig-report-header">事件记录</div>
          <div class="orig-report-grid">
            <div class="orig-report-tabs" data-footer="month_end_report_tabs">
              ${EVENT_DEPTS.map(d => {
                const has = (allLogs[d.key] || []).length > 0;
                return `<button class="orig-report-tab ${has ? "has-logs" : ""} ${reportDept === d.key ? "active" : ""}" data-act="rep-dept" data-v="${d.key}" ${has ? "" : "disabled"}>${esc(d.name)}</button>`;
              }).join("")}
            </div>
            <div class="orig-report-pane">
              ${logs.length ? logs.map(l => `<div style="margin-bottom:14px;white-space:pre-line;">${esc(l)}</div>`).join("") : "本月本部门暂无要事禀报。"}
            </div>
          </div>
          <div class="orig-report-footer">
            <button class="orig-report-ok" data-act="close-dialog">知道了</button>
          </div>
        </div>
      </div>
    `;
  }
  return "";
}

function render() {
  if (!DATA) return;
  const oldGrid = document.getElementById("s24-grid");
  const oldTabs = document.querySelector(".s24-dynasty-tabs");
  const oldKey = oldGrid ? oldGrid.dataset.key : "";
  const oldTop = oldGrid ? oldGrid.scrollTop : 0;
  const oldLeft = oldTabs ? oldTabs.scrollLeft : 0;
  appEl.innerHTML = STATE ? renderScene() : (renderSetup() + (introPhase ? renderIntroOverlay(introPhase, { emperor: {}, ministers: [], harem: { consorts: [] } }, DATA, portraitFor) : ""));
  hydrateExmlScreens(appEl, { STATE, DATA, portraitFor, hasSave: () => hasAnySave(), neiwuTab });
  const carousel = document.getElementById("s24-mode-carousel");
  if (carousel) {
    const first = carousel.querySelector(".mode-card");
    const page = Number(carousel.dataset.page || 0);
    if (first) carousel.scrollLeft = page * 4 * first.getBoundingClientRect().width * (window.matchMedia("(orientation: portrait)").matches ? 0 : 1);
    if (first && window.matchMedia("(orientation: portrait)").matches) {
      // In portrait mode the whole stage is rotated, so getBoundingClientRect swaps dimensions.
      carousel.scrollLeft = page * 4 * first.offsetWidth;
    }
    if (!window.matchMedia("(orientation: portrait)").matches && first) carousel.scrollLeft = page * 4 * first.offsetWidth;
  }
  const grid = document.getElementById("s24-grid");
  const tabs = document.querySelector(".s24-dynasty-tabs");
  if (grid) {
    grid.dataset.key = [setupState.pickerKind || "emp", setupState.cardVer, setupState.dynastyTab, setupState.empSearch, setupState.favOnly].join("|");
    if (grid.dataset.key === oldKey) grid.scrollTop = oldTop;
    else if (setupState.pickerScroll && setupState.pickerScrollKey === grid.dataset.key) grid.scrollTop = setupState.pickerScroll;
  }
  if (tabs) tabs.scrollLeft = setupState.tabScroll || oldLeft;
  const search = document.getElementById("inp-setup-emp-q");
  if (search && document.activeElement !== search && setupState.searchFocus) {
    search.focus();
    try { search.setSelectionRange(search.value.length, search.value.length); } catch (_) {}
  }
}

appEl.addEventListener("input", (ev) => {
  const t = ev.target;
  if (t.id === "inp-dynasty") setupState.dynastyName = t.value;
  if (t.id === "inp-era") setupState.eraName = t.value;
  if (t.id === "inp-capital") setupState.capitalName = t.value;
  if (t.id === "inp-emp-search") { setupState.search = t.value; render(); }
  if (t.id === "inp-tujian-q") { tujianSearch = t.value; render(); }
  if (t.id === "inp-setup-emp-q") { setupState.empSearch = t.value; setupState.searchFocus = true; render(); setupState.searchFocus = false; }
  if (t.id === "inp-guohao") { setupState.customGuohao = t.value; setupState.dynastyName = t.value; }
  if (t.id === "inp-nianhao") { setupState.customNianhao = t.value; setupState.eraName = t.value; }
  if (t.id === "inp-xing") { setupState.customXing = t.value; }
  if (t.id === "inp-zibei1") { setupState.zibei1 = t.value; }
  if (t.id === "inp-zibei2") { setupState.zibei2 = t.value; }
  if (t.id === "inp-zibei3") { setupState.zibei3 = t.value; }
  if (t.id === "m7-guanzhi-q") { M7.guanzhiQuery = t.value; M7.guanzhiPage = 0; render(); }
  if (t.id === "m7-book-q") { M7.bookQuery = t.value; render(); }
  if (t.id === "m7-tr-q") { M7.treasureQuery = t.value; M7.treasureSelIdx = 0; render(); }
  if (t.id === "m7-jl-q") { M7.jinlongQuery = t.value; render(); }
  if (t.id === "m7-zinv-q") { M7.zinvQuery = t.value; render(); }
  if (t.dataset && t.dataset.m9q) { M9.query[t.dataset.m9q] = t.value; M9.page[t.dataset.m9q] = 0; render(); }
});
appEl.addEventListener("change", (ev) => { if (ev.target.id === "chk-penalty") setupState.savePenaltyMode = ev.target.checked; });

appEl.addEventListener("click", async (ev) => {
  const el = ev.target.closest("[data-act]");
  if (!el) return;
  const act = el.dataset.act, v = el.dataset.v, id = Number(el.dataset.id);

  const rememberPicker = () => {
    const g = document.getElementById("s24-grid"), t = document.querySelector(".s24-dynasty-tabs");
    if (g) { setupState.pickerScroll = g.scrollTop; setupState.pickerScrollKey = g.dataset.key; }
    if (t) setupState.tabScroll = t.scrollLeft;
  };
  if (!STATE && el.closest(".s24-stage")) rememberPicker();
  if (act === "setup-step" && !STATE) {
    const from = setupState.step;
    if (from === "title" && v === "mode") {
      setupState.emperorChosen = false;
      setupState.xunkaChosen = false;
      setupState.feikaChosen = false;
    }
    if (from === "mode" && v === "cards" && setupState.resetOnMode) {
      setupState.emperorChosen = false;
      setupState.xunkaChosen = false;
      setupState.feikaChosen = false;
      setupState.resetOnMode = false;
    }
    if (from === "emperor_pick" || v === "emperor_pick") {
      setupState.detailEmperor = null;
      if (v === "emperor_pick") setupState.pickerKind = "emp";
    }
    setupState.step = v; render(); return;
  }
  if (act === "s24-mode-page") { setupState.modePage = Math.max(0, Math.min(2, Number(v))); render(); return; }
  if (act === "s24-emperor-detail") { setupState.detailEmperor = id; render(); return; }
  if (act === "s24-detail-back") { setupState.detailEmperor = null; render(); return; }
  if (act === "s24-favorite") {
    const f = new Set(setupState.favorites || []);
    f.has(idNum()) ? f.delete(idNum()) : f.add(idNum());
    function idNum() { return Number(v); }
    setupState.favorites = [...f];
    try { localStorage.setItem("huang2_setup_favorites", JSON.stringify(setupState.favorites)); } catch (_) {}
    render(); return;
  }
  if (act === "s24-pick-other") {
    const c = (DATA.cards.xunka || []).find(x => x.id === id);
    if (c) {
      if (setupState.pickerKind === "fei") { setupState.feikaName = c.name; setupState.feikaChosen = true; setupState.feikaId = c.id; }
      else { setupState.xunkaName = c.name; setupState.xunkaChosen = true; setupState.xunkaIds = [c.id]; }
      setupState.step = "cards";
    }
    render(); return;
  }
  if (act === "s24-battle") { setupState.fightSkin = Number(v); render(); return; }
  if (act === "s24-dice") {
    const i = Number(v), e = DATA.setupM24.era[i], R = DATA.setupM24.random;
    const pool = e.nameKey.flatMap(k => R[k] || []);
    const pick = () => pool[Math.floor(Math.random() * pool.length)] || "";
    let value = pick();
    if (i === 1) value += pick();
    if (i === 0) { setupState.customGuohao = value; setupState.dynastyName = value; }
    else if (i === 1) { setupState.customNianhao = value; setupState.eraName = value; }
    else if (i === 2) setupState.customXing = value;
    else setupState["zibei" + (i - 2)] = value;
    render(); return;
  }
  if (act === "s24-rule") {
    const r = DATA.setupM24.setting.find(x => x.attr === v);
    setupState.setupOptions = setupState.setupOptions || {};
    const current = v in setupState.setupOptions ? !!setupState.setupOptions[v] : !!r.auto;
    setupState.setupOptions[v] = !current;
    render(); return;
  }
  if (act === "s24-hg") {
    const [i, j] = v.split(":").map(Number);
    setupState.hgOptions = setupState.hgOptions || {};
    setupState.hgOptions[i] = j; render(); return;
  }
  if (act === "s24-confirm-detail") { setupState.confirmDetail = v; render(); return; }
  if (act === "setup-tab") { setupState.setupTab = v; render(); return; }
  if (act === "pick-mode" && el.dataset.id !== undefined) { setupState.modeId = id; render(); return; }
  if (act === "pick-emp") { setupState.emperorCardId = id; render(); return; }
  if (act === "pick-diff" && el.dataset.id !== undefined) { setupState.difficultyId = id; render(); return; }
  if (act === "toggle-xunka") { const i = setupState.xunkaIds.indexOf(id); if (i >= 0) setupState.xunkaIds.splice(i, 1); else if (setupState.xunkaIds.length < 3) setupState.xunkaIds.push(id); render(); return; }
  if (act === "toggle-mandate") { const i = setupState.mandateIds.indexOf(id); if (i >= 0) setupState.mandateIds.splice(i, 1); else setupState.mandateIds.push(id); render(); return; }
  
  if (act === "pick-assets") { setupState.kuozhanSucai = Number(v) || 0; render(); return; }
  if (act === "pick-feizi") { setupState.defineFeizi = Number(v) || 0; render(); return; }
  if (act === "pick-mode") {
    if (isNaN(id)) {
      if (setupState.mode !== v) setupState.resetOnMode = true;
      setupState.mode = v;
      const mode = (DATA.core.modes || []).find(m => m.key === v);
      if (mode) setupState.modeId = mode.id;
    } else { setupState.modeId = id; }
    render(); return;
  }
  if (act === "pick-diff") {
    if (isNaN(id)) {
      setupState.difficulty = v;
      const idx = DIFFICULTY_LIST.findIndex(d => d.id === v);
      if (idx >= 0) setupState.difficultyId = idx;
    } else { setupState.difficultyId = id; }
    render(); return;
  }
  if (act === "emp-ver") { setupState.cardVer = v; setupState.dynastyTab = "全"; if (document.querySelector(".s24-dynasty-tabs")) document.querySelector(".s24-dynasty-tabs").scrollLeft = 0; setupState.tabScroll = 0; render(); return; }
  if (act === "emp-dyn") { setupState.dynastyTab = v; render(); return; }
  if (act === "pick-emp-card") { if (setupState.emperorId !== id || !setupState.emperorChosen) { setupState.customGuohao = ""; setupState.customNianhao = ""; setupState.customXing = ""; setupState.dynastyName = ""; setupState.eraName = ""; }
    setupState.emperorId = id; setupState.emperorCardId = id; setupState.emperorChosen = true; setupState.detailEmperor = null; setupState.step = "cards"; render(); return; }
  if (act === "toggle-fav") { setupState.favOnly = !setupState.favOnly; render(); return; }
  if (act === "toggle-punish") { setupState.punishSave = !setupState.punishSave; setupState.savePenaltyMode = setupState.punishSave; render(); return; }
  if (act === "confirm-tab") { setupState.confirmTab = v; render(); return; }
  if (act === "setup-changelog") { showToast("单机完整版：已全量接入历史模式、帝卡、策卡、天命与九大殿宇系统"); return; }
  if (act === "setup-custom-char") { showToast("自定义人物已开启，可在「您的年号」步自定义姓氏与字辈"); return; }
  if (act === "setup-toggle-ver") { showToast("当前已是单机经典原版布局"); return; }
  if (act === "setup-mode-info") { showToast("历史模式将依所选帝王自动生成历史舆图、名臣、皇后与本纪"); return; }
  if (act === "setup-pick-xunka" || act === "setup-pick-feika") {
    if (setupState.mode === "history" && !setupState.emperorChosen) { showToast("请先选择皇帝卡"); return; }
    setupState.pickerKind = act === "setup-pick-xunka" ? "xun" : "fei";
    setupState.detailEmperor = null; setupState.empSearch = ""; setupState.step = "emperor_pick"; render(); return;
  }
  
  if (act === "start-with-intro") { await startNewGame(); introPhase = "story"; render(); return; }
  if (act === "intro-next") { introPhase = (v === "done") ? null : v; render(); return; }
  if (act === "close-cutscene") { M7.cutscene = null; activeDialog = null; render(); return; }
  if (act === "finish-enemy-anim") { M7.enemyAnim = null; reportDept = "bingbu"; activeDialog = "modal:report"; render(); return; }
  if (act === "m7-toast") { showToast(v); return; }
  if (act === "m7-minister-detail") { M7.dossierMinisterId = id; activeDialog = "screen:m7_minister_dossier"; render(); return; }
  if (act === "m7-consort-detail") { M7.dossierConsortId = id; activeDialog = "screen:m7_consort_dossier"; render(); return; }
  if (act === "m7-zinv-tab") { M7.zinvTab = v; render(); return; }
  if (act === "m9-tab") { const [k, tv] = v.split(":"); M9.tab[k] = tv; render(); return; }
  if (act === "m12-swap-office") {
    const r = swapMinisterOffice(STATE, el.dataset.v || "兵部尚书", Number(el.dataset.id));
    if (r.ok) { activeDialog = "screen:m12_edict"; render(); } else toast(r.msg);
    return;
  }
  if (act === "fz-page") {
    const list = DATA?.sectionAOrig?.fangzhen || [];
    const maxP = Math.max(0, list.length - 5);
    const cur = Number(STATE._fzPage || 0);
    STATE._fzPage = v === "prev" ? Math.max(0, cur - 1) : Math.min(maxP, cur + 1);
    render(); return;
  }
  if (act === "fz-detail") { STATE._fzDetailId = Number(v); render(); return; }
  if (act === "fz-back") { STATE._fzDetailId = null; render(); return; }
  if (act === "fz-toggle") {
    const fid = Number(v);
    if (!STATE._fzSel) STATE._fzSel = [];
    const idx = STATE._fzSel.indexOf(fid);
    if (idx >= 0) STATE._fzSel.splice(idx, 1);
    else STATE._fzSel.push(fid);
    render(); return;
  }
  if (act === "fz-sure") {
    const list = DATA?.sectionAOrig?.fangzhen || [];
    const sel = list.filter(x => (STATE._fzSel || []).includes(x.id));
    if (sel.length <= 0) { showToast("最少选择1个"); return; }
    if (sel.length > 2) { showToast("最多可选择2个"); return; }
    STATE.nationalPolicies = sel.map(x => ({ id: x.id, name: x.name, buff: x.buff }));
    STATE.nationalPolicy = sel[0].name;
    STATE.fangzhenBuffs = sel.flatMap(x => x.buff || []);
    STATE._fzDetailId = null;
    showToast("已选方针：" + sel.map(x => x.name).join("、"));
    if (v === "intro") introPhase = "chars";
    else activeDialog = null;
    render(); return;
  }
  if (act === "sa-open") { activeDialog = v; STATE.activeDialog = v; render(); return; }
  if (act.startsWith("sa-") && handleSectionAAction(act, v, STATE, DATA, showToast)) { render(); return; }
  if (act === "m9-btn") { const [k, bv] = v.split(":"); if (bv === "首页") M9.page[k] = 0; else if (bv === "上一页") M9.page[k] = Math.max(0, (M9.page[k] || 0) - 1); else if (bv === "下一页") M9.page[k] = (M9.page[k] || 0) + 1; else showToast(bv); render(); return; }
  if (false && act === "m7-minister-detail") { const m = (STATE.ministers || []).find(x => x.id === id); showToast(m ? `${m.name}（${m.officeName || "闲官"}）忠诚${m.zhongcheng} 政治${m.zhengzhi} 武力${m.wuli}` : "无此臣"); return; }
  if (act === "m7-gz-page") { const maxP = Math.max(0, Math.ceil((STATE.ministers || []).length / 8) - 1); M7.guanzhiPage = v === "first" ? 0 : v === "last" ? maxP : v === "prev" ? Math.max(0, M7.guanzhiPage - 1) : Math.min(maxP, M7.guanzhiPage + 1); render(); return; }
  if (act === "m7-book-tab") { M7.bookTab = v; render(); return; }
  if (act === "m7-tr-tab") { M7.treasureTab = v; M7.treasureSelIdx = 0; render(); return; }
  if (act === "m7-tr-sel") { M7.treasureSelIdx = Number(v); render(); return; }
  if (act === "m7-lidan-tab") { M7.lidanTab = v; M7.lidanPage = 0; render(); return; }
  if (act === "m7-lidan-page") { M7.lidanPage = v === "first" ? 0 : v === "prev" ? Math.max(0, M7.lidanPage - 1) : M7.lidanPage + 1; render(); return; }
  if (act === "m7-tl-tab") { M7.tianlaoTab = v; render(); return; }
  if (act === "m7-ll-tab") { M7.lilianTab = v; render(); return; }
  if (act === "m7-sz-draw") { shezhanDraw(STATE); render(); return; }
  if (act === "m7-sz-collect") { shezhanCollect(STATE); render(); return; }
  if (act === "m7-sz-reset") { initShezhan(STATE); showToast("已重置舌战演武牌局"); render(); return; }
  if (act === "m7-bq-unit") { const [idx, delta] = v.split(":").map(Number); M7.bingqiDeploy[idx] = Math.max(0, Math.min(5, (M7.bingqiDeploy[idx] || 0) + delta)); render(); return; }
  if (act === "m7-bq-run") {
    const soldiers = (DATA?.military?.soldiers || []).slice(0, 3);
    const myP = soldiers.reduce((s, u, i) => s + ((u.atk || 40) + (u.def || 40)) * (M7.bingqiDeploy[i] || 0), 0);
    const enemyP = 260 + (STATE.year || 1) * 20;
    const win = myP >= enemyP;
    M7.bingqiLastResult = win ? `胜 (${myP} vs ${enemyP})` : `败 (${myP} vs ${enemyP})`;
    if (win && STATE.emperor) { STATE.emperor.wushu = (STATE.emperor.wushu || 50) + 2; STATE.imperialPrestige = (STATE.imperialPrestige || 100) + 3; }
    render(); return;
  }
  if (act === "m7-bq-reset") { M7.bingqiDeploy = [1, 1, 1]; M7.bingqiLastResult = null; render(); return; }
  if (act === "m7-jl-sel") { M7.jinlongSelId = id; render(); return; }
  if (act === "m7-room-sel") { M7.palaceSelRoom = v; render(); return; }
  if (act === "m7-toggle-move") { M7.palaceMovePicker = !M7.palaceMovePicker; render(); return; }
  if (act === "m7-move-consort") { const [cid, pn] = v.split(":"); const c = (STATE.harem?.consorts || []).find(x => String(x.id) === cid); if (c) { c.palace = pn; showToast(`已安排 ${c.name} 搬入${pn}`); } M7.palaceMovePicker = false; render(); return; }
  if (act === "m7-cycle-theme") { const ts = ["雅致", "富丽", "清幽", "古朴"]; M7.palaceTheme = ts[(ts.indexOf(M7.palaceTheme) + 1) % ts.length]; showToast("宫殿主题已切换为：" + M7.palaceTheme); render(); return; }
  if (act === "harem-visit") { showToast(attendBedchamber(STATE, String(id), DATA)?.msg || "已花前月下"); render(); return; }
  if (act === "harem-promote") { showToast(promoteConsort(STATE, String(id), DATA)?.msg || "已晋位册封"); render(); return; }
  if (act === "start-game") { await startNewGame(); return; }
  if (act === "load-save") { loadGame(); return; }
  if (act === "save-game") { saveGame(); return; }
  if (act === "archive-pick") { archiveUi.choose = Number(v) || 0; render(); return; }
  if (act === "archive-confirm") {
    const tbl = archiveTable();
    const rows = listSlots(tbl.cfg, archiveUi.state);
    const sel = rows[archiveUi.choose];
    if (!sel) { render(); return; }
    if (isLocked(sel.item)) { showToast("档位已锁，无法存档"); return; }
    if (archiveUi.state === READ_STATE) {
      const slot = getSlot(sel.item.serverPos);
      if (!slot) { showToast("您没有存档喔"); return; }
      STATE = slot.state; palacePlace = "main"; courtSubMenu = null; hallSubMenu = null; activeDialog = null; introPhase = null;
      render(); return;
    }
    if (!STATE) { showToast("存档失败"); return; }
    writeSlot(sel.item.serverPos, STATE, "8.96");
    showToast("存档成功");
    render(); return;
  }
  if (act === "clear-save") { localStorage.removeItem(SAVE_KEY); showToast("已清理本地存档"); render(); return; }
  if (act === "back-setup") { STATE = null; activeDialog = null; courtSubMenu = null; hallSubMenu = null; render(); return; }

  if (act === "toggle-feed") { feedHidden = !feedHidden; render(); return; }
  if (act === "open-hall-sub") { hallSubMenu = v; activeDialog = null; render(); return; }
  if (act === "go-hall-sub") { palacePlace = el.dataset.p || "zichen"; courtSubMenu = null; hallSubMenu = v; activeDialog = null; render(); return; }
  if (act === "neiwu-tab") { neiwuTab = v; render(); return; }
  if (act === "close-hall-sub") { hallSubMenu = null; render(); return; }
  if (act === "close-court-sub") { courtSubMenu = null; render(); return; }
  if (act === "open-dialog") { if (v === "modal:tujian") tujianBook = null; selectedMinisterId = null; activeDialog = v; render(); return; }
  if (act === "close-dialog") { activeDialog = null; render(); return; }
  if (act === "tujian-book") { tujianBook = (v && v !== "back") ? v : null; render(); return; }
  if (act === "trip-tab") { tripTab = v; render(); return; }
  if (act === "skill-tab") { skillTab = v; render(); return; }
  if (act === "rep-dept") { reportDept = v; render(); return; }
  if (act === "pick-min") { selectedMinisterId = id >= 0 ? id : null; render(); return; }
  if (act === "open-city") { selectedCityId = id; activeDialog = "screen:hu_city_detail"; render(); return; }

  if (act === "go-place") {
    if (v === "xuanzheng") {
      if (STATE.timeSlot !== 0) { showToast("唯有【清晨】时段方可前往宣政殿上早朝！"); return; }
      holdMorningCourt(STATE, DATA);
    }
    palacePlace = v; courtSubMenu = null; hallSubMenu = null; activeDialog = null; render(); return;
  }

  if (act === "court-seal") {
    if (v === "tui") {
      STATE.morningCourtDone = true;
      if (STATE.timeSlot === 0) STATE.timeSlot = 1;
      palacePlace = "main"; courtSubMenu = null; activeDialog = null;
      showToast("退朝：" + formatOriginalDate(STATE)); render(); return;
    }
    if (v === "zou") { courtSubMenu = null; activeDialog = "screen:zou"; render(); return; }
    courtSubMenu = (courtSubMenu === v) ? null : v;
    activeDialog = null;
    render(); return;
  }

  if (act === "yangxin-rest") {
    const pm = STATE.month;
    const prevHuihe = STATE.huihe;
    advanceTimeSlot(STATE, DATA);
    maybeAutoSave(prevHuihe);
    STATE.emperor.tili = Math.min(STATE.emperor.tineng || 100, (STATE.emperor.tili || 80) + 15);
    if (STATE.month !== pm) { palacePlace = "main"; reportDept = "bingbu"; activeDialog = "modal:report"; }
    showToast("殿内休息：" + formatOriginalDate(STATE)); render(); return;
  }
  if (act === "sleep-day") {
    const prevHuihe = STATE.huihe;
    sleepWholeDay(STATE, DATA);
    maybeAutoSave(prevHuihe); palacePlace = "main"; courtSubMenu = null; hallSubMenu = null; reportDept = "bingbu";
    const factions = (STATE.countries || []).slice(0, 4).map((c, idx) => ({
      name: c.name, city: c.name, x: 22 + idx * 18, y: 26 + (idx % 2) * 28,
    }));
    M7.enemyAnim = { active: true, factions };
    activeDialog = null;
    showToast("一觉至天明：" + formatOriginalDate(STATE)); render(); return;
  }

  if (act === "special-tax") { STATE.treasury += 500000; STATE.cities.filter(c=>c.owner===0).forEach(c=>c.minxin=Math.max(0,c.minxin-3)); showToast("特别征税：国库+50万两，全国民心-3"); render(); return; }
  if (act === "play-ceka") { showToast(playCeka(STATE, id, DATA)?.msg || "策卡已施用"); render(); return; }
  if (act === "zou-act") { showToast(resolveZouzhe(STATE, el.dataset.id, v === "1", DATA)?.msg || "已批阅"); render(); return; }
  if (act === "hold-keju") {
    startKeJuExam(STATE, DATA.m16Tables);
    kejuFlow.step = "ready";
    render(); return;
  }
  if (act === "keju-enter-exam") {
    const gen = generateExamRolesAndEvent(STATE, DATA.m16Tables, DATA.worldgen);
    kejuFlow = { step: "special", roles: gen.roles, selectedIds: new Set(), eventText: gen.eventText, detailRole: null, edictText: "", page: 0 };
    render(); return;
  }
  if (act === "keju-show-jinbang") { kejuFlow.step = "candidates"; render(); return; }
  if (act === "keju-toggle") {
    const rid = el.dataset.id;
    if (kejuFlow.selectedIds.has(rid)) kejuFlow.selectedIds.delete(rid); else kejuFlow.selectedIds.add(rid);
    render(); return;
  }
  if (act === "keju-select-all") {
    for (const r of kejuFlow.roles) kejuFlow.selectedIds.add(r.id);
    render(); return;
  }
  if (act === "keju-detail") {
    kejuFlow.detailRole = kejuFlow.roles.find(r => String(r.id) === String(el.dataset.id)) || kejuFlow.roles[0];
    kejuFlow.step = "detail";
    render(); return;
  }
  if (act === "keju-detail-first") {
    kejuFlow.detailRole = kejuFlow.roles[0] || null;
    if (kejuFlow.detailRole) kejuFlow.step = "detail";
    render(); return;
  }
  if (act === "keju-back-list") { kejuFlow.step = "candidates"; render(); return; }
  if (act === "keju-confirm") {
    const res = addKeJuRole(STATE, kejuFlow.roles, Array.from(kejuFlow.selectedIds), DATA.m16Tables);
    kejuFlow.edictText = res.tipText;
    kejuFlow.step = "edict";
    render(); return;
  }
  if (act === "keju-close") { kejuFlow.step = "prompt"; activeDialog = null; render(); return; }
  if (act === "keju-page") { render(); return; }
  if (act === "chuxiu-recommend") { chuxiuStep = "wait1"; activeDialog = "screen:jy_chuxiu"; render(); return; }
  if (act === "chuxiu-wait2") { chuxiuStep = "wait2"; render(); return; }
  if (act === "chuxiu-show-cands") {
    STATE.harem = STATE.harem || { consorts: [], children: [], wangyes: [], candidates: [] };
    STATE.harem.candidates = generateXuanXiuCandidates(STATE, DATA.worldgen, 6);
    chuxiuStep = "select";
    render(); return;
  }
  if (act === "chuxiu-reset") { chuxiuStep = "entry"; render(); return; }
  if (act === "open-fanshi") {
    if (!STATE.fanshiDone) { fanshiFlow = { active: true, stepIdx: 0 }; render(); }
    return;
  }
  if (act === "fanshi-next") {
    const script = getFanshiEventScript(DATA.m16Tables);
    if (fanshiFlow.stepIdx < script.steps.length - 1) {
      fanshiFlow.stepIdx++;
    } else {
      fanshiFlow.active = false;
      STATE.fanshiDone = true;
    }
    render(); return;
  }
  if (act === "fanshi-choose") {
    const script = getFanshiEventScript(DATA.m16Tables);
    const st = script.steps[fanshiFlow.stepIdx];
    const ch = st?.choices?.[id];
    fanshiFlow.stepIdx = ch ? ch.nextStep : (fanshiFlow.stepIdx + 1);
    render(); return;
  }
  if (act === "fanshi-skip") {
    fanshiFlow.active = false;
    STATE.fanshiDone = true;
    render(); return;
  }
  if (act === "appoint-m") { showToast(appointMinister(STATE, "chengxiang", id)?.msg || "已调任"); render(); return; }
  if (act === "set-tax") { showToast(setTaxLevel(STATE, id)?.msg || "税率已调"); render(); return; }
  if (act === "city-build") { showToast(hubuConstruct(STATE, id, Number(v), DATA.core)?.msg || "已建设"); render(); return; }
  if (act === "dip-act") { showToast(diplomacyAction(STATE, id, v, DATA)?.msg || "外交完成"); render(); return; }
  if (act === "recruit-troops") { showToast(bingbuRecruit(STATE, 20000)?.msg || "征兵完成"); render(); return; }
  if (act === "train-troops") { showToast(bingbuTrain(STATE)?.msg || "练兵完成"); render(); return; }
  if (act === "make-legion") { showToast(createLegion(STATE, { name: "御林" + ((STATE.military?.legions?.length || 0) + 1) + "军", soldierId: 0, troops: 15000 }, DATA)?.msg || "已建军"); render(); return; }
  if (act === "attack-country") { showToast(launchCampaign(STATE, el.dataset.id, Number(v), DATA)?.msg || "已出征"); render(); return; }
  if (act === "xing-amnesty") { showToast(xingbuAmnesty(STATE)?.msg || "大赦天下"); render(); return; }
  if (act === "hire-craftsmen") { showToast(gongbuRecruitCraftsmen(STATE, 1000)?.msg || "已募匠"); render(); return; }
  if (act === "craft-wp") { showToast(gongbuCraftWeapon(STATE, id, 1000, DATA)?.msg || "已造兵器"); render(); return; }
  if (act === "build-jz") { showToast(gongbuBuildJianzhu(STATE, id, DATA)?.msg || "已动工"); render(); return; }
  if (act === "summon-m") { const m = STATE.ministers?.find(x => x.id === id); if (m) { m.zhongcheng = Math.min(100, m.zhongcheng + 5); showToast("慰勉" + m.name); } render(); return; }
  if (act === "emp-act") { showToast(emperorAction(STATE, v)?.msg || "勤政完成"); render(); return; }
  if (act === "write-poem") { STATE.poems = STATE.poems || []; STATE.poems.push({ title: STATE.eraName + "御制诗其" + (STATE.poems.length + 1), date: formatOriginalDate(STATE) }); STATE.emperor.wenxue += 1; showToast("赋诗+1文学"); render(); return; }
  if (act === "edu-kid") { showToast(educateChild(STATE, el.dataset.id, "wenxue")?.msg || "已教导"); render(); return; }
  if (act === "set-heir") { showToast(setCrownPrince(STATE, el.dataset.id)?.msg || "已立太子"); render(); return; }
  if (act === "abdicate") { showToast(abdicateAndSucceed(STATE, el.dataset.id, DATA)?.msg || "已禅位"); render(); return; }
  if (act === "west-act") { showToast(westPalaceAction(STATE, v, DATA)?.msg || "西殿行程完成"); render(); return; }
  if (act === "dc-budget") { showToast(setDongchangBudget(STATE, id)?.msg || "东厂经费已调"); render(); return; }
  if (act === "dc-act") { showToast(dongchangAction(STATE, v, DATA)?.msg || "东厂已办"); render(); return; }
  if (act === "tl-act") { showToast(tianlaoAction(STATE, el.dataset.id, v, DATA)?.msg || "诏狱已处"); render(); return; }
  if (act === "dls-judge") { showToast(dalisiJudge(STATE, id, 0, DATA)?.msg || "大理寺已断"); render(); return; }
  if (act === "zr-act") { showToast(zongrenAction(STATE, v, DATA)?.msg || "宗人府已办"); render(); return; }
  if (act === "quiz-draw") { drawQuiz(STATE, DATA); render(); return; }
  if (act === "quiz-ans") { showToast(answerQuiz(STATE, id, DATA)?.msg || "已作答"); render(); return; }
  if (act === "visit-taihou") { showToast(visitTaihou(STATE, DATA)?.msg || "已请安"); render(); return; }
  if (act === "hold-draft") { showToast(holdSelectionDraft(STATE, DATA)?.msg || "选秀完成"); render(); return; }
  if (act === "admit-cand") { showToast(admitCandidate(STATE, el.dataset.id, DATA)?.msg || "已册封"); render(); return; }
  if (act === "gd-inv") { showToast(investigateGongdou(STATE, DATA)?.msg || "已查访"); render(); return; }
  if (act === "gd-judge") { showToast(judgeGongdou(STATE, el.dataset.id, "punish")?.msg || "已惩处"); render(); return; }
  if (act === "bed-c") { showToast(attendBedchamber(STATE, el.dataset.id, DATA)?.msg || "已召幸"); render(); return; }
  if (act === "prom-c") { showToast(promoteConsort(STATE, el.dataset.id, DATA)?.msg || "已晋位"); render(); return; }
  if (act === "cold-c") { showToast(toggleColdPalace(STATE, el.dataset.id)?.msg || "已调宫"); render(); return; }
  if (act === "hunt-start") { showToast(startHunting(STATE, DATA)?.msg || "开始围猎"); render(); return; }
  if (act === "hunt-shoot") { showToast(shootHunt(STATE, DATA)?.msg || "命中"); render(); return; }
  if (act === "capital-act") { showToast(capitalAction(STATE, v, DATA)?.msg || "出游归来"); render(); return; }
  if (act === "benji-choice") { showToast(resolvePendingBenji(STATE, id, DATA)?.msg || "本纪已裁决"); render(); return; }
});

window.__HUANG2 = {
  swapMinisterOffice, bingbuRecruit, simulateMonthEndWars, endMorningCourt, gongbuStartBuild, setTaxLevel,
  getState: () => STATE,
  setDialog: (d) => { activeDialog = d; },
  render,
  endMonthTurn: () => { endMonth(STATE, DATA); render(); },
  getDateLine: () => STATE ? formatOriginalDate(STATE) : "",
  startGame: (cfg) => startNewGame(cfg),
  goPlace: (p) => { palacePlace = p; courtSubMenu = null; hallSubMenu = null; activeDialog = null; hideToast(); render(); },
  openCourtSub: (k) => { palacePlace = "xuanzheng"; courtSubMenu = k; activeDialog = null; hideToast(); render(); },
  openHallSub: (p, k) => { palacePlace = p; hallSubMenu = k; activeDialog = null; hideToast(); render(); },
  openDialog: (d) => { if (d === "screen:jy_chuxiu") { palacePlace = "jinyuan"; hallSubMenu = "chuxiuge"; } if (d === "screen:jy_jingxin") { palacePlace = "jinyuan"; hallSubMenu = "jingxin"; } activeDialog = d; if (d === "screen:jy_chuxiu") chuxiuStep = "entry"; if (d === "screen:li_keju") kejuFlow.step = "prompt"; hideToast(); render(); },
  openKejuSpecial: () => { const gen = generateExamRolesAndEvent(STATE, DATA.m16Tables, DATA.worldgen); kejuFlow = { step: "special", roles: gen.roles, selectedIds: new Set(), eventText: gen.eventText, detailRole: null, edictText: "", page: 0 }; activeDialog = "screen:li_keju"; hideToast(); render(); },
  openKejuJinbang: () => {
    const gen = generateExamRolesAndEvent(STATE, DATA.m16Tables, DATA.worldgen);
    kejuFlow = { step: "candidates", roles: gen.roles, selectedIds: new Set([gen.roles[0]?.id]), eventText: gen.eventText, detailRole: null, edictText: "", page: 0 };
    activeDialog = "screen:li_keju";
    hideToast(); render();
  },
  openKejuEdict: () => {
    if (!kejuFlow.roles.length) {
      const gen = generateExamRolesAndEvent(STATE, DATA.m16Tables, DATA.worldgen);
      kejuFlow.roles = gen.roles;
      kejuFlow.selectedIds = new Set([gen.roles[0]?.id]);
    }
    const res = addKeJuRole(STATE, kejuFlow.roles, Array.from(kejuFlow.selectedIds), DATA.m16Tables);
    kejuFlow.edictText = res.tipText;
    kejuFlow.step = "edict";
    activeDialog = "screen:li_keju";
    hideToast(); render();
  },
  openFanshi: (stepIdx = 0) => { palacePlace = "yangxin"; activeDialog = null; fanshiFlow = { active: true, stepIdx }; hideToast(); render(); },
  closeFanshi: () => { fanshiFlow = { active: false, stepIdx: 0 }; render(); },
  openCity: (cid) => { selectedCityId = cid; activeDialog = "screen:hu_city_detail"; hideToast(); render(); },
  openMin: (mid) => { selectedMinisterId = mid; activeDialog = "screen:li_guanzhi"; hideToast(); render(); },
  hideToast,
  setSetupStep: (s) => { STATE = null; activeDialog = null; setupState.step = s; setupState.detailEmperor = null; hideToast(); render(); },
  patchSetup: (patch) => { Object.assign(setupState, patch || {}); render(); },
  openArchiveRead: () => { STATE = null; openArchive(READ_STATE); },
  openArchiveSave: () => { openArchive(SAVE_STATE); },
  openIntro: (p) => {
    if (!STATE) STATE = createInitialGame({ modeId: setupState.modeId ?? 3, difficultyId: setupState.difficultyId ?? 2, emperorCardId: setupState.emperorCardId ?? 0 }, DATA);
    palacePlace = "main"; courtSubMenu = null; hallSubMenu = null; activeDialog = null;
    introPhase = p; render();
  },
  setNeiwuTab: (t) => { neiwuTab = t || "neiwu"; activeDialog = "screen:jy_neiwu"; render(); },
  setTimeSlot: (t) => { if (STATE) { STATE.timeSlot = Number(t) || 0; render(); } },
  triggerEnemyAnim: () => {
    const factions = (STATE?.countries || []).slice(0, 4).map((c, idx) => ({ name: c.name, city: c.name, x: 22 + idx * 18, y: 26 + (idx % 2) * 28 }));
    M7.enemyAnim = { active: true, factions }; activeDialog = null; render();
  },
  acquireTreasure: (tid) => { const r = acquireTreasure(STATE, tid, DATA); render(); return r; },
  removeTreasure: (tid) => { const r = removeTreasure(STATE, tid); render(); return r; },
  getCatalogTreasure: (tid) => (DATA?.treasures?.list || []).find(t => t.id === Number(tid)) || null,
  openEnemyTurnMap: () => { palacePlace = "main"; courtSubMenu = null; hallSubMenu = null; M7.enemyAnim = { active: true, factions: (STATE.countries || []).slice(0, 5).map((c, i) => ({ name: c.name, x: 20 + i * 15, y: 25 + (i % 3) * 20 })) }; activeDialog = null; hideToast(); render(); },
  clearOverlays: () => { introPhase = null; M7.cutscene = null; M7.enemyAnim = null; activeDialog = null; render(); },
  sleepDay: () => { if (!STATE) return; const prevHuihe = STATE.huihe; sleepWholeDay(STATE, DATA); maybeAutoSave(prevHuihe); palacePlace = "main"; courtSubMenu = null; hallSubMenu = null; render(); },
  restPeriod: () => { if (!STATE) return; const prevHuihe = STATE.huihe; advanceTimeSlot(STATE, DATA); maybeAutoSave(prevHuihe); render(); },
};

boot();
