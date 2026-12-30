import { renderOriginalSetup } from "./setup_m24.js";
// Step-by-step original setup flow (play/001..016)
export const SETUP_MODES = [
  {"id": "free", "name": "自由模式", "desc": "自由玩法，随便怎么玩都可以，没有结局目标。"},
  {"id": "custom", "name": "自定义模式", "desc": "可以根据本纪解锁天命，天命可用于自定义技能，根据训卡来自定义名臣和美人，根据帝卡自定义游戏地图。"},
  {"id": "expert", "name": "专家模式", "desc": "（预先体验版）可以体验更复杂、更富有策略的游戏内容。"},
  {"id": "history", "name": "历史模式", "desc": "按照不同皇帝生成不一样的地图、皇后和剧情等，喜欢历史代入感的玩家首选。"},
  {"id": "challenge", "name": "挑战模式", "desc": "限定剧本，每个剧本有不同的设定和通关条件。"},
  {"id": "story", "name": "剧情模式", "desc": "体验不同剧本，每个剧本有不同的设定和剧情。"},
  {"id": "jinyuan", "name": "禁苑模式", "desc": "没有敌国势力，可以安心和美人平等约会、浪漫谈心的模式。"},
  {"id": "novice", "name": "菜鸟模式", "desc": "只有一半的地图据点开放，容易战争的模式。"},
  {"id": "harem", "name": "后宋模式", "desc": "敌国更厉害的版本，适合喜欢玩战争的玩家。"},
];

export const DYNASTY_TABS = [
  "全", "明", "隋唐", "宋", "金元清", "西汉", "东汉三国西晋", "战国", "春秋", "东晋十六国南北朝", "夏商周",
];

export const DIFFICULTY_LIST = [
  { id: "xuetong", name: "新手学童", notes: ["1.初始臣子、普通臣子属性+10", "2.招募名臣概率+15%", "3.外派部队不会叛乱", "4.敌方部队属性*0.8，数量*0.8", "5.突厥不会主动进攻", "6.国库银两额外增加300w"] },
  { id: "xiucai", name: "进阶秀才", notes: ["1.初始臣子、普通臣子属性+5", "2.招募名臣概率+8%", "3.外派部队不会叛乱", "4.敌方部队属性*1.1，数量*1.2", "5.突厥会在8-9年时发起进攻", "6.国库银两额外增加200w"] },
  { id: "jinshi", name: "中级进士", notes: ["1.初始臣子、普通臣子属性+0", "2.招募名臣概率+0", "3.外派部队不会叛乱", "4.敌方部队属性*1.5，数量*1.7", "5.突厥会在6-7年时发起进攻", "6.国库银两额外增加120w", "7.他国进攻我方意愿+6%", "8.月末思潮中会获得正面和负面效果", "9.我国密探任务成功率+5%，数量+3", "10.敌方密探任务成功概率-20%", "11.朝局稳定过低，将会导致敌方密探肆虐", "12.朝局稳定过低，将会导致各部门罢朝"] },
  { id: "zhuangyuan", name: "高级状元", notes: ["1.初始臣子属性-3", "2.招募名臣概率-5%", "3.外派部队忠诚过低可能叛乱", "4.敌方部队属性*1.8，数量*2.0", "5.敌国进攻意愿+12%", "6.国库银两额外增加60w"] },
  { id: "emeng", name: "噩梦难度", notes: ["1.初始臣子属性-6", "2.敌方部队属性*2.2，数量*2.5", "3.灾祸概率提升", "4.他国进攻我方意愿+20%", "5.无额外初始国库补贴"] },
  { id: "diyu", name: "地狱自虐", notes: ["1.全属性严苛修正", "2.敌方部队属性*2.8，数量*3.2", "3.天灾人祸频发，密探肆虐", "4.朝局稍有动荡即触发罢朝与叛乱"] },
];

export const CONFIRM_TABS = ["国家设置", "美人设置", "卡牌设置", "禁苑规章"];

function esc(s) {
  return String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
}

export function renderSetupWizard(setupState, DATA, portraitFor, hasSave) {
  // Original SettingUI / CardChooseUI / SettingConfirm / ChouKaUI bottom buttons.
  const labels = {
    "上一步": "./img/m22/settingUINew_8_png.png",
    "下一步": "./img/m22/settingUINew_12_png.png",
    "开始游戏": "./img/m23/settingUINew_17_png.png",
    "切换新版": "./img/m23/settingUINew_19_png.png",
    "自定义人物": "./img/m23/settingUINew_20_png.png",
    "模式说明": "./img/m23/card_moshi_png.png",
  };
  const html = renderOriginalSetup(setupState, DATA, portraitFor, hasSave) || renderSetupWizardPages(setupState, DATA, portraitFor, hasSave);
  return html.replace(/<div class="setup-bottombar([^"]*)"([^>]*)>([\s\S]*?)<\/div>/g, (whole, barcls, attrs, inner) => {
    const buttons = inner.replace(/<button class="plaque-btn([^"]*)"([^>]*)>([\s\S]*?)<\/button>/g, (b, cls, rest, content) => {
      const label = content.replace(/<[^>]+>/g, "").trim();
      const img = labels[label];
      if (!img && label !== "返回") return b;
      const cleanClass = cls.replace(/\s*m22-(prev|next)/g, "");
      const cleanRest = rest.replace(/\s*aria-label="[^"]*"/g, "");
      if (label === "返回") {
        return '<button class="plaque-btn' + cleanClass + ' setup-nav setup-nav-return" aria-label="返回"' + cleanRest + '>返回</button>';
      }
      const extra = label === "模式说明" ? " setup-nav-info" : "";
      return '<button class="plaque-btn' + cleanClass + ' setup-nav' + extra + '" aria-label="' + label + '"' + cleanRest + '><img class="setup-nav-label" src="' + img + '" alt="" /><span class="m22-sr">' + label + '</span></button>';
    });
    return '<div class="setup-bottombar setup-bottombar-orig' + barcls + '"' + attrs + '>' + buttons + '</div>';
  });
}

function renderSetupWizardPages(setupState, DATA, portraitFor, hasSave) {
  const step = setupState.step || "title";
  const emps = DATA.cards?.emperors || [];
  const selEmp = emps.find(e => e.id === setupState.emperorId) || emps[0] || { id: 2, name: "明成祖" };
  const hist = DATA.maps?.emperorHistory?.[selEmp.id] || {};
  const modeObj = SETUP_MODES.find(m => m.id === setupState.mode) || SETUP_MODES[3];

  if (step === "title") {
    return `
      <div class="scene-stage setup-stage" data-setup-step="title">
        <div class="exml-mount" data-exml="title" style="position:absolute;inset:0;"></div>
      </div>
    `;
  }

  if (step === "mode") {
    return `
      <div class="scene-stage setup-stage" data-setup-step="mode">
        <img class="scene-bg-img" src="./img/palace_noon.webp" alt="" />
        <div class="setup-topbar">❖ 设定 选择剧本 ❖</div>
        <div class="setup-scroll-box">
          <div class="scroll-desc">${esc(modeObj.desc)}</div>
          <div class="mode-carousel" data-menu="mode_cards">
            ${SETUP_MODES.map(m => `
              <button class="mode-card ${setupState.mode === m.id ? "active" : ""}" data-act="pick-mode" data-v="${m.id}">${esc(m.name)}</button>
            `).join("")}
          </div>
        </div>
        <div class="setup-bottombar" data-menu="mode_bar">
          <button class="plaque-btn" data-act="setup-custom-char">自定义人物</button>
          <button class="plaque-btn" data-act="setup-step" data-v="title">上一步</button>
          <button class="plaque-btn primary" data-act="setup-step" data-v="cards">下一步</button>
          <button class="plaque-btn" data-act="setup-toggle-ver">切换新版</button>
        </div>
      </div>
    `;
  }

  if (step === "cards") {
    return `
      <div class="scene-stage setup-stage" data-setup-step="cards">
        <img class="scene-bg-img" src="./img/xuanzheng_hall.webp" alt="" />
        <div class="setup-topbar">❖ 设定 本局使用的卡片 ❖</div>
        <div class="card-slots-row">
          <div class="card-slot active" data-act="setup-step" data-v="emperor_pick">
            <div class="slot-hdr">点击配置帝卡</div>
            <img class="portrait-lg" src="${portraitFor("emp", selEmp.id)}" alt="" />
            <div class="slot-name">${esc(selEmp.name)}</div>
            <div class="slot-sub">${esc(hist.guohao || "大明")} · ${esc(hist.nianhao || "洪武")}</div>
          </div>
          <div class="card-slot" data-act="setup-pick-xunka">
            <div class="slot-hdr">点击配置训卡</div>
            <div class="slot-name">${esc(setupState.xunkaName || (DATA.cards?.xunka?.[0]?.name || "未配置"))}</div>
            <div class="slot-sub">共 ${(DATA.cards?.xunka || []).length} 张可选</div>
          </div>
          <div class="card-slot" data-act="setup-pick-feika">
            <div class="slot-hdr">点击配置妃卡</div>
            <div class="slot-name">${esc(setupState.feikaName || (DATA.cards?.feika?.[0]?.name || "未配置"))}</div>
            <div class="slot-sub">共 ${(DATA.cards?.feika || []).length} 张可选</div>
          </div>
        </div>
        <div class="setup-bottombar" data-menu="cards_bar">
          <button class="plaque-btn" data-act="setup-step" data-v="mode">上一步</button>
          <button class="plaque-btn primary" data-act="setup-step" data-v="battlefield">下一步</button>
          <button class="plaque-btn" data-act="setup-mode-info">模式说明</button>
        </div>
      </div>
    `;
  }

  if (step === "emperor_pick") {
    const dyn = setupState.dynastyTab || "全";
    const q = (setupState.empSearch || "").trim();
    const filtered = emps.filter(e => {
      if (q && !e.name.includes(q)) return false;
      if (dyn === "全") return true;
      const d = (e.dynasty || e.chaodai || "") + e.name;
      if (dyn === "隋唐") return /隋|唐/.test(d);
      if (dyn === "金元清") return /金|元|清/.test(d);
      if (dyn === "东汉三国西晋") return /东汉|汉|三国|魏|蜀|吴|晋/.test(d);
      if (dyn === "东晋十六国南北朝") return /晋|南北|梁|陈|齐|周/.test(d);
      if (dyn === "夏商周") return /夏|商|周|秦/.test(d);
      return d.includes(dyn);
    }).slice(0, 36);
    return `
      <div class="scene-stage setup-stage" data-setup-step="emperor_pick">
        <img class="scene-bg-img" src="./img/zichen_hall.webp" alt="" />
        <div class="emp-pick-top">
          <div class="row-wrap" data-menu="emp_ver">
            <button class="btn sm ${setupState.cardVer !== "mem" ? "gold" : "ghost"}" data-act="emp-ver" data-v="std">标准版</button>
            <button class="btn sm ${setupState.cardVer === "mem" ? "gold" : "ghost"}" data-act="emp-ver" data-v="mem">纪念版</button>
          </div>
          <input class="inp" id="inp-setup-emp-q" placeholder="名字查找" value="${esc(setupState.empSearch || "")}" style="width:150px;" />
        </div>
        <div class="dynasty-tabs" data-tabs="emperor_dynasty">
          ${DYNASTY_TABS.map(t => `<button class="dyn-tab ${dyn === t ? "active" : ""}" data-act="emp-dyn" data-v="${t}">${t}</button>`).join("")}
        </div>
        <div class="emp-pick-grid">
          ${filtered.map(e => `
            <div class="emp-card ${e.id === setupState.emperorId ? "active" : ""}" data-act="pick-emp-card" data-id="${e.id}">
              <img class="portrait-sm" src="${portraitFor("emp", e.id)}" alt="" />
              <div class="emp-card-name">${esc(e.name)}</div>
            </div>
          `).join("")}
        </div>
        <div class="setup-bottombar" data-menu="emp_pick_bar">
          <label class="chk-lbl"><input type="checkbox" ${setupState.favOnly ? "checked" : ""} data-act="toggle-fav" /> 显示已收藏</label>
          <button class="plaque-btn primary" data-act="setup-step" data-v="cards">返回</button>
        </div>
      </div>
    `;
  }

  if (step === "battlefield") {
    return `
      <div class="scene-stage setup-stage" data-setup-step="battlefield">
        <img class="scene-bg-img" src="./img/map_china.webp" alt="" />
        <div class="setup-topbar">❖ 设定 战场版图 ❖</div>
        <div class="setup-scroll-box">
          <div class="p-card">
            <div>当前帝王：<b>${esc(selEmp.name)}</b> · 历史版图集：<b>${esc(hist.guohao || "默认版图")}</b></div>
            <div style="margin-top:6px;">势力分布：严格按 <code>cd_card_city</code> / <code>cd_card_country</code> 历史势力生成，敌国AI按月推进。</div>
          </div>
        </div>
        <div class="setup-bottombar" data-menu="battlefield_bar">
          <button class="plaque-btn" data-act="setup-step" data-v="cards">上一步</button>
          <button class="plaque-btn primary" data-act="setup-step" data-v="dynasty">下一步</button>
        </div>
      </div>
    `;
  }

  if (step === "dynasty") {
    const guohao = setupState.customGuohao || hist.guohao || "燕";
    const nianhao = setupState.customNianhao || hist.nianhao || "洪武";
    const xing = setupState.customXing || hist.xing || "朱";
    return `
      <div class="scene-stage setup-stage" data-setup-step="dynasty">
        <img class="scene-bg-img" src="./img/palace_noon.webp" alt="" />
        <div class="setup-topbar">❖ 设定 您的年号 ❖</div>
        <div class="setup-scroll-box dynasty-grid">
          <label>您的国号：<input class="inp" id="inp-guohao" value="${esc(guohao)}" /></label>
          <label>您的年号：<input class="inp" id="inp-nianhao" value="${esc(nianhao)}" /></label>
          <label>您的姓氏：<input class="inp" id="inp-xing" value="${esc(xing)}" /></label>
          <label>皇子的字辈：<input class="inp" id="inp-zibei1" value="${esc(setupState.zibei1 || "雅")}" /></label>
          <label>皇孙的字辈：<input class="inp" id="inp-zibei2" value="${esc(setupState.zibei2 || "奋")}" /></label>
          <label>曾孙的字辈：<input class="inp" id="inp-zibei3" value="${esc(setupState.zibei3 || "瑞")}" /></label>
        </div>
        <div class="setup-bottombar" data-menu="dynasty_bar">
          <button class="plaque-btn" data-act="setup-step" data-v="battlefield">上一步</button>
          <button class="plaque-btn primary" data-act="setup-step" data-v="difficulty">下一步</button>
        </div>
      </div>
    `;
  }

  if (step === "difficulty") {
    const diffObj = DIFFICULTY_LIST.find(d => d.id === setupState.difficulty) || DIFFICULTY_LIST[2];
    return `
      <div class="scene-stage setup-stage" data-setup-step="difficulty">
        <img class="scene-bg-img" src="./img/palace_noon.webp" alt="" />
        <div class="setup-topbar">
          <span>❖ 设定 游戏难度 ❖</span>
          <button class="btn sm ${setupState.punishSave ? "gold" : "ghost"}" data-act="toggle-punish">存/读惩罚模式 ${setupState.punishSave ? "已开启" : "未开启"}</button>
        </div>
        <div class="diff-layout">
          <div class="diff-list" data-menu="difficulty_list">
            ${DIFFICULTY_LIST.map(d => `
              <button class="diff-btn ${setupState.difficulty === d.id ? "active" : ""}" data-act="pick-diff" data-v="${d.id}">${d.name}</button>
            `).join("")}
          </div>
          <div class="diff-notes">
            <div class="diff-notes-hdr">说明</div>
            ${diffObj.notes.map(n => `<div class="diff-note-line">${esc(n)}</div>`).join("")}
          </div>
        </div>
        <div class="setup-bottombar" data-menu="difficulty_bar">
          <button class="plaque-btn" data-act="setup-step" data-v="dynasty">上一步</button>
          <button class="plaque-btn primary" data-act="setup-step" data-v="assets">下一步</button>
        </div>
      </div>
    `;
  }

  if (step === "assets" || step === "consorts") {
    // skins.ui.SettingUI, state defineFeiZi; skins.ui.DifficultItemNew
    const isAssets = step === "assets";
    const pick = (isAssets ? setupState.kuozhanSucai : setupState.defineFeizi) || 0;
    const labels = isAssets ? ["只要原版", "扩展素材"] : ["默认红颜", "我是男帝，设定红颜", "我是女帝，设定蓝颜"];
    const prefix = isAssets ? "setting_extension_" : "setting_custom_";
    const title = isAssets ? "设定 扩展素材" : "设定 自定义夫人";
    const art = "./img/m22/";
    const options = labels.map((label, i) =>
      '<button class="setup-choice-opt ' + (pick === i ? "selected" : "") + '" data-act="' + (isAssets ? "pick-assets" : "pick-feizi") + '" data-v="' + i + '" aria-pressed="' + (pick === i) + '">' +
      '<img src="' + art + prefix + i + "_" + (pick === i ? 1 : 0) + '_png.png" alt="" /><span class="m22-sr">' + label + '</span></button>'
    ).join("");
    return '<div class="scene-stage setup-stage setup-choice-stage m22-setup" data-setup-step="' + step + '">' +
      '<img class="scene-bg-img" src="' + art + 'level_image1229_2_jpg.jpg" alt="" />' +
      '<div class="setup-topbar"><img class="m22-title" src="' + art + (isAssets ? "settingUINew_title_4_png" : "settingUINew_title_13_png") + '.png" alt="' + title + '" /><span class="m22-sr">❖ ' + title + ' ❖</span></div>' +
      '<div class="setup-choice-wrap"><div class="setup-choice-q">' + (isAssets ? "是否要扩展玩家提供的头像素材" : "是否要自定义初始美人") + '</div>' +
      '<div class="m22-options">' + options + '</div>' +
      (isAssets ? "" : '<div class="setup-choice-note">仅对禁苑初始成员生效</div>') + '</div>' +
      '<div class="setup-bottombar" data-menu="' + step + '_bar">' +
      '<button class="plaque-btn m22-prev" aria-label="上一步" data-act="setup-step" data-v="' + (isAssets ? "difficulty" : "assets") + '"><span class="m22-sr">上一步</span></button>' +
      '<button class="plaque-btn primary m22-next" aria-label="下一步" data-act="setup-step" data-v="' + (isAssets ? "consorts" : "confirm") + '"><span class="m22-sr">下一步</span></button>' +
      '</div></div>';
  }

  // step === "confirm" (play/012_confirm_setup.png)
  const cTab = setupState.confirmTab || "禁苑规章";
  return `
    <div class="scene-stage setup-stage" data-setup-step="confirm">
      <img class="scene-bg-img" src="./img/palace_noon.webp" alt="" />
      <div class="setup-topbar">❖ 设定 确认 ❖</div>
      <div class="setup-scroll-box">
        <div class="row-wrap" data-tabs="setup_confirm" style="margin-bottom:8px;">
          ${CONFIRM_TABS.map(t => `<button class="btn sm ${cTab === t ? "gold" : "ghost"}" data-act="confirm-tab" data-v="${t}">${t}</button>`).join("")}
        </div>
        <div class="p-card">
          ${cTab === "国家设置" ? `剧本：<b>${esc(modeObj.name)}</b> · 帝王：<b>${esc(selEmp.name)}</b> · 难度：<b>${esc(DIFFICULTY_LIST.find(d=>d.id===setupState.difficulty)?.name || "中级进士")}</b>`
            : cTab === "美人设置" ? `初始皇后：${esc(hist.empress || "待册封")} · 全部后宫角色均为 18+ 成年设定。`
            : cTab === "卡牌设置" ? `帝卡：${esc(selEmp.name)} · 训卡：${esc(setupState.xunkaName || "默认名臣")} · 妃卡：${esc(setupState.feikaName || "历史后宫")}`
            : `<div class="rule-rows">
                <label><input type="checkbox" checked /> 冷宫太妃 开启后，初始冷宫内将会存在前朝太妃</label>
                <label><input type="checkbox" /> 宫斗剧情升级 开启后，美人们会在禁苑开启更激烈的宫斗</label>
                <label><input type="checkbox" /> 子女养成升级 开启后，将体会更具参与感的养成</label>
                <label><input type="checkbox" /> 流言功能 开启后，将会有流言传入宫中</label>
              </div>`}
        </div>
      </div>
      <div class="setup-bottombar" data-menu="confirm_bar">
        <button class="plaque-btn" data-act="setup-step" data-v="consorts">上一步</button>
        <button class="plaque-btn primary" data-act="start-with-intro">开始游戏</button>
      </div>
    </div>
  `;
}

export function renderFangZhenCarousel(STATE, DATA, isIntro = false) {
  const list = DATA?.sectionAOrig?.fangzhen || [];
  if (!STATE._fzSel) STATE._fzSel = list.length ? [list[0].id] : [];
  const selIds = STATE._fzSel;
  const page = Math.max(0, Math.min(Math.max(0, list.length - 5), Number(STATE._fzPage || 0)));
  const visible = list.slice(page, page + 5);
  const detailId = STATE._fzDetailId;
  const detailItem = detailId != null ? list.find(x => x.id === detailId) : null;
  const selNames = list.filter(x => selIds.includes(x.id)).map(x => x.name);
  const GJFZ = "./img/m39/gjfz/";

  // 015_national_policy_detail.png: dark full-width translucent band, book on left, white text on right, gjfz_back_png bottom-left
  if (detailItem) {
    return `
      <div class="modal-backdrop" style="background:transparent;">
        <div data-dialog="intro_policy" data-fz-view="detail" style="position:absolute;left:0;right:0;top:13%;height:73%;background:rgba(10,8,6,0.86);border-top:1.5px solid #9a8150;border-bottom:1.5px solid #9a8150;font-family:var(--font-serif,serif);color:#fff;display:flex;flex-direction:column;justify-content:space-between;padding:24px 40px 20px;box-sizing:border-box;">
          <div style="display:flex;gap:34px;align-items:flex-start;flex:1;overflow:hidden;">
            <div style="flex:0 0 132px;display:flex;flex-direction:column;align-items:center;">
              <img src="${GJFZ}${esc(detailItem.icon || "gjfz_img5_png")}.png" alt="${esc(detailItem.name)}" style="width:128px;height:198px;object-fit:contain;filter:drop-shadow(0 6px 14px rgba(0,0,0,0.75));" />
            </div>
            <div style="flex:1;font-size:15px;line-height:1.85;white-space:pre-line;overflow:auto;max-height:290px;color:#f4eee0;padding-top:4px;">${esc(detailItem.desc)}</div>
          </div>
          <div style="display:flex;align-items:center;justify-content:flex-start;">
            <button type="button" data-act="fz-back" style="background:none;border:none;cursor:pointer;padding:0;display:flex;align-items:center;gap:4px;color:#f5d98e;font-family:var(--font-serif,serif);font-size:14px;font-weight:700;">
              <img src="${GJFZ}gjfz_back_png.png" alt="返回" style="height:28px;width:auto;display:block;" /><span style="position:absolute;width:1px;height:1px;overflow:hidden;">返回</span>
            </button>
          </div>
        </div>
      </div>
    `;
  }

  // 014_national_policy.png: dark full-width translucent band over palace scene, 已选方针 top-left, 国家方针 top-center, 5 standing books with 查看详情 below, page dots, 确定➤ bottom-right
  const pageCount = Math.max(1, list.length - 4);
  return `
    <div class="modal-backdrop" style="background:transparent;">
      <div data-dialog="intro_policy" data-fz-view="carousel" style="position:absolute;left:0;right:0;top:13%;height:73%;background:rgba(10,8,6,0.84);border-top:1.5px solid #9a8150;border-bottom:1.5px solid #9a8150;font-family:var(--font-serif,serif);color:#f3e5c3;display:flex;flex-direction:column;justify-content:space-between;padding:12px 26px 14px;box-sizing:border-box;">
        <div style="position:relative;height:44px;display:flex;align-items:center;justify-content:center;">
          <div style="position:absolute;left:0;top:0;font-size:13px;line-height:1.45;color:#e6d6b0;">
            <div>已选方针</div>
            ${selNames.map(n => `<div>${esc(n)}</div>`).join("")}
          </div>
          <div style="position:relative;width:420px;height:36px;background:url(${GJFZ}gjfz_zidi_png.png) center/100% 100% no-repeat;display:flex;align-items:center;justify-content:center;">
            <img src="${GJFZ}gjfz_zi_png.png" alt="国家方针" style="height:26px;width:auto;" />
            <span style="position:absolute;width:1px;height:1px;overflow:hidden;">国家方针</span>
          </div>
        </div>

        <div style="display:flex;align-items:center;justify-content:center;gap:14px;flex:1;padding:6px 0;">
          <button type="button" data-act="fz-page" data-v="prev" style="background:none;border:none;color:#d6bc82;font-size:28px;cursor:pointer;padding:0 4px;opacity:${page > 0 ? 1 : 0.3};">‹</button>
          <div style="display:flex;align-items:center;justify-content:space-between;gap:22px;flex:1;max-width:860px;">
            ${visible.map(p => {
              const checked = selIds.includes(p.id);
              return `
              <div data-fz-card="${p.id}" style="position:relative;width:146px;height:224px;display:flex;flex-direction:column;align-items:center;justify-content:center;cursor:pointer;filter:${checked ? "drop-shadow(0 0 12px rgba(248,224,142,0.95))" : "drop-shadow(0 4px 10px rgba(0,0,0,0.65))"};">
                <button type="button" data-act="fz-toggle" data-v="${p.id}" style="background:none;border:none;padding:0;cursor:pointer;width:142px;height:218px;position:relative;">
                  <img src="${GJFZ}${esc(p.icon || "gjfz_img5_png")}.png" alt="${esc(p.name)}" style="width:100%;height:100%;object-fit:contain;display:block;" />
                  <span style="position:absolute;width:1px;height:1px;overflow:hidden;">${esc(p.name)}</span>
                </button>
                <button type="button" data-act="fz-detail" data-v="${p.id}" style="position:absolute;bottom:14px;left:50%;transform:translateX(-50%);background:none;border:none;padding:0;cursor:pointer;">
                  <img src="${GJFZ}gjfz_kan_png.png" alt="查看详情" style="height:26px;width:auto;display:block;" />
                  <span style="position:absolute;width:1px;height:1px;overflow:hidden;">查看详情</span>
                </button>
              </div>`;
            }).join("")}
          </div>
          <button type="button" data-act="fz-page" data-v="next" style="background:none;border:none;color:#d6bc82;font-size:28px;cursor:pointer;padding:0 4px;opacity:${page < list.length - 5 ? 1 : 0.3};">›</button>
        </div>

        <div style="position:relative;height:36px;display:flex;align-items:center;justify-content:center;">
          <div style="display:flex;align-items:center;gap:18px;">
            ${Array.from({ length: Math.min(5, pageCount) }, (_, i) => `
              <img src="${GJFZ}${i === page ? "gjfz_select1_png.png" : "gjfz_select0_png.png"}" alt="" style="width:12px;height:12px;" />
            `).join("")}
          </div>
          <div style="position:absolute;right:10px;bottom:0;display:flex;align-items:center;gap:10px;">
            <button type="button" data-act="fz-sure" data-v="${isIntro ? "intro" : "game"}" style="background:none;border:none;padding:0;cursor:pointer;position:relative;">
              <img src="${GJFZ}gjfz_queding_png.png" alt="确定" style="height:30px;width:auto;display:block;" />
              <span style="position:absolute;width:1px;height:1px;overflow:hidden;">确定</span>
            </button>
            ${isIntro ? "" : `<button type="button" data-act="close-dialog" style="background:none;border:1px solid #9a8150;color:#f3e5c3;padding:3px 10px;font-size:12px;cursor:pointer;">关闭</button>`}
          </div>
        </div>
      </div>
    </div>
  `;
}

export function renderIntroOverlay(introPhase, STATE, DATA, portraitFor) {
  if (introPhase === "story") {
    return `
      <div class="modal-backdrop">
        <div class="exml-mount" data-exml="intro_story" style="position:absolute;inset:0;"></div>
      </div>
    `;
  }
  if (introPhase === "policy") {
    return renderFangZhenCarousel(STATE, DATA, true);
  }
  if (introPhase === "chars") {
    // 016_initial_characters.png: PresetRoleConfirmUI.exml + real presetRoleConfirmUI_* sprites over in-game palace
    const ministers = (STATE?.ministers || []).slice(0, 6);
    const consorts = (STATE?.harem?.consorts || []).filter(c => (c.age || 18) >= 18).slice(0, 4);
    const taihouName = STATE?.harem?.taihou?.name || STATE?.taihou?.name || "马大脚";
    const worldRoles = ministers.slice(1, 5);

    const plaque = (name) => `
      <div style="width:28px;height:102px;background:url(./img/m40/prc/presetRoleConfirmUI_4_png.png) center/100% 100% no-repeat;display:flex;align-items:center;justify-content:center;writing-mode:vertical-rl;font-size:13px;font-weight:700;color:#f4dfaa;letter-spacing:1.5px;flex-shrink:0;">${esc(name)}</div>
    `;
    const roleCard = (desc, typeName, bodyHtml, loc, removable = false) => `
      <div style="position:relative;width:214px;height:138px;background:url(./img/m40/prc/presetRoleConfirmUI_10_png.png) center/100% 100% no-repeat;box-sizing:border-box;">
        ${removable ? `<img src="./img/m40/prc/presetRoleConfirmUI_3_png.png" alt="✕" style="position:absolute;top:-5px;right:-5px;width:26px;height:26px;cursor:pointer;z-index:2;" />` : ""}
        <div style="position:absolute;left:7px;top:0;bottom:20px;width:15px;display:flex;align-items:center;justify-content:center;writing-mode:vertical-rl;font-size:11px;color:#f0e8cf;letter-spacing:1px;">${esc(desc)}</div>
        <div style="position:absolute;left:25px;top:0;bottom:20px;width:19px;display:flex;align-items:center;justify-content:center;writing-mode:vertical-rl;font-size:16px;font-weight:700;color:#f5d998;letter-spacing:2px;">${esc(typeName)}</div>
        <div style="position:absolute;left:52px;top:4px;right:12px;height:104px;display:flex;align-items:center;gap:2px;overflow:hidden;">${bodyHtml}</div>
        <div style="position:absolute;left:0;right:0;bottom:4px;display:flex;align-items:center;justify-content:center;gap:4px;font-size:11px;color:#e6d3aa;">
          <img src="./img/m40/prc/presetRoleConfirmUI_8_png.png" alt="" style="width:10px;height:13px;" />
          <span>${esc(loc)}</span>
        </div>
      </div>
    `;

    return `
      <div class="modal-backdrop" style="background:rgba(6,4,3,0.85);">
        <div data-dialog="intro_chars" style="position:absolute;inset:0;font-family:var(--font-serif,serif);color:#f5e4bc;display:flex;flex-direction:column;justify-content:space-between;box-sizing:border-box;">
          <div style="position:relative;height:38px;background:url(./img/m40/prc/presetRoleConfirmUI_1_png.png) center/100% 100% no-repeat;display:flex;align-items:center;justify-content:center;">
            <img src="./img/m40/prc/presetRoleConfirmUI_6_png.png" alt="确认初始人物" style="height:26px;object-fit:contain;" />
            <img src="./img/m40/prc/presetRoleConfirmUI_5_png.png" alt="您可以关闭不需要初始携带的人物" style="position:absolute;right:24px;height:14px;object-fit:contain;" />
          </div>

          <div style="display:grid;grid-template-columns:repeat(4,214px);gap:16px 20px;justify-content:center;padding:18px 24px;flex:1;align-content:start;">
            ${roleCard("您的母亲", "太后", plaque(taihouName), "禁苑-慈宁宫", false)}
            ${roleCard("您父亲的知己", "太妃", `<div style="flex:1;display:flex;align-items:center;justify-content:center;"><img src="./img/m40/prc/presetRoleConfirmUI_7_png.png" alt="随机人物若干" style="height:14px;object-fit:contain;" /></div>`, "禁苑-冷宫静心苑", false)}
            ${roleCard("您的知己", "佳丽", (consorts.length ? consorts : [{ name: "徐妙云" }]).slice(0, 4).map(c => plaque(c.name)).join(""), "禁苑-金龙殿", false)}
            ${roleCard("您的臣子", "前朝大臣", (ministers.length ? ministers.slice(0, 1) : [{ name: "解缙" }]).map(m => plaque(m.name)).join(""), "上朝-宣政殿", false)}
            ${roleCard("您自定义角色", "原创角色", (ministers[1] ? plaque(ministers[1].name) : plaque("方坚")), "上朝-宣政殿", true)}
            ${roleCard("水驿占用角色", "世界角色", (worldRoles.length ? worldRoles : [{ name: "朱升" }]).slice(0, 4).map(m => plaque(m.name)).join(""), "驿站-水驿", true)}
          </div>

          <div style="display:flex;justify-content:center;padding-bottom:28px;">
            <button type="button" data-act="intro-next" data-v="done" style="width:136px;height:36px;background:url(./img/m40/prc/new_ctj_0_3_png.png) center/100% 100% no-repeat;border:none;color:#2b1a0c;font-family:var(--font-serif,serif);font-size:16px;font-weight:800;cursor:pointer;letter-spacing:2px;">确定</button>
          </div>
        </div>
      </div>
    `;
  }
  return "";
}
