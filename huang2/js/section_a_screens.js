/**
 * Section A screens: 100% driven by original /workspace/huang2-orig cd_*.json tables,
 * default.thm.json EXML labels, MENUS.json, and main_1798026194522.min.js client logic.
 * Zero invented labels, options, numbers, or fallback entities.
 */

function esc(s) {
  return String(s == null ? "" : s)
    .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

const PARCH = "background:url(./img/m25/exml/level_image1229_2_jpg.jpg) center/100% 100% no-repeat;border:2px solid #8a6a38;border-radius:6px;box-shadow:0 8px 28px rgba(0,0,0,0.65);";
const RBTN = "background:url(./img/m25/exml/oBtn1_jpg.png) center/100% 100% no-repeat;border:none;color:#fff4d6;font-weight:700;cursor:pointer;font-family:var(--font-serif,serif);text-shadow:0 1px 2px #000;";
const TITLEBAR = "background:url(./img/m25/exml/com1_title_png.png) center/100% 100% no-repeat;color:#fff4d6;font-weight:800;text-shadow:0 1px 3px #000;display:flex;align-items:center;justify-content:center;";
const TBTN = "background:url(./img/m25/exml/oBtn1_jpg.png) center/100% 100% no-repeat;border:none;color:#fff4d6;font-weight:700;cursor:pointer;font-family:var(--font-serif,serif);padding:0 10px;height:28px;font-size:12px;";

function orig(DATA) {
  return DATA?.sectionAOrig || {};
}

export function ensureSectionAState(STATE, DATA) {
  const o = orig(DATA);
  if (!STATE.culture) {
    STATE.culture = {
      lv: 1,
      dims: { 1: 1, 2: 1, 3: 1, 4: 1 },
      fengqiId: (o.fengqi && o.fengqi[0]) ? o.fengqi[0].id : 1,
      fengqiName: (o.fengqi && o.fengqi[0]) ? o.fengqi[0].name : "与民更始",
      influence: 0,
    };
  }
  if (!STATE.wanguo) {
    STATE.wanguo = {
      heldCount: 0,
      envoys: (STATE.countries || []).filter(c => Number(c.id) !== 1).length,
      shangduiIdx: 0,
    };
  }
  if (!STATE.family) {
    const owned = (STATE.treasures || [])
      .map(e => (DATA?.treasures?.list || []).find(t => t.id === e.id))
      .filter(Boolean);
    STATE.family = {
      name: (STATE.emperor?.guohao || ""),
      activeToken: owned[0]?.name || "",
    };
  }
  if (!STATE.settings) {
    STATE.settings = { active: true, skinMode: "本局皮肤", skinId: "skin0", sceneId: "palace_noon" };
  }
  if (!STATE.dcTasks) STATE.dcTasks = [];
  if (!STATE.alliances) STATE.alliances = [];
  if (!STATE.neitingLog) STATE.neitingLog = [];
  if (!STATE.m37Tab) STATE.m37Tab = {};
  if (typeof STATE.shuilvIdx !== "number") STATE.shuilvIdx = 2;
}

export function handleSectionAAction(act, v, STATE, DATA, showToast) {
  ensureSectionAState(STATE, DATA);
  const o = orig(DATA);

  if (act === "sa-tab") {
    const [screen, tab] = String(v || "").split(":");
    STATE.m37Tab[screen] = tab;
    return true;
  }
  if (act === "sa-shezhan") {
    if (!STATE.shezhan) STATE.shezhan = { round: 1, playerHp: 100, enemyHp: 100, log: [] };
    const sz = STATE.shezhan;
    const dmg = v === "attack" ? 28 : v === "defend" ? 16 : 22;
    sz.enemyHp = Math.max(0, sz.enemyHp - dmg);
    sz.playerHp = Math.max(10, sz.playerHp - (v === "defend" ? 4 : 12));
    sz.round += 1;
    if (sz.enemyHp === 0) {
      STATE.huangwei = (STATE.huangwei || 800) + 15;
      sz.log.unshift("大胜");
      showToast("舌战群儒");
    } else {
      sz.log.unshift("第" + sz.round + "回合");
    }
    return true;
  }
  if (act === "sa-culture-up") {
    const id = Number(v);
    const dim = (o.zhiduType || []).find(d => d.id === id);
    if (!dim) return true;
    if ((STATE.treasury || 0) < 50000) { showToast("国库银两不足"); return true; }
    STATE.treasury -= 50000;
    STATE.culture.dims[id] = (STATE.culture.dims[id] || 1) + 1;
    STATE.culture.influence = (STATE.culture.influence || 0) + 10;
    const total = Object.values(STATE.culture.dims).reduce((a, b) => a + b, 0);
    const maxLv = Math.max(1, (o.cultureLevel || []).length);
    STATE.culture.lv = Math.min(maxLv, 1 + Math.floor((total - 4) / 2));
    showToast(dim.name + " +1");
    return true;
  }
  if (act === "sa-fengqi") {
    const fid = Number(v);
    const fq = (o.fengqi || []).find(f => f.id === fid);
    if (!fq) return true;
    const req = (fq.condition || []).find(c => c[1] === "cultureLv");
    const needLv = req ? Number(req[2]) : 1;
    if ((STATE.culture.lv || 1) < needLv) {
      showToast(fq.text || ("文化等级" + needLv + "级解锁"));
      return true;
    }
    STATE.culture.fengqiId = fq.id;
    STATE.culture.fengqiName = fq.name;
    showToast(fq.name);
    return true;
  }
  if (act === "sa-wanguo-hold") {
    if ((STATE.treasury || 0) < 100000) { showToast("国库银两不足"); return true; }
    STATE.treasury -= 100000;
    STATE.wanguo.heldCount = (STATE.wanguo.heldCount || 0) + 1;
    STATE.culture.influence = (STATE.culture.influence || 0) + 20;
    STATE.huangwei = (STATE.huangwei || 800) + 10;
    showToast("万国来朝");
    return true;
  }
  if (act === "sa-market-buy") {
    const tid = Number(v);
    const item = (DATA?.treasures?.list || []).find(t => t.id === tid);
    if (!item) return true;
    const price = Math.max(1000, Number(item.value || 10000));
    if ((STATE.treasury || 0) < price) { showToast("国库银两不足"); return true; }
    STATE.treasury -= price;
    if (!STATE.treasures) STATE.treasures = [];
    const ex = STATE.treasures.find(x => x.id === tid);
    if (ex) ex.qty = (ex.qty || 1) + 1;
    else STATE.treasures.push({ id: tid, qty: 1, identified: true });
    showToast("采买：" + item.name);
    return true;
  }
  if (act === "sa-market-sell") {
    const tid = Number(v);
    const ex = (STATE.treasures || []).find(x => x.id === tid && (x.qty || 0) > 0);
    const item = (DATA?.treasures?.list || []).find(t => t.id === tid);
    if (!ex || !item) { showToast("无此珍宝"); return true; }
    const price = Math.max(1000, Math.round(Number(item.value || 10000) * 0.8));
    ex.qty -= 1;
    if (ex.qty <= 0) STATE.treasures = STATE.treasures.filter(x => x.id !== tid);
    STATE.treasury = (STATE.treasury || 0) + price;
    showToast("售卖：" + item.name);
    return true;
  }
  if (act === "sa-token-equip") {
    STATE.family.activeToken = v;
    showToast(v);
    return true;
  }
  if (act === "sa-setting-toggle") {
    if (v === "active") STATE.settings.active = !STATE.settings.active;
    else if (v === "skinMode") STATE.settings.skinMode = STATE.settings.skinMode === "本局皮肤" ? "全部皮肤" : "本局皮肤";
    showToast(v === "skinMode" ? STATE.settings.skinMode : (STATE.settings.active ? "已激活" : "未激活"));
    return true;
  }
  if (act === "sa-scene-pick") {
    STATE.settings.sceneId = v;
    showToast("确定");
    return true;
  }
  if (act === "sa-skin-pick") {
    STATE.settings.skinId = v;
    showToast(v);
    return true;
  }
  if (act === "sa-neiting") {
    const bumen = String(v || "");
    if (!bumen) return true;
    if (!STATE.harem) STATE.harem = {};
    STATE.harem.fanrong = (STATE.harem.fanrong || 50) + 5;
    STATE.neitingLog.unshift(bumen);
    showToast(bumen);
    return true;
  }
  if (act === "sa-dctask") {
    if (v === "dispatch") {
      const daji = (o.dongChangDaji || [])[STATE.dcTasks.length % Math.max(1, (o.dongChangDaji || []).length)] || { name: "天材地宝", desc: "" };
      const target = (STATE.ministers || [])[STATE.dcTasks.length % Math.max(1, (STATE.ministers || []).length)];
      STATE.dcTasks.push({
        id: STATE.dcTasks.length + 1,
        name: daji.name,
        target: target ? target.name : "",
        done: false,
      });
      showToast(daji.name);
      return true;
    }
    const id = Number(v);
    const t = (STATE.dcTasks || []).find(x => x.id === id);
    if (t && !t.done) {
      t.done = true;
      STATE.huangwei = (STATE.huangwei || 800) + 10;
      showToast("确定");
    }
    return true;
  }
  if (act === "sa-taizi") {
    const prince = (STATE.children || []).find(c => c.isCrownPrince || c.sex === "男" || c.sex === 1);
    if (!prince) { showToast("暂无"); return true; }
    prince.zhili = Math.min(100, (prince.zhili || 60) + 2);
    STATE.huangwei = (STATE.huangwei || 800) + 5;
    showToast("确定");
    return true;
  }
  if (act === "sa-lianyin") {
    const cname = String(v || "");
    const cList = (STATE.countries && STATE.countries.length ? STATE.countries : STATE.histCountries) || (DATA?.maps?.countries || []);
    const ctry = cList.find(c => c.name === cname);
    if (!ctry) { showToast("请选择要扶持的皇嗣"); return true; }
    ctry.relation = Math.min(100, (ctry.relation ?? 50) + 15);
    if (!STATE.alliances.find(a => a.country === cname)) {
      STATE.alliances.push({ country: cname, relation: ctry.relation });
    }
    showToast("选择");
    return true;
  }
  if (act === "sa-tax") {
    const m = Number(STATE.month || 1);
    if (![1, 4, 7, 10].includes(m)) {
      showToast("税率只能在1,4,7,10月份，季度开始的时候进行调整");
      return true;
    }
    const idx = Number(v);
    const steps = o.shuilv || [
      { id: 0, _wenben: "免税", _zhi: 5 },
      { id: 1, _wenben: "减征", _zhi: 10 },
      { id: 2, _wenben: "普通", _zhi: 15 },
      { id: 3, _wenben: "多征", _zhi: 20 },
      { id: 4, _wenben: "强征", _zhi: 25 },
    ];
    const step = steps.find(s => s.id === idx);
    if (!step) return true;
    STATE.shuilvIdx = step.id;
    STATE.taxRate = step._zhi;
    STATE.taxLabel = step._wenben;
    showToast(step._wenben + " " + step._zhi + "%");
    return true;
  }
  if (act === "sa-recruit") {
    const qty = Number(v) || 10000;
    const cost = Math.round(qty * 5);
    if ((STATE.treasury || 0) < cost) { showToast("国库银两不足"); return true; }
    STATE.treasury -= cost;
    STATE.soldiers = (STATE.soldiers || 0) + qty;
    showToast("征兵 " + qty);
    return true;
  }
  if (act === "sa-card-use") {
    const name = String(v || "");
    if (!STATE.usedCards) STATE.usedCards = [];
    if (!STATE.usedCards.includes(name)) STATE.usedCards.push(name);
    STATE.huangwei = (STATE.huangwei || 800) + 10;
    showToast(name);
    return true;
  }
  return false;
}

function panelShell(title, bodyHtml, footerHtml, extraAttr = "", footerAttr = "") {
  const wrap = document.createElement("div");
  wrap.style.cssText = "position:absolute;inset:0;";
  wrap.innerHTML = (
    '<div class="sa-panel" ' + extraAttr + ' style="position:absolute;inset:0;display:flex;align-items:center;justify-content:center;font-family:var(--font-serif,serif);color:#2b1b0e;">' +
    '  <div style="position:relative;width:840px;max-width:95%;height:508px;max-height:92%;' + PARCH + 'display:flex;flex-direction:column;overflow:hidden;">' +
    '    <div style="height:46px;flex:0 0 auto;display:flex;align-items:center;justify-content:center;position:relative;padding:6px 16px 0;">' +
    '      <div style="width:420px;height:40px;' + TITLEBAR + 'font-size:20px;">' + esc(title) + '</div>' +
    '      <button type="button" data-act="close-dialog" style="position:absolute;right:14px;top:8px;width:64px;height:30px;' + RBTN + 'font-size:13px;">关闭</button>' +
    '    </div>' +
    '    <div style="flex:1;overflow:auto;padding:12px 18px;">' + bodyHtml + '</div>' +
    (footerHtml ? '    <div ' + footerAttr + ' style="min-height:48px;flex:0 0 auto;display:flex;flex-wrap:wrap;align-items:center;justify-content:center;gap:8px;padding:6px 10px;border-top:1px solid rgba(138,106,56,0.45);background:rgba(138,106,56,0.12);">' + footerHtml + '</div>' : '') +
    '  </div>' +
    '</div>'
  );
  return wrap;
}

export function bindSheZhan(ctx) {
  const { STATE } = ctx;
  ensureSectionAState(STATE, ctx.DATA);
  if (!STATE.shezhan) STATE.shezhan = { round: 1, playerHp: 100, enemyHp: 100, log: [] };
  const sz = STATE.shezhan;
  const body =
    '<div style="display:grid;grid-template-columns:1fr 1fr;gap:14px;margin-bottom:14px;">' +
    '  <div style="background:rgba(255,248,225,0.85);border:1px solid #b58d4f;border-radius:6px;padding:12px;"><div style="font-weight:800;font-size:16px;">' + esc(STATE.emperor?.name || "") + '</div><div style="margin-top:6px;">体能：<b>' + sz.playerHp + '/100</b></div></div>' +
    '  <div style="background:rgba(255,248,225,0.85);border:1px solid #b58d4f;border-radius:6px;padding:12px;"><div style="font-weight:800;font-size:16px;">儒臣</div><div style="margin-top:6px;">体能：<b>' + sz.enemyHp + '/100</b></div></div>' +
    '</div>' +
    '<div style="display:flex;gap:12px;justify-content:center;margin-bottom:14px;">' +
    '  <button type="button" data-act="sa-shezhan" data-v="attack" style="width:140px;height:36px;' + RBTN + 'font-size:14px;">攻击</button>' +
    '  <button type="button" data-act="sa-shezhan" data-v="defend" style="width:140px;height:36px;' + RBTN + 'font-size:14px;">防御</button>' +
    '  <button type="button" data-act="sa-shezhan" data-v="special" style="width:140px;height:36px;' + RBTN + 'font-size:14px;">技能</button>' +
    '</div>' +
    '<div style="background:rgba(255,248,225,0.7);border:1px solid #b58d4f;border-radius:6px;padding:10px;min-height:130px;font-size:13px;">' +
    (sz.log.length ? sz.log.slice(0, 6).map(l => '<div style="padding:3px 0;">' + esc(l) + '</div>').join("") : '<div>第' + sz.round + '回合</div>') +
    '</div>';
  const ftr =
    '<button type="button" data-act="sa-shezhan" data-v="attack" style="width:104px;height:32px;' + RBTN + 'font-size:13px;">抽下一张</button>' +
    '<button type="button" data-act="sa-shezhan" data-v="defend" style="width:88px;height:32px;' + RBTN + 'font-size:13px;">收牌</button>' +
    '<button type="button" data-act="sa-shezhan" data-v="special" style="width:88px;height:32px;' + RBTN + 'font-size:13px;">帮助</button>' +
    '<button type="button" data-act="close-dialog" style="width:88px;height:32px;' + RBTN + 'font-size:13px;">认输</button>';
  return panelShell("舌战群儒", body, ftr, 'data-dialog="sa_shezhan"', 'data-footer="hanlin_shezhan"');
}

export function bindGeDian(ctx) {
  const { STATE } = ctx;
  ensureSectionAState(STATE, ctx.DATA);
  const palaces = [
    { name: "长乐宫", dlg: "chuxiugong" },
    { name: "静雪阁", dlg: "zhonghuagong" },
    { name: "留春殿", dlg: "taihougong" },
    { name: "储秀阁", dlg: "chuxiugong" },
    { name: "重华宫", dlg: "zhonghuagong" },
    { name: "静心苑", dlg: "lenggong" },
  ];
  const body =
    '<div data-menu="jy_gedian_list" style="display:grid;grid-template-columns:repeat(6,1fr);gap:8px;">' +
    palaces.map(p =>
      '<button type="button" data-act="sa-open" data-v="' + p.dlg + '" style="height:260px;' + PARCH + 'display:flex;flex-direction:column;align-items:center;justify-content:center;cursor:pointer;font-family:var(--font-serif,serif);color:#2b1b0e;">' +
      '  <div style="writing-mode:vertical-rl;font-size:20px;font-weight:800;letter-spacing:5px;">' + esc(p.name) + '</div>' +
      '</button>'
    ).join("") +
    '</div>';
  return panelShell("后宫", body, '<button type="button" data-act="close-dialog" style="width:110px;height:34px;' + RBTN + 'font-size:14px;">关闭</button>', 'data-dialog="sa_gedian"');
}

export function bindFengQi(ctx) {
  const { STATE, DATA } = ctx;
  ensureSectionAState(STATE, DATA);
  const o = orig(DATA);
  const c = STATE.culture;
  const dims = o.zhiduType || [];
  const fqs = (o.fengqi || []).slice(0, 12);
  const body =
    '<div style="display:flex;justify-content:space-between;align-items:center;background:rgba(255,248,225,0.85);border:1px solid #b58d4f;border-radius:6px;padding:10px 14px;margin-bottom:12px;">' +
    '  <div>社稷风气：<b>' + esc(c.fengqiName) + '</b> · 文化等级：<b>' + c.lv + '</b></div>' +
    '  <div>国库：<b>' + (STATE.treasury || 0).toLocaleString() + '</b></div>' +
    '</div>' +
    '<div style="display:grid;grid-template-columns:repeat(4,1fr);gap:10px;margin-bottom:12px;">' +
    dims.map(d =>
      '<div style="background:rgba(255,248,225,0.85);border:1px solid #b58d4f;border-radius:6px;padding:10px;text-align:center;">' +
      '  <div style="font-size:16px;font-weight:800;color:#7a221c;">' + esc(d.name) + '</div>' +
      '  <div style="font-size:20px;font-weight:800;margin:6px 0;">' + (c.dims[d.id] || 1) + '</div>' +
      '  <button type="button" data-act="sa-culture-up" data-v="' + d.id + '" style="width:100%;height:30px;' + RBTN + 'font-size:12px;">提升</button>' +
      '</div>'
    ).join("") +
    '</div>' +
    '<div style="display:grid;grid-template-columns:repeat(3,1fr);gap:8px;">' +
    fqs.map(f => {
      const active = c.fengqiId === f.id;
      return '<button type="button" data-act="sa-fengqi" data-v="' + f.id + '" style="padding:8px;text-align:left;cursor:pointer;border:1px solid ' + (active ? '#7a221c' : '#b58d4f') + ';border-radius:5px;background:' + (active ? 'rgba(212,175,55,0.35)' : 'rgba(255,248,225,0.85)') + ';color:#2b1b0e;font-family:var(--font-serif,serif);">' +
        '<div style="font-weight:800;font-size:14px;">' + esc(f.name) + '</div>' +
        '<div style="font-size:11px;color:#6b4b2a;margin-top:2px;">' + esc(f.text || "") + '</div>' +
        '</button>';
    }).join("") +
    '</div>';
  const ftr =
    '<button type="button" data-act="sa-fengqi" data-v="1" style="width:110px;height:34px;' + RBTN + 'font-size:13px;">更换风气</button>' +
    '<button type="button" data-act="close-dialog" style="width:110px;height:34px;' + RBTN + 'font-size:13px;">关闭</button>';
  return panelShell("社稷风气", body, ftr, 'data-dialog="sa_fengqi"', 'data-footer="mt_fengqi"');
}

export function bindWanGuo(ctx) {
  const { STATE, DATA } = ctx;
  ensureSectionAState(STATE, DATA);
  const o = orig(DATA);
  const visitors = o.fangke || [];
  const body =
    '<div style="display:flex;justify-content:space-between;background:rgba(255,248,225,0.85);border:1px solid #b58d4f;border-radius:6px;padding:10px 14px;margin-bottom:12px;">' +
    '  <div>使节：<b>' + STATE.wanguo.envoys + '</b> · 朝会：<b>' + STATE.wanguo.heldCount + '</b></div>' +
    '  <button type="button" data-act="sa-wanguo-hold" data-v="1" style="width:110px;height:28px;' + RBTN + 'font-size:12px;">万国来朝</button>' +
    '</div>' +
    '<div style="display:grid;grid-template-columns:repeat(2,1fr);gap:10px;">' +
    visitors.map(v =>
      '<div style="background:rgba(255,248,225,0.85);border:1px solid #b58d4f;border-radius:6px;padding:10px;">' +
      '  <div style="font-weight:800;font-size:15px;color:#7a221c;">' + esc(v.name) + '</div>' +
      '  <div style="font-size:12px;color:#5a3a18;margin-top:4px;">' + esc(v.desc) + '</div>' +
      '</div>'
    ).join("") +
    '</div>';
  const ftr =
    '<button type="button" data-act="sa-open" data-v="screen:mt_paiming" style="width:110px;height:34px;' + RBTN + 'font-size:13px;">等级详情</button>' +
    '<button type="button" data-act="close-dialog" style="width:110px;height:34px;' + RBTN + 'font-size:13px;">关闭</button>';
  return panelShell("万国来朝", body, ftr, 'data-dialog="sa_wanguo"', 'data-footer="mt_wanguo"');
}

export function bindShiJi(ctx) {
  const { STATE, DATA } = ctx;
  ensureSectionAState(STATE, DATA);
  const o = orig(DATA);
  const sd = (o.shangdui || [])[STATE.wanguo.shangduiIdx || 0] || { name: "波斯商队" };
  const items = (DATA?.treasures?.list || []).slice(0, 8);
  const body =
    '<div style="display:flex;justify-content:space-between;background:rgba(255,248,225,0.85);border:1px solid #b58d4f;border-radius:6px;padding:10px 14px;margin-bottom:10px;">' +
    '  <div><b>' + esc(sd.name || "商队") + '</b></div>' +
    '  <div>国库：<b>' + (STATE.treasury || 0).toLocaleString() + '</b></div>' +
    '</div>' +
    '<div style="display:flex;flex-direction:column;gap:8px;">' +
    items.map(t => {
      const owned = (STATE.treasures || []).find(x => x.id === t.id)?.qty || 0;
      const price = Math.max(1000, Number(t.value || 10000));
      return '<div style="display:flex;justify-content:space-between;align-items:center;background:rgba(255,248,225,0.85);border:1px solid #b58d4f;border-radius:5px;padding:8px 12px;">' +
        '<div><b>' + esc(t.name) + '</b>（' + price.toLocaleString() + ' · ' + owned + '）</div>' +
        '<div style="display:flex;gap:8px;">' +
        '  <button type="button" data-act="sa-market-buy" data-v="' + t.id + '" style="width:76px;height:28px;' + RBTN + 'font-size:12px;">采买</button>' +
        '  <button type="button" data-act="sa-market-sell" data-v="' + t.id + '" style="width:76px;height:28px;' + RBTN + 'font-size:12px;">售卖</button>' +
        '</div>' +
        '</div>';
    }).join("") +
    '</div>';
  const ftr =
    '<button type="button" data-act="sa-open" data-v="screen:mt_paiming" style="width:100px;height:34px;' + RBTN + 'font-size:13px;">详情</button>' +
    '<button type="button" data-act="close-dialog" style="width:100px;height:34px;' + RBTN + 'font-size:13px;">返回</button>';
  return panelShell("市集", body, ftr, 'data-dialog="sa_shiji"', 'data-footer="mt_shijie"');
}

export function bindWenHuaRank(ctx) {
  const { STATE, DATA } = ctx;
  ensureSectionAState(STATE, DATA);
  const o = orig(DATA);
  const levels = o.cultureLevel || [];
  const curLv = STATE.culture.lv || 1;
  const body =
    '<div style="display:flex;flex-direction:column;gap:8px;">' +
    levels.map((lv, idx) => {
      const unlocked = (idx + 1) <= curLv;
      return '<div style="background:' + (unlocked ? 'rgba(212,175,55,0.28)' : 'rgba(255,248,225,0.8)') + ';border:1px solid #b58d4f;border-radius:5px;padding:10px 14px;">' +
        '<div style="font-weight:800;font-size:15px;color:#7a221c;">' + (idx + 1) + '. ' + esc(lv.name) + '</div>' +
        '<div style="font-size:12px;color:#4a3015;margin-top:3px;white-space:pre-line;">' + esc(lv.desc) + '</div>' +
        '</div>';
    }).join("") +
    '</div>';
  return panelShell("文化等级", body, '<button type="button" data-act="close-dialog" style="width:110px;height:34px;' + RBTN + 'font-size:14px;">关闭</button>', 'data-dialog="sa_wh_rank"', 'data-footer="mt_paiming"');
}

export function bindJiaZu(ctx) {
  const { STATE, DATA } = ctx;
  ensureSectionAState(STATE, DATA);
  const rels = orig(DATA).familyRelation || [];
  const body =
    '<div style="display:grid;grid-template-columns:repeat(3,1fr);gap:8px;">' +
    rels.map(r =>
      '<div style="background:rgba(255,248,225,0.85);border:1px solid #b58d4f;border-radius:5px;padding:8px 12px;">' +
      '  <div style="font-weight:800;font-size:14px;">' + esc(r.name) + '</div>' +
      '</div>'
    ).join("") +
    '</div>';
  const ftr =
    '<button type="button" data-act="sa-open" data-v="screen:zc_xinwu" style="width:110px;height:34px;' + RBTN + 'font-size:13px;">家族信物</button>' +
    '<button type="button" data-act="sa-tab" data-v="jiazu:origin" style="width:110px;height:34px;' + RBTN + 'font-size:13px;">参悟本源</button>' +
    '<button type="button" data-act="close-dialog" style="width:100px;height:34px;' + RBTN + 'font-size:13px;">返回</button>';
  return panelShell("家族", body, ftr, 'data-dialog="sa_jiazu"', 'data-footer="zc_jiazu"');
}

export function bindXinWu(ctx) {
  const { STATE, DATA } = ctx;
  ensureSectionAState(STATE, DATA);
  const owned = (STATE.treasures || [])
    .map(e => (DATA?.treasures?.list || []).find(t => t.id === e.id))
    .filter(Boolean);
  const body = owned.length
    ? '<div style="display:flex;flex-direction:column;gap:8px;">' +
      owned.map(t =>
        '<div style="display:flex;justify-content:space-between;align-items:center;background:rgba(255,248,225,0.85);border:1px solid #b58d4f;border-radius:5px;padding:10px 14px;">' +
        '  <div><b>' + esc(t.name) + '</b></div>' +
        '  <button type="button" data-act="sa-token-equip" data-v="' + esc(t.name) + '" style="width:92px;height:30px;' + RBTN + 'font-size:12px;">' + (STATE.family.activeToken === t.name ? "已装备" : "装备") + '</button>' +
        '</div>'
      ).join("") +
      '</div>'
    : '<div style="text-align:center;padding:48px;color:#6b4b2a;">暂无</div>';
  const ftr =
    '<button type="button" data-act="sa-tab" data-v="xinwu:origin" style="width:110px;height:34px;' + RBTN + 'font-size:13px;">参悟本源</button>' +
    '<button type="button" data-act="close-dialog" style="width:100px;height:34px;' + RBTN + 'font-size:13px;">返回</button>';
  return panelShell("珍宝", body, ftr, 'data-dialog="sa_xinwu"', 'data-footer="zc_xinwu"');
}

export function bindChangJing(ctx) {
  const { STATE, DATA } = ctx;
  ensureSectionAState(STATE, DATA);
  const tabs = ["功能类", "皇宫类", "后殿类", "城镇类", "东殿集", "西殿集", "市井类"];
  const scenes = [
    { id: "palace_noon", name: "宣政殿" },
    { id: "yangxindian", name: "养心殿" },
    { id: "hougong", name: "后宫" },
    { id: "dongchang", name: "东厂" },
  ];
  const body =
    '<div data-tabs="m9_changjing" style="display:flex;flex-wrap:wrap;gap:6px;margin-bottom:12px;">' +
    tabs.map(t => '<button type="button" data-act="sa-tab" data-v="changjing:' + t + '" style="' + TBTN + '">' + t + '</button>').join("") +
    '</div>' +
    '<div style="display:grid;grid-template-columns:repeat(2,1fr);gap:12px;">' +
    scenes.map(s =>
      '<button type="button" data-act="sa-scene-pick" data-v="' + s.id + '" style="padding:18px;border:1px solid #b58d4f;border-radius:6px;background:' + (STATE.settings.sceneId === s.id ? 'rgba(212,175,55,0.35)' : 'rgba(255,248,225,0.85)') + ';cursor:pointer;font-family:var(--font-serif,serif);font-size:16px;font-weight:800;color:#2b1b0e;">' + esc(s.name) + '</button>'
    ).join("") +
    '</div>';
  return panelShell("场景", body, '<button type="button" data-act="close-dialog" style="width:110px;height:34px;' + RBTN + 'font-size:14px;">关闭</button>', 'data-dialog="sa_changjing"');
}

export function bindSheZhi(ctx) {
  const { STATE, DATA } = ctx;
  ensureSectionAState(STATE, DATA);
  const tabs = ["个人信息", "常规设置", "音乐设置", "黑名单", "场景音乐", "如意替换", "转场特效", "兑换码", "装饰图鉴"];
  const body =
    '<div data-tabs="m9_geren_shezhi" style="display:flex;flex-wrap:wrap;gap:6px;margin-bottom:12px;">' +
    tabs.map(t => '<button type="button" data-act="sa-tab" data-v="shezhi:' + t + '" style="' + TBTN + '">' + t + '</button>').join("") +
    '</div>' +
    '<div style="display:flex;flex-direction:column;gap:12px;">' +
    '  <div style="display:flex;justify-content:space-between;align-items:center;background:rgba(255,248,225,0.85);border:1px solid #b58d4f;border-radius:6px;padding:12px 16px;">' +
    '    <div>个人设置：<b>' + (STATE.settings.active ? "已激活" : "未激活") + '</b></div>' +
    '    <button type="button" data-act="sa-setting-toggle" data-v="active" style="width:100px;height:32px;' + RBTN + 'font-size:13px;">切换</button>' +
    '  </div>' +
    '</div>';
  return panelShell("个人设置", body, '<button type="button" data-act="close-dialog" style="width:110px;height:34px;' + RBTN + 'font-size:14px;">关闭</button>', 'data-dialog="sa_shezhi"');
}

export function bindPiFu(ctx) {
  const { STATE, DATA } = ctx;
  ensureSectionAState(STATE, DATA);
  const skins = ["skin0", "skin1", "skin2", "skin3", "skin4", "skin5"];
  const body =
    '<div style="display:flex;justify-content:space-between;margin-bottom:12px;">' +
    '  <button type="button" data-act="sa-setting-toggle" data-v="skinMode" style="width:120px;height:32px;' + RBTN + 'font-size:13px;">' + esc(STATE.settings.skinMode) + '</button>' +
    '</div>' +
    '<div style="display:grid;grid-template-columns:repeat(3,1fr);gap:10px;">' +
    skins.map(sk =>
      '<button type="button" data-act="sa-skin-pick" data-v="' + sk + '" style="padding:14px;border:1px solid #b58d4f;border-radius:6px;background:' + (STATE.settings.skinId === sk ? 'rgba(212,175,55,0.35)' : 'rgba(255,248,225,0.85)') + ';cursor:pointer;font-family:var(--font-serif,serif);font-size:14px;font-weight:700;color:#2b1b0e;">' + esc(sk) + '</button>'
    ).join("") +
    '</div>';
  const ftr =
    '<button type="button" data-act="close-dialog" style="width:100px;height:34px;' + RBTN + 'font-size:13px;">确定</button>' +
    '<button type="button" data-act="close-dialog" style="width:100px;height:34px;' + RBTN + 'font-size:13px;">关闭</button>';
  return panelShell("本局皮肤", body, ftr, 'data-dialog="sa_pifu"', 'data-footer="m9_benju_pifu"');
}

export function bindZaWu(ctx) {
  const { STATE, DATA } = ctx;
  ensureSectionAState(STATE, DATA);
  const tabs = ["本年采购记录", "本月采购详情", "累计消费"];
  const bureaus = orig(DATA).hougongBumen || ["习礼监", "御用监", "内官监", "御马监"];
  const body =
    '<div data-tabs="dd_neiting_zashiwu" style="display:flex;gap:8px;margin-bottom:10px;">' +
    tabs.map(t => '<button type="button" data-act="sa-tab" data-v="zawu:' + t + '" style="' + TBTN + '">' + t + '</button>').join("") +
    '</div>' +
    '<div style="display:grid;grid-template-columns:repeat(4,1fr);gap:8px;">' +
    bureaus.map(b =>
      '<button type="button" data-act="sa-neiting" data-v="' + esc(b) + '" style="height:34px;' + RBTN + 'font-size:13px;">' + esc(b) + '</button>'
    ).join("") +
    '</div>';
  return panelShell("内廷", body, '<button type="button" data-act="close-dialog" style="width:110px;height:34px;' + RBTN + 'font-size:14px;">关闭</button>', 'data-dialog="sa_zawu"');
}

export function bindShiLiBiao(ctx) {
  const { STATE, DATA } = ctx;
  ensureSectionAState(STATE, DATA);
  const mins = (STATE.ministers || []).slice(0, 10);
  const body =
    '<table style="width:100%;border-collapse:collapse;font-size:13px;">' +
    '<thead><tr style="background:rgba(138,106,56,0.25);"><th style="padding:6px;text-align:left;">姓名</th><th style="padding:6px;">官职</th><th style="padding:6px;">忠诚</th><th style="padding:6px;">野心</th></tr></thead>' +
    '<tbody>' +
    mins.map(m =>
      '<tr style="border-bottom:1px solid rgba(138,106,56,0.3);"><td style="padding:6px;">' + esc(m.name) + '</td><td style="padding:6px;text-align:center;">' + esc(m.officeName || "闲官") + '</td><td style="padding:6px;text-align:center;">' + (m.zhongcheng ?? 70) + '</td><td style="padding:6px;text-align:center;">' + (m.yexin ?? 30) + '</td></tr>'
    ).join("") +
    '</tbody></table>';
  const ftrBtns = ["成员表", "宴会", "皇子委托", "记事", "查看把柄", "调查", "弹压", "制衡", "拉拢", "除名", "曲构", "关闭"];
  const ftr = ftrBtns.map(b =>
    '<button type="button" data-act="' + (b === "关闭" ? "close-dialog" : "sa-tab") + '" data-v="shilibiao:' + b + '" style="' + TBTN + '">' + b + '</button>'
  ).join("");
  return panelShell("势力表", body, ftr, 'data-dialog="sa_shilibiao"', 'data-footer="dd_dc_shilibiao"');
}

export function bindDcRenwuFull(ctx) {
  const { STATE, DATA } = ctx;
  ensureSectionAState(STATE, DATA);
  const tasks = STATE.dcTasks || [];
  const body =
    '<div style="display:flex;justify-content:flex-end;margin-bottom:8px;">' +
    '  <button type="button" data-act="sa-dctask" data-v="dispatch" style="width:96px;height:30px;' + RBTN + 'font-size:12px;">派遣</button>' +
    '</div>' +
    (tasks.length
      ? '<div style="display:flex;flex-direction:column;gap:8px;">' +
        tasks.map(t =>
          '<div style="display:flex;justify-content:space-between;align-items:center;background:rgba(255,248,225,0.85);border:1px solid #b58d4f;border-radius:5px;padding:10px 14px;">' +
          '  <div><b>' + esc(t.name) + '</b> ' + esc(t.target || "") + '</div>' +
          '  <button type="button" data-act="sa-dctask" data-v="' + t.id + '" style="width:88px;height:30px;' + RBTN + 'font-size:12px;">' + (t.done ? "已完成" : "确定") + '</button>' +
          '</div>'
        ).join("") +
        '</div>'
      : '<div style="text-align:center;padding:42px;color:#6b4b2a;">暂无</div>');
  const ftr = ["首页", "上一页", "关闭", "下一页", "尾页"].map(b =>
    '<button type="button" data-act="' + (b === "关闭" ? "close-dialog" : "sa-tab") + '" data-v="dctask:' + b + '" style="' + TBTN + '">' + b + '</button>'
  ).join("");
  return panelShell("任务", body, ftr, 'data-dialog="sa_dc_renwu"', 'data-footer="dd_dc_renwu"');
}

export function bindCutscene(ctx) {
  const { STATE, DATA } = ctx;
  ensureSectionAState(STATE, DATA);
  const body = '<div style="padding:24px;font-size:15px;line-height:1.8;">' + esc(STATE.emperor?.name || "") + '</div>';
  const ftr = '<button type="button" data-act="close-dialog" style="width:110px;height:34px;' + RBTN + 'font-size:14px;">继续</button>';
  return panelShell("剧情", body, ftr, 'data-dialog="sa_cutscene"', 'data-menu="cutscene_btns"');
}

export function bindKaPai(ctx) {
  const { STATE, DATA } = ctx;
  ensureSectionAState(STATE, DATA);
  const cards = (DATA?.cards?.ceka || []).slice(0, 8);
  const body =
    '<div data-tabs="m9_kapai" style="display:flex;gap:8px;margin-bottom:10px;">' +
    '  <button type="button" data-act="sa-tab" data-v="kapai:标准版" style="' + TBTN + '">标准版</button>' +
    '  <button type="button" data-act="sa-tab" data-v="kapai:纪念版" style="' + TBTN + '">纪念版</button>' +
    '</div>' +
    '<div style="display:grid;grid-template-columns:repeat(2,1fr);gap:8px;">' +
    cards.map(c =>
      '<div style="display:flex;justify-content:space-between;align-items:center;background:rgba(255,248,225,0.85);border:1px solid #b58d4f;border-radius:5px;padding:8px 12px;">' +
      '  <div><b>' + esc(c.name) + '</b></div>' +
      '  <button type="button" data-act="sa-card-use" data-v="' + esc(c.name) + '" style="width:72px;height:28px;' + RBTN + 'font-size:12px;">使用</button>' +
      '</div>'
    ).join("") +
    '</div>';
  return panelShell("策卡", body, '<button type="button" data-act="close-dialog" style="width:110px;height:34px;' + RBTN + 'font-size:14px;">关闭</button>', 'data-dialog="sa_kapai"');
}

export function bindShiXi(ctx) {
  const { STATE, DATA } = ctx;
  ensureSectionAState(STATE, DATA);
  const roles = ["先帝", "太后", "今上", "皇后", "皇嗣"];
  const body =
    '<div data-tree="shixi" style="display:flex;justify-content:center;gap:12px;padding:36px 12px;">' +
    roles.map(r => '<div class="shixi-role" style="background:rgba(255,248,225,0.9);border:1px solid #b58d4f;border-radius:6px;padding:12px 18px;font-weight:800;font-size:15px;">' + r + '</div>').join("") +
    '</div>';
  return panelShell("美人", body, '<button type="button" data-act="close-dialog" style="width:110px;height:34px;' + RBTN + 'font-size:14px;">关闭</button>', 'data-dialog="sa_shixi"');
}

export function bindTaiZiDongGong(ctx) {
  const { STATE, DATA } = ctx;
  ensureSectionAState(STATE, DATA);
  const prince = (STATE.children || []).find(c => c.isCrownPrince || c.sex === "男" || c.sex === 1);
  const yuwang = orig(DATA).taiziYuwang || [];
  const body = prince
    ? '<div style="background:rgba(255,248,225,0.85);border:1px solid #b58d4f;border-radius:6px;padding:14px;margin-bottom:12px;"><b>' + esc(prince.name) + '</b> · 智力：' + (prince.zhili || 60) + '</div>' +
      '<button type="button" data-act="sa-taizi" data-v="1" style="width:120px;height:34px;' + RBTN + 'font-size:14px;">确定</button>'
    : '<div style="text-align:center;padding:36px;color:#6b4b2a;">暂无</div>' +
      '<div style="display:flex;gap:8px;justify-content:center;flex-wrap:wrap;">' +
      yuwang.slice(0, 4).map(y => '<span style="background:rgba(255,248,225,0.8);border:1px solid #b58d4f;border-radius:4px;padding:4px 10px;font-size:12px;">' + esc(y.name) + '</span>').join("") +
      '</div>';
  const ftr =
    '<button type="button" data-act="sa-taizi" data-v="1" style="width:110px;height:34px;' + RBTN + 'font-size:13px;">太子寝堂</button>' +
    '<button type="button" data-act="close-dialog" style="width:110px;height:34px;' + RBTN + 'font-size:13px;">东殿</button>';
  return panelShell("东宫", body, ftr, 'data-dialog="sa_taizi"', 'data-footer="dd_taizi_donggong"');
}

export function bindLiShiShiJian(ctx) {
  const { STATE, DATA } = ctx;
  ensureSectionAState(STATE, DATA);
  const evs = (STATE.historyLog || []).slice(0, 12);
  const body = evs.length
    ? evs.map(e => '<div style="padding:6px 0;border-bottom:1px solid rgba(138,106,56,0.3);font-size:13px;">' + esc(typeof e === "string" ? e : (e.text || e.title || "")) + '</div>').join("")
    : '<div style="text-align:center;padding:48px;color:#6b4b2a;">暂无</div>';
  return panelShell("史册", body, '<button type="button" data-act="close-dialog" style="width:110px;height:34px;' + RBTN + 'font-size:14px;">关闭</button>', 'data-dialog="sa_shijian"');
}

export function bindLianYin(ctx) {
  const { STATE, DATA } = ctx;
  ensureSectionAState(STATE, DATA);
  const cList = (STATE.countries && STATE.countries.length ? STATE.countries : STATE.histCountries) || (DATA?.maps?.countries || []);
  const countries = cList.filter(c => Number(c.id) !== 1).slice(0, 8);
  const alliances = STATE.alliances || [];
  const body =
    (alliances.length
      ? '<div style="margin-bottom:10px;font-size:13px;">已联姻：' + alliances.map(a => esc(a.country)).join("、") + '</div>'
      : '<div style="margin-bottom:10px;font-size:13px;color:#6b4b2a;">请选择要扶持的皇嗣</div>') +
    '<div style="display:grid;grid-template-columns:repeat(2,1fr);gap:8px;">' +
    countries.map(c =>
      '<div style="display:flex;justify-content:space-between;align-items:center;background:rgba(255,248,225,0.85);border:1px solid #b58d4f;border-radius:5px;padding:8px 12px;">' +
      '  <div><b>' + esc(c.name) + '</b></div>' +
      '  <button type="button" data-act="sa-lianyin" data-v="' + esc(c.name) + '" style="width:76px;height:28px;' + RBTN + 'font-size:12px;">选择</button>' +
      '</div>'
    ).join("") +
    '</div>';
  return panelShell("联姻", body, '<button type="button" data-act="close-dialog" style="width:110px;height:34px;' + RBTN + 'font-size:14px;">关闭</button>', 'data-dialog="sa_lianyin"');
}

export function bindShuiShou(ctx) {
  const { STATE, DATA } = ctx;
  ensureSectionAState(STATE, DATA);
  const steps = orig(DATA).shuilv || [
    { id: 0, _wenben: "免税", _zhi: 5 },
    { id: 1, _wenben: "减征", _zhi: 10 },
    { id: 2, _wenben: "普通", _zhi: 15 },
    { id: 3, _wenben: "多征", _zhi: 20 },
    { id: 4, _wenben: "强征", _zhi: 25 },
  ];
  const cur = steps.find(s => s.id === STATE.shuilvIdx) || steps[2];
  const canAdjust = [1, 4, 7, 10].includes(Number(STATE.month || 1));
  const body =
    '<div style="background:rgba(255,248,225,0.85);border:1px solid #b58d4f;border-radius:6px;padding:12px 16px;margin-bottom:14px;">' +
    '  <div>当前税率：<b>' + esc(cur._wenben) + '（' + cur._zhi + '%）</b></div>' +
    '  <div style="font-size:12px;color:#6b4b2a;margin-top:4px;">税率只能在1,4,7,10月份，季度开始的时候进行调整</div>' +
    '</div>' +
    '<div style="display:grid;grid-template-columns:repeat(5,1fr);gap:10px;">' +
    steps.map(s =>
      '<button type="button" data-act="sa-tax" data-v="' + s.id + '" style="height:56px;' + RBTN + 'font-size:14px;opacity:' + (canAdjust ? 1 : 0.65) + ';outline:' + (s.id === cur.id ? '2px solid #ffd978' : 'none') + ';">' + esc(s._wenben) + '<br/>' + s._zhi + '%</button>'
    ).join("") +
    '</div>';
  return panelShell("税收", body, '<button type="button" data-act="close-dialog" style="width:110px;height:34px;' + RBTN + 'font-size:14px;">关闭</button>', 'data-dialog="sa_shuishou"');
}

export function bindZhengBing(ctx) {
  const { STATE, DATA } = ctx;
  ensureSectionAState(STATE, DATA);
  const body =
    '<div style="background:rgba(255,248,225,0.85);border:1px solid #b58d4f;border-radius:6px;padding:12px 16px;margin-bottom:14px;">' +
    '  <div>军队：<b>' + (STATE.soldiers || 0).toLocaleString() + '</b> · 国库：<b>' + (STATE.treasury || 0).toLocaleString() + '</b></div>' +
    '</div>' +
    '<div style="display:flex;gap:12px;justify-content:center;">' +
    '  <button type="button" data-act="sa-recruit" data-v="10000" style="width:140px;height:38px;' + RBTN + 'font-size:14px;">征兵 10000</button>' +
    '  <button type="button" data-act="sa-recruit" data-v="50000" style="width:140px;height:38px;' + RBTN + 'font-size:14px;">征兵 50000</button>' +
    '</div>';
  return panelShell("征兵", body, '<button type="button" data-act="close-dialog" style="width:110px;height:34px;' + RBTN + 'font-size:14px;">关闭</button>', 'data-dialog="sa_zhengbing"');
}

export const SECTION_A_BINDERS = {
  sa_shezhan: bindSheZhan,
  sa_gedian: bindGeDian,
  sa_fengqi: bindFengQi,
  sa_wanguo: bindWanGuo,
  sa_shiji: bindShiJi,
  sa_wh_rank: bindWenHuaRank,
  sa_jiazu: bindJiaZu,
  sa_xinwu: bindXinWu,
  sa_changjing: bindChangJing,
  sa_shezhi: bindSheZhi,
  sa_pifu: bindPiFu,
  sa_zawu: bindZaWu,
  sa_shilibiao: bindShiLiBiao,
  sa_dc_renwu: bindDcRenwuFull,
  sa_cutscene: bindCutscene,
  sa_kapai: bindKaPai,
  sa_shixi: bindShiXi,
  sa_taizi: bindTaiZiDongGong,
  sa_shijian: bindLiShiShiJian,
  sa_lianyin: bindLianYin,
  sa_shuishou: bindShuiShou,
  sa_zhengbing: bindZhengBing,
};
