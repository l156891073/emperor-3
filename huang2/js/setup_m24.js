
// Setup wizard rendered from the original client's skins and cd_* tables (960 × 540).
import { SETUP_MODES, DIFFICULTY_LIST, CONFIRM_TABS } from "./setup_flow.js";

const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const u = n => "calc(var(--sx) * " + n + ")";
const v = n => "calc(var(--sy) * " + n + ")";
const f = n => "calc(var(--su) * " + n + ")";
const pos = (x, y, w, h, extra = "") =>
  "position:absolute;left:" + u(x) + ";top:" + v(y) + ";" +
  (w != null ? "width:" + u(w) + ";" : "") + (h != null ? "height:" + v(h) + ";" : "") + extra;

function rich(s) {
  return esc(s)
    .replace(/&lt;font color=(?:"|&quot;)?(#[0-9a-fA-F]{3,6})(?:"|&quot;)?&gt;/g, '<span style="color:$1">')
    .replace(/&lt;\/font&gt;/g, "</span>")
    .replace(/\n/g, "<br>");
}

export function renderOriginalSetup(st, DATA, portraitFor) {
  const O = DATA.setupM24;
  const step = st.step;
  if (!O || !step || step === "title") return null;
  const A = k => O.assets[k] || { src: "", w: 0, h: 0 };
  const src = k => A(k).src;
  const img = (k, x, y, w, h, cls = "", extra = "") => {
    const a = A(k);
    return '<img class="s24-img ' + cls + '" draggable="false" src="' + a.src + '" alt="" style="' +
      pos(x, y, w ?? a.w, h ?? a.h, extra) + '" />';
  };
  const bg = k => "background:url('" + src(k) + "') center/100% 100% no-repeat;";
  const btn = (cls, act, val, inner, style = "", extra = "") =>
    '<button class="s24-btn ' + cls + '" data-act="' + act + '"' +
    (val !== null && val !== undefined ? ' data-v="' + esc(val) + '"' : "") +
    ' style="' + style + '" ' + extra + '>' + inner + '</button>';
  const sr = t => '<span class="m22-sr">' + esc(t) + '</span>';
  const div = (cls, style, inner = "", extra = "") => '<div class="' + cls + '" style="' + style + '" ' + extra + '>' + inner + '</div>';

  const emps = DATA.cards?.emperors || [];
  const chosenId = st.emperorChosen ? st.emperorId : null;
  const emp = emps.find(e => e.id === st.emperorId) || emps[0] || {};
  const hist = DATA.maps?.emperorHistory?.[emp.id] || {};
  const card = c => O.cards[String(c.id)] || {};
  const mode = SETUP_MODES.find(m => m.id === st.mode) || SETUP_MODES[3];
  const omode = O.modes.find(m => m.modelName === mode.name) || O.modes[4];
  const history = st.mode === "history";

  const bigCard = c => {
    const a = card(c);
    return '<img class="s24-fill" draggable="false" src="' + (a.big || portraitFor("emp", c.id)) + '" alt="' + esc(c.name) + '" />' +
      (a.big ? "" : '<span class="s24-fallback-name">' + esc(c.name) + '</span>');
  };
  const smallCard = (c, act, extra = "") => {
    if (c.kind === 0 || O.cards[String(c.id)] && act === "s24-emperor-detail") {
      const a = card(c);
      return '<div class="emp-card s24-small ' + (st.emperorChosen && c.id === st.emperorId ? "active" : "") + '" role="button" tabindex="0" data-act="' + act + '" data-id="' + c.id + '">' +
        '<img class="s24-small-face" draggable="false" src="' + (a.small || portraitFor("emp", c.id)) + '" alt="" />' +
        (a.frame ? '<img class="s24-fill" draggable="false" src="' + a.frame + '" alt="" />' : "") +
        (a.badge ? '<img class="s24-small-badge" draggable="false" src="' + a.badge + '" alt="" />' : "") +
        '<div class="emp-card-name">' + esc(c.name) + '</div></div>';
    }
    return '<div class="emp-card s24-small s24-other ' + extra + '" role="button" tabindex="0" data-act="' + act + '" data-id="' + c.id + '">' +
      '<div class="s24-other-name">' + esc(c.name) + '</div><div class="s24-other-desc">' + esc(String(c.desc || "").slice(0, 70)) + '</div></div>';
  };

  let body = "";
  let titleKey = "";
  let title = "";
  let prev = "", next = "";

  const names = [
    st.customGuohao || hist.guohao || "燕",
    st.customNianhao || hist.nianhao || "洪武",
    st.customXing || hist.xing || "朱",
    st.zibei1 || "雅", st.zibei2 || "奋", st.zibei3 || "瑞"
  ];

  if (step === "mode") {
    titleKey = "settingUINew_title_8_png"; title = "设定 选择剧本";
    body += img("level_image1229_png", 207, 70);
    body += div("s24-mode-desc", pos(278, 128, 419, 131), rich(omode.content));
    const page = Math.max(0, Math.min(2, st.modePage || 0));
    body += '<div class="s24-mode-carousel" id="s24-mode-carousel" data-menu="mode_cards" data-page="' + page + '" style="' + pos(70, 326, 820, 150) + '">' +
      SETUP_MODES.map(m => {
        const o = O.modes.find(x => x.modelName === m.name);
        const active = st.mode === m.id;
        return btn("mode-card s24-mode " + (active ? "active" : ""), "pick-mode", m.id,
          '<img class="s24-mode-bg" src="' + src("settingUINew_27_png") + '" alt="" />' +
          '<img class="s24-fill" src="' + src(o ? o.icon : "") + '" alt="" />' +
          (active ? '<img class="s24-fill" src="' + src("settingUINew_28_png") + '" alt="" />' : "") + sr(m.name),
          "", 'aria-label="' + esc(m.name) + '" aria-pressed="' + active + '"');
      }).join("") + "</div>";
    if (page < 2) body += btn("s24-arrow", "s24-mode-page", page + 1, '<img class="s24-fill" src="' + src("setting_jiantou_png") + '" alt="" />', pos(904, 374, 42, 42), 'aria-label="更多模式"');
    if (page > 0) body += btn("s24-arrow s24-arrow-left", "s24-mode-page", page - 1, '<img class="s24-fill" src="' + src("setting_jiantou_png") + '" alt="" />', pos(20, 374, 42, 42), 'aria-label="前面的模式"');
    if (mode.id === "expert") {
      for (const [k, x] of [["setting_guide_zj_png", 375], ["setting_guide_gx_png", 490]]) {
        if (src(k)) body += img(k, x, 216);
      }
    }
    prev = "title"; next = "cards";
  }

  else if (step === "cards") {
    titleKey = "settingUINew_title_2_png"; title = "设定 本局使用的卡片";
    // CardChooseUI: scroll panel at y=22; three 243×341 cards, gap 30.
    body += img("card_bg_png", 2.5, 22);
    const xs = [79.5, 355.5, 635.5];
    const bgs = ["card_longBg_jpg", "card_huBg_jpg", "card_fengBg_jpg"];
    const acts = ["setup-step", "setup-pick-xunka", "setup-pick-feika"];
    for (let i = 0; i < 3; i++) {
      let inner = '<img class="s24-fill" src="' + src(bgs[i]) + '" alt="" />';
      if (i === 0 && chosenId !== null) inner = bigCard(emp);
      if (i > 0) {
        const selectedName = i === 1 ? (st.xunkaChosen ? st.xunkaName : "") : (st.feikaChosen ? st.feikaName : "");
        if (selectedName) inner += '<div class="s24-selected-other">' + esc(selectedName) + '</div>';
        if (history && chosenId === null)
          inner += '<img class="s24-chain" src="' + src("card_xuanzesuo_png") + '" alt="" /><img class="s24-chain-text" src="' + src("card_tishi_png") + '" alt="请选择皇帝卡" />';
      }
      body += '<div class="card-slot s24-card-slot" role="button" tabindex="0" data-act="' + acts[i] + '"' +
        (i === 0 ? ' data-v="emperor_pick"' : "") + ' style="' + pos(xs[i], 93.5, 243, 341) + '">' + inner + '</div>';
    }
    if (history && chosenId !== null && hist.buffIntro) {
      body += div("s24-history", pos(662, 0, 298, 46, bg("card_shuoming_png")), '<div>' + esc(hist.buffIntro) + '</div>');
    }
    prev = "mode"; next = "battlefield";
  }

  else if (step === "emperor_pick") {
    const kind = st.pickerKind || "emp";
    const mem = st.cardVer === "mem";
    const pages = mem ? O.jinian : O.pages;
    const dyn = pages.some(p => p.name === st.dynastyTab) ? st.dynastyTab : "全";
    const pageDef = pages.find(p => p.name === dyn) || pages[0];
    const q = (st.empSearch || "").trim();
    let list;
    if (kind === "emp") {
      list = emps.filter(e => {
        if (mem !== (Number(e.qishu) >= 3000)) return false;
        if (!pageDef.qishu.includes(Number(e.qishu))) return false;
        if (st.favOnly && !(st.favorites || []).includes(e.id)) return false;
        return !q || [e.name, e.name2, e.desc, e.desc1].some(t => String(t || "").includes(q));
      });
      list.sort((a, b) => (card(b).sort || 0) - (card(a).sort || 0) || (b.lv || 0) - (a.lv || 0) || a.id - b.id);
    } else {
      list = (DATA.cards?.xunka || []).filter(c => {
        const x = {};
        const qi = Number(x.qishu ?? c.qishu);
        if (mem !== (qi >= 3000) || !pageDef.qishu.includes(qi)) return false;
        if (Number(x.sex ?? c.sex) !== (kind === "fei" ? 1 : 0)) return false;
        return !q || [c.name, c.desc].some(t => String(t || "").includes(q));
      });
    }

    if (st.detailEmperor != null) {
      const c = emps.find(e => e.id === st.detailEmperor) || emp;
      const a = card(c);
      const h = DATA.maps?.emperorHistory?.[c.id] || {};
      body += img("new_ctj_0_1_jpg", 0, 0, 960, 540);
      body += btn("s24-detail-back", "s24-detail-back", null, '<img class="s24-fill" src="' + src("new_ctj_0_4_png") + '" alt="" />', pos(26, 9, 50, 30), 'aria-label="返回卡牌列表"');
      body += div("s24-detail-title", pos(90, 12, 200, 30), "卡牌");
      body += img("new_ctj_0_2_png", 29.5, 66.5, 354, 411);
      body += img("new_ctj_0_12_png", 57.5, 53, A("new_ctj_0_12_png").w, A("new_ctj_0_12_png").h, "s24-detail-frame");
      body += div("s24-detail-card", pos(90, 75.5, 229.5, 323), bigCard(c));
      
      const fav = (st.favorites || []).includes(c.id);
      body += btn("s24-fav-detail", "s24-favorite", c.id, '<img class="s24-fill" src="' + src(fav ? "com2_soucang1_png" : "com2_soucang0_png") + '" alt="" />', pos(29, 250, 34, 40), 'aria-label="收藏" aria-pressed="' + fav + '"');
      body += div("s24-detail-dyn", pos(31, 298, 32, 140, bg("new_ctj_0_13_png")), esc(c.name + "〡" + (c.name2 || "")));
      body += img("new_ctj_0_15_png", 27, 429, 37, 37);
      body += btn("s24-return", "pick-emp-card", c.id, "确定", pos(141, 416, 128, 34, bg("new_ctj_0_3_png")), 'data-id="' + c.id + '"');
      body += img("new_ctj_0_18_png", 388, 100);
      body += div("s24-detail-tab", pos(393, 58, 90, 43, bg("card_n_caodi_png")), "详情");
      const heading = y => img("new_ctj_0_5_png", 437.6, y, 162, 14, "", "transform:scaleX(-1);") + img("new_ctj_0_5_png", 717.5, y, 162, 14);
      body += heading(119) + div("s24-heading", pos(650, 113, 50, 26), "卡牌技能");
      body += div("s24-detail-text", pos(397, 139, 538, 240), rich((a.desc || c.desc || "") + (st.mode === "history" && (a.desc1 || c.desc1) ? "\n" + (a.desc1 || c.desc1) : "")));
      body += heading(392) + div("s24-heading", pos(650, 386, 50, 26), "卡牌说明");
      body += div("s24-detail-text", pos(401, 410, 538, 59), rich(a.intro || ""));
      return wrap(step, body);
    }

    body += img("card_n_bj_png", 0, 0, 960, 540);
    body += img("card_n_bj_png", 0, 0, 960, 540);
    body += img("card_n_fenl_png", 20, 52, 21.75, 390.75);
    body += img("card_n_sort_png", 7, 94);
    body += '<div class="s24-versions" data-menu="emp_ver" style="' + pos(143, 7, 212, 36) + '">' +
      btn(mem ? "" : "active", "emp-ver", "std", '<img class="s24-fill" src="' + src(mem ? "jinianchouka_1_png" : "jinianchouka_2_png") + '" alt="" />' + sr("标准版"), pos(0, 0, 124, 36), 'aria-label="标准版"') +
      btn(mem ? "active" : "", "emp-ver", "mem", '<img class="s24-fill" src="' + src(mem ? "jinianchouka_6_png" : "jinianchouka_5_png") + '" alt="" />' + sr("纪念版"), pos(88, 0, 124, 36), 'aria-label="纪念版"') +
      "</div>";
    body += div("", pos(787, 7, 170, 36),
      img("card_n_ssd_png", 20, 2, 145, 30) +
      '<input class="s24-search" id="inp-setup-emp-q" placeholder="名字查找" value="' + esc(st.empSearch || "") + '" style="' + pos(41, 5, 122, 27) + '" />' +
      img("card_n_ss_png", 0, 0, 32, 32));
    body += '<div class="s24-dynasty-tabs" data-tabs="emperor_dynasty" data-scroll="' + (st.tabScroll || 0) + '" style="' + pos(51, 60, 875, 48) + '">' +
      pages.map((p, i) => btn("dyn-tab s24-dyn " + (p.name === dyn ? "active" : ""), "emp-dyn", p.name, esc(p.name),
        p.name === dyn ? bg("card_n_caodi_png") : "")).join("") + "</div>";
    
    const act = kind === "emp" ? "s24-emperor-detail" : "s24-pick-other";
    body += '<div class="emp-pick-grid s24-grid" id="s24-grid" data-kind="' + kind + '" data-count="' + list.length + '" style="' + pos(160, 114, 766, 366) + '">' +
      (list.length ? list.map(c => smallCard(c, act)).join("") : '<div class="s24-empty">没有符合条件的卡牌</div>') + "</div>";
    if (kind === "emp") {
      body += '<label class="s24-fav" style="' + pos(16, 440, 144, 25) + '"><input type="checkbox" ' + (st.favOnly ? "checked" : "") +
        ' data-act="toggle-fav" /><span class="s24-check" style="' + bg(st.favOnly ? "card_n_dagou_png" : "card_n_xz_png") + '"></span>显示已收藏</label>';
    }
    body += div("s24-emp-footer", pos(0, 490, 960, 50));
    body += '<div class="setup-bottombar s24-emp-bar" data-menu="emp_pick_bar"><button class="plaque-btn primary" data-act="setup-step" data-v="cards">返回</button></div>';
    return wrap(step, body, "", "", true);
  }

  else if (step === "battlefield") {
    titleKey = "settingUINew_title_10_png"; title = "设定 战场";
    body += '<img class="s24-img" src="./img/m24/battlefield_panel.png" alt="" style="' + pos(75, 60, 810, 400) + '" />';
    body += img("set_fs_zi_png", 480 - A("set_fs_zi_png").w / 2, 80);
    const selected = st.fightSkin || 0;
    const opts = [
      { id: 0, name: "新版战场", down: "set_fs_l2_png", up: "set_fs_a2_png", bg: "set_fs_2_jpg" },
      { id: 1, name: "经典款式", down: "set_fs_l1_png", up: "set_fs_a1_png", bg: "set_fs_1_jpg" }
    ];
    opts.forEach((o, i) => {
      body += btn("s24-battle " + (selected === o.id ? "active" : ""), "s24-battle", o.id,
        '<img class="s24-fill" src="' + src(selected === o.id ? o.down : o.up) + '" alt="" />' +
        img(o.bg, 3, 27, 280, 150) + sr(o.name),
        pos(144 + i * 386, 155, 286, 180), 'aria-label="' + o.name + '" aria-pressed="' + (selected === o.id) + '"');
    });
    prev = "cards"; next = "dynasty";
  }

  else if (step === "dynasty") {
    titleKey = "settingUINew_title_5_png"; title = "设定 您的年号";
    body += img("level_image1229_big_png", 70, 44, 817, 429.5);
    const ids = ["inp-guohao", "inp-nianhao", "inp-xing", "inp-zibei1", "inp-zibei2", "inp-zibei3"];
    O.era.forEach((e, i) => {
      const x = 232 + (i % 2) * 280;
      const y = 122 + Math.floor(i / 2) * 104;
      let inner = img("shengzhi_grey_png", 0, 33, 217, 36) +
        '<label class="s24-era-label" for="' + ids[i] + '" style="' + pos(20, 0, 210, 28) + '">' + esc(e.content) + '</label>' +
        '<input class="s24-era-input" id="' + ids[i] + '" aria-label="' + esc(e.content) + '" maxlength="' + e.inputNum + '" value="' + esc(names[i]) + '" style="' + pos(20, 35, i >= 3 ? 155 : 180, 32) + '" />';
      // The original allows rolling generation names; historical dynasty, era and surname stay fixed in history mode.
      if (i >= 3 || !history)
        inner += btn("s24-dice", "s24-dice", i, '<img class="s24-fill" src="' + src("touzi_png") + '" alt="" />', pos(169, 27, 46, 42), 'aria-label="随机' + esc(e.content.replace("：", "")) + '"');
      body += div("s24-era", pos(x, y, 215, 69), inner);
    });
    prev = "battlefield"; next = "difficulty";
  }

  else if (step === "difficulty") {
    titleKey = "settingUINew_title_9_png"; title = "设定 游戏难度";
    let idx = DIFFICULTY_LIST.findIndex(d => d.id === st.difficulty);
    if (idx < 0) idx = 2;
    body += '<div class="s24-diffs" data-menu="difficulty_list" style="' + pos(222, 65, 516, 375) + '">' +
      DIFFICULTY_LIST.map((d, i) => btn("diff-btn s24-diff " + (idx === i ? "active" : ""), "pick-diff", d.id,
        '<img class="s24-diff-bg" src="' + src(idx === i ? "settingUINew_15_png" : "settingUINew_11_png") + '" alt="" />' +
        '<img class="s24-fill" src="' + src("difficulty_name_" + i + "_" + (idx === i ? 1 : 0) + "_png") + '" alt="" />' + sr(d.name),
        "", 'aria-label="' + esc(d.name) + '" aria-pressed="' + (idx === i) + '"')).join("") + "</div>";
    body += '<img class="s24-img" src="./img/m24/difficulty_panel.png" alt="" style="' + pos(689, 60, 260, 424) + '" />';
    body += div("s24-diff-title", pos(805, 82, 40, 22), "说明");
    body += div("s24-diff-notes", pos(727, 119, 189, 310), esc(O.difficulty[idx].desc).replace(/\n/g, "<br>"));
    body += '<div class="s24-punish-wrap">' +
      btn("s24-punish", "toggle-punish", null,
        '<img class="s24-fill" src="' + src("settingUINew_1_png") + '" alt="" />' +
        img(st.punishSave ? "settingUINew_16_png" : "settingUINew_10_png", 125, 6, 60, 26) +
        sr("存/读惩罚模式 " + (st.punishSave ? "已开启" : "未开启")),
        pos(740, 3, 190, 38), 'aria-label="存/读惩罚模式" aria-pressed="' + !!st.punishSave + '"') +
      "</div>";
    prev = "dynasty"; next = "assets";
  }

  else if (step === "assets" || step === "consorts") {
    const isAssets = step === "assets";
    titleKey = isAssets ? "settingUINew_title_4_png" : "settingUINew_title_13_png";
    title = isAssets ? "设定 扩展素材" : "设定 自定义夫人";
    const pick = (isAssets ? st.kuozhanSucai : st.defineFeizi) || 0;
    const labels = isAssets ? ["只要原版", "扩展素材"] : ["默认红颜", "我是男帝，设定红颜", "我是女帝，设定蓝颜"];
    const prefix = isAssets ? "setting_extension_" : "setting_custom_";
    body += div("s24-question", pos(300, 148, 360, 30, bg("settingUINew_26_png")), isAssets ? "是否要扩展玩家提供的头像素材" : "是否要自定义初始美人");
    labels.forEach((label, i) => {
      body += btn("setup-choice-opt s24-choice " + (pick === i ? "selected" : ""), isAssets ? "pick-assets" : "pick-feizi", i,
        '<img class="s24-diff-bg" src="' + src(pick === i ? "settingUINew_15_png" : "settingUINew_11_png") + '" alt="" />' +
        '<img class="s24-choice-label" src="./img/m22/' + prefix + i + "_" + (pick === i ? 1 : 0) + '_png.png" alt="" />' + sr(label),
        pos(222, 202 + i * 60, 516, 50), 'aria-label="' + label + '" aria-pressed="' + (pick === i) + '"');
    });
    if (!isAssets) body += div("s24-note", pos(0, 429, 960, 22), "仅对禁苑初始成员生效");
    prev = isAssets ? "difficulty" : "assets";
    next = isAssets ? "consorts" : "confirm";
  }

  else if (step === "confirm") {
    titleKey = "settingUINew_title_7_png"; title = "设定 确认";
    const tab = st.confirmTab || "禁苑规章";
    let p = '<img class="s24-confirm-half" src="./img/m24/confirm_panel.png" alt="" style="' + pos(0, 0, 691, 361) + '" />';
    p += '<div class="s24-confirm-tabs" data-tabs="setup_confirm" style="' + pos(53, 13, 626, 41) + '">' +
      CONFIRM_TABS.map(t => btn("s24-ctab " + (t === tab ? "active" : ""), "confirm-tab", t, esc(t),
        bg(t === tab ? "setting_yellowBtn_png" : "setting_btn0_png"))).join("") + "</div>";
    p += img("setting_yellow_line_png", 33, 52, 626, 2);
    const field = (label, value) => '<div class="s24-field"><span>' + esc(label) + '</span><b style="' + bg("setting_small_di_png") + '">' + esc(value) + '</b></div>';
    if (tab === "禁苑规章") {
      const opts = st.setupOptions || {};
      p += div("s24-rules", pos(48, 65.776, 610, 194), O.setting.map(r => {
        const on = r.attr in opts ? !!opts[r.attr] : !!r.auto;
        return btn("s24-rule", "s24-rule", r.attr,
          '<img src="' + src(on ? "newSetting_abled_png" : "newSetting_disabled_png") + '" alt="" /><b>' + esc(r.title) + '</b><span>' + esc(r.content) + '</span>',
          "", 'role="switch" aria-checked="' + on + '"');
      }).join(""));
      p += div("s24-hglist", pos(38, 267.282, 450, 65), O.hg.map((h, i) => {
        const sel = st.hgOptions && st.hgOptions[i] != null ? st.hgOptions[i] : h.auto;
        return '<div class="s24-hg"><b>' + esc(h.name) + '：</b>' + h.select.map((s, j) =>
          btn("s24-radio", "s24-hg", i + ":" + j, '<img src="' + src(sel === j ? "com1_ppyuanliang_png" : "com1_ppyuanan_png") + '" alt="" />' + esc(s), "", 'role="radio" aria-checked="' + (sel === j) + '"')
        ).join("") + "</div>";
      }).join(""));
      p += btn("s24-yellow", "s24-confirm-detail", "wedding", "子女婚庆场馆布置", pos(500, 220, 150, 32, bg("setting_yellowBtn_png")));
      p += btn("s24-yellow", "s24-confirm-detail", "palace", "宫制名称/人数设定", pos(500, 274, 150, 32, bg("setting_yellowBtn_png")));
    } else if (tab === "国家设置") {
      const di = Math.max(0, DIFFICULTY_LIST.findIndex(d => d.id === st.difficulty));
      p += div("s24-confirm-portrait", pos(49, 81, 130, 200), bigCard(emp));
      p += div("s24-fields", pos(205, 75, 450, 250),
        field("模式选择", mode.name) + field("游戏难度", DIFFICULTY_LIST[di].name) +
        field("帝王", emp.name + (emp.name2 ? " " + emp.name2 : "")) +
        field("国号", names[0]) + field("年号", names[1]) + field("姓氏", names[2]) +
        field("皇子字辈", names[3]) + field("皇孙字辈", names[4]) + field("曾孙字辈", names[5]) +
        field("战场风格", st.fightSkin ? "经典款式" : "新版战场"));
    } else if (tab === "美人设置") {
      p += div("s24-fields one", pos(65, 80, 560, 230),
        field("素材", st.kuozhanSucai ? "拓展素材" : "只要原版") +
        field("初始美人", ["默认红颜", "我是男帝，设定红颜", "我是女帝，设定蓝颜"][st.defineFeizi || 0]) +
        field("妃卡", st.feikaChosen ? st.feikaName : "历史默认后宫") +
        '<div class="s24-adult">所有后宫角色均为 18+ 成年人。</div>');
    } else {
      p += div("s24-confirm-cards", pos(75, 75, 540, 265),
        '<div>' + bigCard(emp) + '<span>' + esc(emp.name) + '</span></div>' +
        '<div><img class="s24-fill" src="' + src("card_huBg_jpg") + '" alt="" /><span>' + esc(st.xunkaChosen ? st.xunkaName : "未配置训卡") + '</span></div>' +
        '<div><img class="s24-fill" src="' + src("card_fengBg_jpg") + '" alt="" /><span>' + esc(st.feikaChosen ? st.feikaName : "未配置妃卡") + '</span></div>');
    }
    if (st.confirmDetail) {
      p += div("s24-confirm-detail", pos(80, 100, 530, 160),
        '<div>' + (st.confirmDetail === "wedding" ? "子女婚庆场馆布置：使用默认设置，进入游戏后可在禁苑调整。" : "宫制名称/人数设定：使用默认宫制，进入游戏后可在禁苑调整。") + '</div>' +
        btn("s24-yellow", "s24-confirm-detail", "", "确定", "width:" + u(100) + ";height:" + v(32) + ";" + bg("setting_yellowBtn_png")));
    }
    body += div("s24-confirm", pos(135, 90, 691, 361), p);
    prev = "consorts";
  } else return null;

  const nav = (label, act, val, primary = false) =>
    '<button class="plaque-btn' + (primary ? " primary" : "") + '" data-act="' + act + '"' + (val ? ' data-v="' + val + '"' : "") + '>' + label + '</button>';
  let bottom = "";
  if (step === "mode") bottom += nav("自定义人物", "setup-custom-char", "");
  bottom += nav("上一步", "setup-step", prev);
  bottom += step === "confirm" ? nav("开始游戏", "start-with-intro", "", true) : nav("下一步", "setup-step", next, true);
  if (step === "mode") bottom += nav("切换新版", "setup-toggle-ver", "");
  if (step === "cards") bottom += nav("模式说明", "setup-mode-info", "");
  if (step === "mode") {
    // Original mode page places custom character and version switch at opposite ends.
  }
  body += '<div class="setup-bottombar s24-bottom s24-bottom-' + step + '" data-menu="' + step + '_bar">' + bottom + '</div>';
  return wrap(step, '<div class="setup-topbar s24-top">' + img(titleKey, 480 - A(titleKey).w / 2, 9) + sr("❖ " + title + " ❖") + "</div>" + body, "", "", false);

  function wrap(s, content) {
    return '<div class="scene-stage setup-stage s24-stage s24-' + s + '" data-setup-step="' + s + '">' +
      '<img class="scene-bg-img" src="' + src("level_image1229_2_jpg") + '" alt="" />' + content + "</div>";
  }
}
