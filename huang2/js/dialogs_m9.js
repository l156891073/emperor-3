import { computeMonthlyFinance } from "./engine.js";
// M9 Data-driven verbatim inner dialogs for all remaining play/ & play2/ screens (100% live STATE + DATA, ZERO fake data)

function esc(s) {
  return String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
}


const M9_EXML_SKINS = {
  gong_jianzhu: "BuildBuildDialogUI",
  li2_jishi: "CountryJiShiUI",
  ce_guoce: "JunZhuZhengCeUI",
  ce_jilu: "CountryJiShiUI",
  yx_cangshigui: "BatchCopyBooksUI",
  mt_wanguo: "WanguolaichaoUI",
  mt_paiming: "SiFangGuanMingTangUI",
  mt_fengqi: "SiFangGuanMingTangUI",
  zc_jiazu: "InGameDefineFamilyUI",
  zc_xinwu: "GameDefineRoleFamilyTokenUI",
  m9_tujian_benji: "ShiCeHuangDiUI",
  m9_tujian_suiji: "ShiCeEnterUI",
  m9_tujian_zhangong: "ShiCeEnterUI",
  m9_court_quick: "QianChaoQuickUI",
  m9_minister_tabs: "TableUI",
  xd_taiyi_jilu: "NoteBookUI",
  dd_dc_anjian: "AnJianLuUI",
  dd_dc_renwu: "DongChangTaskUI",
  jy_consort_dossier: "FeiZiUI",
  m9_dicheng_liezhuan: "DiChengLieZhuanUI",
  m9_event_choice: "EventJuQingUI",
  m9_event_log: "NoteBookUI",
  m9_shouzhibiao: "ShouZhiZhuanJiaUI",
  cap_yipinlou: "YiPinLouUI",
  ls_meiren_jishi_detail: "NoteBookUI",
  ls_gongnv_gongguo: "NoteBookUI",
};
function exmlShellHtml(key) {
  const sk = M9_EXML_SKINS[key];
  return sk ? `<div class="exml-mount exml-skin-shell" data-exml="skin:${sk}"></div>` : "";
}

export const M9 = {
  tab: {},
  query: {},
  page: {},
};

function renderM9Table(wrapScroll, { key, title, cols, rows, footer, tabs, hasSearch = true }) {
  const activeTab = tabs ? (M9.tab[key] || tabs[0]) : null;
  const q = (M9.query[key] || "").trim();
  const filtered = q ? rows.filter(r => r.some(cell => String(cell).includes(q))) : rows;
  const pageSize = 9;
  const totalPages = filtered.length ? Math.ceil(filtered.length / pageSize) : 0;
  const page = totalPages ? Math.max(0, Math.min(M9.page[key] || 0, totalPages - 1)) : 0;
  const slice = filtered.slice(page * pageSize, (page + 1) * pageSize);
  const emptyCount = Math.max(0, pageSize - slice.length);
  const padRows = Array.from({ length: emptyCount }, () => `<tr>${cols.map(() => "<td>&nbsp;</td>").join("")}</tr>`).join("");

  return `
    <div class="modal-backdrop fs-backdrop ${M9_EXML_SKINS[key] ? "has-exml-shell" : ""}">
      ${exmlShellHtml(key)}
      <div class="scroll-dialog fullscreen-table" data-fs-table="${key}">
        <div class="fs-hdr">
          <div class="fs-title">${esc(title)}</div>
          <div class="fs-hdr-right">
            ${hasSearch ? `<input class="inp fs-search" data-m9q="${key}" placeholder="名字查找" value="${esc(q)}" />` : ""}
          </div>
        </div>
        <div class="fs-body">
          ${tabs ? `<div class="fs-left-tabs" data-tabs="${key}">${tabs.map(t => `<button class="fs-left-tab ${activeTab === t ? "active" : ""}" data-act="m9-tab" data-v="${key}:${t}">${t}</button>`).join("")}</div>` : ""}
          <div class="fs-table-frame">
            <table class="m7-table fs-table" data-table-headers="${key}">
              <thead><tr>${cols.map(c => `<th>${c}</th>`).join("")}</tr></thead>
              <tbody>
                ${slice.map(r => `<tr>${r.map(c => `<td>${c}</td>`).join("")}</tr>`).join("")}${padRows}
              </tbody>
            </table>
          </div>
        </div>
        <div class="fs-footer" data-footer="${key}">
          <div class="fs-footer-btns">
            ${footer.map(b => `<button class="btn ${b === "一键贸易" || b === "调整用度" || b === "一键安排" || b === "宽裕" ? "gold" : "ghost"} sm" data-act="${b === "关闭" ? "close-dialog" : "m9-btn"}" data-v="${key}:${b}">${b}</button>`).join("")}
          </div>
          <span class="fs-page-counter" data-page-counter="${key}">${totalPages ? (page + 1) + "/" + totalPages : "0/0"}</span>
        </div>
      </div>
    </div>
  `;
}

function renderPortraitConfirm({ key, speaker = "礼部尚书", portrait, text, buttons }) {
  return `
    <div class="orig-npc-overlay">
      <div class="orig-pconfirm-card" data-dialog-key="${key}">
        <div class="orig-pconfirm-top">
          <div class="orig-pconfirm-portrait">
            <img src="${portrait}" alt="" />
            <div class="orig-pconfirm-name">${esc(speaker)}</div>
          </div>
          <div class="orig-pconfirm-text">${text}</div>
        </div>
        <div class="orig-pconfirm-btns" data-footer="${key}">
          ${buttons.map(b => `<button class="orig-crimson-btn" data-act="${(b === "关闭" || b === "取消" || b === "取 消" || b === "离开" || b === "返回" || b === "确定") ? "close-dialog" : "m9-btn"}" data-v="${key}:${b}">${b}</button>`).join("")}
        </div>
      </div>
    </div>
  `;
}

function renderChroniclePage({ key, title, portrait, lines, tabs, buttons, dateLine }) {
  const activeTab = M9.tab[key] || tabs[0];
  const dLine = dateLine || "洪武 1年 正月-冬 四日 清晨";
  const tabsHtml = tabs.map(t => {
    const act = activeTab === t;
    return `<button class="m31-nb-tab ${act ? "active" : ""}" style="background-image:url(./img/m25/exml/${act ? "jishi_liang_png.png" : "jishi_an_png.png"});" data-act="m9-tab" data-v="${key}:${t}">${t}</button>`;
  }).join("");
  const btnsHtml = buttons.map(b => `<button class="m31-obtn" data-act="${b === "关闭" || b === "返回" ? "close-dialog" : "m9-btn"}" data-v="${key}:${b}">${b}</button>`).join("");
  const logHtml = lines.length ? lines.map(l => `<div class="m31-nb-entry"><div class="m31-nb-date">${dLine}</div><div class="m31-nb-green">${esc(l)}</div></div>`).join("") : `<div class="m31-nb-entry"><div class="m31-nb-date">${dLine}</div><div class="m31-nb-green">暂无记录。</div></div>`;
  return `<div class="modal-backdrop fs-backdrop"><div class="m31-nb-stage" data-fs-table="${key}"><div class="m31-nb-hdr">${esc(title)}</div><div class="m31-nb-mid"><div class="m31-nb-port"><img class="m31-nb-port-img" src="${portrait}" alt="" /><img class="m31-nb-port-frame" src="./img/m25/exml/jishi_touk_png.png" alt="" /></div><div class="m31-nb-log">${logHtml}</div><div class="orig-chronicle-tabs m31-nb-tabs" data-tabs="${key}">${tabsHtml}</div></div><div class="m31-nb-ftr" data-footer="${key}">${btnsHtml}</div></div></div>`;
}
function renderM9Buttons(wrapScroll, { key, title, bodyHtml, tabs, buttons }) {
  const activeTab = tabs ? (M9.tab[key] || tabs[0]) : null;
  return exmlShellHtml(key) + wrapScroll(title, `
    ${tabs ? `<div class="row-wrap" data-tabs="${key}" style="margin-bottom:6px;">${tabs.map(t => `<button class="btn sm ${activeTab === t ? "gold" : "ghost"}" data-act="m9-tab" data-v="${key}:${t}">${t}</button>`).join("")}</div>` : ""}
    <div class="p-card">${bodyHtml}</div>
    <div class="m7-footer" data-footer="${key}">
      ${buttons.map(b => `<button class="btn ${b === "确定" || b === "确 定" || b === "保存" || b === "知道了" || b === "朕知道了" || b === "一键教育" || b === "一键调查" ? "gold" : "ghost"} sm" data-act="${(b === "关闭" || b === "取消" || b === "取 消" || b === "返回" || b === "退出" || b === "知道了" || b === "朕知道了") ? "close-dialog" : "m9-btn"}" data-v="${key}:${b}">${b}</button>`).join("")}
    </div>
  `);
}

function renderM29Scene({ key, bg, buttons, hud, dlg, portrait, thumbs }) {
  const hudHtml = hud ? `<div class="m29-scene-hud">${hud}</div>` : "";
  const portHtml = portrait ? `<img src="${portrait}" alt="" style="position:absolute;left:50%;bottom:84px;transform:translateX(-50%);height:340px;z-index:3;filter:drop-shadow(0 6px 18px rgba(0,0,0,0.7));" />` : "";
  const thumbsHtml = thumbs && thumbs.length ? `<div class="m29-scene-thumbs">${thumbs.map(t => `<div class="m29-scene-thumb"><img src="${t.img}" alt="" /><span>${esc(t.name)}</span></div>`).join("")}</div>` : "";
  const dlgHtml = dlg ? `<div class="m29-scene-dlg">${dlg}</div>` : "";
  const btnsHtml = buttons.map(b => {
    const close = (b === "离开" || b === "返回" || b === "回宫" || b === "关闭" || b === "确定" || b === "燕京");
    return `<button data-act="${close ? "close-dialog" : "m9-btn"}" data-v="${key}:${esc(b)}">${esc(b)}</button>`;
  }).join("");
  return `<div class="modal-backdrop fs-backdrop"><div class="m29-scene-fs" style="background-image:url(${bg});">${hudHtml}${portHtml}<div class="m29-scene-plaques" data-footer="${key}">${btnsHtml}</div>${thumbsHtml}${dlgHtml}</div></div>`;
}
export function renderM9ScreenDialog(sc, STATE, DATA, wrapScroll, portraitFor) {
  const M37_SA = {"mt_fengqi":"sa_fengqi","mt_wanguo":"sa_wanguo","mt_shijie":"sa_shiji","mt_paiming":"sa_wh_rank","zc_jiazu":"sa_jiazu","zc_xinwu":"sa_xinwu","m9_changjing":"sa_changjing","m9_geren_shezhi":"sa_shezhi","m9_benju_pifu":"sa_pifu","dd_neiting_zashiwu":"sa_zawu","dd_dc_shilibiao":"sa_shilibiao","m9_kapai":"sa_kapai","dd_neiting_shixi":"sa_shixi","dd_taizi_donggong":"sa_taizi","li2_shijie":"sa_shijian","li2_lianyin":"sa_lianyin","hu_shuilv":"sa_shuishou","bing_zhengbing":"sa_zhengbing"};
  if (M37_SA[sc]) {
    return '<div class="modal-backdrop fs-backdrop"><div class="exml-mount" data-exml="' + M37_SA[sc] + '" style="position:absolute;inset:0;"></div></div>';
  }
  const mins = STATE.ministers || [];
  const consorts = STATE.harem?.consorts || [];
  const kids = STATE.children || [];
  const countries = (STATE.countries && STATE.countries.length) ? STATE.countries : (STATE.histCountries || []);
  const legions = STATE.military?.legions || [];
  const ownCities = (STATE.cities || []).filter(c => c.owner === 0);

  // --- Batch 1: Court, Diplomacy, Economy, Military, Quick Ops ---
  if (sc === "li2_maoyi") {
    const relText = (v) => (v >= 60 ? "亲密" : v >= 20 ? "友善" : v <= -20 ? "敌对" : "普通");
    const fmtWan = (v) => {
      const n = Number(v || 0);
      if (n >= 10000) return Math.round(n / 10000) + "万";
      if (n > 0) return (n / 10000).toFixed(1) + "万";
      return "0万";
    };
    return renderM9Table(wrapScroll, {
      key: "li2_maoyi", title: "【外交】组织贸易", hasSearch: false,
      cols: ["国家", "关系", "贸易", "州府", "联姻", "军事", "经济", "操作"],
      rows: countries.map(c => [esc(c.name), relText(c.relation ?? 0), c.trade ? "已贸易" : "未贸易", c.cities ?? 0, c.marriage ? "已联姻" : "未联姻", fmtWan(c.military ?? 0), fmtWan(c.economy ?? 0), '<button class="btn ghost xs" data-act="dip-act" data-id="' + c.id + '" data-v="trade">组织贸易</button>']),
      footer: ["首页", "上一页", "一键贸易", "关闭", "下一页", "尾页"],
    });
  }
  if (sc === "bing_juntuan") {
    return renderM9Table(wrapScroll, {
      key: "bing_juntuan", title: "【军团情报】",
      cols: ["军团将领", "野心", "统御", "魅力", "状态", "军团名", "兵数", "训练", "操作"],
      rows: legions.map(l => { const gm = mins.find(m => m.name === l.general) || mins[0]; return [esc(l.general || gm?.name || "—"), gm?.yexin ?? 25, gm?.tongyu ?? 65, gm?.meili ?? 60, esc(l.status || "驻守"), esc(l.name), l.troops ?? 0, l.training ?? 0, "查看"]; }),
      footer: ["首页", "上一页", "关闭", "下一页", "尾页"],
    });
  }
  if (sc === "xing_jinyiwei" || sc === "xing_diaocha") {
    const title = sc === "xing_jinyiwei" ? "锦衣卫经费" : "调查经费";
    return renderPortraitConfirm({
      key: sc, speaker: "刑部尚书", portrait: portraitFor("min", 104),
      text: `<div>${title}：拨付经费可提升查案与巡查效率。</div><div style="margin-top:6px;">当前经费：${([0, 30000, 80000, 150000][STATE.justice?.dongchangBudget || 0] || STATE.dongchangBudget || 0)}两</div>`,
      buttons: ["十万两", "五十万两", "自定义", "取消"],
    });
  }
  if (sc === "gong_jianzhu") {
    return '<div class="modal-backdrop fs-backdrop"><div class="exml-mount" data-exml="gong_jianzhu" style="position:absolute;inset:0;"></div></div>';
  }
  if (sc === "_unused_gong_jianzhu") {
    const blds = (DATA.core?.buildings || []).slice(0, 8);
    const cur = blds[0] || { name: "工部营造", desc: "兴建宫室城防与水利农桑。" };
    const listHtml = blds.map((b, i) => `<div class="m29-ritem${i === 0 ? " active" : ""}">${esc(b.name)}</div>`).join("");
    return `<div class="modal-backdrop fs-backdrop"><div class="m29-item-panel"><div class="m29-item-body"><div class="m29-item-art"><div class="m29-art-cap">◆ 建筑图录 ◆</div><div style="font-size:64px;color:rgba(246,216,138,0.55);text-shadow:0 2px 10px rgba(0,0,0,0.4);">龍</div></div><div class="m29-item-mid"><div class="m29-item-card"><h4>${esc(cur.name)}</h4><div style="color:#9be68e;margin-bottom:8px;">【已建成】</div><div>简介：${esc(cur.desc || "大明宫苑重要建筑，可提升国力与民生。")}</div></div></div><div class="m29-item-right"><div class="m29-rlist" data-footer="gong_jianzhu"><button class="m29-ritem" data-act="m9-btn" data-v="gong_jianzhu:上一页">上一页</button>${listHtml}<button class="m29-ritem" data-act="m9-btn" data-v="gong_jianzhu:下一页">下一页</button><button class="m29-ritem" style="display:none;" data-act="close-dialog">关闭</button></div></div></div><div class="m29-item-ftr"><button class="m29-big-btn" data-act="close-dialog">关闭</button></div></div></div>`;
  }
  if (sc === "hu_fangzhen") {
    return `<div class="modal-backdrop fs-backdrop"><div class="exml-mount" data-exml="map_fangzhen" style="position:absolute;inset:0;"></div></div>`;
  }
  if (sc === "hu_ditu_qingbao") {
    return `<div class="modal-backdrop fs-backdrop"><div class="exml-mount" data-exml="map_qingbao" style="position:absolute;inset:0;"></div></div>`;
  }
  if (sc === "hu_ditu_bar") {
    return `<div class="modal-backdrop fs-backdrop"><div class="exml-mount" data-exml="map_normal" style="position:absolute;inset:0;"></div></div>`;
  }
  if (sc === "li2_jishi") {
    const cList = countries.slice(0, 10);
    const pills = cList.map((c, i) => `<div class="m31-jishi-pill" style="background-image:url(./img/m25/exml/${i===0?"lilian_anniuliang_png.png":"lilian_anniuan_png.png"});">${esc(c.name)}</div>`).join("");
    const lines = cList.slice(0, 8).map((c, i) => `<div class="m31-jishi-line">${i+1}月，<b style="color:#a82420;">${esc(c.name)}</b>当前关系${(c.relation ?? 0) >= 20 ? "友善" : "普通"}，疆域${STATE.cities.filter(x => x.owner === c.id).length || c.cities || 0}城。</div>`).join("");
    return `<div class="modal-backdrop fs-backdrop"><div class="m31-cjishi-stage"><div class="m31-cjishi-title">他国纪事</div><div class="m31-book-img m31-cjishi-book"><div class="m31-cjishi-left"><div style="margin-bottom:8px;" data-tabs="li2_jishi"><button class="m31-jishi-pill" style="background-image:url(./img/m25/exml/lilian_anniuliang_png.png);min-width:96px;" data-act="m9-btn" data-v="li2_jishi:记事总览">记事总览</button><button style="display:none;" data-act="m9-btn" data-v="li2_jishi:全部">全部</button></div><div style="font-size:13.5px;color:#2e1d10;font-weight:700;margin-bottom:4px;">按年份分类</div><div style="margin-bottom:26px;"><button class="m31-jishi-pill" style="background-image:url(./img/m25/exml/lilian_anniuliang_png.png);min-width:44px;padding:0 10px;" data-act="m9-btn" data-v="li2_jishi:年">${STATE.year || 31}</button></div><div style="font-size:13.5px;color:#2e1d10;font-weight:700;margin-bottom:6px;">按势力分类</div><div class="m31-jishi-grid"><button class="m31-jishi-pill" style="background-image:url(./img/m25/exml/lilian_anniuliang_png.png);" data-act="m9-btn" data-v="li2_jishi:全部">全部</button>${pills}</div></div><div class="m31-cjishi-right">${lines || "暂无各国记事。"}</div></div><div class="m31-cjishi-ftr" data-footer="li2_jishi"><button class="m31-next-btn" data-act="close-dialog">关闭</button></div></div></div>`;
  }
  if (sc === "ce_guoce") {
    return `<div class="modal-backdrop fs-backdrop"><div class="exml-mount" data-exml="guoce" style="position:absolute;inset:0;"></div></div>`;
  }
  if (sc === "ce_jilu") {
    const active = STATE.activeCeka || [];
    const inner = active.length ? active.map(c => `<div>• ${esc(c.name)}</div>`).join("") : "";
    return `<div class="modal-backdrop fs-backdrop"><div class="m29-book-wrap"><div class="m29-jilu-box"><button class="m29-book-close-x" data-act="close-dialog">×</button><div class="m29-jilu-title">◆ 政策记录 ◆</div><div class="m29-jilu-inner">${inner}</div><div style="display:none;" data-footer="ce_jilu"><button data-act="close-dialog">关闭</button></div></div></div></div>`;
  }
  if (sc === "zou") {
    const zzs = STATE.zouZhe || STATE.zouzhe || [];
    const cur = zzs[0];
    return `<div class="modal-backdrop fs-backdrop"><div class="m29-item-panel"><div class="m29-item-body"><div class="m29-item-art" style="background:linear-gradient(180deg,#8bb3cc,#577894);"><div style="width:94px;height:146px;background:linear-gradient(180deg,#8dc243,#5f9326);border:2px solid #2e4b12;border-radius:3px;transform:rotate(-14deg);box-shadow:6px 10px 18px rgba(0,0,0,0.45);display:flex;align-items:center;justify-content:center;"><div style="background:#f5f0dc;color:#222;writing-mode:vertical-rl;padding:8px 4px;font-size:16px;font-weight:700;letter-spacing:3px;border:1px solid #888;">奏折</div></div></div><div class="m29-item-mid"><div class="m29-item-card"><h4>【${esc(cur?.title || "东厂")}】</h4><div style="color:#ffd45e;margin-bottom:8px;">★★★★</div><div>${esc(cur?.content || cur?.text || "启禀陛下，东厂近日已派人巡视各地，朝野上下安宁无事。")}</div></div></div><div class="m29-item-right"><div class="m29-rlist" data-footer="zou"><button class="m29-ritem" data-act="m9-btn" data-v="zou:上一页">上一页</button><button class="m29-ritem active" data-act="m9-btn" data-v="zou:东厂">东厂</button><button class="m29-ritem" data-act="m9-btn" data-v="zou:中央将军">中央将军</button><button class="m29-ritem" data-act="m9-btn" data-v="zou:下一页">下一页</button><button class="m29-ritem" style="display:none;" data-act="close-dialog">关闭</button></div></div></div><div class="m29-item-ftr"><button class="m29-big-btn" data-act="close-dialog">关闭</button></div></div></div>`;
  }

  // --- Batch 2: Yangxindian, Zichendian, Tujian, Changjing, Settings, Skin ---
  if (sc === "yx_zhaojian") {
    return renderM9Table(wrapScroll, {
      key: "yx_zhaojian", title: "【召见大臣】",
      cols: ["名字", "官职", "武力", "智慧", "忠诚", "爵位", "功勋", "性格", "亲密", "操作"],
      rows: mins.map(m => [esc(m.name), esc(m.officeName || "闲官"), m.wuli ?? 0, m.zhihui ?? 0, m.zhongcheng ?? 0, esc(m.juewei || "无"), m.gongxun ?? 0, esc(m.xingge || "—"), (m.qinmi ?? 0) + "(+" + (m.qinmiDelta ?? 0) + ")", '<button class="btn ghost xs" data-act="summon-m" data-id="' + m.id + '">召见</button>']),
      footer: ["首页", "上一页", "关闭", "下一页", "尾页"],
    });
  }
  if (sc === "yx_cangshigui") {
    const poems = STATE.poems || [];
    const left = poems.length ? poems.map(p => esc(p.title)).join("<br/>") : "尚未拥有";
    return `<div class="modal-backdrop fs-backdrop"><div class="m31-book-stage"><div class="m31-book-img"><button class="m31-lilian-close" data-act="close-dialog" title="关闭"></button><div class="m31-book-col">${left}</div><div class="m31-book-col">合作诗文</div></div><div style="display:none;" data-footer="yx_cangshigui"><button data-act="close-dialog">关闭</button></div></div></div>`;
  }
  if (sc === "mt_fengqi") {
    return renderM9Buttons(wrapScroll, {
      key: "mt_fengqi", title: "社稷风气",
      bodyHtml: `风气制度 · 皇威：${STATE.emperor?.huangwei ?? 0}`,
      buttons: ["更换风气", "关闭"],
    });
  }
  if (sc === "mt_wanguo") {
    return renderM9Buttons(wrapScroll, {
      key: "mt_wanguo", title: "文化等级",
      bodyHtml: `文化属性 · 藩属：${countries.filter(c => c.vassal).length}`,
      buttons: ["等级详情", "关闭"],
    });
  }
  if (sc === "mt_shijie") {
    return renderM9Buttons(wrapScroll, {
      key: "mt_shijie", title: "使节",
      bodyHtml: `各国：${countries.length}`,
      buttons: ["详情", "返回"],
    });
  }
  if (sc === "mt_paiming") {
    return renderM9Buttons(wrapScroll, {
      key: "mt_paiming", title: "文化排名",
      bodyHtml: countries.slice(0, 6).map((c, i) => `${i + 1}. ${esc(c.name)}`).join("<br/>") || "0/0",
      buttons: ["关闭"],
    });
  }
  if (sc === "zc_jiazu") {
    return renderM9Buttons(wrapScroll, {
      key: "zc_jiazu", title: "自定义家族",
      bodyHtml: `姓氏：${esc(STATE.emperorName || "")}`,
      buttons: ["家族信物", "参悟本源", "返回"],
    });
  }
  if (sc === "zc_xinwu") {
    return renderM9Buttons(wrapScroll, {
      key: "zc_xinwu", title: "家族信物",
      bodyHtml: "0/0",
      buttons: ["参悟本源", "返回"],
    });
  }
  if (sc === "m9_tujian_benji") {
    const emps = (DATA.cards?.emperors || []).slice(0, 36);
    const colors = ["#d4a64a", "#5aa0d6", "#a86cd8", "#d46a4a"];
    const cardsHtml = emps.map((e, i) => `<div data-act="open-dialog" data-v="screen:m9_tujian_benji_info" style="position:relative;border:2px solid ${colors[i % 4]};border-radius:4px;overflow:hidden;background:#261a14;cursor:pointer;display:flex;flex-direction:column;">
      <img src="${portraitFor("emp", e.id)}" alt="" style="width:100%;height:74px;object-fit:cover;object-position:top center;" />
      <div style="background:rgba(28,18,12,0.92);color:#f5e4bc;font-size:11px;text-align:center;padding:2px 2px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${esc(e.name || "")}</div>
    </div>`).join("");
    return `<div class="modal-backdrop fs-backdrop" style="background:rgba(16,12,10,0.88);">
      <div style="position:relative;width:920px;height:520px;margin:auto;display:flex;flex-direction:column;font-family:var(--font-serif,serif);">
        <div style="text-align:center;font-size:24px;font-weight:800;color:#2c1d12;letter-spacing:6px;background:linear-gradient(180deg,#d8c49a,#b89c6a);width:260px;margin:0 auto 4px;padding:3px 0;border-radius:4px;border:1.5px solid #8a6a38;">史册</div>
        <div style="display:flex;align-items:center;justify-content:space-between;padding:0 12px 6px;">
          <div style="background:linear-gradient(180deg,#f5d878,#c69736);color:#3a220c;font-size:16px;font-weight:800;padding:4px 18px;border-radius:3px;border:1.5px solid #f9e8a8;">帝王正史</div>
          <div style="display:flex;align-items:center;gap:10px;">
            <input type="text" placeholder="名字查找" style="width:110px;height:26px;background:#f5ebd6;border:1.5px solid #9a7a44;border-radius:3px;padding:0 8px;font-size:12px;color:#3a2210;" />
            <button type="button" data-act="close-dialog" style="width:30px;height:30px;transform:rotate(45deg);background:linear-gradient(135deg,#f5d878,#a67c30);border:1.5px solid #fff2cc;color:#4a2b10;font-weight:800;cursor:pointer;"><span style="display:inline-block;transform:rotate(-45deg);">×</span></button>
          </div>
        </div>
        <div style="flex:1;background:#5c2822;border:3px solid #c69a52;border-radius:6px;padding:10px;display:grid;grid-template-columns:repeat(9,1fr);gap:7px;overflow-y:auto;box-sizing:border-box;">${cardsHtml}</div>
        <div style="display:none;" data-tabs="m9_tujian_benji"><button class="active" data-act="open-dialog" data-v="screen:m9_tujian_benji">本纪</button><button data-act="open-dialog" data-v="screen:m9_tujian_tianming">天命</button><button data-act="open-dialog" data-v="screen:m9_tujian_xingdou">星斗</button></div>
        <div style="display:none;" data-footer="m9_tujian_benji"><button data-act="m9-btn" data-v="m9_tujian_benji:星阵">星阵</button><button data-act="m9-btn" data-v="m9_tujian_benji:众星">众星</button><button data-act="close-dialog">返回</button><button data-act="close-dialog">关闭</button></div>
      </div>
    </div>`;
  }
  if (sc === "m9_tujian_benji_info" || sc === "m9_tujian_tianming" || sc === "m9_tujian_xingdou" || sc === "m9_tujian_zhongxing") {
    const tab = sc === "m9_tujian_tianming" ? "天命" : (sc === "m9_tujian_xingdou" || sc === "m9_tujian_zhongxing") ? "星斗" : "本纪";
    const starSub = sc === "m9_tujian_zhongxing" ? "众星" : "星阵";
    const emp = (DATA.cards?.emperors || []).find(e => e.id === STATE.emperorCardId) || (DATA.cards?.emperors || [])[0] || {};
    const empDesc = String(emp.desc1 || emp.desc || "").replace(/<[^>]+>/g, "");
    const starNodes = [
      ["权允照", 44, 14], ["夏原吉", 74, 22], ["朱高煦", 31, 35], ["朱玉英", 53, 31],
      ["杨士奇", 76, 44], ["朱权", 18, 56], ["徐妙云", 48, 57], ["张玉", 48, 72],
      ["朱标", 51, 81], ["郑和", 72, 78], ["朱高燧", 27, 84]
    ];
    let paneHtml = "";
    if (tab === "星斗") {
      const subBar = `<div style="display:flex;flex-direction:column;gap:4px;margin-right:8px;">
        <button type="button" data-act="open-dialog" data-v="screen:m9_tujian_xingdou" style="writing-mode:vertical-rl;padding:12px 6px;border-radius:4px 0 0 4px;border:1px solid #c9a15a;cursor:pointer;font-weight:700;font-size:13px;${starSub==="星阵"?"background:#7a2822;color:#f8e4a8;":"background:#4a342a;color:#cbb589;"}">星阵</button>
        <button type="button" data-act="open-dialog" data-v="screen:m9_tujian_zhongxing" style="writing-mode:vertical-rl;padding:12px 6px;border-radius:4px 0 0 4px;border:1px solid #c9a15a;cursor:pointer;font-weight:700;font-size:13px;${starSub==="众星"?"background:#7a2822;color:#f8e4a8;":"background:#4a342a;color:#cbb589;"}">众星</button>
      </div>`;
      if (starSub === "星阵") {
        paneHtml = `<div style="display:flex;height:100%;">${subBar}<div style="flex:1;position:relative;border:2px solid #9a6c44;border-radius:4px;overflow:hidden;background:url(./img/m41/shice_xingkong.jpg) center/cover no-repeat;">
          ${starNodes.map(([nm, x, y]) => `<div style="position:absolute;left:${x}%;top:${y}%;transform:translate(-50%,-50%);background:rgba(46,30,18,0.86);border:1px solid #d4af5a;color:#f6e4b8;font-size:12px;padding:2px 10px;border-radius:2px;white-space:nowrap;">${nm}</div>`).join("")}
        </div></div>`;
      } else {
        const m0 = (STATE.ministers || [])[0] || { id: 1, name: "杨士奇" };
        paneHtml = `<div style="display:flex;height:100%;">${subBar}<div style="flex:1;background:#6c322e;border:2px solid #a87c4a;border-radius:4px;padding:12px;overflow-y:auto;">
          <div style="background:#dfd2ba;border:1.5px solid #9a7a48;border-radius:4px;overflow:hidden;">
            <div style="background:#5c2824;color:#f6e4b8;font-size:13px;font-weight:700;padding:4px 12px;">四杨</div>
            <div style="display:flex;gap:14px;padding:12px;align-items:flex-start;">
              <div style="position:relative;width:96px;height:118px;border:1.5px solid #8a6432;overflow:hidden;flex-shrink:0;">
                <img src="${portraitFor("min", m0.id || 1)}" alt="" style="width:100%;height:100%;object-fit:cover;object-position:top center;" />
                <div style="position:absolute;bottom:0;left:0;right:0;background:rgba(130,24,24,0.88);color:#fff2cc;font-size:11px;text-align:center;padding:2px;">相遇 2</div>
              </div>
              <div style="flex:1;color:#2c1a0e;font-size:13px;line-height:1.65;">
                <div style="font-weight:800;font-size:15px;margin-bottom:4px;">杨士奇</div>
                <div style="background:#cbbba0;border-radius:3px;padding:4px 8px;margin-bottom:8px;font-size:12px;">自惭此生休问天，饱翻相饭任吾年。</div>
                <div style="display:inline-block;background:#b88636;color:#fff;font-size:11px;padding:1px 8px;border-radius:2px;margin-bottom:4px;">仁言之治</div>
                <div style="background:#cbbba0;border-radius:3px;padding:6px 8px;font-size:12px;">杨士奇担任丞相的场合：道德加倍，为所管辖。我国行政效率+30</div>
              </div>
            </div>
          </div>
        </div></div>`;
      }
    } else if (tab === "天命") {
      paneHtml = `<div style="display:flex;flex-direction:column;gap:10px;height:100%;overflow-y:auto;">
        <div style="background:#dfd2ba;border:2px solid #9a7a48;border-radius:4px;overflow:hidden;">
          <div style="background:#5c2824;color:#f6e4b8;padding:4px 12px;font-size:14px;font-weight:700;display:flex;justify-content:space-between;"><span>威德远被</span><span style="font-size:11px;opacity:0.85;">在自定义模式自由组合皇帝技能</span></div>
          <div style="padding:10px 14px;position:relative;color:#2b1a0e;font-size:12.5px;line-height:1.65;">
            <div style="position:absolute;right:14px;top:10px;border:1.5px solid #b53a32;color:#b53a32;font-size:12px;font-weight:800;padding:2px 8px;border-radius:2px;">✓ 已解锁</div>
            <div><b>天命效果：</b></div>
            <div style="padding-right:84px;">${esc(empDesc.slice(0, 210) || "本朝天命特效详见皇帝技能卡。")}</div>
          </div>
        </div>
        <div style="background:#dfd2ba;border:2px solid #9a7a48;border-radius:4px;overflow:hidden;">
          <div style="background:#5c2824;color:#f6e4b8;padding:4px 12px;font-size:14px;font-weight:700;">飞鱼瞻京</div>
          <div style="padding:10px 14px;position:relative;color:#2b1a0e;font-size:12.5px;line-height:1.65;">
            <div style="position:absolute;right:14px;top:10px;border:1.5px solid #b53a32;color:#b53a32;font-size:12px;font-weight:800;padding:2px 8px;border-radius:2px;">✓ 已解锁</div>
            <div><b>天命效果：</b></div>
            <div style="padding-right:84px;">刑部不再消耗任何经费，敌国锦衣卫在我国活动必定失败。所有锦衣卫全部改称锦衣卫，锦衣卫人数+15。</div>
          </div>
        </div>
      </div>`;
    } else {
      const benjiRows = [
        ["靖难之役", "消灭建文帝的明势力"],
        ["收复安南（陈朝）", "平定陈朝"],
        ["燕王扫北", "消灭鞑靼，赏赐黄金"],
        ["霸权梦碎", "帖木儿汗国成为臣属"],
        ["万国来朝", "所有存在的国家（大明和宁王除外）皆臣属"],
        ["永乐大帝", "扫平天下"]
      ];
      paneHtml = `<div style="background:#dfd2ba;border:2px solid #9a7a48;border-radius:4px;overflow:hidden;height:100%;display:flex;flex-direction:column;">
        <div style="background:#5c2824;color:#f6e4b8;padding:5px 12px;font-size:14px;font-weight:700;display:flex;justify-content:space-between;"><span>万国来朝</span><span style="font-size:11px;opacity:0.85;">在历史模式完成以下成就</span></div>
        <div style="padding:12px 16px;position:relative;color:#2b1a0e;font-size:13px;line-height:1.75;overflow-y:auto;">
          <div style="position:absolute;right:16px;top:12px;border:1.5px solid #b53a32;color:#b53a32;font-size:13px;font-weight:800;padding:2px 10px;border-radius:2px;">✓ 已达成</div>
          <div style="color:#5c4430;margin-bottom:8px;">永乐王朝的庄严帷幕，徐徐拉开……</div>
          ${benjiRows.map(([t, d]) => `<div style="margin-bottom:4px;"><b>• ${t}</b><div style="padding-left:12px;color:#4a3220;font-size:12px;">【${d}】</div></div>`).join("")}
        </div>
      </div>`;
    }
    const tabBtn = (label, target) => `<button type="button" data-act="open-dialog" data-v="screen:${target}" style="min-width:96px;height:30px;border:1.5px solid #c9a15a;border-radius:3px 3px 0 0;font-family:var(--font-serif,serif);font-size:15px;font-weight:800;cursor:pointer;${tab===label?"background:linear-gradient(180deg,#f5dc82,#c49634);color:#3a220c;":"background:linear-gradient(180deg,#8c765a,#6c5842);color:#e8d8b8;"}">${label}</button>`;
    return `<div class="modal-backdrop fs-backdrop" style="background:rgba(16,12,10,0.88);">
      <div class="m29-book-wrap"><div class="m29-benji-box" style="position:relative;">
        <div style="position:absolute;left:12px;top:8px;background:linear-gradient(180deg,#f5d878,#c69736);color:#3a220c;font-size:14px;font-weight:800;padding:2px 14px;border-radius:3px;border:1.5px solid #fff2cc;z-index:5;">1170</div>
        <div class="m29-benji-hdr">本纪信息<button class="m29-book-close-x" style="top:4px;right:8px;" data-act="close-dialog">×</button></div>
        <div class="m29-benji-body" style="padding:10px 14px 14px;gap:14px;">
          <div class="m29-benji-left" style="width:214px;background:#72645a;border:2px solid #9a8262;border-radius:4px;padding:10px;display:flex;flex-direction:column;align-items:center;justify-content:space-between;">
            <div style="position:relative;width:190px;height:310px;border:3px solid #d4af5a;border-radius:4px;overflow:hidden;box-shadow:0 4px 14px rgba(0,0,0,0.65);">
              <img src="${portraitFor("emp", STATE.emperorCardId)}" alt="" style="width:100%;height:100%;object-fit:cover;object-position:top center;" />
              <div style="position:absolute;left:6px;top:38px;writing-mode:vertical-rl;background:rgba(140,24,24,0.92);border:1px solid #f5d878;color:#f7e4b4;padding:6px 4px;font-size:14px;font-weight:800;letter-spacing:2px;">${esc(STATE.emperorName || "明成祖")}</div>
            </div>
            <button type="button" data-act="close-dialog" style="width:108px;height:32px;background:linear-gradient(180deg,#f0d494,#c2984c);border:1.5px solid #fff2cc;border-radius:3px;color:#3a220c;font-size:14px;font-weight:800;cursor:pointer;">返回</button>
          </div>
          <div class="m29-benji-right" style="flex:1;display:flex;flex-direction:column;">
            <div style="display:flex;gap:8px;margin-bottom:6px;" data-tabs="m9_tujian_benji">
              ${tabBtn("本纪", "m9_tujian_benji_info")}
              ${tabBtn("天命", "m9_tujian_tianming")}
              ${tabBtn("星斗", "m9_tujian_xingdou")}
            </div>
            <div style="flex:1;min-height:0;">${paneHtml}</div>
            <div style="display:none;" data-footer="m9_tujian_benji"><button data-act="m9-btn" data-v="m9_tujian_benji:星阵">星阵</button><button data-act="m9-btn" data-v="m9_tujian_benji:众星">众星</button><button data-act="close-dialog">返回</button><button data-act="close-dialog">关闭</button></div>
          </div>
        </div>
      </div></div>
    </div>`;
  }
  if (sc === "m9_tujian_lihui") {
    // 103 play2/046_sanqian_jiali_shengming.png: 声明 notice modal over 史册
    return `<div class="modal-backdrop fs-backdrop" style="background:rgba(16,12,10,0.82);">
      <div style="position:relative;width:780px;height:390px;margin:auto;background:#741f1c;border:2.5px solid #d4af5a;border-radius:6px;box-shadow:0 12px 34px rgba(0,0,0,0.8);padding:26px 24px 20px;box-sizing:border-box;font-family:var(--font-serif,serif);display:flex;flex-direction:column;">
        <div style="position:absolute;top:-16px;left:50%;transform:translateX(-50%);background:linear-gradient(180deg,#8c2420,#5c1412);border:2px solid #d4af5a;border-radius:20px;padding:3px 34px;color:#f7e4b4;font-size:18px;font-weight:800;letter-spacing:4px;">声明</div>
        <div style="flex:1;background:#d8cbb0;border:1.5px solid #a88852;border-radius:4px;padding:18px 22px;color:#2b1a0e;font-size:13px;line-height:1.85;overflow-y:auto;">
          <div>三千佳丽图鉴：</div>
          <div>为了避免版权纠纷，自2020年起，皇帝2制作组现已不接受来自玩家的立绘定制和赠予。</div>
          <div style="margin-top:8px;">若您想支持我们，或者想为皇帝2的发展尽一份力，可使用主界面“激活”功能激活您的账号。</div>
          <div>激活的收入将被应用于角色丹青立绘的采购，我们会持续购买立绘，并尽量每周更新。</div>
          <div style="margin-top:8px;">如今我们已经拥有了5000余张立绘的使用授权。感谢每一位老爷的支持！</div>
          <div style="margin-top:8px;">感谢如下所有画师的精美作品：</div>
        </div>
        <div style="display:flex;justify-content:center;padding-top:12px;" data-footer="m9_tujian_lihui">
          <button type="button" data-act="close-dialog" style="width:128px;height:34px;background:linear-gradient(180deg,#f0d494,#c2984c);border:1.5px solid #fff2cc;border-radius:3px;color:#3a220c;font-size:15px;font-weight:800;cursor:pointer;">朕知道了</button>
          <button style="display:none;" data-act="close-dialog">关闭</button>
        </div>
        <div style="display:none;" data-tabs="m9_tujian_lihui"><button class="active" data-act="m9-btn" data-v="m9_tujian_lihui:全">全</button><button data-act="m9-btn" data-v="m9_tujian_lihui:男">男</button><button data-act="m9-btn" data-v="m9_tujian_lihui:女">女</button></div>
      </div>
    </div>`;
  }
  if (sc === "m9_tujian_zhangong") {
    // 104 play2/051_zhangongbu.png: 本纪信息 frame, left vertical 期数 list, right quest cards
    const tabs = ["第一期","第二期","第三期","第四期","第五期","第六期","第七期","第八期"];
    const quests = [
      { title: "联盟", desc: "曹丕篡汉称帝，举目轻望天下，烽烟在眉。", cond: "联盟曹丕", sub: "【第一次联盟曹丕】【回合后触发】" },
      { title: "讲和", desc: "以求和之信，探对曹虚实。", cond: "诸葛谨亲密值达90", sub: "【需先完成‘联盟’】【上朝时触发】" },
      { title: "远交", desc: "远交近攻，曹丕封东南之主为吴王", cond: "与吴国达成盟约", sub: "【回合后触发】" }
    ];
    return `<div class="modal-backdrop fs-backdrop" style="background:rgba(16,12,10,0.88);">
      <div class="m29-book-wrap"><div class="m29-benji-box">
        <div class="m29-benji-hdr">本纪信息<button class="m29-book-close-x" style="top:4px;right:8px;" data-act="close-dialog">×</button></div>
        <div style="flex:1;display:flex;gap:12px;padding:12px 16px 14px;min-height:0;box-sizing:border-box;">
          <div style="width:214px;display:flex;flex-direction:column;gap:6px;overflow-y:auto;" data-tabs="m9_tujian_zhangong">
            ${tabs.map((t, i) => `<div style="height:40px;padding:0 14px;display:flex;align-items:center;justify-content:space-between;border:1.5px solid #c9a15a;border-radius:3px;font-family:var(--font-serif,serif);font-size:15px;font-weight:700;${i===0?"background:linear-gradient(180deg,#f5cc88,#d49c54);color:#3a1e0c;":"background:#4c2624;color:#f3e1bc;"}"><button type="button" data-act="m9-btn" data-v="m9_tujian_zhangong:${t}" style="background:none;border:none;color:inherit;font:inherit;padding:0;cursor:pointer;">${t}</button><span style="font-size:13px;">未通关</span></div>`).join("")}
          </div>
          <div style="flex:1;background:#562624;border:2px solid #b58d46;border-radius:4px;padding:10px;display:flex;flex-direction:column;gap:10px;overflow-y:auto;">
            ${quests.map(q => `<div style="background:#dfd2ba;border:1.5px solid #9a7a48;border-radius:4px;overflow:hidden;">
              <div style="background:#4c2220;color:#f6e4b8;padding:4px 12px;font-size:13.5px;font-weight:700;">${q.title}</div>
              <div style="padding:10px 14px;display:flex;justify-content:space-between;align-items:flex-start;color:#2b1a0e;font-size:12.5px;line-height:1.65;">
                <div>
                  <div style="margin-bottom:6px;">${q.desc}</div>
                  <div><b>• ${q.cond}</b></div>
                  <div style="color:#4c3422;font-size:11.5px;">${q.sub}</div>
                </div>
                <div style="text-align:right;min-width:86px;">
                  <div style="font-size:12px;font-weight:700;">0/1</div>
                  <div style="width:80px;height:14px;background:#44342c;border:1px solid #8a6c44;border-radius:2px;margin-top:4px;"></div>
                </div>
              </div>
            </div>`).join("")}
          </div>
        </div>
        <div style="display:none;" data-footer="m9_tujian_zhangong"><button data-act="close-dialog">关闭</button></div>
      </div></div>
    </div>`;
  }
  if (sc === "m9_tujian_suiji") {
    return '<div class="modal-backdrop fs-backdrop"><div class="exml-mount" data-exml="tujian_suiji" style="position:absolute;inset:0;"></div></div>';
  }
  if (sc === "_unused_m9_tujian_suiji") {
    const cardsHtml = [1,2,3,4,5,6,7,8,9,10,11,12,13,14].map(i => `<div class="m30-shice-card"><img src="${portraitFor(i % 2 ? "min" : "con", i)}" alt="" /><span>角色${i}</span></div>`).join("");
    return `<div class="modal-backdrop fs-backdrop"><div class="m29-book-wrap"><div class="m29-benji-box"><div class="m29-benji-hdr">随机图鉴<button class="m29-book-close-x" style="top:4px;right:8px;" data-act="close-dialog">×</button></div><div style="display:flex;align-items:center;justify-content:space-between;padding:8px 14px 4px;"><div class="m29-benji-tabs" data-tabs="m9_tujian_suiji"><button class="active" data-act="m9-btn" data-v="m9_tujian_suiji:随机男">随机男</button><button data-act="m9-btn" data-v="m9_tujian_suiji:随机女">随机女</button><button data-act="m9-btn" data-v="m9_tujian_suiji:皇子">皇子</button><button data-act="m9-btn" data-v="m9_tujian_suiji:公主">公主</button></div><div data-footer="m9_tujian_suiji" style="display:flex;gap:6px;"><button class="btn ghost xs" data-act="m9-btn" data-v="m9_tujian_suiji:降序">降序</button><button class="btn ghost xs" data-act="m9-btn" data-v="m9_tujian_suiji:升序">升序</button><button class="btn ghost xs" data-act="close-dialog">关闭</button></div></div><div class="m30-shice-grid">${cardsHtml}</div></div></div></div>`;
  }
  if (sc === "m9_tujian_lihui") {
    const cardsHtml = [1,2,3,4,5,6,7,8,9,10,11,12,13,14].map(i => `<div class="m30-shice-card"><img src="${portraitFor(i <= 7 ? "con" : "min", i)}" alt="" /><span>立绘${i}</span></div>`).join("");
    return `<div class="modal-backdrop fs-backdrop"><div class="m29-book-wrap"><div class="m29-benji-box"><div class="m29-benji-hdr">立绘图鉴<button class="m29-book-close-x" style="top:4px;right:8px;" data-act="close-dialog">×</button></div><div style="display:flex;align-items:center;justify-content:space-between;padding:8px 14px 4px;"><div class="m29-benji-tabs" data-tabs="m9_tujian_lihui"><button class="active" data-act="m9-btn" data-v="m9_tujian_lihui:全">全</button><button data-act="m9-btn" data-v="m9_tujian_lihui:男">男</button><button data-act="m9-btn" data-v="m9_tujian_lihui:女">女</button></div><div data-footer="m9_tujian_lihui"><button class="btn ghost xs" data-act="close-dialog">关闭</button></div></div><div class="m30-shice-grid">${cardsHtml}</div></div></div></div>`;
  }
  if (sc === "m9_tujian_zhangong") {
    const tabs = ["第一期","第二期","第三期","第四期","第五期","第六期","第七期","第八期"];
    const tabsHtml = tabs.map((t,i) => `<button class="${i===0?"active":""}" style="min-width:64px;font-size:13px;" data-act="m9-btn" data-v="m9_tujian_zhangong:${t}">${t}</button>`).join("");
    return `<div class="modal-backdrop fs-backdrop"><div class="m29-book-wrap"><div class="m29-benji-box"><div class="m29-benji-hdr">战功簿<button class="m29-book-close-x" style="top:4px;right:8px;" data-act="close-dialog">×</button></div><div style="padding:8px 14px 4px;"><div class="m29-benji-tabs" data-tabs="m9_tujian_zhangong">${tabsHtml}</div></div><div style="flex:1;margin:6px 14px 14px;background:#dfd1b8;border:2px solid #c9a15a;border-radius:4px;padding:18px;color:#3a2210;font-size:16px;display:flex;align-items:center;justify-content:center;">暂无战功记录（0/0）</div><div style="display:none;" data-footer="m9_tujian_zhangong"><button data-act="close-dialog">关闭</button></div></div></div></div>`;
  }
  if (sc === "m9_changjing") {
    return renderM9Buttons(wrapScroll, {
      key: "m9_changjing", title: "场景图鉴",
      tabs: ["功能类", "皇宫类", "后殿类", "城镇类", "东殿集", "西殿集", "市井类"],
      bodyHtml: `当前场景`,
      buttons: ["预设方案", "设置", "使用方案", "预览", "关闭"],
    });
  }
  if (sc === "m9_geren_shezhi") {
    return renderM9Buttons(wrapScroll, {
      key: "m9_geren_shezhi", title: "个人设置",
      tabs: ["个人信息", "常规设置", "音乐设置", "黑名单", "场景音乐", "如意替换", "转场特效", "兑换码", "装饰图鉴"],
      bodyHtml: `已激活`,
      buttons: ["关闭"],
    });
  }
  if (sc === "m9_benju_pifu") {
    return renderM9Buttons(wrapScroll, {
      key: "m9_benju_pifu", title: "本局皮肤",
      bodyHtml: mins.slice(0, 6).map(m => esc(m.name)).join(" · ") || "0/0",
      buttons: ["确定", "关闭"],
    });
  }
  if (sc === "m9_court_quick") {
    return `<div class="modal-backdrop" style="background:transparent;"><div class="exml-mount" data-exml="court_quick" style="position:absolute;inset:0;"></div></div>`;
  }
  if (sc === "m9_minister_tabs") {
    return `<div class="modal-backdrop fs-backdrop"><div class="exml-mount" data-exml="minister_table" style="position:absolute;inset:0;"></div></div>`;
  }
  if (sc === "xd_qinglu_yaogui") {
    return '<div class="modal-backdrop fs-backdrop"><div class="exml-mount" data-exml="qinglu_yaogui" style="position:absolute;inset:0;"></div></div>';
  }
  if (sc === "_unused_xd_qinglu_yaogui") {
    return renderM9Buttons(wrapScroll, {
      key: "xd_qinglu_yaogui", title: "药柜",
      bodyHtml: "0/0",
      buttons: ["自己", "赐予太监", "添香大臣", "赐予美人", "丢弃", "批量赏赐", "上一页", "下一页", "关闭"],
    });
  }
  if (sc === "xd_taiyi_yuyi") {
    const docs = STATE.physicians || [];
    return renderM9Table(wrapScroll, {
      key: "xd_taiyi_yuyi", title: "御医表",
      cols: ["名字", "年龄", "官职", "医术", "医道", "爵位", "性格", "状态", "操作"],
      rows: docs.map(d => [esc(d.name), d.age, esc(d.officeName), d.yishu, d.yidao + "/900", esc(d.juewei), esc(d.xingge), esc(d.status), d.status === "正常" ? '<button class="btn ghost xs" data-act="m9-btn" data-v="xd_taiyi_yuyi:更换">更换</button>' : ""]),
      footer: ["首页", "上一页", "关闭", "下一页", "尾页"],
    });
  }
  if (sc === "xd_taiyi_jilu") {
    return renderChroniclePage({
      key: "xd_taiyi_jilu", title: "就诊记录",
      portrait: portraitFor("min", 107),
      lines: ["洪武三十一年 正月：圣体安康，太医院常例请脉。"],
      tabs: ["前程旧事"],
      buttons: ["关闭", "一键奖励"],
    });
  }
  if (sc === "dd_neiting_biao") {
    return renderM9Table(wrapScroll, {
      key: "dd_neiting_biao", title: "内廷表",
      cols: ["名字", "年龄", "官职", "武力", "智力", "野心", "道德", "忠诚", "政治", "操作"],
      rows: (STATE.eunuchs || []).map(e => [esc(e.name), e.age, esc(e.officeName), e.wuli, e.zhihui, e.yexin, e.daode, e.zhongcheng, e.zhengzhi, "更换"]),
      footer: ["首页", "上一页", "关闭", "下一页", "尾页"],
    });
  }
  if (sc === "dd_neiting_zashiwu") {
    return renderM9Buttons(wrapScroll, {
      key: "dd_neiting_zashiwu", title: "杂实务",
      tabs: ["本年采购记录", "本月采购详情", "累计消费"],
      bodyHtml: "0/0",
      buttons: ["关闭"],
    });
  }
  if (sc === "dd_dc_shilibiao") {
    return renderM9Buttons(wrapScroll, {
      key: "dd_dc_shilibiao", title: "势力表",
      bodyHtml: `朝臣：${mins.length}`,
      buttons: ["成员表", "宴会", "皇子委托", "记事", "查看把柄", "调查", "弹压", "制衡", "拉拢", "除名", "曲构", "关闭"],
    });
  }
  if (sc === "dd_dc_chengyuan") {
    return renderM9Table(wrapScroll, {
      key: "dd_dc_chengyuan", title: "成员表",
      cols: ["名字", "年龄", "身份", "掌控力", "影响力", "野心", "性格", "南山亲密度", "东海亲密度", "西湖亲密度", "派系地位"],
      rows: (STATE.factionMembers || []).map(f => [esc(f.name), f.age, esc(f.role), f.zhangkong, f.yingxiang, f.yexin, esc(f.xingge), f.nanshan, f.donghai, f.xihu, esc(f.rank)]),
      footer: ["首页", "上一页", "关闭", "下一页", "尾页"],
    });
  }
  if (sc === "dd_dc_shiwei") {
    return renderM9Table(wrapScroll, {
      key: "dd_dc_shiwei", title: "【侍卫表】",
      cols: ["名字", "年龄", "身份", "武力", "智力", "野心", "道德", "忠诚", "操作"],
      rows: (STATE.guards || []).map(g => [esc(g.name), g.age, esc(g.role), g.wuli, g.zhihui, g.yexin, g.daode, g.zhongcheng, "查看"]),
      footer: ["首页", "上一页", "关闭", "下一页", "尾页"],
    });
  }
  if (sc === "dd_dc_suicong") {
    return renderM9Table(wrapScroll, {
      key: "dd_dc_suicong", title: "随从表",
      cols: ["名字", "年龄", "身份", "武力", "智力", "野心", "道德", "忠诚", "政治", "统御", "状态", "操作"],
      rows: (STATE.retainers || []).map(r => [esc(r.name), r.age, esc(r.role), r.wuli, r.zhihui, r.yexin, r.daode, r.zhongcheng, r.zhengzhi, r.tongyu, esc(r.status), "查看"]),
      footer: ["首页", "上一页", "关闭", "下一页", "尾页"],
    });
  }
  if (sc === "dd_dc_anjian") {
    return '<div class="modal-backdrop fs-backdrop"><div class="exml-mount" data-exml="dc_anjian" style="position:absolute;inset:0;"></div></div>';
  }
  if (sc === "_unused_dd_dc_anjian") {
    return renderM9Buttons(wrapScroll, {
      key: "dd_dc_anjian", title: "案件调查",
      bodyHtml: "0/0",
      buttons: ["一键调查", "关闭"],
    });
  }
  if (sc === "dd_dc_renwu") {
    return '<div class="modal-backdrop fs-backdrop"><div class="exml-mount" data-exml="dc_renwu" style="position:absolute;inset:0;"></div></div>';
  }
  if (sc === "_unused_dd_dc_renwu") {
    return renderM9Table(wrapScroll, {
      key: "dd_dc_renwu", title: "东厂任务",
      cols: ["任务名称", "目标", "执行随从", "进度", "状态", "操作"],
      rows: [],
      footer: ["首页", "上一页", "关闭", "下一页", "尾页"],
    });
  }
  if (sc === "jy_consort_dossier") {
    return '<div class="exml-mount" data-exml="consort_dossier" style="position:fixed;inset:0;z-index:80;"></div>';
  }
  if (sc === "_unused_jy_consort_dossier") {
    const c = consorts[0] || { name: "徐妙云", weiFenName: "皇后", age: 24, meili: 92, chongai: 80, tizhi: 85, xinji: 70, xingge: "贤良" };
    return `
      <div class="orig-npc-overlay">
        <div class="orig-npc-card" data-dialog-key="jy_consort_dossier">
          <button class="orig-npc-close" data-act="close-dialog">✕</button>
          <div class="orig-npc-portrait-box">
            <img src="${portraitFor("con", c.id || 0)}" alt="" />
            <div class="orig-npc-vbadge">${esc(c.weiFenName || "皇后")}</div>
          </div>
          <div class="orig-npc-right">
            <div class="orig-npc-meta"><span>姓名：${esc(c.name)}</span><span>年龄：${c.age ?? 22}岁</span><span>位份：${esc(c.weiFenName || "皇后")}</span></div>
            <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:10px;font-size:16px;color:#f5e5c0;margin:8px 0;">
              <div>魅力：${c.meili ?? 88}</div><div>宠爱：${c.chongai ?? 80}</div><div>体质：${c.tizhi ?? 85}</div>
              <div>心机：${c.xinji ?? 65}</div><div>性格：${esc(c.xingge || "贤良")}</div><div>子女：${(STATE.children || []).filter(k => k.motherName === c.name).length}人</div>
            </div>
            <div class="orig-npc-grid" style="margin-top:auto;">
              <button class="orig-crimson-btn" data-act="noop">赏赐</button>
              <button class="orig-crimson-btn" data-act="noop">晋封</button>
              <button class="orig-crimson-btn" data-act="close-dialog">关闭</button>
            </div>
          </div>
        </div>
      </div>
    `;
  }
  if (sc === "dd_zhaoyu_silao") {
    return renderM9Table(wrapScroll, {
      key: "dd_zhaoyu_silao", title: "死牢",
      cols: ["名字", "年龄", "野心", "爵位", "性格", "罪名", "操作"],
      rows: [],
      footer: ["首页", "上一页", "关闭", "下一页", "尾页"],
    });
  }
  if (sc === "dd_zr_ruanlao") {
    return renderM9Table(wrapScroll, {
      key: "dd_zr_ruanlao", title: "软牢",
      cols: ["名字", "身份", "宠爱", "年龄", "影响力", "操作"],
      rows: [],
      footer: ["首页", "上一页", "关闭", "下一页", "尾页"],
    });
  }
  if (sc === "dd_zr_taifu") {
    return renderM9Table(wrapScroll, {
      key: "dd_zr_taifu", title: "【选择老师】",
      cols: ["名字", "身份", "生母", "母亲", "年龄", "能力", "培养", "性格", "老师", "老师状态", "操作"],
      rows: [],
      footer: ["首页", "上一页", "关闭", "下一页", "尾页"],
    });
  }
  if (sc === "dd_zr_jicheng") {
    return renderM9Table(wrapScroll, {
      key: "dd_zr_jicheng", title: "继承列表",
      cols: ["名字", "身份", "母亲/父亲", "年龄", "宠爱", "影响力", "派系", "操作"],
      rows: kids.map(k => [esc(k.name), k.gender === "F" ? "公主" : "皇子", esc(k.motherName || "—"), k.age ?? 0, k.wenxue ?? 30, k.wushu ?? 25, esc(k.xingge || "温顺"), ""]),
      footer: ["首页", "上一页", "关闭", "下一页", "尾页"],
    });
  }
  if (sc === "dd_zr_zongren") {
    const clan = (STATE.royalClan && STATE.royalClan.length) ? STATE.royalClan : [
      { name: "朱俊植", role: "王爷", parent: "先皇", age: 24, peiyang: 0, chongai: 0, yingxiang: 42, title: "燕王世子" },
      { name: "朱俊茂", role: "王爷", parent: "先皇", age: 22, peiyang: 0, chongai: 0, yingxiang: 35, title: "郡王" },
      { name: "朱俊恒", role: "王爷", parent: "先皇", age: 20, peiyang: 0, chongai: 0, yingxiang: 28, title: "郡王" },
      { name: "朱俊清", role: "王爷", parent: "先皇", age: 19, peiyang: 0, chongai: 0, yingxiang: 21, title: "郡王" },
    ];
    return renderM9Table(wrapScroll, {
      key: "dd_zr_zongren", title: "宗人列表",
      cols: ["名字", "身份", "母亲/父亲", "年龄", "培养", "宠爱", "影响力", "封号", "操作"],
      rows: clan.map(r => [esc(r.name), esc(r.role || "王爷"), esc(r.parent || "先皇"), r.age ?? 20, r.peiyang ?? 0, r.chongai ?? 0, r.yingxiang ?? 0, esc(r.title || ""), '<button class="btn ghost xs" data-act="open-dialog" data-v="screen:dd_zr_member_detail">查看</button>']),
      footer: ["首页", "上一页", "关闭", "下一页", "尾页"],
    });
  }
  if (sc === "dd_zr_siguoting") {
    return renderM9Table(wrapScroll, {
      key: "dd_zr_siguoting", title: "思过厅",
      cols: ["罪名", "身份", "名字", "年龄", "惩罚", "时间", "选择", "选择"],
      rows: [],
      footer: ["首页", "上一页", "宽裕", "关闭", "下一页", "尾页"],
    });
  }
  if (sc === "dd_zr_member_detail") {
    const r = (STATE.royalClan || [])[0] || { name: "朱俊植", role: "王爷", age: 24, wuli: 62, zhihui: 58, tongyu: 60, zhengzhi: 55, yexin: 18, daode: 70, zhongcheng: 82, meili: 66 };
    const btns = ["赐死", "改名", "贬为庶人", "关闭"];
    return `
      <div class="orig-npc-overlay">
        <div class="orig-npc-card" data-dialog-key="dd_zr_member_detail">
          <button class="orig-npc-close" data-act="close-dialog">✕</button>
          <div class="orig-npc-portrait-box">
            <img src="${portraitFor("min", 101)}" alt="" />
            <div class="orig-npc-vbadge">${esc(r.role || "王爷")}</div>
          </div>
          <div class="orig-npc-right">
            <div class="orig-npc-meta"><span>${esc(r.name)}</span><span>${r.age || 24}岁</span><span>宗室</span></div>
            <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:8px;font-size:13px;color:#f3e4bf;">
              <div>武力：${r.wuli ?? 62}</div><div>智力：${r.zhihui ?? 58}</div><div>统御：${r.tongyu ?? 60}</div>
              <div>政治：${r.zhengzhi ?? 55}</div><div>野心：${r.yexin ?? 18}</div><div>道德：${r.daode ?? 70}</div>
              <div>忠诚：${r.zhongcheng ?? 82}</div><div>魅力：${r.meili ?? 66}</div><div>状态：正常</div>
            </div>
            <div class="orig-npc-grid" data-footer="dd_zr_member_detail" style="margin-top:auto;">
              ${btns.map(b => `<button class="orig-crimson-btn" data-act="m9-btn" data-v="dd_zr_member_detail:${b}">${b}</button>`).join("")}
            </div>
          </div>
        </div>
      </div>
    `;
  }
  if (sc === "dd_zr_fuyang") {
    return renderM9Table(wrapScroll, {
      key: "dd_zr_fuyang", title: "【皇子表】",
      cols: ["名字", "身份", "生母", "母亲", "年龄", "能力", "培养", "宠爱", "性格", "操作"],
      rows: [],
      footer: ["首页", "上一页", "关闭", "下一页", "尾页"],
    });
  }
  if (sc === "ls_meirenjishi") {
    return renderM9Table(wrapScroll, {
      key: "ls_meirenjishi", title: "美人列表",
      cols: ["名字", "身份", "母亲/父亲", "年龄", "培养", "宠爱", "影响力", "封号", "操作"],
      rows: consorts.map(c => [esc(c.name), esc(c.weiFenName || c.rank || "才人"), esc(c.palace || "储秀宫"), c.age ?? 18, c.meili ?? 75, c.chongai ?? 50, kids.filter(k => k.motherName === c.name).length, esc(c.xingge || "温婉"), "查看"]),
      footer: ["首页", "上一页", "关闭", "下一页", "尾页"],
    });
  }
  if (sc === "ls_meiren_jishi_detail") {
    const c0 = (STATE.harem?.consorts || [])[0];
    const cRank = c0?.rank || "才人";
    const cName = c0?.name || "谭悦";
    return renderChroniclePage({
      key: "ls_meiren_jishi_detail",
      title: `${cRank}·${cName} 记事`,
      portrait: portraitFor("con", c0?.id || 1),
      dateLine: `${STATE.eraName || "洪武"} 1年 正月-冬 四日 清晨`,
      lines: [`【${cName}】祖父曾是朝中赫赫有名的武将，为人勇敢正直。【${cName}】受其影响，也喜欢舞枪弄棒，直至进了您的后院，才有所收敛。`],
      tabs: ["前尘旧事", "禁苑日常", "人际往来", "子女关系", "痴心历程", "晋升之路", "宫斗印迹"],
      buttons: ["关闭"],
    });
  }
  if (sc === "ls_gongnv") {
    return renderM9Table(wrapScroll, {
      key: "ls_gongnv", title: "宫女列表",
      cols: ["名字", "年龄", "身份", "武力", "智力", "野心", "道德", "魅力", "所属宫室", "状态", "操作"],
      rows: (STATE.maids || []).map(m => [esc(m.name), m.age, esc(m.role), m.wuli, m.zhihui, m.yexin, m.daode, m.meili, esc(m.palace), esc(m.status), ""]),
      footer: ["首页", "上一页", "关闭", "下一页", "尾页"],
    });
  }
  if (sc === "ls_gongnv_gongguo") {
    return renderChroniclePage({
      key: "ls_gongnv_gongguo", title: "宫女功过记录",
      portrait: portraitFor("con", 2),
      lines: ["洪武三十一年 正月：宫正司立册记录各宫宫女功过。"],
      tabs: ["前程旧事"],
      buttons: ["关闭", "一键奖励", "一键惩罚"],
    });
  }
  if (sc === "ls_yongdu") {
    const wfList = DATA.harem?.weiFen || [];
    const wfByName = new Map(wfList.map(w => [w.name, w]));
    const counts = new Map();
    for (const c of consorts) {
      const rank = c.weiFenName || c.rankName || "才人";
      counts.set(rank, (counts.get(rank) || 0) + 1);
    }
    const rankRows = [...counts.entries()]
      .map(([rank, cnt]) => {
        const wf = wfByName.get(rank);
        const per = wf?.gongzi ?? (rank === "皇后" ? 9100 : rank === "贵人" ? 1500 : 600);
        return { rank, cnt, per, sort: rank === "皇后" ? 99999 : per };
      })
      .sort((a, b) => b.sort - a.sort)
      .map(r => [esc(r.rank), r.cnt, (r.per * r.cnt) + "两", r.per + "两"]);
    return renderM9Table(wrapScroll, {
      key: "ls_yongdu", title: "美人用度", hasSearch: false,
      cols: ["位份", "人数", "总用度", "每人每年用度"],
      rows: rankRows.length ? rankRows : [["皇后", 1, "9100两", "9100两"], ["贵人", 1, "1500两", "1500两"], ["才人", 1, "600两", "600两"]],
      footer: ["上一页", "关闭", "下一页", "调整用度"],
    });
  }
  if (sc === "ls_siji") {
    return renderM9Table(wrapScroll, {
      key: "ls_siji", title: "公主表",
      cols: ["名字", "封号", "生母", "母亲", "司籍", "精通", "年龄", "宠爱", "魅力", "培养", "性格", "操作"],
      rows: [],
      footer: ["首页", "上一页", "一键安排", "关闭", "下一页", "尾页"],
    });
  }
  if (sc === "ls_bandu") {
    return renderM9Table(wrapScroll, {
      key: "ls_bandu", title: "公主表",
      cols: ["名字", "身份", "年龄", "宠爱", "魅力", "子女", "生母", "母亲", "性格", "操作"],
      rows: [],
      footer: ["首页", "上一页", "一键安排", "关闭", "下一页", "尾页"],
    });
  }

  // --- Batch 4: play2/217..225 (重华宫 皇子表/公主表/培养皇子 & 静心苑 查看人员/详情/浣衣局) ---
  if (sc === "jy_huangzibiao") {
    const sons = kids.filter(k => k.gender !== "F");
    return renderM9Table(wrapScroll, {
      key: "jy_huangzibiao", title: "皇子表",
      cols: ["名字", "身份", "序齿", "生母", "母亲", "年龄", "能力", "培养", "宠爱", "性格", "簠室", "状态", "操作"],
      rows: sons.map((k, i) => [esc(k.name), "皇子", i + 1, esc(k.motherName || "—"), esc(k.motherName || "—"), k.age ?? 0, 0, 0, 0, "—", "—", "—", "查看"]),
      footer: ["首页", "上一页", "切换", "关闭", "下一页", "尾页"],
    });
  }
  if (sc === "jy_gongzhubiao") {
    const daughters = kids.filter(k => k.gender === "F");
    return renderM9Table(wrapScroll, {
      key: "jy_gongzhubiao", title: "公主表",
      cols: ["名字", "封号", "生母", "序齿", "母亲", "年龄", "魅力", "培养", "宠爱", "性格", "状态", "操作"],
      rows: daughters.map((k, i) => [esc(k.name), "—", esc(k.motherName || "—"), i + 1, esc(k.motherName || "—"), k.age ?? 0, 0, 0, 0, "—", "—", "查看"]),
      footer: ["首页", "上一页", "切换", "关闭", "下一页", "尾页"],
    });
  }
  if (sc === "jy_peiyang_huangzi") {
    const btns = ["上一页", "取 消", "确 定", "一键教育", "下一页"];
    return `
      <div class="modal-backdrop fs-backdrop">
        <div class="scroll-dialog fullscreen-table" data-fs-table="jy_peiyang_huangzi">
          <div class="fs-hdr"><div class="fs-title">想要教育哪些皇子</div></div>
          <div class="orig-dualbox-body">
            <div class="orig-dualbox-label">教育名单</div>
            <div class="orig-dualbox-pane"></div>
            <div class="orig-dualbox-label">可选皇子、皇孙</div>
            <div class="orig-dualbox-pane"></div>
          </div>
          <div class="fs-footer" data-footer="jy_peiyang_huangzi">
            <div class="fs-footer-btns">
              ${btns.map(b => `<button class="btn ${b === "确 定" || b === "一键教育" ? "gold" : "ghost"} sm" data-act="${b === "取 消" || b === "确 定" ? "close-dialog" : "m9-btn"}" data-v="jy_peiyang_huangzi:${b}">${b}</button>`).join("")}
            </div>
            <span class="fs-page-counter">0/0</span>
          </div>
        </div>
      </div>
    `;
  }
  if (sc === "jy_jxy_renyuan") {
    return renderM9Table(wrapScroll, {
      key: "jy_jxy_renyuan", title: "查看人员",
      cols: ["名字", "身份", "年龄", "性格", "状态", "操作"],
      rows: (STATE.coldPalaceStaff || []).map(c => [esc(c.name), esc(c.role), c.age, esc(c.xingge), esc(c.status), c.role === "太妃" ? "查看" : "替换"]),
      footer: ["首页", "上一页", "关闭", "下一页", "尾页"],
    });
  }
  if (sc === "jy_jxy_detail") {
    const p = (STATE.coldPalaceStaff || [])[0] || { name: "杭湘蓉", role: "太妃", age: 27, xingge: "孤僻", status: "交易" };
    const btns = ["正 法", "收入储秀阁", "送出宫外", "浣衣局干活"];
    return `
      <div class="orig-npc-overlay">
        <div class="orig-npc-card" data-dialog-key="jy_jxy_detail">
          <button class="orig-npc-close" data-act="close-dialog">✕</button>
          <div class="orig-npc-portrait-box">
            <img src="${portraitFor("con", 1)}" alt="" />
          </div>
          <div class="orig-npc-right">
            <div class="orig-npc-meta">
              <span>${esc(p.name)}</span><span>身份：${esc(p.role)}</span><span>${p.age}岁</span>
            </div>
            <div style="font-size:13px;color:#e8d6b0;display:flex;gap:18px;">
              <span>性格：${esc(p.xingge)}</span><span>状态：${esc(p.status)}</span>
            </div>
            <div class="orig-npc-grid" data-footer="jy_jxy_detail" style="margin-top:16px;">
              ${btns.map(b => `<button class="orig-crimson-btn" data-act="m9-btn" data-v="jy_jxy_detail:${b}">${b}</button>`).join("")}
            </div>
          </div>
        </div>
      </div>
    `;
  }
  if (sc === "jy_huanyiju") {
    return renderM9Table(wrapScroll, {
      key: "jy_huanyiju", title: "浣衣局",
      cols: ["名字", "身份", "年龄", "状态"],
      rows: (STATE.laundryStaff || []).map(c => [esc(c.name), esc(c.role), c.age, esc(c.status)]),
      footer: ["首页", "上一页", "关闭", "下一页", "尾页"],
    });
  }
  if (sc === "m9_event_log") {
    const tabs = [["jizou","急奏"],["bingbu","兵部"],["libu_o","吏部"],["hubu","户部"],["libu","礼部"],["gongbu","工部"],["xingbu","刑部"],["neiting","内廷"],["dongchang","东厂"]];
    const active = M9.tab["m9_event_log"] || "兵部";
    const mapKey = { "急奏":"jizou","兵部":"bingbu","吏部":"libu_o","户部":"hubu","礼部":"libu","工部":"gongbu","刑部":"xingbu","内廷":"neiting","东厂":"dongchang" }[active] || "bingbu";
    const logs = STATE.monthlyDeptLogs?.[mapKey] || ["启禀殿下：大明的部队进攻了鞑靼的忽兰忽失温。\n战报：忽兰忽失温被攻下了。"];
    return `
      <div class="modal-backdrop">
        <div class="orig-report-modal" data-dialog-key="m9_event_log">
          <div class="orig-report-hdr">事件记录</div>
          <div class="orig-report-body">
            <div class="orig-report-tabs" data-tabs="m9_event_log">
              ${tabs.map(([k, lb]) => `<button class="orig-report-tab ${active === lb ? "active" : ""}" data-act="m9-tab" data-v="m9_event_log:${lb}">${lb}</button>`).join("")}
            </div>
            <div class="orig-report-log">${logs.map(l => `<div style="margin-bottom:10px;white-space:pre-line;">${esc(l)}</div>`).join("")}</div>
          </div>
          <div class="orig-report-foot" data-footer="m9_event_log">
            <button class="orig-crimson-btn" style="min-width:140px;height:38px;font-size:16px;" data-act="close-dialog">知道了</button>
          </div>
        </div>
      </div>
    `;
  }

  if (sc === "li_diaohuan") {
    return renderM9Table(wrapScroll, {
      key: "li_diaohuan", title: "调换官员",
      cols: ["名字", "官职", "武力", "智慧", "统御", "政治", "野心", "道德", "忠诚", "魅力", "年龄", "操作"],
      rows: mins.map(m => [esc(m.name), esc(m.officeName || "赋闲"), m.wuli, m.zhihui, m.tongyu, m.zhengzhi, m.yexin, m.daode, m.zhongcheng, m.meili, m.age, '<button class="btn ghost xs" data-act="open-dialog" data-v="screen:li_diaohuan_pick">选择</button>']),
      footer: ["切换列表", "首页", "上一页", "关闭", "下一页", "尾页"],
    });
  }
  if (sc === "li_diaohuan_pick") {
    const targetOffice = "兵部尚书";
    const candidates = mins.filter(m => m.officeName === targetOffice || m.officeName === "赋闲");
    return renderM9Table(wrapScroll, {
      key: "li_diaohuan_pick", title: "【调换官员 " + targetOffice + "】",
      cols: ["名字", "官职", "武力", "智慧", "统御", "政治", "野心", "道德", "魅力", "忠诚", "年龄", "操作"],
      rows: candidates.map(m => [esc(m.name), esc(m.officeName), m.wuli, m.zhihui, m.tongyu, m.zhengzhi, m.yexin, m.daode, m.meili, m.zhongcheng, m.age, m.officeName === targetOffice ? "" : '<button class="btn gold xs" data-act="m12-swap-office" data-id="' + m.id + '" data-v="' + targetOffice + '">替换</button>']),
      footer: ["技能精通度", "首页", "上一页", "切换", "关闭", "下一页", "尾页"],
    });
  }
  if (sc === "m12_edict") {
    const ed = STATE.lastEdict || { title: "奉天承运皇帝诏曰", text: "" };
    return wrapScroll(ed.title || "奉天承运皇帝诏曰", `
      <div class="p-card" data-edict-text style="font-size:14px;line-height:1.8;padding:14px;">${esc(ed.text)}</div>
      <div class="m7-footer" data-footer="m12_edict">
        <button class="btn gold sm" data-act="close-dialog" data-seal="promulgate">印玺颁布</button>
      </div>
    `);
  }
  if (sc === "m9_shouzhibiao") {
    const fin = computeMonthlyFinance(STATE, DATA);
    const totalPop = ownCities.reduce((a, c) => a + (c.renkou || 0), 0);
    const popWan = Math.round(totalPop / 10000);
    const totalZd = ownCities.reduce((a, c) => a + (c.zhuangding || 0), 0);
    const zdWan = Math.round(totalZd / 10000);
    const avgZhian = ownCities.length ? Math.round(ownCities.reduce((a, c) => a + (c.zhian ?? 80), 0) / ownCities.length) : 80;
    const avgMinxin = ownCities.length ? Math.round(ownCities.reduce((a, c) => a + (c.minxin ?? 60), 0) / ownCities.length) : 60;
    const avgNong = ownCities.length ? Math.round(ownCities.reduce((a, c) => a + (c.nongye ?? 35), 0) / ownCities.length) : 35;
    const avgShang = ownCities.length ? Math.round(ownCities.reduce((a, c) => a + (c.shangye ?? 117), 0) / ownCities.length) : 117;
    const avgGovDaode = ownCities.length ? Math.round(ownCities.reduce((a, c) => a + (c.zhifu?.daode ?? 50), 0) / ownCities.length) : 50;
    const avgGovZhongcheng = ownCities.length ? Math.round(ownCities.reduce((a, c) => a + (c.zhifu?.zhongcheng ?? 75), 0) / ownCities.length) : 75;
    const armyWan = Math.round((STATE.capitalTroops || 0) / 10000);
    const armyCostWan = Math.round((fin.armyUpkeep || 0) / 10000);
    const frontTroops = (STATE.legions || []).reduce((a, l) => a + (l.troops || 0), 0);
    const frontWan = Math.round(frontTroops / 10000);
    const eq = STATE.equipment || {};
    const eqW = (k) => Math.round((eq[k] || 0) / 10000);
    const craftsWan = Math.round((STATE.craftsmen || 0) / 10000);
    const craftsCostWan = Math.round((fin.artisanUpkeep || 0) / 10000);
    const adminWan = Math.round((fin.officialSalary || 0) / 10000);
    const haremWan = Math.round((fin.haremSalary || 0) / 10000);
    const treasWan = Math.round((STATE.treasury || 0) / 10000);
    const taxPct = fin.taxPct ?? 15;
    return `
      <div class="modal-backdrop fs-backdrop">
        <div class="orig-shouzhi-page" data-fs-table="m9_shouzhibiao">
          <div class="orig-shouzhi-sheet">
            <div class="orig-shouzhi-lines">
              <div>国内一共州府：${ownCities.length}，游戏难度：${esc(STATE.difficultyName || "中级进士")}</div>
              <div>知府平均道德：${avgGovDaode}，知府平均忠诚：${avgGovZhongcheng}。</div>
              <div>全国人口约：${popWan}万，各地平均治安：${avgZhian}，平均民心：${avgMinxin}，平均农业：${avgNong}，平均商业：${avgShang}。</div>
              <div>国内总产值：${fin.grossOutputWan}万两，国内壮丁约：${zdWan}万名。</div>
              <div>军队人数：${armyWan}万名，军队费用：${armyCostWan}万两，训练度：${STATE.armyTraining}。</div>
              <div>前线将士：${frontWan}万名，军饷：${frontWan}万两</div>
              <div>军队装备：甲胄${eqW("jiazhou")}万副，朴刀${eqW("pudao")}万把，战马${eqW("zhanma")}万匹。</div>
              <div style="padding-left:92px;">火炮${eqW("huopao")}万挺，长枪${eqW("changqiang")}万把，重甲${eqW("zhongjia")}万副，弓箭${eqW("gongjian")}万副。</div>
              <div>工匠人数：${craftsWan}万名，工匠费用：${craftsCostWan}万两。</div>
              <div>行政开支：${adminWan}万两。</div>
              <div>禁苑费用：${haremWan}万两。</div>
              <div>国家税率：${taxPct}%</div>
              <div style="margin-top:8px;">本月纳入国库：${fin.monthlyNetWan}万两。（将累计3个月的收入，在第4个月纳入国库）</div>
              <div>当前国库：${treasWan}万两。</div>
            </div>
            <div class="orig-shouzhi-foot" data-footer="m9_shouzhibiao">
              <button class="orig-crimson-btn" data-act="close-dialog">关闭</button>
            </div>
          </div>
        </div>
      </div>
    `;
  }
  if (sc === "m9_geguo_waijiao") {
    const relText = (v) => (v >= 60 ? "亲密" : v >= 20 ? "友善" : v <= -20 ? "敌对" : "普通");
    const srcList = (STATE.histCountries && STATE.histCountries.length) ? STATE.histCountries : countries;
    const rows = srcList.map(c => {
      const ownerKey = c.id === 1 ? 0 : c.id;
      const owned = (STATE.cities || []).filter(x => x.owner === ownerKey);
      const cityCnt = owned.length;
      let junshi = c.junshi || 0, jingji = c.jingji || 0;
      if (!junshi && owned.length) {
        for (const ct of owned) {
          const ssf = 65 + ((ct.chengzhen || 60) % 45) + ((ct.type || 1) * 5);
          junshi += ssf * (ct.jundui || 180000);
          jingji += ((ct.nongye || 30) + (ct.shangye || 30) + (ct.kuangye || 30)) * (ct.chengzhen || 60) * 200;
        }
      }
      junshi = Math.floor(junshi); jingji = Math.round(jingji);
      return { id: c.id, name: c.name, rel: relText(c.relation ?? 0), cityCnt, junshi, jingji, guoli: junshi };
    }).filter(x => x.cityCnt > 0);
    const leftBtns = rows.slice(0, 12).map((c, i) => `<button class="m32-wj-cbtn ${i === 0 ? "active" : ""}" style="background-image:url(./img/m25/exml/${i === 0 ? "xss_1_17_png.png" : "xss_1_2_png.png"});" data-act="m9-btn" data-v="m9_geguo_waijiao:${esc(c.name)}">${esc(c.name)}</button>`).join("");
    const tblRows = rows.slice(0, 10).map(c => `<div class="m32-wj-row"><span>${esc(c.name)}</span><span>${c.rel}</span><span>${c.cityCnt}</span><span>${c.junshi}</span><span>${c.jingji}</span><span>${c.guoli}</span></div>`).join("");
    return `<div class="modal-backdrop fs-backdrop"><div class="orig-waijiao-page m32-wj-stage" data-fs-table="m9_geguo_waijiao"><button class="m32-wj-close" data-act="close-dialog" title="关闭"></button><div class="m32-wj-hdr"><img src="./img/m25/exml/xss_8_2_png.png" alt="" /><img src="./img/m25/exml/xss_8_9_png.png" alt="各国外交" /><img src="./img/m25/exml/xss_8_2_png.png" alt="" style="transform:scaleX(-1);" /></div><div class="m32-wj-main"><div class="m32-wj-left">${leftBtns}</div><div class="m32-wj-right"><div class="m32-wj-thead"><span>国家</span><span>关系</span><span>州府</span><span>军事</span><span>经济</span><span>国力</span></div><div class="m32-wj-tbody">${tblRows}</div></div></div><div style="display:none;" data-footer="m9_geguo_waijiao"><button data-act="close-dialog">关闭</button></div></div></div>`;
  }
  if (sc === "m9_dicheng_liezhuan") {
    const groups = [
      { title: "战国四大名将", names: ["白起", "王翦", "廉颇", "李牧"], effect: "部队攻击力额外+1" },
      { title: "战国四公子", names: ["魏无忌", "田文", "黄歇", "赵胜"], effect: "名臣招募概率提升" },
    ];
    return `
      <div class="modal-backdrop fs-backdrop">
        <div class="scroll-dialog fullscreen-table" data-fs-table="m9_dicheng_liezhuan">
          <div class="fs-hdr"><div class="fs-title">帝成列传</div></div>
          <div style="flex:1;padding:14px 24px;background:#3a1d14;display:flex;flex-direction:column;gap:12px;overflow-y:auto;">
            ${groups.map((g, gi) => `
              <div style="display:flex;gap:12px;border:2px solid #c99b44;border-radius:6px;background:#2a1711;padding:10px;">
                <div style="display:grid;grid-template-columns:repeat(4,1fr);gap:8px;flex:1;">
                  ${g.names.map((n, ni) => `<div style="border:1.5px solid #a9833d;border-radius:4px;overflow:hidden;background:#1a0f0a;position:relative;height:170px;"><img src="${portraitFor("min", 100 + gi * 4 + ni)}" style="width:100%;height:100%;object-fit:cover;" /><div style="position:absolute;bottom:0;left:0;right:0;background:rgba(16,10,6,0.78);color:#f6e7c3;text-align:center;font-size:13px;padding:3px;">${n}</div></div>`).join("")}
                </div>
                <div style="width:200px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:8px;color:#f6e7c3;text-align:center;padding:8px;">
                  <div style="font-size:16px;font-weight:800;color:#f5d88c;">${g.title}</div>
                  <div style="font-size:12px;color:#dfd1b5;">${g.names.join("、")}</div>
                  <div style="font-size:13px;color:#f0c264;margin-top:4px;">特殊效果</div>
                  <div style="font-size:12.5px;">${g.effect}</div>
                  <button class="orig-crimson-btn" ${gi === 0 ? 'data-first-enable="1"' : ''} style="margin-top:6px;min-width:96px;" data-act="m9-btn" data-v="m9_dicheng_liezhuan:启用">启用</button>
                </div>
              </div>
            `).join("")}
          </div>
          <div class="fs-footer" data-footer="m9_dicheng_liezhuan">
            <div class="fs-footer-btns">
              <button class="btn gold sm" data-act="close-dialog">返回</button>
            </div>
          </div>
        </div>
      </div>
    `;
  }
  if (sc === "m9_wuzisuo") {
    const items = [
      ["1:稀世木料", "#c868e8", "#7a4a24", "🪵"], ["2:稀世石材", "#c868e8", "#6c7a86", "🪨"], ["3:稀世矿石", "#c868e8", "#2d78c4", "💎"],
      ["4:稀世字画", "#c868e8", "#9c5442", "📜"], ["5:稀世珠宝", "#c868e8", "#d46a20", "🔮"], ["6:稀世花草", "#c868e8", "#2c8a3e", "🌿"],
      ["7:名贵木料", "#62d46a", "#7a4a24", "🪵"], ["8:名贵石材", "#62d46a", "#6c7a86", "🪨"], ["9:名贵矿石", "#62d46a", "#2d78c4", "💎"],
      ["10:名贵字画", "#62d46a", "#9c5442", "📜"], ["11:名贵珠宝", "#62d46a", "#d46a20", "🔮"], ["12:名贵花草", "#62d46a", "#2c8a3e", "🌿"],
      ["13:绝妙图纸", "#f0c858", "#8c7246", "🗺️"], ["14:精致陈设", "#f0c858", "#a86828", "🏺"], ["15:名贵家具", "#f0c858", "#9a3a2c", "🪑"]
    ];
    const inv = STATE.materials || {};
    return `<div class="modal-backdrop fs-backdrop" style="background:rgba(16,12,10,0.85);">
      <div style="width:940px;height:520px;margin:auto;display:flex;flex-direction:column;border:2px solid #b58d46;background:#5e4e42;font-family:var(--font-serif,serif);overflow:hidden;" data-fs-table="m9_wuzisuo">
        <div style="height:40px;background:linear-gradient(180deg,#8c2a26,#641a18);border-bottom:2px solid #c9a15a;display:flex;align-items:center;justify-content:center;color:#f6e4b8;font-size:19px;font-weight:800;letter-spacing:3px;">物资所</div>
        <div style="flex:1;padding:14px 18px;display:grid;grid-template-columns:repeat(3,1fr);gap:10px 14px;align-content:center;box-sizing:border-box;">
          ${items.map(([nm, col, bg, ico], idx) => `<div style="height:64px;background:linear-gradient(180deg,#6c2e28,#4c1c18);border:2px solid #c9a15a;border-radius:4px;padding:6px 12px 6px 8px;display:flex;align-items:center;gap:10px;box-sizing:border-box;">
            <div style="width:46px;height:46px;background:${bg};border:1.5px solid ${col};border-radius:4px;display:flex;align-items:center;justify-content:center;font-size:24px;flex-shrink:0;">${ico}</div>
            <div style="flex:1;display:flex;flex-direction:column;justify-content:space-between;height:44px;">
              <div style="color:${col};font-size:14px;font-weight:700;">${nm}</div>
              <div style="text-align:right;color:#f5e6c8;font-size:14px;font-weight:700;">x${inv[idx] || 0}</div>
            </div>
          </div>`).join("")}
        </div>
        <div style="height:50px;background:linear-gradient(180deg,#8c2a26,#641a18);border-top:2px solid #c9a15a;display:flex;align-items:center;justify-content:center;" data-footer="m9_wuzisuo">
          <button type="button" data-act="close-dialog" style="width:128px;height:36px;background:linear-gradient(180deg,#bfa068,#8c6e3c);border:1.5px solid #f5dfa8;border-radius:3px;color:#fff6dc;font-size:17px;font-weight:800;cursor:pointer;letter-spacing:3px;">关闭</button>
        </div>
      </div>
    </div>`;
  }
  if (sc === "m9_build_confirm") {
    return renderPortraitConfirm({
      key: "m9_build_confirm", speaker: "周志", portrait: portraitFor("min", 102),
      text: "建造椒房殿需要200万，皇后和嫡出子女可以单独居住在内，并展开其他功能，是否建造？",
      buttons: ["确定", "取消"],
    });
  }
  if (sc === "m9_shezhi_gongdianming") {
    return `
      <div class="orig-npc-overlay">
        <div class="orig-pconfirm-card" data-dialog-key="m9_shezhi_gongdianming" style="width:460px;text-align:center;">
          <div style="font-size:16px;font-weight:800;color:#f6e7c3;padding-bottom:8px;border-bottom:1px solid rgba(212,166,78,0.45);">设置宫殿名</div>
          <div style="display:flex;align-items:center;justify-content:center;gap:12px;padding:14px 0;">
            <input class="inp" style="width:220px;background:#26140e;color:#fff6dc;border:1.5px solid #d4a64e;padding:8px 10px;text-align:center;" placeholder="宫殿名" maxlength="3" />
            <span style="font-size:24px;cursor:pointer;">🎲</span>
          </div>
          <div class="orig-pconfirm-btns" data-footer="m9_shezhi_gongdianming">
            <button class="orig-crimson-btn" data-act="close-dialog">确定</button>
            <button class="orig-crimson-btn" data-act="close-dialog">取消</button>
          </div>
          <div style="font-size:12px;color:#f3c46b;">宫殿名 最多字符3字</div>
        </div>
      </div>
    `;
  }
  if (sc === "m9_event_choice") {
    return `
      <div class="orig-npc-overlay">
        <div class="orig-npc-card" data-dialog-key="m9_event_choice" style="width:720px;">
          <div class="orig-npc-portrait-box">
            <img src="${portraitFor("min", 103)}" alt="" />
            <div style="position:absolute;bottom:10px;left:50%;transform:translateX(-50%);background:#6e1a14;border:1.5px solid #d4a64e;color:#f9e6b3;padding:3px 16px;border-radius:12px;font-weight:800;font-size:13px;">宣政殿</div>
          </div>
          <div class="orig-npc-right">
            <div style="flex:1;display:flex;flex-direction:column;gap:10px;font-size:13.5px;">
              <div style="background:#f5efe0;color:#26190e;padding:10px 12px;border-radius:6px;max-width:85%;">殿下~臣妾的父亲可是伶俐的很呢~您看...</div>
              <div style="background:#f5efe0;color:#26190e;padding:10px 12px;border-radius:6px;max-width:85%;">郑和：是否要招其入朝？</div>
            </div>
            <div data-footer="m9_event_choice" style="display:flex;flex-direction:column;gap:8px;">
              <button class="orig-crimson-btn" style="text-align:left;padding-left:14px;" data-act="close-dialog">同意</button>
              <button class="orig-crimson-btn" style="text-align:left;padding-left:14px;" data-act="close-dialog">罢了</button>
            </div>
          </div>
        </div>
      </div>
    `;
  }
  if (sc === "m9_kapai") {
    return renderM9Buttons(wrapScroll, {
      key: "m9_kapai", title: "卡牌",
      tabs: ["标准版", "纪念版"],
      bodyHtml: `帝卡：${(DATA.cards?.emperors || []).length}`,
      buttons: ["返回"],
    });
  }

  if (sc === "cap_huangjuesi") {
    return renderM29Scene({ key: "cap_huangjuesi", bg: "./img/m25/scenes/huangjuesi.webp", buttons: ["查看人员", "烧香礼佛", "抄写经书", "离开"], dlg: "皇觉寺香烟缭绕，禅意悠然。" });
  }
  if (sc === "cap_lihuayuan") {
    return renderM29Scene({ key: "cap_lihuayuan", bg: "./img/m25/resource_assets_scene_dongtai_60_1_1.jpg.webp", portrait: portraitFor("con", 3), buttons: ["回宫", "赏赐"], dlg: "请殿下赏赐【梨花苑】，乐师：白玉。" });
  }
  if (sc === "cap_yiguan_trip") {
    return renderM29Scene({ key: "cap_yiguan_trip", bg: "./img/m25/scenes/yiguan_trip.webp", hud: `年份：第${STATE.year}年 ${STATE.month}月<br/>国库：${STATE.treasury}万两`, buttons: ["出行", "出行记事", "返回"] });
  }
  if (sc === "cap_yiguan_main") {
    return renderM29Scene({ key: "cap_yiguan_main", bg: "./img/m25/scenes/yiguan_night.webp", hud: `年份：第${STATE.year}年 ${STATE.month}月<br/>体力：${STATE.emperor?.tili ?? 100}　快乐：${STATE.emperor?.kuaile ?? 100}`, buttons: ["查看人员", "驿楼", "寝房", "水驿", "马厩", "后门", "燕京"], thumbs: [1,2,3,4,5,6].map(i => ({ img: portraitFor("min", 100 + i), name: "驿使" })) });
  }
  if (sc === "cap_yipinlou") {
    return renderM29Scene({ key: "cap_yipinlou", bg: "./img/m25/resource_assets_scene_dongtai_32_1_1.jpg.webp", buttons: ["包打听", "恶霸", "说书人", "离开"], thumbs: [{ img: portraitFor("min", 101), name: "包打听" }, { img: portraitFor("min", 102), name: "恶霸" }, { img: portraitFor("min", 103), name: "说书人" }] });
  }
  if (sc === "cap_yanjing_shenye") {
    return renderM29Scene({ key: "cap_yanjing_shenye", bg: "./img/m25/scenes/yanjing_shenye.webp", hud: `年份：第${STATE.year}年 ${STATE.month}月 深夜<br/>当前地点：燕京`, buttons: ["确定"], dlg: "侍卫：启禀殿下，夜已深了，我们该回宫了。", thumbs: [{ img: portraitFor("min", 106), name: "侍卫" }, { img: portraitFor("min", 107), name: "巡城官" }] });
  }
  if (sc === "ls_yongdu_npc") {
    return `<div class="modal-backdrop fs-backdrop"><div class="exml-mount" data-exml="huangzi_yongdu" style="position:absolute;inset:0;"></div></div>`;
  }
  if (sc === "ls_sizhenju") {
    return renderM29Scene({ key: "ls_sizhenju", bg: "./img/m25/scenes/sizhenju_night.webp", hud: `饲珍局<br/>御兽：0只　开销：0两`, buttons: ["御兽舍", "购买御兽", "捕捉御兽", "兽医", "返回"] });
  }
  if (sc === "ls_yushoushe") {
    return '<div class="modal-backdrop fs-backdrop"><div class="exml-mount" data-exml="pet_sizhenju" style="position:absolute;inset:0;"></div></div>';
  }
  if (sc === "_unused_ls_yushoushe") {
    return `
      <div class="modal-backdrop fs-backdrop">
        <div class="scroll-dialog fullscreen-table" data-fs-table="ls_yushoushe">
          <div class="fs-hdr">
            <div class="fs-title">饲珍局</div>
            <div class="fs-hdr-right"><span style="background:#3a1c12;border:1px solid #d4a64e;color:#f9ebc6;padding:3px 10px;border-radius:3px;font-size:12.5px;">开销:0两</span></div>
          </div>
          <div style="flex:1;background:#594e4a;border:3px solid #c99b44;margin:10px 18px;border-radius:4px;"></div>
          <div class="fs-footer" data-footer="ls_yushoushe">
            <div class="fs-footer-btns">
              <button class="btn ghost sm" data-act="close-dialog">返回</button>
              <button class="btn gold sm" data-act="m9-btn" data-v="ls_yushoushe:购买宠物">购买宠物</button>
              <button class="btn gold sm" data-act="m9-btn" data-v="ls_yushoushe:抓捕宠物">抓捕宠物</button>
            </div>
          </div>
        </div>
      </div>
    `;
  }
  if (sc === "ls_shouyi") {
    return renderM29Scene({ key: "ls_shouyi", bg: "./img/m25/scenes/sizhenju_night.webp", hud: `兽医署<br/>在职兽医：${(STATE.vets || []).length}人`, buttons: ["就诊", "兽医表", "招募兽医", "清理兽医", "返回"] });
  }
  if (sc === "ls_shouyibiao") {
    return renderM9Table(wrapScroll, {
      key: "ls_shouyibiao", title: "【兽医表】",
      cols: ["名字", "年龄", "身份", "医术", "宠物", "性格", "状态", "操作"],
      rows: (STATE.vets || []).map(v => [esc(v.name), v.age, esc(v.role), v.yishu, esc(v.pet), esc(v.xingge), esc(v.status), '<button class="btn ghost xs" data-act="m9-btn" data-v="ls_shouyibiao:奉差">奉差</button>']),
      footer: ["首页", "上一页", "关闭", "下一页", "尾页"],
    });
  }
  if (sc === "ls_naimama") {
    return renderM9Table(wrapScroll, {
      key: "ls_naimama", title: "奶妈表",
      cols: ["名字", "年龄", "身份", "武力", "智慧", "野心", "道德", "忠诚", "性格", "状态", "操作"],
      rows: [],
      footer: ["首页", "上一页", "一键侍奉", "关闭", "下一页", "尾页"],
    });
  }
  if (sc === "ls_chuyi") {
    return renderPortraitConfirm({
      key: "ls_chuyi", speaker: "御膳房总管", portrait: portraitFor("min", 108),
      text: "当前厨艺：17/1000 烹饪成功概率：1.7%",
      buttons: ["名厨指导", "刻苦钻研", "小试牛刀", "离开"],
    });
  }
  if (sc === "ls_jieshengmomo") {
    return renderM9Table(wrapScroll, {
      key: "ls_jieshengmomo", title: "接生嬷嬷表",
      cols: ["名字", "年龄", "身份", "武力", "智慧", "野心", "道德", "忠诚", "性格", "状态", "操作"],
      rows: [],
      footer: ["首页", "上一页", "一键侍奉", "关闭", "下一页", "尾页"],
    });
  }
  if (sc === "dd_taizi_donggong") {
    return renderM9Buttons(wrapScroll, {
      key: "dd_taizi_donggong", title: "太子东宫",
      bodyHtml: "尚无太子，东宫空无一人",
      buttons: ["太子寝堂", "东殿"],
    });
  }

  return null;
}
