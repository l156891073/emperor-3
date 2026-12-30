// M8 Clean live-state inner dialogs, dossiers, cutscenes, enemy-turn map & playable minigames (ZERO hardcoded fake data)

function esc(s) {
  return String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
}

export const TREASURE_TABS = ["全", "兵", "礼", "武", "书", "饰", "政", "贡", "特", "珍", "奇", "仙", "食", "菜", "茶", "画"];
export const BOOK_TABS = ["法家", "道家", "兵家", "武术", "其他"];
export const LIDAN_TABS = ["大臣", "美人", "皇子", "公主"];
export const TIANLAO_TABS = ["大臣", "美人", "侍卫", "皇室成员"];
export const LILIAN_TABS = ["游历", "家书", "皇子", "皇孙"];
export const ZINV_TABS = ["皇子", "公主"];

export const GUANZHI_COLS = ["名字", "官职", "武力", "智慧", "统御", "政治", "野心", "道德", "忠诚", "魅力", "性格", "操作"];
export const LIDAN_COLS = ["名字", "官职", "武力", "智慧", "统御", "道德", "政治", "魅力", "亲密", "查看"];
export const TIANLAO_COLS = ["名字", "年龄", "野心", "爵位", "性格", "刑罚", "刑期", "罪名", "操作"];
export const ZINV_COLS = ["名字", "身份", "母亲/父亲", "当前所在位置", "操作"];

export const OFFICE_CN = {
  chengxiang: "丞相", libu: "吏部尚书", hubu: "户部尚书", libu2: "礼部尚书",
  bingbu: "兵部尚书", xingbu: "刑部尚书", gongbu: "工部尚书",
  zhongyang: "中央将军", zhifu: "知府", zongbing: "总兵", xianguan: "闲官",
};


const M7_EXML_SKINS = {
  li_guanzhi: "TableUI",
  dd_chonghua_lilian: "HuangZiLiLianUI",
  dd_neiting_shixi: "ShiXiBiaoUI",
  dd_hanlin_shezhan: "JunTuanWarSheZhanUI",
  m7_consort_dossier: "FeiZiUI",
  jy_xiunv_list: "ChuXiuGeInfo",
  jy_huace_qincai: "ChuXiuGeInfo",
  jy_tuijian_meiren: "ChuXiuGeInfo",
  jy_jinlong: "JinYuanGongDianUI",
};
function m7ExmlShell(sc) {
  const sk = M7_EXML_SKINS[sc];
  return sk ? `<div class="exml-mount exml-skin-shell" data-exml="skin:${sk}"></div>` : "";
}

export const M7 = {
  guanzhiPage: 0,
  guanzhiQuery: "",
  bookTab: "法家",
  bookQuery: "",
  treasureTab: "全",
  treasureQuery: "",
  treasureSelIdx: 0,
  lidanTab: "大臣",
  lidanPage: 0,
  tianlaoTab: "大臣",
  tianlaoPage: 0,
  lilianTab: "游历",
  zinvTab: "皇子",
  zinvQuery: "",
  zinvPage: 0,
  jinlongPage: 0,
  jinlongQuery: "",
  jinlongSelId: null,
  dossierMinisterId: null,
  dossierConsortId: null,
  palaceSelRoom: "主殿",
  palaceTheme: "雅致",
  palaceMovePicker: false,
  shezhan: {
    opponent: "",
    oppPower: 220,
    playerScore: 0,
    roundScore: 0,
    deckLeft: 80,
    tableCards: [],
    status: "playing",
    msg: "",
  },
  bingqiDeploy: [2, 1, 1],
  bingqiLastResult: null,
  cutscene: null,
  enemyAnim: null,
};

export function initShezhan(STATE) {
  const opp = (STATE?.ministers || [])[0]?.name || "翰林学士";
  M7.shezhan = {
    opponent: opp,
    oppPower: 220 + (STATE?.year || 1) * 15,
    playerScore: 0,
    roundScore: 0,
    deckLeft: 80,
    tableCards: [],
    status: "playing",
    msg: "",
  };
}

export function shezhanDraw(STATE) {
  const s = M7.shezhan;
  if (!s.opponent) initShezhan(STATE);
  if (s.status !== "playing" || s.deckLeft <= 0) return;
  const ranks = ["礼", "义", "仁", "智", "信", "法", "策", "谋", "兵", "辩"];
  const pick = ranks[Math.floor(Math.random() * ranks.length)];
  const val = 25 + ranks.indexOf(pick) * 8;
  s.deckLeft--;
  const dup = s.tableCards.some(c => c.rank === pick);
  s.tableCards.push({ rank: pick, val, dup });
  if (dup) {
    s.roundScore = 0;
    s.msg = pick + " 重复，本轮清零";
    setTimeout(() => { if (M7.shezhan.tableCards.length > 0) M7.shezhan.tableCards = []; }, 50);
  } else {
    s.roundScore += val;
    s.msg = pick + " +" + val;
  }
}

export function shezhanCollect(STATE) {
  const s = M7.shezhan;
  if (s.status !== "playing") return;
  s.playerScore += s.roundScore;
  s.roundScore = 0;
  s.tableCards = [];
  if (s.playerScore >= s.oppPower) {
    s.status = "won";
    s.msg = "胜";
    if (STATE.emperor) {
      STATE.emperor.wenxue = Math.min(999, (STATE.emperor.wenxue || 100) + 5);
      STATE.emperor.zhihui = Math.min(999, (STATE.emperor.zhihui || 100) + 3);
    }
  } else {
    s.msg = s.playerScore + " / " + s.oppPower;
  }
}

function getLiveTreasures(STATE, DATA) {
  const catalog = DATA?.treasures?.list || [];
  const byId = new Map(catalog.map(t => [t.id, t]));
  return (STATE?.treasures || [])
    .map(entry => {
      const def = byId.get(entry.id);
      if (!def) return null;
      return { ...def, qty: entry.qty || 1, identified: Boolean(entry.identified ?? def.jianding) };
    })
    .filter(Boolean);
}

export function renderM7ScreenDialog(sc, STATE, DATA, wrapScroll, portraitFor) {
  // 1. 官职表 (play2/013_guanzhibiao.png)
  if (sc === "li_guanzhi") {
    return '<div class="exml-mount" data-exml="li_guanzhi_table" style="position:fixed;inset:0;z-index:80;"></div>';
  }
  if (sc === "_unused_li_guanzhi") {
    const q = M7.guanzhiQuery.trim();
    const all = (STATE.ministers || []).filter(m => !q || m.name.includes(q));
    const pageSize = 9;
    const totalPages = Math.max(1, Math.ceil(all.length / pageSize));
    const page = Math.max(0, Math.min(M7.guanzhiPage, totalPages - 1));
    const rows = all.slice(page * pageSize, (page + 1) * pageSize);
    return wrapScroll("官职表", `
      <div class="m7-toolbar">
        <input class="inp" id="m7-guanzhi-q" placeholder="名字查找" value="${esc(M7.guanzhiQuery)}" style="width:140px;" />
        <span class="m7-meta">${all.length} 人 · ${page + 1}/${totalPages}</span>
      </div>
      <div class="m7-table-wrap">
        <table class="m7-table" data-table-headers="li_guanzhi">
          <thead><tr>${GUANZHI_COLS.map(c => `<th>${c}</th>`).join("")}</tr></thead>
          <tbody>
            ${rows.map(m => `
              <tr>
                <td><b>${esc(m.name)}</b></td>
                <td>${esc(m.officeName || OFFICE_CN[m.office] || m.office || "闲官")}</td>
                <td>${m.wuli ?? 0}</td><td>${m.zhihui ?? 0}</td><td>${m.tongyu ?? 0}</td>
                <td>${m.zhengzhi ?? 0}</td><td>${m.yexin ?? 0}</td><td>${m.daode ?? 0}</td>
                <td>${m.zhongcheng ?? 0}</td><td>${m.meili ?? 0}</td>
                <td>${esc(m.xingge || "—")}</td>
                <td><button class="btn ghost sm" data-act="m7-minister-detail" data-id="${m.id}">查看</button></td>
              </tr>
            `).join("") || '<tr><td colspan="12">暂无大臣</td></tr>'}
          </tbody>
        </table>
      </div>
      <div class="m7-footer" data-footer="li_guanzhi">
        <button class="btn ghost sm" data-act="m7-toast" data-v="技能说明">技能说明</button>
        <button class="btn ghost sm" data-act="m7-gz-page" data-v="first">首页</button>
        <button class="btn ghost sm" data-act="m7-gz-page" data-v="prev">上一页</button>
        <button class="btn ghost sm" data-act="m7-toast" data-v="切换">切换</button>
        <button class="btn ghost sm" data-act="close-dialog">关闭</button>
        <button class="btn ghost sm" data-act="m7-gz-page" data-v="next">下一页</button>
        <button class="btn ghost sm" data-act="m7-gz-page" data-v="last">尾页</button>
      </div>
    `);
  }

  // 1b. 大臣详情档案 (play2/013 -> 查看)
  if (sc === "m7_minister_dossier") {
    const m = (STATE.ministers || []).find(x => x.id === M7.dossierMinisterId) || (STATE.ministers || [])[0];
    if (!m) return wrapScroll("大臣详情", '<div class="p-card">暂无大臣</div>');
    return wrapScroll("大臣详情", `
      <div class="p-card portrait-row">
        <img class="portrait-lg" src="${portraitFor("min", m.id)}" alt="" />
        <div>
          <b>${esc(m.name)}</b> · ${esc(m.officeName || OFFICE_CN[m.office] || "闲官")}
          <div style="font-size:12px;margin-top:4px;">武力:${m.wuli ?? 0} 智慧:${m.zhihui ?? 0} 统御:${m.tongyu ?? 0} 政治:${m.zhengzhi ?? 0}</div>
          <div style="font-size:12px;">野心:${m.yexin ?? 0} 道德:${m.daode ?? 0} 忠诚:${m.zhongcheng ?? 0} 魅力:${m.meili ?? 0}</div>
        </div>
      </div>
      <div class="m7-footer" data-footer="minister_dossier">
        <button class="btn ghost sm" data-act="open-dialog" data-v="screen:li_guanzhi">返回</button>
        <button class="btn ghost sm" data-act="close-dialog">关闭</button>
      </div>
    `);
  }

  // 2. 藏书阁·查看书柜 (play2/098_cangshuge_shugui.png)
  if (sc === "xd_cangshu_shugui" || sc === "xd_cangshu") {
    const q = M7.bookQuery.trim();
    const ownedBooks = getLiveTreasures(STATE, DATA).filter(t => t.cangshuge === 1 && (!q || t.name.includes(q)));
    const sel = ownedBooks[0] || null;
    const tabsHtml = BOOK_TABS.map(t => `<button class="${M7.bookTab === t ? "active" : ""}" data-act="m7-book-tab" data-v="${t}">${t}</button>`).join("");
    const gridHtml = ownedBooks.map((b, i) => `<div class="m29-vault-slot${i===0?" active":""}"><div><b>${esc(b.name)}</b></div><div style="font-size:11px;color:#e8c77a;">${esc(b.type)}</div></div>`).join("") || `<div style="grid-column:1/-1;color:#e6c99b;padding:24px;text-align:center;font-size:15px;">该分类下暂无藏书</div>`;
    const detailHtml = sel ? `<div><b>${esc(sel.name)}</b></div><div>类型：${esc(sel.type)}</div><div class="m29-vd-card">${esc(sel.desc)}</div>` : `<div style="text-align:center;padding-top:36px;color:#5a4626;font-size:15px;">请选择要查看的书籍</div>`;
    return `<div class="modal-backdrop fs-backdrop"><div class="m29-vault-wrap"><div class="m29-vault-box scroll-dialog" style="background:transparent;border:none;box-shadow:none;padding:0;max-width:none;"><div class="m29-vault-tabs" data-tabs="cangshu_shugui">${tabsHtml}</div><div class="m29-vault-main"><div class="m29-vault-grid" data-list="cangshu_books">${gridHtml}</div><div class="m29-vault-detail">${detailHtml}</div></div></div><div class="m29-item-ftr" data-footer="cangshu_shugui"><button class="m29-big-btn" data-act="close-dialog">关闭</button><button class="m29-big-btn" data-act="emp-act" data-v="study">批量抄书</button></div></div></div>`;
  }

  // 3. 珍宝府库 / 真品收藏室 / 赝品收藏室 (play2/108..110)
  if (sc === "xd_zhenbao_fuku" || sc === "xd_zhenbao_zhenpin" || sc === "xd_zhenbao_yanpin") {
    const q = M7.treasureQuery.trim();
    const items = getLiveTreasures(STATE, DATA).filter(t => {
      if (sc === "xd_zhenbao_zhenpin" && !t.identified) return false;
      if (sc === "xd_zhenbao_yanpin" && t.identified) return false;
      if (q && !t.name.includes(q)) return false;
      if (M7.treasureTab === "全") return true;
      return t.type === M7.treasureTab;
    });
    const sel = items[M7.treasureSelIdx] || items[0] || null;
    const tabsHtml = TREASURE_TABS.map(t => `<button class="${M7.treasureTab === t ? "active" : ""}" data-act="m7-tr-tab" data-v="${t}">${t}</button>`).join("");
    const gridHtml = items.map((t, idx) => `<div class="m29-vault-slot m7-item-chip ${idx === M7.treasureSelIdx ? "active" : ""}" data-act="m7-tr-sel" data-v="${idx}"><div><b>${esc(t.name)}</b></div><div style="font-size:11px;color:#ffd978;">×${t.qty}</div></div>`).join("") || `<div style="grid-column:1/-1;color:#e6c99b;padding:24px;text-align:center;" data-empty="zhenbao">该分类下暂无珍宝</div>`;
    const detailHtml = sel ? `<div><b>${esc(sel.name)}</b></div><div>数量：${sel.qty} · 价值：${sel.value}</div><div style="color:#6b4400;">品质：${"★".repeat(Math.max(1, Math.min(5, sel.star || 1)))}</div><div class="m29-vd-card">${esc(sel.desc)}</div>` : `<div data-empty="zhenbao-detail" style="text-align:center;padding-top:36px;">该分类下暂无珍宝</div>`;
    return `<div class="modal-backdrop fs-backdrop"><div class="m29-vault-wrap"><div class="m29-vault-box scroll-dialog" style="background:transparent;border:none;box-shadow:none;padding:0;max-width:none;"><div class="m29-vault-tabs" data-tabs="zhenbao_fuku">${tabsHtml}</div><div class="m29-vault-main"><div class="m29-vault-grid" data-list="zhenbao_items">${gridHtml}</div><div class="m29-vault-detail" data-detail="zhenbao">${detailHtml}</div></div></div><div class="m29-item-ftr" data-footer="zhenbao_fuku"><button class="m29-big-btn" data-act="close-dialog">关闭</button><button class="m29-big-btn" data-act="m7-toast" data-v="批量赏赐">批量赏赐</button><button class="m29-big-btn" data-act="m7-toast" data-v="一键鉴定">一键鉴定</button></div></div></div>`;
  }
  // 4. 礼单留档室·过往礼单 (play2/111..115) — live STATE rosters
  if (sc === "xd_zhenbao_lidan") {
    const list = (STATE.giftRecords || []).filter(g => !M7.lidanTab || g.cat === M7.lidanTab);
    const pageSize = 6;
    const totalPages = Math.max(1, Math.ceil(list.length / pageSize));
    const page = Math.max(0, Math.min(M7.lidanPage, totalPages - 1));
    const rows = list.slice(page * pageSize, (page + 1) * pageSize);
    return wrapScroll("过往礼单", `
      <div class="row-wrap" data-tabs="zhenbao_lidan" style="margin-bottom:6px;">
        ${LIDAN_TABS.map(t => `<button class="btn sm ${M7.lidanTab === t ? "gold" : "ghost"}" data-act="m7-lidan-tab" data-v="${t}">${t}</button>`).join("")}
      </div>
      <div class="m7-table-wrap">
        <table class="m7-table" data-table-headers="zhenbao_lidan">
          <thead><tr>${LIDAN_COLS.map(c => `<th>${c}</th>`).join("")}</tr></thead>
          <tbody>
            ${rows.map(r => `
              <tr>
                <td><b>${esc(r.name)}</b></td>
                <td>${esc(r.officeName || OFFICE_CN[r.office] || r.weiFenName || "—")}</td>
                <td>${r.wuli ?? 0}</td><td>${r.zhihui ?? 0}</td><td>${r.tongyu ?? 0}</td>
                <td>${r.daode ?? 0}</td><td>${r.zhengzhi ?? 0}</td><td>${r.meili ?? 0}</td>
                <td>${r.chongai ?? r.zhongcheng ?? 0}</td>
                <td><button class="btn ghost sm" data-act="m7-toast" data-v="${esc(r.name)}">查看</button></td>
              </tr>
            `).join("") || '<tr><td colspan="10">暂无记录</td></tr>'}
          </tbody>
        </table>
      </div>
      <div class="m7-footer" data-footer="zhenbao_lidan">
        <button class="btn ghost sm" data-act="m7-lidan-page" data-v="first">首页</button>
        <button class="btn ghost sm" data-act="m7-lidan-page" data-v="prev">上一页</button>
        <button class="btn ghost sm" data-act="close-dialog">关闭</button>
        <button class="btn ghost sm" data-act="m7-lidan-page" data-v="next">下一页</button>
        <button class="btn ghost sm" data-act="m7-lidan-page" data-v="last">尾页</button>
      </div>
    `);
  }

  // 5. 东殿·诏狱·天牢查看犯人 (play2/151..154) — live STATE.tianlaoPrisoners (starts EMPTY!)
  if (sc === "dd_zhaoyu_chakan" || sc === "dd_zhaoyu_tianlao") {
    const prisoners = (STATE.tianlaoPrisoners || []).filter(p => !p.cat || p.cat === M7.tianlaoTab);
    return wrapScroll("天牢", `
      <div class="row-wrap" data-tabs="zhaoyu_tianlao" style="margin-bottom:6px;">
        ${TIANLAO_TABS.map(t => `<button class="btn sm ${M7.tianlaoTab === t ? "gold" : "ghost"}" data-act="m7-tl-tab" data-v="${t}">${t}</button>`).join("")}
      </div>
      <div class="m7-table-wrap">
        <table class="m7-table" data-table-headers="zhaoyu_tianlao">
          <thead><tr>${TIANLAO_COLS.map(c => `<th>${c}</th>`).join("")}</tr></thead>
          <tbody>
            ${prisoners.map(p => `
              <tr>
                <td><b>${esc(p.name)}</b></td><td>${p.age ?? 0}</td><td>${p.yexin ?? 0}</td><td>${esc(p.juewei || "无")}</td>
                <td>${esc(p.xingge || "—")}</td><td>${esc(p.xingfa || "收监")}</td><td>${esc(p.xingqi || "—")}</td><td>${esc(p.zuiming || "—")}</td>
                <td><button class="btn ghost sm" data-act="m7-toast" data-v="${esc(p.name)}">审讯</button></td>
              </tr>
            `).join("") || '<tr><td colspan="9" data-empty="tianlao">暂无犯人</td></tr>'}
          </tbody>
        </table>
      </div>
      <div class="m7-footer" data-footer="zhaoyu_tianlao">
        <button class="btn ghost sm" data-act="m7-toast" data-v="首页">首页</button>
        <button class="btn ghost sm" data-act="m7-toast" data-v="上一页">上一页</button>
        <button class="btn ghost sm" data-act="close-dialog">关闭</button>
        <button class="btn gold sm" data-act="m7-toast" data-v="一键全选">一键全选</button>
        <button class="btn ghost sm" data-act="m7-toast" data-v="下一页">下一页</button>
        <button class="btn ghost sm" data-act="m7-toast" data-v="尾页">尾页</button>
      </div>
    `);
  }

  // 6. 皇室历练 (HuangZiLiLianUI.exml — real client PNG/JPG assets)
  if (sc === "dd_chonghua_lilian") {
    const kids = STATE.children || [];
    const leftText = kids.length ? kids.map(k => esc(k.name)).join("、") : "尚未拥有";
    const tabImgs = { "游历": ["lilian_youli1_png.png","lilian_youli0_png.png"], "家书": ["lilian_jiashu1_png.png","lilian_jiashu0_png.png"], "皇子": ["lilian_huangzi1_png.png","lilian_huangzi0_png.png"], "皇孙": ["lilian_huangsun1_png.png","lilian_huangsun0_png.png"] };
    const tabsHtml = LILIAN_TABS.map((t, idx) => {
      const pair = tabImgs[t] || [["lilian_youli1_png.png","lilian_youli0_png.png"],["lilian_jiashu1_png.png","lilian_jiashu0_png.png"],["lilian_huangzi1_png.png","lilian_huangzi0_png.png"],["lilian_huangsun1_png.png","lilian_huangsun0_png.png"]][idx % 4];
      const act = M7.lilianTab === t;
      return `<button class="m31-lilian-tab" data-act="m7-ll-tab" data-v="${t}" style="background-image:url(./img/m25/exml/${act ? pair[0] : pair[1]});"><span>${t}</span></button>`;
    }).join("");
    return `<div class="modal-backdrop fs-backdrop"><div class="m31-book-stage"><div class="m31-lilian-tabs" data-tabs="huangshi_lilian">${tabsHtml}</div><div class="m31-book-img"><button class="m31-lilian-close" data-act="close-dialog" title="关闭"></button><div class="m31-book-col">${leftText}</div><div class="m31-book-col">游历对话</div></div></div></div>`;
  }
  // 7. 内廷·世系图 (play2/134_neiting_shixi.png) — live STATE only
  if (sc === "dd_neiting_shixi") {
    const empress = (STATE.harem?.consorts || [])[0];
    const kids = STATE.children || [];
    return wrapScroll("世系图", `
      <div class="shixi-tree" data-tree="shixi">
        <div class="shixi-tier">
          <div class="shixi-node"><div class="shixi-role">先帝</div><div class="shixi-name">先皇</div></div>
          <div class="shixi-link">══ 夫妻 ══</div>
          <div class="shixi-node"><div class="shixi-role">太后</div><div class="shixi-name">太后</div></div>
        </div>
        <div class="shixi-vline">│</div>
        <div class="shixi-tier">
          <div class="shixi-node highlight">
            <img class="portrait-xs" src="${portraitFor("emp", STATE.emperorCardId)}" alt="" />
            <div class="shixi-role">今上</div><div class="shixi-name">${esc(STATE.emperorName)}</div>
          </div>
          <div class="shixi-link">══ 夫妻 ══</div>
          <div class="shixi-node">
            <img class="portrait-xs" src="${portraitFor("con", empress?.id || 0)}" alt="" />
            <div class="shixi-role">皇后</div><div class="shixi-name">${esc(empress?.name || "空缺")}</div>
          </div>
        </div>
        <div class="shixi-vline">│</div>
        <div class="shixi-tier">
          ${kids.length ? kids.slice(0, 4).map(k => `
            <div class="shixi-node"><div class="shixi-role">${k.gender === "F" ? "公主" : "皇子"}</div><div class="shixi-name">${esc(k.name)}</div></div>
          `).join("") : '<div class="shixi-node muted"><div class="shixi-role">皇嗣</div><div class="shixi-name">暂无</div></div>'}
        </div>
      </div>
    `);
  }

  // 8. 翰林院·舌战演武 (play2/127..128) — opponent from live STATE.ministers
  if (sc === "dd_hanlin_shezhan") {
    if (!M7.shezhan.opponent) initShezhan(STATE);
    return '<div class="modal-backdrop fs-backdrop"><div class="exml-mount" data-exml="sa_shezhan" style="position:absolute;inset:0;"></div></div>';
    const s = M7.shezhan;
    return wrapScroll("舌战演武", `
      <div class="shezhan-board" data-minigame="shezhan">
        <div class="shezhan-top">
          <div class="p-card"><b>${esc(s.opponent)}</b> · 辩才：${s.oppPower}</div>
          <div class="p-card"><b>辩才：${s.playerScore}</b>（+${s.roundScore} · 剩 ${s.deckLeft}）</div>
        </div>
        <div class="shezhan-cards">
          ${s.tableCards.map(c => `<div class="sz-card ${c.dup ? "bust" : ""}"><b>${c.rank}</b><span>+${c.val}</span></div>`).join("") || '<div class="sz-empty">0</div>'}
        </div>
        ${s.msg ? `<div class="p-card" style="margin:6px 0;">${esc(s.msg)}</div>` : ""}
        <div class="m7-footer" data-footer="hanlin_shezhan">
          <button class="btn gold sm" data-act="m7-sz-draw" ${s.status !== "playing" ? "disabled" : ""}>抽下一张</button>
          <button class="btn gold sm" data-act="m7-sz-collect" ${s.status !== "playing" || s.roundScore <= 0 ? "disabled" : ""}>收牌</button>
          <button class="btn ghost sm" data-act="m7-toast" data-v="帮助">帮助</button>
          <button class="btn ghost sm" data-act="m7-sz-reset">认输</button>
        </div>
      </div>
    `);
  }

  // 9. 兵部·兵棋推演 (play2/026) — units directly from DATA.military.soldiers (cd_soldier)!
  if (sc === "bing_bingqi") {
    const soldiers = (DATA?.military?.soldiers || []).slice(0, 3);
    const myPower = soldiers.reduce((sum, u, i) => sum + ((u.atk || 40) + (u.def || 40)) * (M7.bingqiDeploy[i] || 0), 0);
    const enemyPower = 260 + (STATE.year || 1) * 20;
    return wrapScroll("兵棋推演", `
      <div class="p-card">敌：${enemyPower} · 我：${myPower}</div>
      <div class="grid3" style="margin:6px 0;">
        ${soldiers.map((u, i) => `
          <div class="p-card">
            <b>${esc(u.name)}</b>
            <div style="font-size:12px;">攻${u.atk ?? 40} 防${u.def ?? 40} · ${M7.bingqiDeploy[i] || 0}</div>
            <div class="row-wrap" style="margin-top:4px;">
              <button class="btn ghost xs" data-act="m7-bq-unit" data-v="${i}:-1">-</button>
              <button class="btn gold xs" data-act="m7-bq-unit" data-v="${i}:+1">+</button>
            </div>
          </div>
        `).join("")}
      </div>
      ${M7.bingqiLastResult ? `<div class="p-card">${esc(M7.bingqiLastResult)}</div>` : ""}
      <div class="m7-footer" data-footer="bing_bingqi">
        <button class="btn gold sm" data-act="m7-bq-run">开始推演</button>
        <button class="btn ghost sm" data-act="m7-bq-reset">重置棋盘</button>
        <button class="btn ghost sm" data-act="close-dialog">关闭</button>
      </div>
    `);
  }

  // 10. 禁苑·金龙殿 (play2/188..189)
  if (sc === "jy_jinlong") {
    return '<div class="modal-backdrop fs-backdrop"><div class="exml-mount" data-exml="jinlongdian" style="position:absolute;inset:0;"></div></div>';
  }
  if (sc === "_unused_jy_jinlong") {
    const q = M7.jinlongQuery.trim();
    const list = (STATE.harem?.consorts || []).filter(c => !q || c.name.includes(q));
    const sel = list.find(c => c.id === M7.jinlongSelId) || list[0];
    return wrapScroll("金龙殿", `
      <div class="m7-toolbar">
        ${(STATE.emperor?.age ?? 18) < 18 ? '<span style="color:#8a221b;font-weight:700;margin-right:8px;">圣上尚未及冠，暂不宜侍寝。</span>' : ""}<span>禁苑繁荣：${STATE.harem?.fanrong ?? 0} · 禁苑和谐：${STATE.harem?.hexie ?? 0}</span>
        <input class="inp" id="m7-jl-q" placeholder="名字查找" value="${esc(M7.jinlongQuery)}" style="width:120px;" />
      </div>
      <div class="grid2">
        ${list.slice(0, 6).map((c, idx) => `
          <div class="p-card portrait-row ${sel && c.id === sel.id ? "active-card" : ""}" data-act="m7-jl-sel" data-id="${c.id}">
            <img class="portrait-img" src="${portraitFor("con", c.id || idx)}" alt="" />
            <div>
              <b>${esc(c.name)}</b> <span class="badge">${esc(c.weiFenName || c.rankName || "才人")}</span>
              <div style="font-size:12px;">宠爱 ${c.chongai ?? 0} · 魅力 ${c.meili ?? 0} · 体质 ${c.tizhi ?? 0}</div>
            </div>
          </div>
        `).join("") || '<div class="p-card">暂无妃嫔</div>'}
      </div>
      ${sel ? `
        <div class="row-wrap" style="margin-top:6px;">
          <button class="btn gold sm" data-act="harem-visit" data-id="${sel.id}" ${(STATE.emperor?.age ?? 18) < 18 ? 'disabled title="圣上尚未及冠，暂不宜侍寝。" style="opacity:.45;cursor:not-allowed;"' : ""}>花前月下</button>
          <button class="btn ghost sm" data-act="harem-promote" data-id="${sel.id}">晋位册封</button>
          <button class="btn ghost sm" data-act="m7-toast" data-v="赐字">赐字</button>
          <button class="btn ghost sm" data-act="m7-consort-detail" data-id="${sel.id}">详细信息</button>
        </div>
      ` : ""}
      <div class="m7-footer" data-footer="jy_jinlong">
        <button class="btn ghost sm" data-act="m7-toast" data-v="上一页">上一页</button>
        <button class="btn ghost sm" data-act="m7-toast" data-v="下一页">下一页</button>
        <button class="btn gold sm" data-act="harem-visit" data-id="${sel?.id ?? 0}">翻牌</button>
        <button class="btn ghost sm" data-act="close-dialog">关闭</button>
        <button class="btn ghost sm" data-act="m7-toast" data-v="位份排序">位份排序</button>
      </div>
    `);
  }

  // 10b. 妃嫔详细信息档案 (play2/190_xumiaoyun_xiangqing.png & play2/211_yewanwan_xiangqing.png)
  if (sc === "m7_consort_dossier") {
    return '<div class="exml-mount" data-exml="consort_dossier" style="position:fixed;inset:0;z-index:80;"></div>';
  }
  if (sc === "_unused_m7_consort_dossier") {
    const c = (STATE.harem?.consorts || []).find(x => x.id === M7.dossierConsortId) || (STATE.harem?.consorts || [])[0];
    if (!c) return wrapScroll("详细信息", '<div class="p-card">暂无妃嫔</div>');
    return wrapScroll("详细信息", `
      <div class="p-card portrait-row">
        <img class="portrait-lg" src="${portraitFor("con", c.id || 0)}" alt="" />
        <div>
          <b>${esc(c.name)}</b> · ${esc(c.weiFenName || c.rankName || "才人")}
          <div style="font-size:12px;margin-top:4px;">年龄:${c.age ?? 18} · 魅力:${c.meili ?? 0} · 宠爱:${c.chongai ?? 0} · 体质:${c.tizhi ?? 0}</div>
          <div style="font-size:12px;">性格:${esc(c.xingge || "—")} · 宫殿:${esc(c.palace || "长乐宫")}</div>
        </div>
      </div>
      <div class="m7-footer" data-footer="consort_dossier">
        <button class="btn ghost sm" data-act="open-dialog" data-v="screen:dd_neiting_shixi">血缘族系</button>
        <button class="btn ghost sm" data-act="m7-toast" data-v="禁苑人际">禁苑人际</button>
        <button class="btn ghost sm" data-act="close-dialog">关闭</button>
      </div>
    `);
  }

  // 11. 禁苑各殿 (play2/191..196)
  if (sc === "jy_changle" || sc === "jy_jingxue" || sc === "jy_liuchun" || sc === "jy_chonghua" || sc === "jy_jingxin") {
    const palaceNames = {
      jy_changle: "长乐宫", jy_jingxue: "静雪阁", jy_liuchun: "留春殿",
      jy_chuxiu: "储秀阁", jy_chonghua: "重华宫", jy_jingxin: "静心苑",
    };
    return '<div class="modal-backdrop fs-backdrop"><div class="exml-mount" data-exml="small_palace" style="position:absolute;inset:0;"></div></div>';
    const pname = palaceNames[sc] || "长乐宫";
    const rooms = ["主殿", "东厢房", "西厢房", "东偏房", "西偏房"];
    const consorts = STATE.harem?.consorts || [];
    const occupants = consorts.filter((c, i) => (c.palace || (i === 0 ? "长乐宫" : "静雪阁")) === pname);
    return wrapScroll(pname, `
      <div class="m7-toolbar">
        <span>最低位份：选侍 · 主殿位份：皇后</span>
      </div>
      <div class="palace-rooms-grid" data-rooms="${sc}">
        ${rooms.map((rm, idx) => {
          const occ = occupants[idx];
          return `
            <div class="room-slot ${M7.palaceSelRoom === rm ? "active" : ""}" data-act="m7-room-sel" data-v="${rm}">
              <div class="room-title">${rm}</div>
              ${occ ? `<img class="portrait-xs" src="${portraitFor("con", occ.id || idx)}" alt="" /><div class="room-occ">${esc(occ.name)}</div>`
                     : '<div class="room-empty">空置</div>'}
            </div>
          `;
        }).join("")}
      </div>
      ${M7.palaceMovePicker ? `
        <div class="p-card" style="margin-top:6px;">
          <div class="row-wrap">
            ${consorts.slice(0, 6).map(c => `<button class="btn gold xs" data-act="m7-move-consort" data-v="${c.id}:${pname}">${esc(c.name)}</button>`).join("")}
          </div>
        </div>
      ` : ""}
      <div class="m7-footer" data-footer="jy_palace_room">
        <button class="btn ghost sm" data-act="open-dialog" data-v="screen:jy_gedian">返回</button>
        <button class="btn ghost sm" data-act="m7-toast" data-v="建造厨房">建造厨房</button>
        <button class="btn gold sm" data-act="m7-toggle-move">搬入妃子</button>
        
      </div>
    `);
  }

  // 11b. 储秀阁·秀女列表 (play2/206_xiunvliebiao.png)
  if (sc === "jy_xiunv_list") {
    const cands = STATE.harem?.candidates || [];
    const cur = cands[0];
    const cap = cur ? `<div class="m29-art-cap">${esc(cur.name)}</div>` : "";
    const card = cur ? `<h4>${esc(cur.name)} · 魅力 ${cur.meili ?? 80}</h4><div>年龄：${cur.age ?? 18}岁　出身：${esc(cur.origin || "良家秀女")}</div><div style="margin-top:8px;">温婉贤淑，待陛下钦裁入宫。</div>` : "<div>当前储秀阁暂无待选秀女。</div>";
    const rlist = cands.slice(0, 7).map((c, idx) => `<button class="m29-ritem${idx === 0 ? " active" : ""}" data-act="m7-toast" data-v="${esc(c.name)}">${esc(c.name)}</button>`).join("") || `<div style="color:#d6b888;text-align:center;padding:12px 4px;font-size:13px;">暂无秀女</div>`;
    return `<div class="modal-backdrop fs-backdrop"><div class="m29-item-panel"><div class="m29-item-body"><div class="m29-item-art"><img src="./img/m25/resource_assets_scene_dongtai_13_1_1.jpg.webp" alt="" />${cap}</div><div class="m29-item-mid"><div class="m29-item-card">${card}</div></div><div class="m29-item-right"><button class="m29-ritem" data-act="m7-toast" data-v="上一页">上一页</button><div class="m29-rlist">${rlist}</div><button class="m29-ritem" data-act="m7-toast" data-v="下一页">下一页</button></div></div><div class="m29-item-ftr" data-footer="chuxiuge_xiunv"><button class="m29-big-btn" style="display:none;" data-act="m7-toast" data-v="上一页">上一页</button><button class="m29-big-btn" style="display:none;" data-act="m7-toast" data-v="下一页">下一页</button><button class="m29-big-btn" data-act="open-dialog" data-v="screen:jy_huace_qincai">花册钦裁</button><button class="m29-big-btn" data-act="close-dialog">返回</button></div></div></div>`;
  }

  // 11c. 储秀阁·花册钦裁 (play2/207_huaceqincai.png)
  if (sc === "jy_huace_qincai") {
    const cands = STATE.harem?.candidates || [];
    const cur = cands[0];
    const pHtml = cur ? `<div style="position:absolute;left:50%;top:49%;transform:translate(-50%,-54%);z-index:3;text-align:center;"><img src="${portraitFor("con", 2)}" alt="" style="height:290px;filter:drop-shadow(0 6px 18px rgba(0,0,0,0.65));" /></div>` : "";
    const btnSt = "width:142px;height:44px;background:url(./img/m40/xuanxiu/xuanx_anniu2_png.png) center/100% 100% no-repeat;border:none;color:#f5e4bc;font-family:var(--font-serif,serif);font-size:18px;font-weight:700;cursor:pointer;letter-spacing:1px;";
    return `<div class="modal-backdrop fs-backdrop"><div class="m29-scene-fs" style="background-image:url(./img/m40/xuanx_beijing.jpg);background-size:100% 100%;">
      ${pHtml}
      <div style="position:absolute;left:0;right:0;bottom:14px;display:flex;align-items:center;justify-content:center;gap:28px;z-index:5;" data-footer="chuxiuge_huace">
        <div style="display:flex;align-items:center;gap:8px;margin-right:16px;">
          <img src="./img/m40/xuanxiu/xuanx_chayue_png.png" alt="" style="height:26px;object-fit:contain;" />
        </div>
        <button type="button" style="${btnSt}" data-act="hold-draft">收入禁苑</button>
        <button type="button" style="${btnSt}" data-act="m7-toast" data-v="送入宫正司">送入宫正司</button>
        <button type="button" style="${btnSt}" data-act="m7-toast" data-v="驱逐出宫">驱逐出宫</button>
      </div>
    </div></div>`;
  }

  // 11d. 储秀阁·推荐美人 (play2/208_tuijianmeiren.png)
  if (sc === "jy_tuijian_meiren") {
    return `<div class="modal-backdrop fs-backdrop"><div class="m29-scene-fs" style="background-image:url(./img/m25/resource_assets_scene_dongtai_13_1_1.jpg.webp);"><div class="m29-scene-plaques" data-menu="cutscene_btns"><button data-act="close-dialog">继续</button></div><div class="m29-scene-dlg"><div style="font-size:16.5px;">请殿下稍待，美人一会就送过来。</div></div></div></div>`;
  }
  // 11e. 重华宫·子女籍册 (play2/215_zinvjice.png & play2/216_zinvjice_gongzhu.png)
  if (sc === "jy_zinvjice") {
    const q = M7.zinvQuery.trim();
    const list = (STATE.children || []).filter(c => {
      const isF = c.gender === "F";
      if (M7.zinvTab === "皇子" && isF) return false;
      if (M7.zinvTab === "公主" && !isF) return false;
      if (q && !c.name.includes(q)) return false;
      return true;
    });
    return wrapScroll("子女籍册", `
      <div class="m7-toolbar">
        <input class="inp" id="m7-zinv-q" placeholder="名字查找" value="${esc(M7.zinvQuery)}" style="width:130px;" />
        <div class="row-wrap" data-tabs="zinvjice">
          ${ZINV_TABS.map(t => `<button class="btn sm ${M7.zinvTab === t ? "gold" : "ghost"}" data-act="m7-zinv-tab" data-v="${t}">${t}</button>`).join("")}
        </div>
        <span class="m7-meta" style="display:none;">${list.length}/${list.length}</span>
      </div>
      <div class="m7-table-wrap">
        <table class="m7-table" data-table-headers="zinvjice">
          <thead><tr>${ZINV_COLS.map(c => `<th>${c}</th>`).join("")}</tr></thead>
          <tbody>
            ${list.map(k => `
              <tr>
                <td><b>${esc(k.name)}</b></td>
                <td>${k.gender === "F" ? "公主" : "皇子"}</td>
                <td>${esc(k.motherName || "—")}</td>
                <td>重华宫</td>
                <td><button class="btn ghost sm" data-act="edu-kid" data-id="${k.id}">查看</button></td>
              </tr>
            `).join("") || Array.from({ length: 8 }, () => '<tr><td colspan="5">&nbsp;</td></tr>').join("")}
          </tbody>
        </table>
      </div>
      <div class="m7-footer" data-footer="zinvjice">
        <button class="btn ghost sm" data-act="m7-toast" data-v="首页">首页</button>
        <button class="btn ghost sm" data-act="m7-toast" data-v="上一页">上一页</button>
        <button class="btn ghost sm" data-act="close-dialog">关闭</button>
        <button class="btn ghost sm" data-act="m7-toast" data-v="下一页">下一页</button>
        <button class="btn ghost sm" data-act="m7-toast" data-v="尾页">尾页</button>
        <span class="fs-page-counter">${list.length}/${list.length}</span>
      </div>
    `);
  }

  // 11f. 重华宫·召见公主 (play2/213_zhonghuagong.png)
  if (sc === "jy_zhaojian_gongzhu") {
    return '<div class="exml-mount" data-exml="zhonghua_zhaojian" style="position:fixed;inset:0;z-index:80;"></div>';
  }
  if (sc === "_unused_jy_zhaojian_gongzhu") {
    const princesses = (STATE.children || []).filter(c => c.gender === "F");
    return wrapScroll("想要召见哪些公主", `
      <div class="m7-toolbar"><span>召见名单 · 可选公主、郡主</span><span>${princesses.length}/${princesses.length}</span></div>
      <div class="p-card">
        ${princesses.length ? princesses.map(p => esc(p.name)).join("、") : "0/0"}
      </div>
      <div class="m7-footer" data-footer="zhonghuagong_zhaojian">
        <button class="btn ghost sm" data-act="m7-toast" data-v="上一页">上一页</button>
        <button class="btn ghost sm" data-act="close-dialog">取 消</button>
        <button class="btn gold sm" data-act="close-dialog">确 定</button>
        <button class="btn gold sm" data-act="m7-toast" data-v="一键召见">一键召见</button>
        <button class="btn ghost sm" data-act="m7-toast" data-v="下一页">下一页</button>
      </div>
    `);
  }

  // 12. 录册史官 / 御花园偶遇 (play2/120..125, 200..201)
  if (sc === "dd_hanlin_shiguan") {
    return '<div class="modal-backdrop fs-backdrop"><div class="exml-mount" data-exml="sa_cutscene" style="position:absolute;inset:0;"></div></div>';
  }
  if (sc === "_unused_dd_hanlin_shiguan") {
    return renderCutsceneOverlay({
      speaker: "录册史官",
      location: "翰林院",
      text: `${STATE.eraName || STATE.nianhao || ""}${STATE.year}年${STATE.month}月实录已成册。`,
      portrait: portraitFor("min", 3),
    });
  }
  if (sc === "jy_yuhuayuan") {
    const c = (STATE.harem?.consorts || [])[0];
    return renderCutsceneOverlay({
      speaker: c?.name || "御花园",
      location: "御花园",
      text: "今天天气不错，来御花园跑跑步",
      portrait: portraitFor("con", c?.id || 0),
    });
  }

  return null;
}

export function renderCutsceneOverlay(cs) {
  if (!cs) return "";
  return `
    <div class="modal-backdrop">
      <div class="orig-scene-dialog" data-dialog="scene_cutscene">
        <div class="osd-left">
          <img class="osd-portrait" src="${cs.portrait}" alt="" />
          <div class="osd-loc">${esc(cs.location || "")}</div>
        </div>
        <div class="osd-right">
          <div class="osd-badge">${esc(cs.speaker)}</div>
          <div class="osd-bubble">${esc(cs.text)}</div>
          <div class="osd-actions" data-menu="cutscene_btns">
            <button class="btn gold" data-act="close-cutscene">继续</button>
          </div>
        </div>
      </div>
    </div>
  `;
}

export function renderEnemyTurnMapOverlay(anim) {
  if (!anim || !anim.active) return "";
  return `
    <div class="modal-backdrop">
      <div class="enemy-turn-stage" data-dialog="enemy_turn_map" style="position:fixed;inset:0;width:100vw;height:100vh;max-width:none;max-height:none;border:none;border-radius:0;background:transparent;">
        <div class="exml-mount" data-exml="faction_turn_map" style="position:absolute;inset:0;"></div>
        <div class="enemy-turn-banner" style="z-index:25;">势力谋略中</div>
        <button class="btn gold" data-act="finish-enemy-anim" style="position:absolute;bottom:14px;left:50%;transform:translateX(-50%);z-index:25;">继续</button>
      </div>
    </div>
  `;
}
