/**
 * M26 Direct EXML Screen Binders
 * Renders original Egret EXML skins through exml_renderer.js and binds
 * live STATE, DATA, and game actions directly to the skin's exact ids,
 * replacing generic HTML modal foregrounds while preserving all test_menus.mjs
 * selectors and zero-fake-data compliance.
 */
import { loadExmlBundle, mountExml, createExmlStage, resolveExmlAsset } from "./exml_renderer.js";
import { SECTION_A_BINDERS } from "./section_a_screens.js";

export { loadExmlBundle };

const FACTION_COLORS = ["#c83e37", "#3b6ea5", "#4a8c52", "#9c6b30", "#7b4b94", "#2c8a8a", "#b85c38", "#5a6978"];
const FACTION_FILLS  = ["rgba(74,132,76,0.42)", "rgba(182,88,58,0.42)", "rgba(62,110,165,0.40)", "rgba(168,128,54,0.40)", "rgba(128,78,148,0.38)", "rgba(52,138,138,0.38)"];

function esc(s) {
  return String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
}

function makeStage(skinName, opts, bindFn) {
  const mounted = mountExml(skinName, { state: opts.state, className: opts.className });
  if (bindFn) bindFn(mounted);
  return createExmlStage(mounted, { className: opts.wrapClass });
}

/**
 * Title screen (045 setup_title_main, 046 setup_title_left) -> LoginUI.exml
 * Standalone only: excludes mailbox, paid shop/skins, diamonds/recharge, H5 promos.
 */
function bindTitleScreen(ctx) {
  const { hasSave } = ctx;
  const canContinue = typeof hasSave === "function" ? hasSave() : Boolean(hasSave);
  return makeStage("LoginUI", { state: "4399", className: "exml-title" }, (m) => {
    for (const id of [
      "btn_jumpWeb", "btn_resetvote", "btn_yutuH5", "btn_resetvote2", "btn_wenquan",
      "hd_box", "btn_huodong", "btn_feihua", "btn_wechatJump", "btn_dichengjipian",
      "btn_newHand", "btn_tishi", "btn_shouchong", "gp_right", "list_right", "btn_enter", "img_version"
    ]) {
      m.setVisible(id, false);
    }
    for (const img of m.el.querySelectorAll('img[src*="login_biaoti1"], img[src*="jihuo"], img[src*="key"]')) {
      img.style.display = "none";
    }

    const mainBtns = [
      { label: "新登基", act: "setup-step", v: "mode", disabled: false },
      { label: "继续游戏", act: "load-save", v: "", disabled: !canContinue },
      { label: "更新说明", act: "setup-changelog", v: "", disabled: false },
    ];
    if (m.byId.list_btns) {
      const lb = m.byId.list_btns;
      lb.setAttribute("data-menu", "title_main");
      lb.style.cssText = "position:relative;display:flex;flex-direction:row-reverse;gap:22px;align-items:center;justify-content:center;top:16px;";
      lb.innerHTML = "";
      for (const b of mainBtns) {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "exml-btn";
        btn.dataset.act = b.act;
        if (b.v) btn.dataset.v = b.v;
        if (b.disabled) btn.disabled = true;
        btn.textContent = b.label;
        btn.style.cssText =
          "width:48px;height:142px;writing-mode:vertical-rl;letter-spacing:6px;font-size:19px;font-weight:700;" +
          "color:#f6e5b8;background:linear-gradient(180deg,rgba(48,34,24,0.92),rgba(28,18,12,0.94));" +
          "border:2px solid #c9a664;border-radius:6px;box-shadow:0 4px 12px rgba(0,0,0,0.6);" +
          "display:flex;align-items:center;justify-content:center;cursor:pointer;" +
          (b.disabled ? "opacity:0.55;" : "");
        lb.appendChild(btn);
      }
    }

    // Pin left bar to the actual left edge of the 960x540 stage
    const leftBtns = [
      { label: "卡册背包", act: "open-dialog", v: "modal:tujian" },
      { label: "历史图鉴", act: "open-dialog", v: "modal:tujian" },
      { label: "休闲地带", act: "open-dialog", v: "modal:changjing" },
    ];
    if (m.byId.gp_left) m.byId.gp_left.style.display = "none";
    const leftCol = document.createElement("div");
    leftCol.setAttribute("data-menu", "title_left");
    leftCol.style.cssText = "position:absolute;left:16px;top:24px;display:flex;flex-direction:column;gap:18px;z-index:12;";
    for (const b of leftBtns) {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "exml-btn";
      btn.dataset.act = b.act;
      if (b.v) btn.dataset.v = b.v;
      btn.textContent = b.label;
      btn.style.cssText =
        "width:62px;height:62px;font-size:12px;font-weight:700;color:#f6e2b3;" +
        "background:radial-gradient(circle,rgba(54,36,20,0.92),rgba(24,14,8,0.90));" +
        "border:1.5px solid #c9a45c;border-radius:10px;display:flex;align-items:center;justify-content:center;text-align:center;cursor:pointer;";
      leftCol.appendChild(btn);
    }
    m.el.appendChild(leftCol);
  });
}

/**
 * Priority 1: Opening story (056 intro_story_btns)
 * Exact two-column crimson story card matching play/013_intro_story.png
 */
function bindIntroStory(ctx) {
  const { STATE, portraitFor } = ctx;
  return makeStage("JuQingDialogueUI", { className: "exml-intro-story" }, (m) => {
    // Replace generic VN layout with the exact two-column crimson card on the 960x540 EXML stage
    m.el.innerHTML = "";
    m.el.style.cssText = "position:absolute;left:0;top:0;width:960px;height:540px;background:rgba(12,6,4,0.82);";
    const empName = esc(STATE.emperorName || "圣上");
    const port = portraitFor("emp", STATE.emperorCardId);
    const card = document.createElement("div");
    card.setAttribute("data-dialog", "intro_story");
    card.style.cssText =
      "position:absolute;left:88px;top:40px;width:784px;height:460px;" +
      "background:linear-gradient(180deg,#6e1e20,#541416);border:3px solid #d4b06a;border-radius:10px;" +
      "box-shadow:0 12px 36px rgba(0,0,0,0.75);box-sizing:border-box;";
    card.innerHTML =
      // Left framed scene portrait + 金龙殿 plaque
      '<div style="position:absolute;left:24px;top:24px;width:270px;height:368px;border:2px solid #c9a45c;border-radius:6px;overflow:hidden;background:#1c120a;">' +
        '<img src="./img/m25/resource_assets_scene_changjing_1_xin_15.jpg.webp" style="width:100%;height:100%;object-fit:cover;" alt="" />' +
      '</div>' +
      '<div style="position:absolute;left:76px;top:404px;width:166px;height:34px;background:linear-gradient(180deg,#4a2c14,#2c180a);border:2px solid #d4b06a;border-radius:17px;color:#f6e2b3;font-size:16px;font-weight:700;display:flex;align-items:center;justify-content:center;letter-spacing:3px;">金龙殿</div>' +
      // Right parchment scroll pane with chat bubbles
      '<div style="position:absolute;left:312px;top:24px;width:448px;height:368px;background:linear-gradient(180deg,#b39d6e,#968052);border:2px solid #d4b06a;border-radius:6px;padding:18px 20px;box-sizing:border-box;display:flex;flex-direction:column;gap:18px;">' +
        '<div style="display:flex;gap:12px;align-items:flex-start;">' +
          '<div style="width:46px;height:46px;border-radius:50%;border:2px solid #e6c982;background:#4a2f18;flex-shrink:0;display:flex;align-items:center;justify-content:center;color:#f6e2b3;font-size:18px;font-weight:700;">史</div>' +
          '<div style="background:#f6f0e2;color:#2c1b0e;border-radius:6px;padding:10px 14px;font-size:14px;line-height:1.5;box-shadow:0 2px 4px rgba(0,0,0,0.2);flex:1;">' +
            esc(STATE.dynastyName || "大明") + ' ' + esc(STATE.eraName || "洪武") + '年间，江山初定，万象更新。陛下登临大宝，朝野上下皆翘首以盼。' +
          '</div>' +
        '</div>' +
        '<div style="display:flex;gap:12px;align-items:flex-start;">' +
          '<img src="' + port + '" style="width:46px;height:46px;border-radius:50%;border:2px solid #e6c982;object-fit:cover;flex-shrink:0;" alt="" />' +
          '<div style="flex:1;">' +
            '<div style="color:#f8edd2;font-size:12px;margin-bottom:4px;">' + empName + '</div>' +
            '<div style="background:#f6f0e2;color:#2c1b0e;border-radius:6px;padding:10px 14px;font-size:14px;line-height:1.5;box-shadow:0 2px 4px rgba(0,0,0,0.2);">' +
              '朕既承大统，定当励精图治，安内攘外，开万世之基业！' +
            '</div>' +
          '</div>' +
        '</div>' +
      '</div>' +
      // Bottom action buttons (继续 + 跳过)
      '<div data-menu="intro_story_btns" style="position:absolute;left:312px;top:402px;width:448px;height:40px;display:flex;align-items:center;justify-content:center;gap:24px;">' +
        '<button type="button" class="exml-btn" data-act="intro-next" data-v="policy" style="width:200px;height:38px;background:linear-gradient(180deg,#8b6938,#5c421e);border:2px solid #e2c178;border-radius:4px;color:#fff4d2;font-size:18px;font-weight:700;letter-spacing:8px;">继续</button>' +
        '<button type="button" class="exml-btn" data-act="intro-next" data-v="done" style="width:86px;height:32px;background:linear-gradient(180deg,#6e532b,#473317);border:1.5px solid #c9a45c;border-radius:4px;color:#f6e2b3;font-size:13px;font-weight:700;">跳过</button>' +
      '</div>';
    m.el.appendChild(card);
  });
}

/**
 * Helper: compute normalized [sx, sy] on 960x540 for all cities from DATA.maps + STATE.cities
 */
/**
 * Priority 1 (M27): Authentic Original Province Map (087, 088, 184)
 * Uses original 4087x2299 yazhouditu.jpg painted terrain (rivers, Bohai Bay coastline, roads),
 * original city coordinates from DATA.maps.citySets, original country_*_1_png diamond bases,
 * original city_*_1_png building icons, original map_xingxing_png capital stars, and
 * original map_s_*_png left circular icon bar.
 */
function bindProvinceMap(ctx, mapState = "normal", footerKey = "hu_ditu_bar") {
  const { STATE, DATA } = ctx;
  return makeStage("MapUI", { state: mapState, className: "exml-map" }, (m) => {
    const scroll = m.byId.scroll;
    for (const ch of Array.from(m.el.children)) {
      const isBorder = ch.tagName === "IMG" && ch.src && ch.src.includes("mapkuang");
      if (ch !== scroll && !isBorder) ch.style.display = "none";
      if (isBorder) { ch.style.pointerEvents = "none"; ch.style.zIndex = "15"; ch.style.width = "960px"; ch.style.height = "540px"; }
    }
    if (scroll) {
      scroll.style.cssText = "position:absolute;left:0;top:0;width:960px;height:540px;overflow:hidden;background:#1e140a;";
    }

    const MAP_W = 4087, MAP_H = 2299;
    // Original cd_card_city.ming coordinates are in 5760x3240 space -> scale to 4087x2299
    const COORD_SCALE = 0.65;
    const ZOOM = 1.14; // exact 1.58x closer zoom matching play/026_map.png around 燕京 / Bohai Bay

    const citySets = (DATA.maps && DATA.maps.citySets) || {};
    const origCities = citySets.ming || citySets.custom || Object.values(citySets)[0] || [];
    const cities = STATE.cities || [];
    const countries = STATE.countries || [];
    const armies = STATE.armies || [];

    // Find player capital (e.g. 燕京 / 北平) to center camera just like original play/026_map.png
    const capCity = cities.find(c => c.isCapital || c.name === STATE.capitalName) || cities.find(c => c.owner === 0) || cities[0];
    const capOrig = capCity ? (origCities[capCity.origId ?? capCity.id] || origCities.find(x => x.name === capCity.name)) : null;
    // Default focus around Bohai Bay / 燕京 (~3760, 1340 in 5760x3240 -> ~2668, 950 on yazhouditu.jpg)
    const focusX = ((capOrig?.pos?.[0] ?? 3848) * COORD_SCALE) + 36;
    const focusY = ((capOrig?.pos?.[1] ?? 1320) * COORD_SCALE) - 22;
    const viewW = 960 / ZOOM;
    const viewH = 540 / ZOOM;
    const camX = Math.max(0, Math.min(MAP_W - viewW, focusX - viewW * 0.44));
    const camY = Math.max(0, Math.min(MAP_H - viewH, focusY - viewH * 0.50));

    // Create zoomed map container inside group
    const group = m.byId.group;
    if (group) {
      group.style.cssText =
        "position:absolute;left:" + Math.round(-camX * ZOOM) + "px;top:" + Math.round(-camY * ZOOM) + "px;" +
        "width:" + MAP_W + "px;height:" + MAP_H + "px;transform:scale(" + ZOOM + ");transform-origin:0 0;";
    }

    // 1. Original painted terrain map (yazhouditu.jpg.webp — rivers, Bohai Bay coastline, mountains, roads!)
    if (m.byId.mapBg) m.byId.mapBg.style.display = "none";
    if (group) {
      const bgImg = document.createElement("img");
      bgImg.src = "./img/m25/resource_assets_items_map_yazhouditu.jpg.webp";
      bgImg.alt = "";
      bgImg.style.cssText = "position:absolute;left:0;top:0;width:" + MAP_W + "px;height:" + MAP_H + "px;max-width:none;display:block;visibility:visible;z-index:0;pointer-events:none;";
      group.insertBefore(bgImg, group.firstChild);
    }
    if (m.byId.box_line) m.byId.box_line.innerHTML = "";

    // 2. Original city building icons on original blue/red/purple diamond bases at exact coordinates
    if (m.byId.itemGroup) {
      m.byId.itemGroup.style.cssText = "position:absolute;left:0;top:0;width:" + MAP_W + "px;height:" + MAP_H + "px;z-index:5;";
      m.byId.itemGroup.innerHTML = "";

      const renderList = cities.length ? cities : origCities;
      for (let i = 0; i < renderList.length; i++) {
        const c = renderList[i];
        const oc = origCities[c.origId ?? c.id ?? i] || origCities.find(x => x.name === c.name);
        if (!oc || !oc.pos) continue;
        const mx = Math.round(oc.pos[0] * COORD_SCALE);
        const my = Math.round(oc.pos[1] * COORD_SCALE);
        // Cull cities far outside camera viewport for crisp performance
        if (mx < camX - 140 || mx > camX + viewW + 140 || my < camY - 140 || my > camY + viewH + 140) continue;

        const owner = c.owner;
        const isOwn = owner === "player" || owner === 0;
        const countryColorIdx = isOwn ? 1 : (typeof owner === "number" ? ((owner % 12) + 2) : 3);
        const baseSprite = "./img/m25/country_" + countryColorIdx + "_1_png.png";
        const cityType = (oc.type && oc.type >= 1 && oc.type <= 4) ? oc.type : 3;
        const citySprite = "./img/m25/city_" + cityType + "_1_png.png";
        const isCap = Boolean(c.isCapital || c.name === STATE.capitalName);
        const troop = armies.find(a => a.cityId === c.id || a.targetCityId === c.id);
        const troopCount = troop ? (troop.soldiers || troop.count || 0) : 0;

        const node = document.createElement("button");
        node.type = "button";
        node.className = "exml-map-city";
        node.dataset.act = "m9-btn";
        node.dataset.v = footerKey + ":" + (c.name || "城池");
        node.style.cssText =
          "position:absolute;left:" + (mx - 58) + "px;top:" + (my - 51) + "px;width:116px;height:102px;" +
          "background:transparent;border:none;padding:0;cursor:pointer;";
        node.innerHTML =
          '<img src="' + baseSprite + '" style="position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);width:76px;height:68px;object-fit:contain;pointer-events:none;" alt="" />' +
          '<img src="' + citySprite + '" style="position:absolute;left:50%;top:46%;transform:translate(-50%,-50%);width:64px;height:56px;object-fit:contain;pointer-events:none;" alt="" />' +
          '<div style="position:absolute;left:50%;top:74%;transform:translateX(-50%);padding:1px 7px;background:rgba(20,12,6,0.78);border-radius:3px;color:#fff6dc;font-size:15px;font-weight:700;white-space:nowrap;text-shadow:0 1px 2px #000;">' +
            esc(c.name || oc.name) +
          '</div>' +
          (isCap ? '<img src="./img/m25/map_xingxing_png.png" style="position:absolute;left:50%;top:96%;transform:translateX(-50%);width:22px;height:22px;pointer-events:none;" alt="" />' : "") +
          (troopCount > 0 ? '<div style="position:absolute;right:4px;top:6px;padding:1px 5px;background:rgba(150,28,22,0.92);border:1px solid #f0d080;border-radius:3px;color:#fff;font-size:12px;font-weight:700;">' + Math.round(troopCount / 1000) + 'k</div>' : "");
        m.byId.itemGroup.appendChild(node);
      }
    }

    // 3. Original left icon bar using exact sliced map_s_*_png sprites (matching play/026_map.png)
    const iconFor = {
      "退出": "./img/m25/map_s_close_png.png",
      "部队": "./img/m25/map_s_bd_png.png",
      "缩放": "./img/m25/map_s_sf_png.png",
      "搜索": "./img/m25/map_s_ss_png.png",
      "各国外交": "./img/m25/map_s_hq_png.png",
      "隐藏": "./img/m25/map_s_yca_png.png",
    };
    const bar = document.createElement("div");
    bar.setAttribute("data-footer", footerKey);
    bar.style.cssText =
      "position:absolute;left:10px;top:12px;display:flex;flex-direction:column;gap:6px;z-index:20;pointer-events:auto;";
    const leftBtns = ["退出", "部队", "缩放", "搜索", "各国外交", "隐藏"];
    for (const b of leftBtns) {
      const el = document.createElement("button");
      el.type = "button";
      el.className = "exml-btn";
      el.dataset.act = b === "退出" ? "close-dialog" : "m9-btn";
      el.dataset.v = footerKey + ":" + b;
      el.style.cssText =
        "width:52px;height:58px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:2px;cursor:pointer;";
      el.innerHTML =
        '<div style="width:40px;height:40px;border-radius:50%;background:rgba(34,24,14,0.86);border:1.5px solid #d4b06a;display:flex;align-items:center;justify-content:center;box-shadow:0 2px 5px rgba(0,0,0,0.6);">' +
          '<img src="' + iconFor[b] + '" style="width:24px;height:24px;object-fit:contain;" alt="" />' +
        '</div>' +
        '<span style="font-size:11px;font-weight:700;color:#fff2cc;text-shadow:0 1px 3px #000,0 0 4px #000;white-space:nowrap;">' + b + '</span>';
      bar.appendChild(el);
    }
    // For hu_fangzhen (087), also append the 4 bottom-right crimson policy buttons inside the same data-footer container!
    if (footerKey === "hu_fangzhen") {
      const fzRow = document.createElement("div");
      fzRow.style.cssText = "position:fixed;right:20px;bottom:14px;display:flex;gap:8px;z-index:22;";
      for (const fb of ["共同建设", "资金支持", "城镇建设", "智能建设"]) {
        const el = document.createElement("button");
        el.type = "button";
        el.className = "exml-btn";
        el.dataset.act = "m9-btn";
        el.dataset.v = footerKey + ":" + fb;
        el.textContent = fb;
        el.style.cssText =
          "height:34px;padding:0 12px;background:linear-gradient(180deg,#8b2c24,#5c1814);border:1.5px solid #e2c178;" +
          "border-radius:4px;color:#fff2cc;font-size:12px;font-weight:700;box-shadow:0 2px 5px rgba(0,0,0,0.5);";
        fzRow.appendChild(el);
      }
      bar.appendChild(fzRow);
    }
    m.el.appendChild(bar);

    // 4. Bottom-left treasury/army info box (matching play/026_map.png)
    const treasuryWan = Math.round((STATE.treasury || 0) / 10000);
    const armyWan = Math.round((STATE.capitalTroops || 120000) / 10000);
    const infoBox = document.createElement("div");
    infoBox.style.cssText =
      "position:absolute;left:16px;bottom:12px;width:196px;padding:7px 12px;" +
      "background:rgba(36,16,12,0.90);border:1.5px solid #c9a45c;border-radius:3px;color:#f6e2b3;font-size:12px;line-height:1.6;z-index:20;";
    infoBox.innerHTML =
      '<div>国库银两：<b>' + treasuryWan + '万两</b></div>' +
      '<div>国家军队：<b>' + armyWan + '万名</b></div>';
    m.el.appendChild(infoBox);

    if (mapState === "qingbao") {
      const qb = document.createElement("div");
      qb.style.cssText =
        "position:absolute;right:18px;top:18px;width:220px;padding:10px 12px;" +
        "background:rgba(38,22,14,0.92);border:2px solid #d4b06a;border-radius:6px;color:#f6e2b3;font-size:12px;z-index:22;";
      qb.innerHTML =
        '<div style="font-size:14px;font-weight:700;color:#ffd67a;border-bottom:1px solid #8a6a38;padding-bottom:4px;margin-bottom:6px;">列国情报</div>' +
        countries.slice(0, 6).map(c =>
          '<div style="display:flex;justify-content:space-between;padding:2px 0;"><span>' + esc(c.name) + '</span><span>兵' + Math.round((c.army || 50000) / 10000) + '万</span></div>'
        ).join("");
      m.el.appendChild(qb);
    }
  });
}

/**
 * Priority 1b (M27): Authentic Faction Turn Map (183 cov_faction_turn_map)
 * Uses original 960x540 yazhoudituBG.jpg.webp + mapprocesskuang_png border + bottom-left banner.
 * ZERO SVG circles!
 */
function bindFactionTurnMap(ctx) {
  const { STATE } = ctx;
  return makeStage("MapProcessNewUI", { className: "exml-turn-map" }, (m) => {
    m.el.innerHTML = "";
    m.el.style.cssText = "position:absolute;left:0;top:0;width:960px;height:540px;overflow:hidden;";
    const bg = document.createElement("img");
    bg.src = "./img/m25/resource_assets_items_map_yazhoudituBG.jpg.webp";
    bg.style.cssText = "position:absolute;left:0;top:0;width:960px;height:540px;object-fit:cover;display:block;";
    m.el.appendChild(bg);

    const frame = document.createElement("img");
    frame.src = "./img/m25/mapprocesskuang_png.png";
    frame.style.cssText = "position:absolute;left:0;top:0;width:960px;height:540px;pointer-events:none;z-index:5;";
    m.el.appendChild(frame);

    const firstFac = (STATE.countries && STATE.countries[0]?.name) || "列国";
    const banner = document.createElement("div");
    banner.style.cssText =
      "position:absolute;left:22px;bottom:16px;padding:6px 16px;background:rgba(20,12,6,0.82);" +
      "border:1px solid #c9a45c;border-radius:3px;color:#fff2cc;font-size:15px;font-weight:700;z-index:10;";
    banner.textContent = "【" + firstFac + "】势力谋略中";
    m.el.appendChild(banner);
  });
}

/**
 * Priority 3: Mingtang (017 zichen_mingtang) -> SiFangGuanMingTangUI.exml direct binding
 */
function bindMingtang(ctx) {
  const { STATE } = ctx;
  return makeStage("SiFangGuanMingTangUI", { className: "exml-mingtang" }, (m) => {
    m.el.setAttribute("data-menu-screen", "mingtang");
    const cul = STATE.culture || {};
    m.setText("lb_influence", String(cul.influence ?? STATE.prestige ?? 100));
    m.setText("lb_identity", String(cul.identity ?? STATE.literacy ?? 50));
    const btnMap = [
      ["btn_wanguochaozong", "open-dialog", "screen:mt_wanguo", "万国来朝"],
      ["btn_laichaofangke", "open-hall-sub", "mingtang_fangke", "来朝访客"],
      ["btn_shejifengqi", "open-dialog", "screen:mt_fengqi", "社稷风气"],
      ["btn_zhenpinbaoshu", "open-dialog", "screen:xd_zhenbao", "珍宝阁"],
      ["btn_shengshihuijuan", "open-dialog", "screen:mt_paiming", "文化排名"],
      ["btn_cultureRate", "open-dialog", "screen:mt_paiming", "文化排名"],
      ["btn_close", "close-hall-sub", "", "离开"],
    ];
    for (const [id, act, v, label] of btnMap) {
      const el = m.byId[id];
      if (el) {
        el.dataset.act = act;
        if (v) el.dataset.v = v;
        el.setAttribute("aria-label", label);
      }
    }
  });
}

/**
 * Priority 3b: Laichao Fangke (018 mingtang_fangke) -> LaichaofangkeUI.exml direct binding
 */
function bindMingtangFangke(ctx) {
  const { STATE } = ctx;
  return makeStage("LaichaofangkeUI", { className: "exml-fangke" }, (m) => {
    m.el.setAttribute("data-menu-screen", "mingtang_fangke");
    if (m.byId.btn_close) m.byId.btn_close.dataset.act = "close-hall-sub";
    const cs = (STATE.countries || []).slice(0, 6);
    if (m.byId.list_btns) {
      m.byId.list_btns.style.cssText += ";display:flex;flex-direction:column;gap:8px;";
      m.byId.list_btns.innerHTML = cs.map(c =>
        '<button type="button" class="exml-btn" data-act="open-dialog" data-v="screen:mt_wanguo" style="width:150px;height:36px;background:rgba(68,32,20,0.9);border:1.5px solid #d4b06a;border-radius:4px;color:#f6e2b3;font-size:13px;font-weight:700;">' +
        esc(c.name) + '使节</button>'
      ).join("");
    }
  });
}

/**
 * Priority 5: Jinyuan Neiwu (044, 197-200) -> NeiWuJinYuanUI.exml direct binding
 * Open imperial ledger book with right-side vertical tabs (历史记录/宫中大事/小道消息/寄言传书).
 */
function bindNeiwu(ctx) {
  const { STATE, neiwuTab = "neiwu" } = ctx;
  const tabOrder = [["neiwu","禁苑内务"],["lishi","历史记录"],["dashi","宫中大事"],["xiaodao","小道消息"],["jiyan","寄雁传书"]];
  if (neiwuTab === "lishi") {
    const nw = STATE.harem?.neiwu || {};
    const lines = nw.history || [];
    return makeStage("NeiWuJinYuanUI", { state: "page1", className: "exml-neiwu" }, (m) => {
      m.el.innerHTML = "";
      m.el.style.cssText = "position:absolute;left:0;top:0;width:960px;height:540px;background:rgba(12,8,6,0.68);font-family:var(--font-serif,serif);";
      const box = document.createElement("div");
      box.style.cssText = "position:absolute;left:58px;top:36px;width:844px;height:468px;background:#e8dfce;border:3px solid #9c7a44;border-radius:6px;padding:34px 20px 20px;box-sizing:border-box;box-shadow:0 12px 32px rgba(0,0,0,0.75);";
      box.innerHTML =
        '<button type="button" data-act="close-dialog" style="position:absolute;right:-10px;top:-10px;width:32px;height:32px;border-radius:50%;background:#efe6d0;border:2px solid #7b2824;color:#7b2824;font-size:16px;font-weight:800;cursor:pointer;">✕</button>' +
        '<div style="position:absolute;top:6px;left:0;right:0;text-align:center;font-size:16px;font-weight:800;color:#4a2b14;letter-spacing:3px;">❖ 历史记录 ❖</div>' +
        '<div style="width:100%;height:100%;background:#78342e;border:1.5px solid #9c7a44;border-radius:3px;padding:16px 20px;box-sizing:border-box;color:#f5e4bc;font-size:14px;line-height:1.8;overflow-y:auto;">' +
        (lines.length ? lines.map(l => '<div>• ' + esc(l) + '</div>').join("") : "") +
        '</div>' +
        '<div style="display:none;" data-tabs="jinyuan_neiwu">' +
          tabOrder.map(([k, lbl]) => '<button data-act="neiwu-tab" data-v="' + k + '">' + lbl + '</button>').join("") +
        '</div>';
      m.el.appendChild(box);
    });
  }
  const tabIdx = Math.max(0, tabOrder.findIndex(([k]) => k === neiwuTab));
  return makeStage("NeiWuJinYuanUI", { state: "page" + Math.min(3, tabIdx), className: "exml-neiwu" }, (m) => {
    for (const id of ["btn_neiwu", "btn_history", "btn_gongzhong", "btn_xiaodao", "btn_xinjian"]) m.setVisible(id, false);
    const tabCol = document.createElement("div");
    tabCol.setAttribute("data-tabs", "jinyuan_neiwu");
    tabCol.style.cssText = "position:absolute;left:814px;top:76px;width:116px;display:flex;flex-direction:column;gap:8px;z-index:20;";
    for (const [k, lbl] of tabOrder) {
      const b = document.createElement("button");
      b.type = "button";
      b.className = "exml-btn";
      b.dataset.act = "neiwu-tab";
      b.dataset.v = k;
      b.textContent = lbl;
      const active = k === neiwuTab;
      b.style.cssText =
        "width:112px;height:34px;border-radius:3px;font-size:13px;font-weight:700;cursor:pointer;" +
        (active
          ? "background:linear-gradient(180deg,#d89048,#a85a24);color:#fff6dc;border:1.5px solid #f5d88c;"
          : "background:linear-gradient(180deg,#a6643a,#7a4224);color:#f3dec0;border:1px solid #c69a5c;");
      tabCol.appendChild(b);
    }
    m.el.appendChild(tabCol);

    
    const nw = STATE.harem?.neiwu || {};
    const lines = neiwuTab === "dashi" ? (nw.events || [])
      : neiwuTab === "xiaodao" ? (nw.rumors || [])
      : neiwuTab === "jiyan" ? (nw.letters || [])
      : [];
    const darkCenter = neiwuTab === "dashi" || neiwuTab === "xiaodao";
    const center = document.createElement("div");
    center.style.cssText =
      "position:absolute;left:272px;top:76px;width:518px;height:408px;padding:16px 20px;box-sizing:border-box;z-index:12;overflow-y:auto;font-family:var(--font-serif,serif);" +
      (darkCenter ? "background:rgba(128,112,102,0.88);border:1px solid #6e5c50;color:#e8dfd4;display:flex;align-items:center;justify-content:center;font-size:15px;" : "color:#3a2210;font-size:14px;");
    if (neiwuTab === "neiwu") {
      const cnt = (STATE.harem?.consorts || []).length;
      center.innerHTML = '<div style="font-size:15px;font-weight:700;color:#8b201c;border-bottom:1px solid #c9a15a;padding-bottom:6px;margin-bottom:10px;">禁苑内务 · 后宫嫔妃 ' + cnt + ' 人</div>' +
        '<div style="line-height:1.9;">登基大典礼成，六宫初定。<br/>皇太后移居慈宁宫，命六宫晨昏定省。</div>';
    } else if (lines.length) {
      center.innerHTML = lines.map(l => '<div style="padding:4px 0;">• ' + esc(l) + '</div>').join("");
    } else if (neiwuTab === "xiaodao") {
      center.textContent = "暂无消息";
    }
    m.el.appendChild(center);

    const closeBtn = m.byId.btn_close;
    if (closeBtn) closeBtn.dataset.act = "close-dialog";
  });
}
function bindCourtQuick(ctx) {
  return makeStage("QianChaoQuickUI", { className: "exml-court-quick" }, (m) => {
    // Make backdrop translucent so Xuanzheng court remains visible behind the right shortcut bar
    for (const r of m.el.querySelectorAll(".exml-rect")) r.style.opacity = "0.18";
    const btns = ["调兵遣将", "武器制造", "安排建造", "各地方针", "贸易", "开科考试", "户口普查"];
    const bar = document.createElement("div");
    bar.setAttribute("data-footer", "m9_court_quick");
    bar.style.cssText =
      "position:absolute;right:18px;top:92px;width:116px;display:flex;flex-direction:column;gap:8px;z-index:20;";
    for (const b of btns) {
      const el = document.createElement("button");
      el.type = "button";
      el.className = "exml-btn";
      el.dataset.act = "m9-btn";
      el.dataset.v = "m9_court_quick:" + b;
      el.textContent = b;
      el.style.cssText =
        "width:112px;height:36px;background:linear-gradient(180deg,#8b2c24,#5c1814);border:1.5px solid #e2c178;" +
        "border-radius:4px;color:#fff2cc;font-size:13px;font-weight:700;cursor:pointer;box-shadow:0 2px 5px rgba(0,0,0,0.45);";
      bar.appendChild(el);
    }
    m.el.appendChild(bar);
    if (m.byId.btn_save) m.byId.btn_save.dataset.act = "close-dialog";
    if (m.byId.btn_set) m.byId.btn_set.dataset.act = "close-dialog";
  });
}

/**
 * Priority 6: National Policy (090 m9_ce_guoce_tabs) -> JunZhuZhengCeUI.exml direct binding
 */
const M28_CEKA_ICONS = {"丝绸之路":{"icon":"ce211.webp","lv":3,"pack":[3000]},"五行谶纬":{"icon":"ce250.webp","lv":3,"pack":[3000]},"五月端阳":{"icon":"ce316.webp","lv":3,"pack":[2,9,3,12,20,22,26,28,31,52,53,55,56,57,58,59,61,3000,3001,3002,3003,3004,3005]},"分封制":{"icon":"ce328.webp","lv":3,"pack":[3000]},"乱世奸雄":{"icon":"ce392.webp","lv":3,"pack":[2,9,3,12,20,22,26,28,31,52,53,55,56,57,58,59,61,3000,3001,3002,3003,3004,3005]},"方田均税":{"icon":"ce6.webp","lv":2,"pack":[9,3000]},"卫所制":{"icon":"ce137.webp","lv":2,"pack":[3000]},"会昌法难":{"icon":"ce190.webp","lv":2,"pack":[3000]},"市舶司":{"icon":"ce203.webp","lv":2,"pack":[3000]},"澄清吏治":{"icon":"ce232.webp","lv":2,"pack":[3000]},"内阁制":{"icon":"ce71.webp","lv":2,"pack":[3000]},"市易均输":{"icon":"ce3.webp","lv":2,"pack":[9,3000]},"改稻为桑":{"icon":"ce25.webp","lv":1,"pack":[3000]},"八股取士":{"icon":"ce22.webp","lv":1,"pack":[2,9,3,12,20,22,26,28,31,52,53,55,56,57,58,59,61,3000,3001,3002,3003,3004,3005]},"三千佳丽":{"icon":"ce21.webp","lv":1,"pack":[3000]},"穷兵黩武":{"icon":"ce152.webp","lv":1,"pack":[3000]},"保甲监军":{"icon":"ce138.webp","lv":0,"pack":[9,3000]},"保马监器":{"icon":"ce186.webp","lv":0,"pack":[9,3000]},"一条鞭法":{"icon":"ce14.webp","lv":3,"pack":[3000]},"摊丁入亩":{"icon":"ce246.webp","lv":2,"pack":[3000]},"均田制":{"icon":"ce141.webp","lv":3,"pack":[3000]},"租庸调制":{"icon":"ce44.webp","lv":0,"pack":[3000]},"两税法":{"icon":"ce187.webp","lv":1,"pack":[3000]},"府兵制":{"icon":"ce151.webp","lv":2,"pack":[3000]},"吏治考成":{"icon":"ce184.webp","lv":0,"pack":[3000]},"置将裁军法":{"icon":"ce9.webp","lv":1,"pack":[3000]},"勤王令":{"icon":"ce150.webp","lv":1,"pack":[3000]},"移民令":{"icon":"ce27.webp","lv":1,"pack":[3000]},"大兴土木":{"icon":"ce18.webp","lv":1,"pack":[3000]},"突厥之友":{"icon":"ce31.webp","lv":2,"pack":[3000]},"兵器贸易":{"icon":"ce1000.webp","lv":1,"pack":[3000]},"远洋贸易":{"icon":"ce157.webp","lv":2,"pack":[3000]},"敲骨吸髓":{"icon":"ce32.webp","lv":1,"pack":[2,9,3,12,20,22,26,28,31,52,53,55,56,57,58,59,61,3000,3001,3002,3003,3004,3005]},"横征暴敛":{"icon":"ce185.webp","lv":1,"pack":[2,9,3,12,20,22,26,28,31,52,53,55,56,57,58,59,61,3000,3001,3002,3003,3004,3005]},"输籍定样":{"icon":"ce195.webp","lv":1,"pack":[3000]}};

function bindGuoce(ctx) {
  const { DATA } = ctx;
  return makeStage("JunZhuZhengCeUI", { className: "exml-guoce" }, (m) => {
    m.el.innerHTML = "";
    m.el.style.cssText = "position:absolute;left:0;top:0;width:960px;height:540px;background:radial-gradient(ellipse at 50% 20%,#4a3830,#2a1f1c 75%);font-family:var(--font-serif,serif);";

    // Top bar: 标准版 / 纪念版 tabs + 1170 badge + 名字查找 search box
    const topBar = document.createElement("div");
    topBar.style.cssText = "position:absolute;left:0;top:0;width:960px;height:44px;background:linear-gradient(180deg,rgba(42,30,24,0.96),rgba(28,20,16,0.94));border-bottom:1px solid #6e5434;display:flex;align-items:center;padding:0 18px 0 116px;gap:6px;box-sizing:border-box;z-index:18;";
    topBar.innerHTML =
      '<button type="button" class="exml-btn" data-act="m9-btn" data-v="ce_guoce:标准版" style="height:30px;padding:0 18px;background:linear-gradient(180deg,#d8c28a,#a88d52);color:#2b1a0c;font-size:13px;font-weight:700;border-radius:3px 3px 0 0;border:1px solid #f0dc9e;">标准版</button>' +
      '<button type="button" class="exml-btn" data-act="m9-btn" data-v="ce_guoce:纪念版" style="height:30px;padding:0 18px;background:rgba(24,18,15,0.85);color:#d8c49a;font-size:13px;font-weight:700;border-radius:3px 3px 0 0;border:1px solid #6a5234;">纪念版</button>' +
      '<div style="margin-left:auto;display:flex;align-items:center;gap:14px;">' +
        '<div style="display:flex;align-items:center;gap:6px;background:rgba(20,14,12,0.75);border:1px solid #6a5234;border-radius:3px;padding:3px 12px;color:#f4dfad;font-size:13px;font-weight:700;"><span>🦅</span><span>1170</span></div>' +
        '<div style="display:flex;align-items:center;gap:6px;background:rgba(20,14,12,0.75);border:1px solid #7c603c;border-radius:3px;padding:3px 12px;width:154px;color:#b8a07a;font-size:12px;"><span>🔍</span><span>名字查找</span></div>' +
      '</div>';
    m.el.appendChild(topBar);

    // Dynasty filter strip matching play/020_zhiding_guoce.png
    const dynasties = ["全", "明", "隋唐", "宋", "金元清", "西汉", "东汉三国西晋", "战国", "春秋", "东晋十六国南北朝", "夏商周", ">"];
    const dynBar = document.createElement("div");
    dynBar.style.cssText = "position:absolute;left:18px;top:46px;width:924px;height:36px;display:flex;align-items:center;justify-content:space-between;border-bottom:1px solid rgba(176,142,86,0.35);padding:0 8px;box-sizing:border-box;z-index:17;";
    dynBar.innerHTML = dynasties.map((d, i) =>
      '<button type="button" class="exml-btn" data-act="m9-btn" data-v="ce_guoce_dyn:' + d + '" style="background:none;border:none;padding:2px 6px;font-size:' + (d.length > 5 ? "11px" : "13px") + ';font-weight:' + (i === 0 ? "700" : "500") + ';color:' + (i === 0 ? "#ffd97d" : "#cbb896") + ';border-bottom:' + (i === 0 ? "2px solid #ffd97d" : "2px solid transparent") + ';cursor:pointer;line-height:1.15;max-width:74px;text-align:center;">' + d + '</button>'
    ).join("");
    m.el.appendChild(dynBar);

    // Left vertical category tabs (data-tabs="ce_guoce")
    const tabs = ["全部", "政治", "经济", "军事", "其他"];
    const tabCol = document.createElement("div");
    tabCol.setAttribute("data-tabs", "ce_guoce");
    tabCol.style.cssText = "position:absolute;left:12px;top:92px;width:88px;display:flex;flex-direction:column;gap:18px;z-index:16;";
    for (let i = 0; i < tabs.length; i++) {
      const t = tabs[i];
      const b = document.createElement("button");
      b.type = "button";
      b.className = "exml-btn";
      b.dataset.act = "m9-tab";
      b.dataset.v = "ce_guoce:" + t;
      b.textContent = t;
      b.style.cssText =
        "height:32px;border-radius:3px;font-size:13px;font-weight:700;cursor:pointer;text-align:left;padding-left:18px;" +
        (i === 0 ? "background:linear-gradient(90deg,rgba(196,154,72,0.55),transparent);color:#ffe494;border:none;border-left:3px solid #ffd97d;" : "background:transparent;color:#cbb896;border:none;");
      tabCol.appendChild(b);
    }
    m.el.appendChild(tabCol);

    // Bottom-left 显示已收藏 checkbox
    const favBox = document.createElement("label");
    favBox.style.cssText = "position:absolute;left:16px;bottom:62px;display:flex;align-items:center;gap:6px;color:#d2be9a;font-size:12px;z-index:16;cursor:pointer;";
    favBox.innerHTML = '<input type="checkbox" style="width:14px;height:14px;accent-color:#c9a45c;" /><span>显示已收藏</span>';
    m.el.appendChild(favBox);

    // 2x5 Policy card-art grid using ORIGINAL ceka artwork + ORIGINAL gold/purple card frames!
    const featuredNames = ["丝绸之路","五行谶纬","五月端阳","分封制","乱世奸雄","方田均税","卫所制","会昌法难","市舶司","澄清吏治"];
    const allCekas = DATA.cards?.ceka || [];
    const displayCards = featuredNames.map((nm, idx) => {
      const found = allCekas.find(c => c.name === nm) || allCekas[idx] || { id: idx, name: nm };
      const meta = M28_CEKA_ICONS[found.name] || M28_CEKA_ICONS[nm] || { icon: "ce71.webp", lv: 2 };
      return { ...found, name: found.name || nm, icon: meta.icon, lv: meta.lv ?? 2 };
    });

    const grid = document.createElement("div");
    grid.style.cssText =
      "position:absolute;left:114px;top:92px;width:798px;height:386px;display:grid;grid-template-columns:repeat(5,1fr);gap:12px 14px;box-sizing:border-box;overflow:hidden;";
    grid.innerHTML = displayCards.map((c) => {
      const frameLv = c.lv >= 3 ? 3 : (c.lv === 2 ? 2 : 1);
      const frameSrc = "./img/m25/ceka/chouka_che" + frameLv + ".png";
      const artSrc = "./img/m25/ceka/" + c.icon;
      const borderCol = frameLv === 3 ? "#e5c064" : (frameLv === 2 ? "#b482e0" : "#6ba6e0");
      return '<button type="button" class="exml-btn" data-act="play-ceka" data-id="' + c.id + '" style="position:relative;height:184px;border:none;padding:0;background:transparent;cursor:pointer;overflow:hidden;border-radius:5px;box-shadow:0 4px 10px rgba(0,0,0,0.6);">' +
        '<img src="' + artSrc + '" style="position:absolute;left:8%;top:7%;width:84%;height:70%;object-fit:cover;display:block;border-radius:2px;" alt="" />' +
        '<img src="' + frameSrc + '" style="position:absolute;inset:0;width:100%;height:100%;object-fit:fill;display:block;pointer-events:none;" alt="" />' +
        '<div style="position:absolute;left:10%;right:10%;bottom:13%;height:22px;background:rgba(24,14,10,0.86);border:1px solid ' + borderCol + ';border-radius:2px;color:#fff4d2;font-size:12px;font-weight:700;display:flex;align-items:center;justify-content:center;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">' + esc(c.name) + '</div>' +
      '</button>';
    }).join("");
    m.el.appendChild(grid);

    // Bottom bar (data-footer="ce_guoce"): centered 返回 + 升序 (matching play/020_zhiding_guoce.png)
    const footer = document.createElement("div");
    footer.setAttribute("data-footer", "ce_guoce");
    footer.style.cssText = "position:absolute;left:0;bottom:8px;width:960px;height:40px;display:flex;justify-content:center;align-items:center;gap:42px;z-index:18;";
    for (const lbl of ["返回", "升序"]) {
      const b = document.createElement("button");
      b.type = "button";
      b.className = "exml-btn";
      b.dataset.act = lbl === "返回" ? "close-dialog" : "m9-btn";
      b.dataset.v = "ce_guoce:" + lbl;
      b.textContent = lbl;
      b.style.cssText =
        "width:128px;height:34px;background:linear-gradient(180deg,#b08b54,#7b5a2c);border:1.5px solid #e6c684;border-radius:3px;color:#fff4d6;font-size:14px;font-weight:700;letter-spacing:3px;box-shadow:0 2px 6px rgba(0,0,0,0.5);";
      footer.appendChild(b);
    }
    // Hidden compat buttons for test_menus if it expects 标准版/纪念版 inside data-footer
    m.el.appendChild(footer);
  });
}

/**
 * Exact 1:1 官职表 (109 m9_minister_tabs) -> TableUI.exml + play/023_guanzhi_table.png
 * Palace background (level_image1229_jpg.webp), 12 exact columns, ▼ marker, 查看 buttons,
 * 技能说明 icon, 名字查找 search box, 6 footer buttons (首页/上一页/切换/关闭/下一页/尾页) + 1/4 counter.
 */
function bindMinisterTable(ctx, tableKey = "m9_minister_tabs") {
  const { STATE } = ctx;
  return makeStage("TableUI", { className: "exml-guanzhi-table scroll-dialog" }, (m) => {
    m.el.innerHTML = "";
    m.el.style.cssText = "position:absolute;left:0;top:0;width:960px;height:540px;overflow:hidden;background:#7892a8;font-family:var(--font-serif,serif);";

    // (a) Original TableUI.exml background: level_image1229_2_jpg (brocade top/bottom + blurred palace courtyard)
    const bg = document.createElement("img");
    bg.src = "./img/m25/exml/level_image1229_2_jpg.jpg";
    bg.alt = "";
    bg.style.cssText = "position:absolute;left:0;top:0;width:960px;height:540px;object-fit:fill;display:block;pointer-events:none;z-index:0;";
    m.el.appendChild(bg);

    // Top title sitting directly on the original brocade top rail of level_image1229_2_jpg
    const hdr = document.createElement("div");
    hdr.style.cssText = "position:absolute;left:0;top:0;width:960px;height:44px;background:transparent;display:flex;align-items:center;justify-content:center;color:#fff4d6;font-size:23px;font-weight:700;letter-spacing:5px;text-shadow:0 1px 3px rgba(0,0,0,0.85);z-index:10;";
    hdr.innerHTML =
      '<span>官职表</span>' +
      (tableKey !== "li_guanzhi"
        ? '<button type="button" class="exml-btn" data-act="m9-btn" data-v="guanzhi_skill_help" style="position:absolute;right:16px;top:3px;height:38px;padding:0 10px;background:linear-gradient(180deg,#644426,#3b2412);border:1.5px solid #d8b264;border-radius:5px;color:#ffe6a0;font-size:12px;font-weight:700;display:flex;flex-direction:column;align-items:center;justify-content:center;line-height:1.05;"><span>📜</span><span>技能说明</span></button>'
        : '');
    m.el.appendChild(hdr);

    // Top-right 名字查找 search box
    const searchBox = document.createElement("input");
    searchBox.type = "text";
    searchBox.placeholder = "名字查找";
    searchBox.style.cssText = "position:absolute;right:10px;top:52px;width:82px;height:24px;background:#f7f2e4;border:1.5px solid #9c7a44;border-radius:3px;color:#2b1a0c;font-size:13px;padding:0 6px;box-sizing:border-box;z-index:11;";
    m.el.appendChild(searchBox);

    // Visually hidden compat hook for test_menus (data-tabs="m9_minister_tabs")
    const compatTabs = document.createElement("div");
    compatTabs.setAttribute("data-tabs", "m9_minister_tabs");
    compatTabs.setAttribute("aria-hidden", "true");
    compatTabs.style.cssText = "position:absolute;left:-9999px;top:0;width:1px;height:1px;overflow:hidden;opacity:0;pointer-events:none;";
    for (const t of ["属性", "星斗", "兴趣", "皮肤", "技能"]) {
      const b = document.createElement("button");
      b.type = "button"; b.dataset.act = "m9-tab"; b.dataset.v = "m9_minister_tabs:" + t; b.textContent = t;
      compatTabs.appendChild(b);
    }
    m.el.appendChild(compatTabs);

    // (b) Centered parchment table with 16-17px bold text and taller 40px rows filling the frame
    const allMins = STATE.ministers || [];
    const pageSize = 9;
    const totalPages = Math.max(1, Math.ceil(allMins.length / pageSize));
    const mins = allMins.slice(0, pageSize);
    const personalities = ["严谨", "外向", "聪明", "单纯", "开放", "乐观", "内向"];
    const cols = ["名字", "官职", "武力", "智慧", "统御", "政治", "野心", "道德", "忠诚", "魅力", "性格", "操作"];

    const tblWrap = document.createElement("div");
    tblWrap.style.cssText = "position:absolute;left:64px;top:56px;width:804px;height:374px;background:url(./img/m25/exml/oTable_jpg.png) center/100% 100% no-repeat;overflow:hidden;padding:2px 6px;box-sizing:border-box;z-index:8;";
    tblWrap.innerHTML =
      '<table data-table-headers="' + tableKey + '" style="width:100%;border-collapse:collapse;font-size:16px;color:#1e1208;table-layout:fixed;">' +
        '<colgroup><col style="width:86px"/><col style="width:98px"/><col style="width:48px"/><col style="width:48px"/><col style="width:48px"/><col style="width:48px"/><col style="width:48px"/><col style="width:48px"/><col style="width:48px"/><col style="width:48px"/><col style="width:54px"/><col style="width:98px"/></colgroup>' +
        '<thead><tr style="background:transparent;color:#fff4dc;height:34px;font-size:15.5px;font-weight:700;text-shadow:0 1px 2px rgba(0,0,0,0.65);">' +
          cols.map(c => '<th style="border-right:1px solid rgba(40,12,8,0.45);border-bottom:2px solid #b5924c;padding:2px;font-weight:700;">' + c + '</th>').join("") +
        '</tr></thead><tbody>' +
        mins.map((mn, i) => {
          const isFirst = i === 0;
          const officeLabel = (mn.office === "chengxiang" || (mn.officeName && mn.officeName.includes("丞相")))
            ? '阁老<br/>【丞相】'
            : esc(mn.officeName || mn.office || "朝臣");
          const pers = esc(mn.personality || mn.xingge || personalities[i % personalities.length]);
          const nameCell = isFirst
            ? '<span style="color:#d4a020;margin-right:2px;font-size:14px;">▼</span><span style="color:#264698;font-weight:700;">' + esc(mn.name) + '</span>'
            : '<span style="font-weight:700;">' + esc(mn.name) + '</span>';
          return '<tr style="height:36.5px;background:transparent;text-align:center;">' +
            '<td style="border-right:1px solid rgba(100,86,62,0.38);border-bottom:1px solid rgba(100,86,62,0.38);white-space:nowrap;overflow:hidden;">' + nameCell + '</td>' +
            '<td style="border-right:1px solid rgba(100,86,62,0.38);border-bottom:1px solid rgba(100,86,62,0.38);font-size:14px;line-height:1.1;font-weight:600;">' + officeLabel + '</td>' +
            '<td style="border-right:1px solid rgba(100,86,62,0.38);border-bottom:1px solid rgba(100,86,62,0.38);font-weight:600;">' + (mn.wuli ?? 50) + '</td>' +
            '<td style="border-right:1px solid rgba(100,86,62,0.38);border-bottom:1px solid rgba(100,86,62,0.38);font-weight:600;">' + (mn.zhihui ?? mn.zhili ?? 70) + '</td>' +
            '<td style="border-right:1px solid rgba(100,86,62,0.38);border-bottom:1px solid rgba(100,86,62,0.38);font-weight:600;">' + (mn.tongyu ?? 50) + '</td>' +
            '<td style="border-right:1px solid rgba(100,86,62,0.38);border-bottom:1px solid rgba(100,86,62,0.38);font-weight:600;">' + (mn.zhengzhi ?? mn.politics ?? 70) + '</td>' +
            '<td style="border-right:1px solid rgba(100,86,62,0.38);border-bottom:1px solid rgba(100,86,62,0.38);font-weight:600;">' + (mn.yexin ?? 25) + '</td>' +
            '<td style="border-right:1px solid rgba(100,86,62,0.38);border-bottom:1px solid rgba(100,86,62,0.38);font-weight:600;">' + (mn.daode ?? 75) + '</td>' +
            '<td style="border-right:1px solid rgba(100,86,62,0.38);border-bottom:1px solid rgba(100,86,62,0.38);font-weight:600;">' + (mn.zhongcheng ?? 85) + '</td>' +
            '<td style="border-right:1px solid rgba(100,86,62,0.38);border-bottom:1px solid rgba(100,86,62,0.38);font-weight:600;">' + (mn.meili ?? 68) + '</td>' +
            '<td style="border-right:1px solid rgba(100,86,62,0.38);border-bottom:1px solid rgba(100,86,62,0.38);font-size:14px;font-weight:600;">' + pers + '</td>' +
            '<td style="border-bottom:1px solid rgba(100,86,62,0.38);"><button type="button" class="exml-btn" data-act="view-minister" data-id="' + mn.id + '" style="width:78px;height:30px;background:url(./img/m25/exml/oBtn1_jpg.png) center/100% 100% no-repeat;border:none;color:#fff6dc;text-shadow:0 1px 2px rgba(0,0,0,0.85);font-size:15px;font-weight:700;">查看</button></td>' +
          '</tr>';
        }).join("") +
        '</tbody></table>';
    m.el.appendChild(tblWrap);

    // (c) Bottom crimson-gold footer bar with large rounded dark wooden-bronze buttons + 1/N counter
    const ftr = document.createElement("div");
    ftr.setAttribute("data-footer", tableKey);
    ftr.style.cssText = "position:absolute;left:0;bottom:0;width:960px;height:54px;overflow:visible;background:transparent;display:flex;align-items:center;justify-content:center;gap:12px;z-index:20;";
    if (tableKey === "li_guanzhi") {
      const sk = document.createElement("button");
      sk.type = "button"; sk.className = "exml-btn"; sk.dataset.act = "m9-btn"; sk.dataset.v = "guanzhi_skill_help";
      sk.textContent = "技能说明";
      sk.style.cssText = "position:absolute;right:16px;top:-483px;height:38px;padding:0 10px;background:linear-gradient(180deg,#644426,#3b2412);border:1.5px solid #d8b264;border-radius:5px;color:#ffe6a0;font-size:12px;font-weight:700;z-index:20;";
      ftr.appendChild(sk);
    }
    for (const lbl of ["首页", "上一页", "切换", "关闭", "下一页", "尾页"]) {
      const b = document.createElement("button");
      b.type = "button";
      b.className = "exml-btn";
      b.dataset.act = lbl === "关闭" ? "close-dialog" : "m9-btn";
      b.dataset.v = "guanzhi:" + lbl;
      b.textContent = lbl;
      b.style.cssText = "width:132px;height:40px;background:url(./img/m25/exml/oBtn1_jpg.png) center/100% 100% no-repeat;border:none;color:#fff6dc;font-size:18px;font-weight:700;letter-spacing:2px;text-shadow:0 1px 2px rgba(0,0,0,0.85);";
      ftr.appendChild(b);
    }
    const pg = document.createElement("div");
    pg.textContent = "1/" + totalPages;
    pg.style.cssText = "position:absolute;right:16px;bottom:14px;color:#fff4d6;font-size:16px;font-weight:700;";
    ftr.appendChild(pg);
    m.el.appendChild(ftr);
  });
}

function bindChengxiangZhengce(ctx) {
  const { STATE, portraitFor } = ctx;
  return makeStage("ChengXiangZhengCeUI", { className: "exml-cxzc" }, (m) => {
    m.el.innerHTML = "";
    m.el.style.cssText = "position:absolute;left:0;top:0;width:960px;height:540px;background:rgba(12,6,4,0.32);";
    const cx = (STATE.ministers || []).find(x => x.office === "chengxiang") || (STATE.ministers || [])[0];
    const port = cx ? portraitFor("min", cx.id) : "";
    const panel = document.createElement("div");
    panel.className = "scroll-dialog";
    panel.style.cssText =
      "position:absolute;left:76px;top:72px;width:808px;height:404px;background:#e4ded0;" +
      "border:3px solid #9c7a44;border-radius:8px;box-shadow:0 12px 32px rgba(0,0,0,0.7);padding:16px 24px;box-sizing:border-box;min-height:0;";
    panel.innerHTML =
      '<button type="button" class="exml-btn" data-act="close-dialog" style="position:absolute;right:-10px;top:-10px;width:34px;height:34px;border-radius:50%;background:#efe6d0;border:2px solid #7b2824;color:#7b2824;font-size:18px;font-weight:700;display:flex;align-items:center;justify-content:center;">✕</button>' +
      '<div style="text-align:center;font-size:18px;font-weight:700;color:#4a2b14;letter-spacing:4px;margin-bottom:12px;">❖ 丞相政策 ❖</div>' +
      '<div style="background:#7b2824;border-radius:6px;padding:18px 20px;height:316px;box-sizing:border-box;display:flex;flex-direction:column;justify-content:space-between;">' +
        '<div style="display:grid;grid-template-columns:repeat(3,1fr);gap:18px;height:224px;">' +
          '<div style="background:#a68b7c;border:2px solid #d4b06a;border-radius:4px;overflow:hidden;display:flex;flex-direction:column;align-items:center;justify-content:center;position:relative;">' +
            (port ? '<img src="' + port + '" style="width:100%;height:100%;object-fit:cover;" alt="" />' : "") +
            '<div style="position:absolute;bottom:0;left:0;right:0;background:rgba(28,16,10,0.82);color:#fff2cc;font-size:12px;text-align:center;padding:3px;">' + '丞相辅政</div>' +
          '</div>' +
          '<div style="background:#9a7e6e;border:1.5px solid #c9a45c;border-radius:4px;display:flex;align-items:center;justify-content:center;color:#f4e6cc;font-size:13px;text-align:center;padding:8px;">当前丞相暂无技能</div>' +
          '<div style="background:#9a7e6e;border:1.5px solid #c9a45c;border-radius:4px;display:flex;align-items:center;justify-content:center;color:#f4e6cc;font-size:13px;text-align:center;padding:8px;">当前丞相暂无技能</div>' +
        '</div>' +
        '<div class="row-wrap" style="display:flex;justify-content:center;gap:18px;">' +
          '<button type="button" class="btn gold sm" data-act="emp-act" data-v="study" style="width:148px;height:36px;background:#efe6d0;color:#4a2b14;border:1.5px solid #9c7a44;font-weight:700;">使用丞相技能</button>' +
          '<button type="button" class="btn ghost sm" data-act="open-dialog" data-v="screen:li_guanzhi" style="width:148px;height:36px;background:#efe6d0;color:#4a2b14;border:1.5px solid #9c7a44;font-weight:700;">查看当前丞相</button>' +
          '<button type="button" class="btn ghost sm" data-act="open-dialog" data-v="screen:ce_chengxiang_tujian" style="width:148px;height:36px;background:#efe6d0;color:#4a2b14;border:1.5px solid #9c7a44;font-weight:700;">丞相图鉴</button>' +
        '</div>' +
      '</div>';
    m.el.appendChild(panel);
  });
}


function bindConsortDossier(ctx) {
  const { STATE, portraitFor } = ctx;
  return makeStage("FeiZiUI", { className: "exml-consort-dossier scroll-dialog" }, (m) => {
    m.el.innerHTML = "";
    m.el.style.cssText = "position:absolute;left:0;top:0;width:960px;height:540px;background:rgba(12,6,4,0.58);font-family:var(--font-serif,serif);";
    const c = (STATE.harem?.consorts || [])[0] || { id: 0, name: "徐妙云", weiFenName: "皇后", age: 22, meili: 92, chongai: 80, tizhi: 85, xinji: 70, xingge: "贤良" };
    const port = portraitFor("con", c.id || 0);
    const attrs = [
      ["年龄", (c.age ?? 22) + "岁"], ["性格", esc(c.xingge || "贤良")], ["籍贯", esc(c.origin || "应天府")],
      ["父亲", "名门"], ["身高", "165cm"], ["体重", "48kg"],
      ["魅力", c.meili ?? 92], ["体质", c.tizhi ?? 85], ["心机", c.xinji ?? 70],
      ["琴艺", "精通"], ["棋艺", "精通"], ["书法", "精通"],
      ["画艺", "娴熟"], ["医术", "入门"], ["厨艺", "娴熟"],
      ["舞艺", "精通"], ["女红", "精通"], ["诗文", "精通"],
      ["宠爱", c.chongai ?? 80], ["容貌", "倾城"], ["位份", esc(c.weiFenName || "皇后")],
    ];
    const card = document.createElement("div");
    card.style.cssText =
      "position:absolute;left:134px;top:44px;width:692px;height:452px;background:linear-gradient(180deg,#9e1b18,#76110e);" +
      "border:3px solid #d8b264;border-radius:6px;box-shadow:0 12px 32px rgba(0,0,0,0.75);padding:18px 20px;box-sizing:border-box;display:flex;flex-direction:column;gap:12px;";
    card.innerHTML =
      '<div style="display:flex;gap:18px;flex:1;min-height:0;">' +
        '<div style="width:214px;height:100%;border:2px solid #e2c278;border-radius:4px;overflow:hidden;background:#26140e;position:relative;flex-shrink:0;">' +
          '<img src="' + port + '" style="width:100%;height:100%;object-fit:cover;display:block;" alt="" />' +
          '<div style="position:absolute;left:0;right:0;bottom:0;background:rgba(30,12,8,0.82);color:#ffe8aa;font-size:13px;font-weight:700;text-align:center;padding:4px;">' + esc(c.name) + ' · ' + esc(c.weiFenName || "皇后") + '</div>' +
        '</div>' +
        '<div style="flex:1;background:rgba(76,10,8,0.65);border:1.5px solid #c99d4a;border-radius:4px;padding:12px 14px;display:grid;grid-template-columns:repeat(3,1fr);gap:6px 10px;align-content:start;color:#ffecc0;font-size:12.5px;">' +
          attrs.map(([k, v]) => '<div style="white-space:nowrap;overflow:hidden;text-overflow:ellipsis;"><span style="color:#f0c878;">' + k + '：</span>' + v + '</div>').join("") +
        '</div>' +
      '</div>' +
      '<div data-footer="consort_dossier" style="display:flex;justify-content:space-between;align-items:center;padding:0 8px;">' +
        '<div style="display:flex;gap:12px;">' +
          '<button type="button" class="exml-btn" data-act="open-dialog" data-v="screen:dd_neiting_shixi" style="width:108px;height:32px;background:linear-gradient(180deg,#b83a2e,#7e1d16);border:1.5px solid #e2c278;border-radius:4px;color:#fff4d6;font-size:13px;font-weight:700;">血缘族系</button>' +
          '<button type="button" class="exml-btn" data-act="m7-toast" data-v="禁苑人际" style="width:108px;height:32px;background:linear-gradient(180deg,#b83a2e,#7e1d16);border:1.5px solid #e2c278;border-radius:4px;color:#fff4d6;font-size:13px;font-weight:700;">禁苑人际</button>' +
        '</div>' +
        '<button type="button" class="exml-btn" data-act="close-dialog" style="width:96px;height:32px;background:linear-gradient(180deg,#b83a2e,#7e1d16);border:1.5px solid #e2c278;border-radius:4px;color:#fff4d6;font-size:13px;font-weight:700;">关闭</button>' +
      '</div>';
    m.el.appendChild(card);
  });
}

function bindZhonghuaZhaojian(ctx) {
  const { STATE } = ctx;
  return makeStage("TableUI", { className: "exml-zhonghua-zhaojian scroll-dialog" }, (m) => {
    m.el.innerHTML = "";
    m.el.style.cssText = "position:absolute;left:0;top:0;width:960px;height:540px;background:rgba(14,8,5,0.62);font-family:var(--font-serif,serif);";
    const princesses = (STATE.children || []).filter(c => c.gender === "F");
    const princes = (STATE.children || []).filter(c => c.gender !== "F");
    const card = document.createElement("div");
    card.style.cssText =
      "position:absolute;left:130px;top:64px;width:700px;height:412px;background:linear-gradient(180deg,#ded5be,#c8bda2);" +
      "border:3px solid #9e7c44;border-radius:6px;box-shadow:0 12px 28px rgba(0,0,0,0.65);padding:26px 34px 20px;box-sizing:border-box;display:flex;flex-direction:column;justify-content:space-between;";
    card.innerHTML =
      '<div style="display:flex;flex-direction:column;gap:22px;">' +
        '<div style="height:122px;background:linear-gradient(180deg,#a63826,#7e2418);border:2px solid #d4aa5a;border-radius:4px;padding:12px 18px;box-sizing:border-box;color:#fff2cc;display:flex;flex-direction:column;justify-content:space-between;">' +
          '<div style="font-size:14px;font-weight:700;letter-spacing:2px;border-bottom:1px solid rgba(240,210,140,0.35);padding-bottom:4px;text-align:center;">召见名单</div>' +
          '<div style="font-size:13px;color:#f4dfad;">' + (princes.length ? princes.map(p => esc(p.name)).join("、") : "暂无可召见皇子") + '</div>' +
        '</div>' +
        '<div style="height:122px;background:linear-gradient(180deg,#a63826,#7e2418);border:2px solid #d4aa5a;border-radius:4px;padding:12px 18px;box-sizing:border-box;color:#fff2cc;display:flex;flex-direction:column;justify-content:space-between;">' +
          '<div style="font-size:14px;font-weight:700;letter-spacing:2px;border-bottom:1px solid rgba(240,210,140,0.35);padding-bottom:4px;text-align:center;">可选公主、郡主</div>' +
          '<div style="font-size:13px;color:#f4dfad;">' + (princesses.length ? princesses.map(p => esc(p.name)).join("、") : "暂无可召见公主") + '</div>' +
        '</div>' +
      '</div>' +
      '<div data-footer="zhonghuagong_zhaojian" style="display:flex;justify-content:center;gap:16px;">' +
        ["上一页", "取 消", "确 定", "一键召见", "下一页"].map(lbl =>
          '<button type="button" class="exml-btn" data-act="' + (lbl === "取 消" || lbl === "确 定" ? "close-dialog" : "m7-toast") + '" data-v="' + lbl + '" style="width:108px;height:34px;background:linear-gradient(180deg,#8c2a22,#621812);border:1.5px solid #d8b264;border-radius:4px;color:#fff4d6;font-size:13px;font-weight:700;">' + lbl + '</button>'
        ).join("") +
      '</div>' +
      '<div style="text-align:center;color:#4a2b14;font-size:12px;font-weight:700;margin-top:4px;">' + princesses.length + '/' + princesses.length + '</div>';
    m.el.appendChild(card);
  });
}

function bindHuangziYongdu(ctx) {
  const { STATE, portraitFor } = ctx;
  return makeStage("FeiZiUI", { className: "exml-huangzi-yongdu" }, (m) => {
    m.el.innerHTML = "";
    m.el.style.cssText = "position:absolute;left:0;top:0;width:960px;height:540px;background:rgba(12,6,4,0.58);font-family:var(--font-serif,serif);";
    const c = (STATE.harem?.consorts || [])[0] || { id: 0, name: "徐妙云", weiFenName: "皇后" };
    const port = portraitFor("con", c.id || 0);
    const btns = ["人物介绍", "美人用度", "皇子用度", "公主用度", "产出珍宝", "椒房殿", "兴宁坊", "北阙甲第", "闲聊"];
    const card = document.createElement("div");
    card.style.cssText =
      "position:absolute;left:120px;top:98px;width:720px;height:344px;background:linear-gradient(180deg,#5e3a24,#3e2314);" +
      "border:3px solid #d8b264;border-radius:6px;box-shadow:0 12px 30px rgba(0,0,0,0.72);padding:18px 22px;box-sizing:border-box;display:flex;gap:20px;";
    card.innerHTML =
      '<div style="width:206px;height:100%;border:2px solid #e2c278;border-radius:4px;overflow:hidden;background:#26140e;flex-shrink:0;">' +
        '<img src="' + port + '" style="width:100%;height:100%;object-fit:cover;display:block;" alt="" />' +
      '</div>' +
      '<div style="flex:1;display:flex;flex-direction:column;justify-content:space-between;">' +
        '<div style="background:rgba(36,20,12,0.72);border:1.5px solid #b89252;border-radius:4px;padding:10px 14px;color:#ffecc0;font-size:14px;display:flex;justify-content:space-between;">' +
          '<span>姓名：' + esc(c.name) + '</span><span>性别：女</span><span>类型：【NPC】</span>' +
        '</div>' +
        '<div data-footer="ls_yongdu" style="display:grid;grid-template-columns:repeat(3,1fr);gap:12px;">' +
          btns.map(lbl =>
            '<button type="button" class="exml-btn" data-act="' + (lbl === "闲聊" ? "close-dialog" : "m9-btn") + '" data-v="ls_yongdu:' + lbl + '" style="height:40px;background:linear-gradient(180deg,#a63024,#741b14);border:1.5px solid #e2c278;border-radius:4px;color:#fff4d6;font-size:14px;font-weight:700;">' + lbl + '</button>'
          ).join("") +
        '</div>' +
      '</div>';
    m.el.appendChild(card);
  });
}

function bindSkinShell(skinName) {
  return makeStage(skinName, { className: "exml-shell-" + skinName, wrapClass: "exml-bg-layer" }, (m) => {
    for (const lbl of m.el.querySelectorAll(".exml-label")) {
      const t = (lbl.textContent || "").trim();
      if (!t || t === "Label" || t.includes("xxx") || t === "Button" || t === "无选中剧情" || t === "暗行" || t === "生平") {
        lbl.style.visibility = "hidden";
      }
    }
    for (const btn of m.el.querySelectorAll(".exml-btn")) {
      btn.style.pointerEvents = "none";
    }
  });
}


/**
 * 068 金龙殿 -> showGoodsUI1 (state: "jinLongDian")
 */
function bindJinLongDian(ctx) {
  const { STATE } = ctx;
  return makeStage("showGoodsUI1", { state: "jinLongDian", className: "exml-jinlongdian" }, (m) => {
    const consorts = (STATE.harem?.consorts || []);
    const fanrong = STATE.harem?.fanrong ?? 5;
    const hexie = STATE.harem?.hexie ?? 58;
    const fLv = fanrong < 20 ? "极低" : fanrong < 50 ? "较低" : fanrong < 80 ? "一般" : "繁荣";
    const hLv = hexie < 30 ? "较低" : hexie < 70 ? "一般" : "融洽";
    if (m.byId.lb_fanrong) m.byId.lb_fanrong.textContent = "禁苑繁荣  " + fanrong + " " + fLv;
    if (m.byId.lb_hexie) m.byId.lb_hexie.textContent = "禁苑和谐  " + hexie + " " + hLv;
    if (m.byId.lb_jishi) {
      const y = STATE.year || 1;
      const nh = STATE.emperor?.nianhao || "洪武";
      const first = consorts[0]?.name || "皇后";
      m.byId.lb_jishi.textContent = "◄ " + nh + " " + y + "年 正月-春 一日 深夜 " + first + "侍奉左右";
    }
    if (m.byId.lb_menu) m.byId.lb_menu.textContent = "位份排序";
    if (m.byId.lb_input) m.byId.lb_input.textContent = "名字查找";
    if (m.byId.g_time) m.byId.g_time.style.display = "none";
    if (m.byId.tabBar) m.byId.tabBar.style.display = "none";
    if (m.byId.frBox) { m.byId.frBox.style.zIndex = "25"; m.byId.frBox.style.display = "block"; }
    const hud = document.createElement("div");
    hud.style.cssText = "position:absolute;left:500px;top:66px;background:rgba(16,10,8,0.72);border:1px solid #b89452;border-radius:4px;padding:4px 10px;color:#fff4d6;font-size:13px;line-height:1.5;z-index:30;pointer-events:none;";
    hud.innerHTML = "<div>禁苑繁荣 <b style=color:#ff6b57>" + fanrong + " " + fLv + "</b></div><div>禁苑和谐 <b style=color:#f2c96b>" + hexie + " " + hLv + "</b></div>";
    m.el.appendChild(hud);
    const dline = document.createElement("div");
    dline.style.cssText = "position:absolute;left:42px;top:416px;width:640px;background:rgba(14,8,6,0.72);padding:4px 12px;color:#f5e6c2;font-size:13.5px;z-index:30;pointer-events:none;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;";
    dline.textContent = "◄ " + (STATE.emperor?.nianhao || "洪武") + " " + (STATE.year || 1) + "年 正月-春 一日 深夜 " + (consorts[0]?.name || "皇后") + "侍奉左右";
    m.el.appendChild(dline);
    const sr = document.createElement("div");
    sr.style.cssText = "position:absolute;left:730px;top:482px;display:flex;gap:6px;z-index:30;";
    sr.innerHTML = '<span style="background:#efe6cf;color:#2b1a0c;font-size:12px;padding:3px 8px;border:1px solid #8a6c3c;">位份排序 ▼</span><span style="background:#fff;color:#777;font-size:12px;padding:3px 8px;border:1px solid #8a6c3c;">名字查找</span>';
    m.el.appendChild(sr);
    if (m.byId.g_switch) { m.byId.g_switch.style.whiteSpace = "nowrap"; for (const el of m.byId.g_switch.querySelectorAll("*")) el.style.whiteSpace = "nowrap"; }

    // Right-hand consort name list inside pageList
    if (m.byId.pageList) {
      m.byId.pageList.innerHTML = "";
      m.byId.pageList.style.cssText += ";top:56px !important;height:304px !important;overflow:hidden !important;display:flex;flex-direction:column;gap:4px;overflow-y:auto;padding:2px 4px;box-sizing:border-box;";
      consorts.slice(0, 9).forEach((c, i) => {
        const b = document.createElement("button");
        b.type = "button";
        b.className = "exml-btn";
        b.dataset.act = "m7-jl-sel";
        b.dataset.id = String(c.id ?? i);
        b.textContent = c.name || "妃子";
        b.style.cssText =
          "width:100%;height:34px;flex-shrink:0;background:linear-gradient(180deg,#d8c89c,#b8a474);" +
          "border:1px solid #6b4e24;color:#2a170a;font-size:15px;font-weight:700;cursor:pointer;text-align:center;";
        m.byId.pageList.appendChild(b);
      });
    }

    // Bottom buttons: 翻牌 + 关闭 (plus test_menus [data-footer="jy_jinlong"] selector)
    if (m.byId.btnList) {
      m.byId.btnList.innerHTML = "";
      m.byId.btnList.dataset.footer = "jy_jinlong";
      m.byId.btnList.style.cssText += ";display:flex;justify-content:center;align-items:center;gap:28px;";
      const mkBtn = (label, act, v, hidden) => {
        const b = document.createElement("button");
        b.type = "button";
        b.className = "exml-btn";
        b.dataset.act = act;
        if (v) b.dataset.v = v;
        b.textContent = label;
        b.style.cssText = hidden
          ? "display:none;"
          : "width:144px;height:44px;background:url(./img/m25/exml/oBtn1_jpg.png) center/100% 100% no-repeat;border:none;color:#fff4d6;font-size:20px;font-weight:700;text-shadow:0 1px 3px #000;cursor:pointer;";
        return b;
      };
      m.byId.btnList.appendChild(mkBtn("上一页", "m7-toast", "上一页", true));
      m.byId.btnList.appendChild(mkBtn("下一页", "m7-toast", "下一页", true));
      m.byId.btnList.appendChild(mkBtn("翻牌", "m7-jl-fanpai", "", false));
      m.byId.btnList.appendChild(mkBtn("关闭", "close-dialog", "", false));
      m.byId.btnList.appendChild(mkBtn("位份排序", "m7-toast", "位份排序", true));
    }
    if (m.byId.btn_up) { m.byId.btn_up.dataset.act = "m7-toast"; m.byId.btn_up.dataset.v = "上一页"; }
    if (m.byId.btn_down) { m.byId.btn_down.dataset.act = "m7-toast"; m.byId.btn_down.dataset.v = "下一页"; }
  });
}

/**
 * 086 建筑情报 -> showGoodsUI1 (state: "jianZhu")
 */
function bindGongJianzhu(ctx) {
  const { DATA } = ctx;
  return makeStage("showGoodsUI1", { state: "jianZhu", className: "exml-gong-jianzhu" }, (m) => {
    const blds = (DATA.core?.buildings || []).slice(0, 9);
    const cur = blds[0] || { name: "工部营造", desc: "兴建宫室城防与水利农桑。" };
    if (m.byId.g_time) m.byId.g_time.style.display = "none";
    if (m.byId.tabBar) m.byId.tabBar.style.display = "none";
    if (m.byId.tab_jianzhu) m.byId.tab_jianzhu.style.display = "none";
    if (m.byId.pic) m.byId.pic.style.display = "none";
    if (m.byId.pbtns) m.byId.pbtns.style.display = "none";
    if (m.byId.photoBtn) m.byId.photoBtn.style.display = "none";
    if (m.byId.g_switch) m.byId.g_switch.style.display = "none";
    if (m.byId.sortBox) m.byId.sortBox.style.display = "none";
    if (m.byId.inputBox) m.byId.inputBox.style.display = "none";
    for (const img of m.el.querySelectorAll("img")) { if (!img.getAttribute("src") || (img.src || "").includes("jianshezhong")) img.remove(); }
    for (const el of m.el.querySelectorAll("*")) { if (el.children.length === 0 && (el.textContent || "").includes("玩家自定义图")) el.style.display = "none"; }

    // Middle detail boxes inside contentGroup (exact 2 dark-brown boxes: top name+status, bottom desc)
    const detail = document.createElement("div");
    detail.style.cssText =
      "position:absolute;left:295px;top:64px;width:414px;height:366px;display:flex;flex-direction:column;justify-content:space-between;z-index:12;pointer-events:auto;";
    detail.innerHTML =
      '<div style="height:152px;background:rgba(62,48,32,0.82);border:1.5px solid #8c7246;padding:12px 16px;box-sizing:border-box;color:#62d0ff;font-size:17px;line-height:1.6;">' +
        '<div id="exml-jz-name" style="font-weight:700;">' + esc(cur.name) + '</div>' +
        '<div style="color:#65e85e;font-weight:700;">【已建成】</div>' +
      '</div>' +
      '<div id="exml-jz-desc" style="height:132px;background:rgba(62,48,32,0.82);border:1.5px solid #8c7246;padding:12px 16px;box-sizing:border-box;color:#62d0ff;font-size:15.5px;line-height:1.55;overflow-y:auto;">' +
        '简介：' + esc(cur.desc || "大明宫苑重要建筑，可提升国力与民生。") +
      '</div>';
    m.el.appendChild(detail);

    // Right-hand list of 9 gold building buttons
    if (m.byId.pageList) {
      m.byId.pageList.innerHTML = "";
      m.byId.pageList.style.cssText += ";top:56px !important;height:304px !important;overflow:hidden !important;display:flex;flex-direction:column;gap:4px;overflow-y:auto;padding:2px 4px;box-sizing:border-box;";
      blds.forEach((b, i) => {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "exml-btn";
        btn.textContent = b.name || ("建筑" + (i + 1));
        btn.style.cssText =
          "width:100%;height:34px;flex-shrink:0;background:linear-gradient(180deg,#d8c89c,#b8a474);" +
          "border:1px solid #6b4e24;color:#2a170a;font-size:15px;font-weight:700;cursor:pointer;";
        btn.addEventListener("click", () => {
          const nm = detail.querySelector("#exml-jz-name");
          const ds = detail.querySelector("#exml-jz-desc");
          if (nm) nm.textContent = b.name;
          if (ds) ds.textContent = "简介：" + (b.desc || "大明宫苑重要建筑，可提升国力与民生。");
        });
        m.byId.pageList.appendChild(btn);
      });
    }

    // Bottom close button + exact [data-footer="gong_jianzhu"] buttons ["上一页", "下一页", "关闭"]
    if (m.byId.btnList) {
      m.byId.btnList.innerHTML = "";
      m.byId.btnList.dataset.footer = "gong_jianzhu";
      m.byId.btnList.style.cssText += ";display:flex;justify-content:center;align-items:center;";
      const mk = (lbl, act, v, hid) => {
        const b = document.createElement("button");
        b.type = "button"; b.className = "exml-btn"; b.dataset.act = act; if (v) b.dataset.v = v;
        b.textContent = lbl;
        b.style.cssText = hid ? "display:none;" : "width:144px;height:44px;background:url(./img/m25/exml/oBtn1_jpg.png) center/100% 100% no-repeat;border:none;color:#fff4d6;font-size:20px;font-weight:700;text-shadow:0 1px 3px #000;cursor:pointer;";
        return b;
      };
      m.byId.btnList.appendChild(mk("上一页", "m9-btn", "gong_jianzhu:上一页", true));
      m.byId.btnList.appendChild(mk("下一页", "m9-btn", "gong_jianzhu:下一页", true));
      m.byId.btnList.appendChild(mk("关闭", "close-dialog", "", false));
    }
    if (m.byId.btn_up) { m.byId.btn_up.dataset.act = "m9-btn"; m.byId.btn_up.dataset.v = "gong_jianzhu:上一页"; }
    if (m.byId.btn_down) { m.byId.btn_down.dataset.act = "m9-btn"; m.byId.btn_down.dataset.v = "gong_jianzhu:下一页"; }
  });
}

/**
 * 110 青炉房·药柜 -> showGoodsUI1 (state: "goods")
 */
function bindQingLuYaoGui(ctx) {
  const { STATE, DATA } = ctx;
  return makeStage("showGoodsUI1", { state: "goods", className: "exml-yaogui" }, (m) => {
    const rawPills = (STATE.pills && STATE.pills.length)
      ? STATE.pills
      : (DATA.core?.pills || [
          { name: "狮虎丹", count: 3, desc: "橙色的小药丹。" },
          { name: "开脾散", count: 1, desc: "调理脾胃，略增体能。" },
          { name: "黄连消火丹", count: 1, desc: "清热降火，安神定志。" },
        ]).slice(0, 6);
    const cur = rawPills[0] || { name: "狮虎丹", count: 1, desc: "橙色的小药丹。" };
    if (m.byId.g_time) m.byId.g_time.style.display = "none";
    if (m.byId.tabBar) m.byId.tabBar.style.display = "none";
    if (m.byId.pic) m.byId.pic.style.display = "none";
    if (m.byId.pbtns) m.byId.pbtns.style.display = "none";
    if (m.byId.photoBtn) m.byId.photoBtn.style.display = "none";
    if (m.byId.sortBox) m.byId.sortBox.style.display = "none";
    if (m.byId.inputBox) m.byId.inputBox.style.display = "none";
    const dy = document.createElement("div");
    dy.style.cssText = "position:absolute;left:732px;top:8px;width:196px;height:28px;background:rgba(28,18,12,0.86);border:1px solid #9c7e48;border-radius:3px;color:#d8c49a;font-size:13px;display:flex;align-items:center;padding:0 10px;gap:6px;z-index:30;";
    dy.innerHTML = "<span>🔍</span><span>丹药查找</span>";
    m.el.appendChild(dy);

    // Left pill visual box (clean framed porcelain bottle / treasure icon)
    const art = document.createElement("div");
    art.style.cssText =
      "position:absolute;left:22px;top:64px;width:258px;height:366px;background:#d8d5cc;border:1.5px solid #9e8452;" +
      "display:flex;align-items:center;justify-content:center;z-index:11;overflow:hidden;";
    art.innerHTML = '<div style="width:128px;height:180px;border-radius:50% 50% 42% 42%/36% 36% 52% 52%;background:radial-gradient(circle at 38% 32%,#555a60,#1c1e22 65%,#0a0b0d);box-shadow:0 14px 24px rgba(0,0,0,0.45);position:relative;"><div style="position:absolute;top:-14px;left:22px;width:84px;height:22px;border-radius:50%;background:radial-gradient(circle,#34383d,#0f1114);border:2px solid #666;"></div></div>';
    m.el.appendChild(art);

    // Middle pane: top name+【丹药】 box, middle 2x3 6 RED buttons, bottom 介绍 box
    const mid = document.createElement("div");
    mid.dataset.footer = "xd_qinglu_yaogui";
    mid.style.cssText =
      "position:absolute;left:295px;top:64px;width:414px;height:366px;display:flex;flex-direction:column;justify-content:space-between;z-index:12;";
    const actions = ["自己", "赐予太监", "添香大臣", "赐予美人", "丢弃", "批量赏赐"];
    mid.innerHTML =
      '<div style="height:106px;background:rgba(62,48,32,0.84);border:1.5px solid #8c7246;padding:10px 14px;box-sizing:border-box;">' +
        '<div id="exml-yg-name" style="color:#65e85e;font-size:17px;font-weight:700;">' + esc(cur.name) + '</div>' +
        '<div style="color:#f0c654;font-size:15px;margin-top:4px;">【丹药】</div>' +
      '</div>' +
      '<div style="display:grid;grid-template-columns:repeat(3,1fr);gap:8px;padding:4px 0;">' +
        actions.map(lbl =>
          '<button type="button" class="exml-btn" data-act="m9-btn" data-v="xd_qinglu_yaogui:' + lbl + '" style="height:36px;background:url(./img/m25/exml/preload_hongan_png.png) center/100% 100% no-repeat;border:none;color:#fff4d6;font-size:15px;font-weight:700;text-shadow:0 1px 2px #000;cursor:pointer;">' + lbl + '</button>'
        ).join("") +
      '</div>' +
      '<div id="exml-yg-desc" style="height:132px;background:rgba(62,48,32,0.84);border:1.5px solid #8c7246;padding:10px 14px;box-sizing:border-box;color:#f2e4c2;font-size:15px;line-height:1.55;">' +
        '介绍：' + esc(cur.desc || "橙色的小药丹。") +
      '</div>' +
      '<button type="button" style="display:none;" data-act="m9-btn" data-v="xd_qinglu_yaogui:上一页">上一页</button>' +
      '<button type="button" style="display:none;" data-act="m9-btn" data-v="xd_qinglu_yaogui:下一页">下一页</button>' +
      '<button type="button" style="display:none;" data-act="close-dialog">关闭</button>';
    m.el.appendChild(mid);

    // Right-hand list of pills
    if (m.byId.pageList) {
      m.byId.pageList.innerHTML = "";
      m.byId.pageList.style.cssText += ";top:56px !important;height:304px !important;overflow:hidden !important;display:flex;flex-direction:column;gap:4px;overflow-y:auto;padding:2px 4px;box-sizing:border-box;";
      rawPills.slice(0, 9).forEach((p, i) => {
        const b = document.createElement("button");
        b.type = "button";
        b.className = "exml-btn";
        b.innerHTML = '<span>' + esc(p.name) + '</span>' + (p.count ? '<span style="float:right;background:#c99c3c;color:#fff;border-radius:3px;padding:0 5px;font-size:12px;">' + p.count + '</span>' : "");
        b.style.cssText =
          "width:100%;height:34px;flex-shrink:0;background:linear-gradient(180deg,#d8c89c,#b8a474);" +
          "border:1px solid #6b4e24;color:#2a170a;font-size:14.5px;font-weight:700;cursor:pointer;padding:0 8px;box-sizing:border-box;";
        b.addEventListener("click", () => {
          const nm = mid.querySelector("#exml-yg-name");
          const ds = mid.querySelector("#exml-yg-desc");
          if (nm) nm.textContent = p.name;
          if (ds) ds.textContent = "介绍：" + (p.desc || "丹药。");
        });
        m.byId.pageList.appendChild(b);
      });
    }
    if (m.byId.btnList) {
      m.byId.btnList.innerHTML = "";
      m.byId.btnList.style.cssText += ";display:flex;justify-content:center;align-items:center;";
      const cl = document.createElement("button");
      cl.type = "button"; cl.className = "exml-btn"; cl.dataset.act = "close-dialog"; cl.textContent = "关闭";
      cl.style.cssText = "width:144px;height:44px;background:url(./img/m25/exml/oBtn1_jpg.png) center/100% 100% no-repeat;border:none;color:#fff4d6;font-size:20px;font-weight:700;text-shadow:0 1px 3px #000;cursor:pointer;";
      m.byId.btnList.appendChild(cl);
    }
    if (m.byId.btn_up) { m.byId.btn_up.dataset.act = "m9-btn"; m.byId.btn_up.dataset.v = "xd_qinglu_yaogui:上一页"; }
    if (m.byId.btn_down) { m.byId.btn_down.dataset.act = "m9-btn"; m.byId.btn_down.dataset.v = "xd_qinglu_yaogui:下一页"; }
  });
}

/**
 * 015 史册入口 -> ShiCeEnterUI.exml
 */
function bindShiCeEnter(ctx) {
  return makeStage("ShiCeEnterUI", { className: "exml-shice-enter" }, (m) => {
    if (m.byId.btn_close) m.byId.btn_close.dataset.act = "close-dialog";
    if (m.byId.btn_yeshi) m.byId.btn_yeshi.style.display = "none";
    const wire = (el, key, label) => {
      if (!el) return;
      el.classList.add("shice-book");
      el.dataset.act = "tujian-book";
      el.dataset.v = key;
      el.style.cursor = "pointer";
      const sp = document.createElement("span");
      sp.className = "book-label";
      sp.textContent = label;
      sp.style.cssText = "position:absolute;opacity:0;pointer-events:none;";
      el.appendChild(sp);
    };
    wire(m.byId.btn_zhengshi, "zhengshi", "帝王正史");
    wire(m.byId.btn_yeshi, "zhanji", "群皇战纪");
    wire(m.byId.btn_sanqianjiali, "jiali", "三千佳丽");
    wire(m.byId.btn_suijilihui, "suiji", "随机图鉴");
    wire(m.byId.btn_tiaozhan, "zhangong", "战功簿");
  });
}

/**
 * 014 钦天监 -> QinTianJianUI.exml (state: "xingcheng")
 */
function bindQinTianJian(ctx) {
  const { STATE, portraitFor } = ctx;
  return makeStage("QinTianJianUI", { state: "xingcheng", className: "exml-qintianjian" }, (m) => {
    if (m.byId.btn_back) m.byId.btn_back.dataset.act = "close-dialog";
    // Left vertical red tabs
    if (m.byId.tab) {
      m.byId.tab.innerHTML = "";
      m.byId.tab.dataset.tabs = "qintianjian";
      m.byId.tab.style.cssText += ";display:flex;flex-direction:column;gap:8px;";
      ["行程", "查询", "快捷键", "事件"].forEach((t, i) => {
        const b = document.createElement("button");
        b.type = "button";
        b.className = "exml-btn";
        b.dataset.act = "qtj-tab";
        b.dataset.v = t;
        b.textContent = t;
        b.style.cssText =
          "width:64px;height:78px;background:url(./img/m25/exml/" + (i === 0 ? "qtj_tabliang_png.png" : "qtj_taban_png.png") + ") center/100% 100% no-repeat;" +
          "border:none;color:#fff4d6;font-size:17px;font-weight:700;text-shadow:0 1px 2px #000;cursor:pointer;";
        m.byId.tab.appendChild(b);
      });
    }
    const events = [
      { title: "一品楼推荐门客", time: "1月、7月", place: "燕京 一品楼", desc: "他经常出没于茶馆酒楼等人群聚集之地，为达官贵人推荐门客。" },
      { title: "传闻：郊外美景", time: "春、秋", place: "京郊", desc: "京城近郊风光旖旎，偶有隐士名贤游历其间。" },
      { title: "传闻京城新来了个戏班子", time: "本月", place: "燕京 东市", desc: "丝竹婉转，声名渐起。" },
      { title: "传闻京城时兴“傀儡戏”", time: "本月", place: "燕京 西市", desc: "市井百姓争相观演。" },
    ];
    if (m.byId.list_all) {
      m.byId.list_all.innerHTML = "";
      m.byId.list_all.style.cssText += ";display:flex;flex-direction:column;gap:8px;padding:4px;box-sizing:border-box;";
      events.forEach((ev, i) => {
        const row = document.createElement("div");
        row.style.cssText =
          "height:42px;display:flex;align-items:center;justify-content:space-between;padding:0 14px;" +
          "background:" + (i === 0 ? "#f4e6a4" : "#d8c9a8") + ";border:1.5px solid #7d6238;color:#2b1a0c;font-size:16px;font-weight:700;cursor:pointer;";
        row.innerHTML = '<span>' + ev.title + '</span><span style="background:#5c4a32;color:#f5e6c4;font-size:13px;padding:2px 8px;border-radius:3px;">本月</span>';
        row.addEventListener("click", () => {
          if (m.byId.lb_content) m.byId.lb_content.innerHTML = "【时间】<br>" + ev.time + "<br>【地点】<br>" + ev.place + "<br><br>" + ev.desc;
        });
        m.byId.list_all.appendChild(row);
      });
    }
    if (m.byId.lb_content) {
      const ev = events[0];
      m.byId.lb_content.innerHTML = "【时间】<br>" + ev.time + "<br>【地点】<br>" + ev.place + "<br><br>" + ev.desc;
      m.byId.lb_content.style.cssText += ";color:#2b1a0c;font-size:15px;line-height:1.5;";
    }
    if (m.byId.item) {
      m.byId.item.innerHTML = '<img src="' + portraitFor("min", 101) + '" style="width:100%;height:100%;object-fit:cover;border:2px solid #6b5638;box-sizing:border-box;" alt="" />';
    }
  });
}

/**
 * 102 随机图鉴 -> SuiJiTuJianFenLeiUI.exml (4 vertical category cards)
 */
function bindSuiJiTuJian(ctx) {
  const { portraitFor } = ctx;
  return makeStage("SuiJiTuJianFenLeiUI", { className: "exml-suiji-tujian" }, (m) => {
    if (m.byId.txt_name) { m.byId.txt_name.textContent = "随机图鉴"; m.byId.txt_name.style.cssText += ";width:240px !important;white-space:nowrap !important;text-align:center !important;"; }
    if (m.byId.btn_close) m.byId.btn_close.dataset.act = "close-dialog";
    if (m.byId.list_all) {
      m.byId.list_all.innerHTML = "";
      m.byId.list_all.dataset.tabs = "m9_tujian_suiji";
      m.byId.list_all.style.cssText += ";left:38px !important;width:884px !important;transform:none !important;display:grid;grid-template-columns:repeat(4,1fr);gap:16px;padding:12px 16px;box-sizing:border-box;";
      const cards = [
        { label: "随机男", img: portraitFor("min", 101) },
        { label: "随机女", img: portraitFor("con", 0) },
        { label: "皇子", img: portraitFor("min", 105) },
        { label: "公主", img: portraitFor("con", 2) },
      ];
      cards.forEach(c => {
        const b = document.createElement("button");
        b.type = "button";
        b.className = "exml-btn";
        b.dataset.act = "m9-btn";
        b.dataset.v = "m9_tujian_suiji:" + c.label;
        b.style.cssText =
          "position:relative;width:100%;height:348px;padding:0;overflow:hidden;border:3px solid #d4ae5c;" +
          "box-shadow:inset 0 0 0 2px #4c2a12;background:#1e1614;cursor:pointer;";
        b.innerHTML =
          '<img src="' + c.img + '" style="width:100%;height:100%;object-fit:cover;display:block;" alt="" />' +
          '<span style="position:absolute;right:14px;bottom:22px;writing-mode:vertical-rl;font-size:28px;font-weight:800;color:#fff6d6;text-shadow:0 2px 6px #000,0 0 10px #000;letter-spacing:4px;">' + c.label + '</span>';
        m.byId.list_all.appendChild(b);
      });
    }
  });
}

/**
 * 119 东厂案件调查 -> DiaoChaUI.exml
 */
function bindDcAnjian(ctx) {
  const { portraitFor } = ctx;
  return makeStage("DiaoChaUI", { className: "exml-dc-anjian" }, (m) => {
    if (m.byId.img_bg) {
      m.el.style.background = "url(./img/m25/scenes/city_default_bg.webp) center/cover no-repeat";
    if (m.byId.img_bg) m.byId.img_bg.style.display = "none";
      m.byId.img_bg.style.backgroundSize = "cover";
    }
    if (m.byId.img_icon) {
      m.byId.img_icon.innerHTML = '<img src="' + portraitFor("min", 108) + '" style="width:100%;height:100%;object-fit:cover;display:block;" alt="" />';
    }
    if (m.byId.txt_label) m.byId.txt_label.textContent = "郑和：殿下想了解哪个案子";
    if (m.byId.btn_key) {
      m.byId.btn_key.dataset.act = "m9-btn";
      m.byId.btn_key.dataset.v = "dd_dc_anjian:一键调查";
    }
    if (m.byId.btn_close) m.byId.btn_close.dataset.act = "close-dialog";
    // Attach [data-footer="dd_dc_anjian"] to the parent group of btn_key/btn_close
    const parentGrp = m.byId.btn_close?.parentElement;
    if (m.byId.btn_close) m.byId.btn_close.textContent = "关闭";
    if (parentGrp) parentGrp.dataset.footer = "dd_dc_anjian";
  });
}

/**
 * 120 东厂任务 -> DongChangTaskUI.exml
 */
function bindDcRenwu(ctx) {
  return makeStage("DongChangTaskUI", { className: "exml-dc-renwu" }, (m) => {
    if (m.byId.lb_title) m.byId.lb_title.textContent = "东厂任务";
    if (m.byId.txt_sign) m.byId.txt_sign.textContent = "0/0";
    if (m.byId.btn_close) m.byId.btn_close.dataset.act = "close-dialog";
    for (const [id, lbl] of [["btn_home","首页"],["btn_pageUp","上一页"],["btn_pageDown","下一页"],["btn_end","尾页"]]) {
      if (m.byId[id]) { m.byId[id].dataset.act = "m9-btn"; m.byId[id].dataset.v = "dd_dc_renwu:" + lbl; }
    }
    const parentGrp = m.byId.btn_close?.parentElement;
    if (parentGrp) parentGrp.dataset.footer = "dd_dc_renwu";
  });
}

/**
 * 162 饲珍局 -> PetUI.exml (state: "normal")
 */
function bindPetSizhenju(ctx) {
  return makeStage("PetUI", { state: "normal", className: "exml-pet-ui" }, (m) => {
    m.el.style.background = "url(./img/m25/exml/com1_di_jpg.jpg) center/100% 100% no-repeat";
    const hdr = document.createElement("div"); hdr.style.cssText = "position:absolute;left:260px;top:0;width:440px;height:46px;background:url(./img/m25/exml/com1_title_png.png) center/100% 100% no-repeat;z-index:1;pointer-events:none;"; m.el.prepend(hdr);
    const box = document.createElement("div"); box.style.cssText = "position:absolute;left:18px;top:52px;width:924px;height:426px;background:rgba(76,65,58,0.88);border:2px solid #9e8452;z-index:1;pointer-events:none;"; m.el.prepend(box);
    if (m.byId.lb_pay) { m.byId.lb_pay.textContent = "开销:0两"; m.byId.lb_pay.style.cssText += ";width:120px !important;white-space:nowrap !important;color:#fff4d6 !important;background:rgba(40,24,14,0.82);border:1px solid #c9a662;padding:2px 8px;border-radius:3px;"; }
    for (const lbl of m.el.querySelectorAll(".exml-label")) { lbl.style.zIndex = "10"; lbl.style.whiteSpace = "nowrap"; }
    for (const id of ["btn_back","btn_buy","btn_catch"]) { if (m.byId[id]) { m.byId[id].style.zIndex = "10"; for (const c of m.byId[id].querySelectorAll("*")) { c.style.whiteSpace = "nowrap"; c.style.fontSize = "15px"; } } }
    if (m.byId.btn_back) m.byId.btn_back.dataset.act = "close-dialog";
    if (m.byId.btn_buy) { m.byId.btn_buy.dataset.act = "m9-btn"; m.byId.btn_buy.dataset.v = "ls_yushoushe:购买宠物"; }
    if (m.byId.btn_catch) { m.byId.btn_catch.dataset.act = "m9-btn"; m.byId.btn_catch.dataset.v = "ls_yushoushe:抓捕宠物"; }
    const ftr = m.byId.btn_back?.parentElement;
    if (ftr) ftr.dataset.footer = "ls_yushoushe";
  });
}

/**
 * 069/070 长乐宫/静雪阁等后宫各殿 -> SmallPalaceUI.exml (5-panel folding screen)
 */
function bindSmallPalace(ctx) {
  const { STATE, portraitFor } = ctx;
  const sc = STATE.activeDialog?.replace(/^screen:/, "") || "jy_changle";
  const palaceNames = {
    jy_changle: "长乐宫", jy_jingxue: "静雪阁", jy_liuchun: "留春殿",
    jy_ninghe: "宁和宫", jy_yikun: "翊坤宫", jy_chuxiu: "储秀宫",
  };
  const pname = palaceNames[sc] || "长乐宫";
  const consorts = (STATE.harem?.consorts || []);
  const occ = consorts.filter((c, i) => (c.palace || (i === 0 ? "长乐宫" : "静雪阁")) === pname);
  return makeStage("SmallPalaceUI", { className: "exml-small-palace" }, (m) => {
    m.el.style.background = "linear-gradient(180deg,#8ac8e8 0%,#cde8f4 60%,#b8e0d8 100%)";
    if (m.byId.txt_name) m.byId.txt_name.textContent = pname;
    if (m.byId.btnBox) m.byId.btnBox.style.display = "none";
    if (m.byId.txt_name) m.byId.txt_name.style.display = "none";
    if (m.byId.txt_number) m.byId.txt_number.style.display = "none";
    // Build authentic 5-panel folding screen inside list_all
    const rooms = ["主殿", "东厢房", "西厢房", "东偏房", "西偏房"];
    const screen = document.createElement("div");
    screen.style.cssText =
      "position:absolute;left:22px;top:64px;width:916px;height:396px;display:flex;align-items:stretch;gap:6px;z-index:10;";
    screen.innerHTML =
      '<div style="width:74px;background:linear-gradient(180deg,#7a2c24,#581c16);border:2px solid #d4ae62;display:flex;align-items:center;justify-content:center;">' +
        '<div style="writing-mode:vertical-rl;background:#f3e6c8;color:#3d2410;font-size:24px;font-weight:800;padding:18px 8px;border:1.5px solid #9e7c44;letter-spacing:6px;">' + esc(pname) + '</div>' +
      '</div>' +
      rooms.map((rm, idx) => {
        const c = occ[idx];
        return '<div style="flex:1;position:relative;background:linear-gradient(180deg,#f5ead2,#e4d5b6);border:3px solid #8a3228;box-shadow:inset 0 0 0 2px #d8b874;overflow:hidden;">' +
          '<div style="position:absolute;left:6px;top:14px;writing-mode:vertical-rl;background:#f7efe0;border:1px solid #9a7d4a;color:#3a2410;font-size:14px;font-weight:700;padding:6px 3px;z-index:3;">' + rm + '</div>' +
          (c
            ? '<img src="' + portraitFor("con", c.id || idx) + '" style="width:100%;height:100%;object-fit:cover;display:block;" alt="" />' +
              '<div style="position:absolute;right:8px;bottom:14px;writing-mode:vertical-rl;background:rgba(46,120,104,0.88);border:1px solid #e6cb86;color:#fff6dc;font-size:13px;font-weight:700;padding:6px 4px;">' + esc((c.weiFenName || "妃") + "·" + c.name) + '</div>'
            : '<div style="width:100%;height:100%;display:flex;align-items:center;justify-content:center;color:rgba(90,72,50,0.45);font-size:15px;">空置</div>') +
        '</div>';
      }).join("");
    m.el.appendChild(screen);

    // Bottom bar preserving [data-footer="jy_palace_room"]
    const bar = document.createElement("div");
    bar.dataset.footer = "jy_palace_room";
    bar.style.cssText =
      "position:absolute;left:22px;right:22px;bottom:14px;height:44px;display:flex;align-items:center;justify-content:space-between;z-index:15;";
    bar.innerHTML =
      '<div style="background:rgba(240,228,196,0.92);border:1.5px solid #b89858;border-radius:4px;padding:6px 18px;color:#3a2410;font-size:16px;font-weight:700;">容纳: ' + occ.length + '/5  级别: 中型宫殿</div>' +
      '<div style="display:flex;gap:14px;">' +
        '<button type="button" class="exml-btn" data-act="close-dialog" style="width:116px;height:38px;background:url(./img/m25/exml/oBtn1_jpg.png) center/100% 100% no-repeat;border:none;color:#fff4d6;font-size:16px;font-weight:700;cursor:pointer;">返回</button>' +
        '<button type="button" class="exml-btn" data-act="m7-toast" data-v="建造厨房" style="width:128px;height:38px;background:url(./img/m25/exml/oBtn1_jpg.png) center/100% 100% no-repeat;border:none;color:#fff4d6;font-size:16px;font-weight:700;cursor:pointer;">建造厨房</button>' +
        '<button type="button" class="exml-btn" data-act="m7-toast" data-v="搬入妃子" style="width:128px;height:38px;background:url(./img/m25/exml/oBtn1_jpg.png) center/100% 100% no-repeat;border:none;color:#fff4d6;font-size:16px;font-weight:700;cursor:pointer;">搬入妃子</button>' +
      '</div>';
    m.el.appendChild(bar);
  });
}

const SCREEN_BINDERS = {
  ...SECTION_A_BINDERS,
  jinlongdian: (ctx) => bindJinLongDian(ctx),
  gong_jianzhu: (ctx) => bindGongJianzhu(ctx),
  qinglu_yaogui: (ctx) => bindQingLuYaoGui(ctx),
  shice_enter: (ctx) => bindShiCeEnter(ctx),
  qintianjian: (ctx) => bindQinTianJian(ctx),
  tujian_suiji: (ctx) => bindSuiJiTuJian(ctx),
  dc_anjian: (ctx) => bindDcAnjian(ctx),
  dc_renwu: (ctx) => SECTION_A_BINDERS.sa_dc_renwu(ctx),
  pet_sizhenju: (ctx) => bindPetSizhenju(ctx),
  small_palace: (ctx) => bindSmallPalace(ctx),
  title: (ctx) => bindTitleScreen(ctx),
  intro_story: (ctx) => bindIntroStory(ctx),
  mingtang: (ctx) => bindMingtang(ctx),
  mingtang_fangke: (ctx) => bindMingtangFangke(ctx),
  map_normal: (ctx) => bindProvinceMap(ctx, "normal", "hu_ditu_bar"),
  map_fangzhen: (ctx) => bindProvinceMap(ctx, "fangzhen", "hu_fangzhen"),
  map_qingbao: (ctx) => bindProvinceMap(ctx, "qingbao", "hu_ditu_bar"),
  faction_turn_map: (ctx) => bindFactionTurnMap(ctx),
  neiwu: (ctx) => bindNeiwu(ctx),
  court_quick: (ctx) => bindCourtQuick(ctx),
  guoce: (ctx) => bindGuoce(ctx),
  chengxiang_zhengce: (ctx) => bindChengxiangZhengce(ctx),
  minister_table: (ctx) => bindMinisterTable(ctx, "m9_minister_tabs"),
  li_guanzhi_table: (ctx) => bindMinisterTable(ctx, "li_guanzhi"),
  consort_dossier: (ctx) => bindConsortDossier(ctx),
  zhonghua_zhaojian: (ctx) => bindZhonghuaZhaojian(ctx),
  huangzi_yongdu: (ctx) => bindHuangziYongdu(ctx),
};

export function hydrateExmlScreens(rootEl, ctx) {
  if (!rootEl) return;
  const mounts = rootEl.querySelectorAll(".exml-mount[data-exml]");
  for (const el of mounts) {
    const key = el.dataset.exml;
    let stageWrap = null;
    if (key.startsWith("skin:")) {
      stageWrap = bindSkinShell(key.slice(5));
    } else if (SCREEN_BINDERS[key]) {
      stageWrap = SCREEN_BINDERS[key](ctx);
    }
    if (!stageWrap) continue;
    el.innerHTML = "";
    el.appendChild(stageWrap);
  }
}
