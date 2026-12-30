/**
 * Generic Egret EXML -> DOM Renderer (M25)
 * Supports: Group, Image (with scale9Grid via CSS border-image), Label, Button,
 * CheckBox, ToggleButton, TabBar, Scroller, List (with itemRenderer), Rect,
 * SubSkin, states & includeIn/excludeFrom/attr.state, layout constraints
 * (x, y, width, height, percent sizes, left/right/top/bottom, horizontalCenter,
 * verticalCenter, anchorOffsetX/Y, scaleX/Y, rotation), on a 960x540 stage.
 */

let _bundle = null;
let _loadPromise = null;

export async function loadExmlBundle() {
  if (_bundle) return _bundle;
  if (!_loadPromise) {
    _loadPromise = fetch("./data/exml_skins.json")
      .then(r => (r.ok ? r.json() : { skins: {}, assets: {} }))
      .catch(() => ({ skins: {}, assets: {} }))
      .then(d => { _bundle = d; return d; });
  }
  return _loadPromise;
}

export function getExmlBundle() {
  return _bundle || { skins: {}, assets: {} };
}

export function resolveExmlAsset(key) {
  if (!key) return null;
  if (key.startsWith("./") || key.startsWith("/") || key.startsWith("http")) {
    return { url: key, w: 0, h: 0 };
  }
  const b = getExmlBundle();
  const hit = b.assets && b.assets[key];
  if (hit) return { url: hit[0], w: hit[1], h: hit[2] };
  return null;
}

function parseColor(v) {
  if (!v && v !== 0) return "";
  const s = String(v).trim();
  if (s.startsWith("#")) return s;
  if (s.startsWith("0x") || s.startsWith("0X")) {
    return "#" + s.slice(2).padStart(6, "0");
  }
  if (/^[0-9a-fA-F]{6}$/.test(s)) return "#" + s;
  return s;
}

function parseDim(v) {
  if (v === undefined || v === null || v === "") return null;
  const s = String(v).trim();
  if (s.endsWith("%")) return s;
  const n = Number(s);
  return Number.isFinite(n) ? n + "px" : s;
}

function parseNum(v, fallback = 0) {
  if (v === undefined || v === null || v === "") return fallback;
  const n = Number(v);
  return Number.isFinite(n) ? n : fallback;
}

function splitStates(str) {
  return String(str || "").split(",").map(s => s.trim()).filter(Boolean);
}

function getEffectiveAttrs(node, state) {
  const out = Object.assign({}, node.a || {});
  if (state && node.sa && node.sa[state]) {
    Object.assign(out, node.sa[state]);
  }
  return out;
}

function isIncludedInState(attrs, state) {
  if (!state) return true;
  if (attrs.includeIn) {
    const inc = splitStates(attrs.includeIn);
    if (inc.length && !inc.includes(state)) return false;
  }
  if (attrs.excludeFrom) {
    const exc = splitStates(attrs.excludeFrom);
    if (exc.includes(state)) return false;
  }
  return true;
}

function applyLayoutStyles(el, layout) {
  if (!layout) return;
  const t = layout.t;
  if (t === "HorizontalLayout") {
    el.style.display = "flex";
    el.style.flexDirection = "row";
    if (layout.gap !== undefined) el.style.gap = parseNum(layout.gap) + "px";
    if (layout.horizontalAlign === "center") el.style.justifyContent = "center";
    else if (layout.horizontalAlign === "right") el.style.justifyContent = "flex-end";
    if (layout.verticalAlign === "middle") el.style.alignItems = "center";
    else if (layout.verticalAlign === "bottom") el.style.alignItems = "flex-end";
    else el.style.alignItems = "flex-start";
  } else if (t === "VerticalLayout") {
    el.style.display = "flex";
    el.style.flexDirection = "column";
    if (layout.gap !== undefined) el.style.gap = parseNum(layout.gap) + "px";
    if (layout.horizontalAlign === "center") el.style.alignItems = "center";
    else if (layout.horizontalAlign === "right") el.style.alignItems = "flex-end";
    if (layout.verticalAlign === "middle") el.style.justifyContent = "center";
    else if (layout.verticalAlign === "bottom") el.style.justifyContent = "flex-end";
  } else if (t === "TileLayout") {
    el.style.display = "grid";
    const cols = parseNum(layout.requestedColumnCount, 0);
    if (cols > 0) {
      const cw = layout.columnWidth ? parseNum(layout.columnWidth) + "px" : "auto";
      el.style.gridTemplateColumns = "repeat(" + cols + ", " + cw + ")";
    } else if (layout.columnWidth) {
      el.style.gridTemplateColumns = "repeat(auto-fill, " + parseNum(layout.columnWidth) + "px)";
    }
    if (layout.horizontalGap !== undefined) el.style.columnGap = parseNum(layout.horizontalGap) + "px";
    if (layout.verticalGap !== undefined) el.style.rowGap = parseNum(layout.verticalGap) + "px";
  }
  if (layout.paddingTop) el.style.paddingTop = parseNum(layout.paddingTop) + "px";
  if (layout.paddingBottom) el.style.paddingBottom = parseNum(layout.paddingBottom) + "px";
  if (layout.paddingLeft) el.style.paddingLeft = parseNum(layout.paddingLeft) + "px";
  if (layout.paddingRight) el.style.paddingRight = parseNum(layout.paddingRight) + "px";
}

function applyGeometry(el, a, inFlow) {
  const transforms = [];
  if (inFlow) {
    el.style.position = "relative";
    el.style.flexShrink = "0";
  } else {
    el.style.position = "absolute";
    const hasLeft = a.left !== undefined;
    const hasRight = a.right !== undefined;
    const hasTop = a.top !== undefined;
    const hasBottom = a.bottom !== undefined;
    const hasHC = a.horizontalCenter !== undefined;
    const hasVC = a.verticalCenter !== undefined;

    if (hasHC) {
      const off = parseNum(a.horizontalCenter, 0);
      el.style.left = off ? "calc(50% + " + off + "px)" : "50%";
      el.style.right = "";
      transforms.push("translateX(-50%)");
    } else if (hasLeft || hasRight) {
      if (hasLeft) el.style.left = parseDim(a.left);
      if (hasRight) el.style.right = parseDim(a.right);
    } else if (a.x !== undefined) {
      const ax = parseNum(a.anchorOffsetX, 0);
      el.style.left = (parseNum(a.x, 0) - ax) + "px";
    } else {
      el.style.left = "0px";
    }

    if (hasVC) {
      const off = parseNum(a.verticalCenter, 0);
      el.style.top = off ? "calc(50% + " + off + "px)" : "50%";
      el.style.bottom = "";
      transforms.push("translateY(-50%)");
    } else if (hasTop || hasBottom) {
      if (hasTop) el.style.top = parseDim(a.top);
      if (hasBottom) el.style.bottom = parseDim(a.bottom);
    } else if (a.y !== undefined) {
      const ay = parseNum(a.anchorOffsetY, 0);
      el.style.top = (parseNum(a.y, 0) - ay) + "px";
    } else {
      el.style.top = "0px";
    }
  }

  if (a.width !== undefined) el.style.width = parseDim(a.width);
  if (a.height !== undefined) el.style.height = parseDim(a.height);
  if (a.maxWidth !== undefined) el.style.maxWidth = parseDim(a.maxWidth);
  if (a.minWidth !== undefined) el.style.minWidth = parseDim(a.minWidth);

  const sx = a.scaleX !== undefined ? parseNum(a.scaleX, 1) : 1;
  const sy = a.scaleY !== undefined ? parseNum(a.scaleY, 1) : 1;
  if (sx !== 1 || sy !== 1) transforms.push("scale(" + sx + "," + sy + ")");
  if (a.rotation !== undefined && parseNum(a.rotation, 0) !== 0) {
    transforms.push("rotate(" + parseNum(a.rotation, 0) + "deg)");
  }
  if (transforms.length) el.style.transform = transforms.join(" ");
  if (a.alpha !== undefined) el.style.opacity = String(parseNum(a.alpha, 1));
  if (a.touchEnabled === "false") el.style.pointerEvents = "none";
}

function applyImageSource(el, srcKey, scale9Grid) {
  const info = resolveExmlAsset(srcKey);
  if (!info) {
    if (el.tagName === "IMG") {
      el.removeAttribute("src");
      el.style.visibility = "hidden";
    } else {
      el.style.borderImageSource = "none";
    }
    return;
  }
  if (scale9Grid && info.w > 0 && info.h > 0) {
    const parts = String(scale9Grid).split(",").map(Number);
    if (parts.length === 4 && parts.every(Number.isFinite)) {
      const [gx, gy, gw, gh] = parts;
      const top = Math.max(0, Math.round(gy));
      const left = Math.max(0, Math.round(gx));
      const right = Math.max(0, Math.round(info.w - gx - gw));
      const bottom = Math.max(0, Math.round(info.h - gy - gh));
      el.style.borderStyle = "solid";
      el.style.borderColor = "transparent";
      el.style.borderImageSource = 'url("' + info.url + '")';
      el.style.borderImageSlice = top + " " + right + " " + bottom + " " + left + " fill";
      el.style.borderImageWidth = top + "px " + right + "px " + bottom + "px " + left + "px";
      el.style.borderImageRepeat = "stretch";
      el.style.boxSizing = "border-box";
      return;
    }
  }
  if (el.tagName === "IMG") {
    el.src = info.url;
    el.style.visibility = "";
    if (!el.style.width && info.w > 0) el.style.width = info.w + "px";
    if (!el.style.height && info.h > 0) el.style.height = info.h + "px";
  } else {
    el.style.backgroundImage = 'url("' + info.url + '")';
    el.style.backgroundSize = "100% 100%";
    el.style.backgroundRepeat = "no-repeat";
  }
}

function applyLabelStyle(el, a) {
  if (a.text !== undefined) el.textContent = a.text;
  if (a.size !== undefined) el.style.fontSize = parseNum(a.size, 16) + "px";
  if (a.textColor !== undefined) el.style.color = parseColor(a.textColor);
  if (a.bold === "true") el.style.fontWeight = "700";
  if (a.italic === "true") el.style.fontStyle = "italic";
  if (a.fontFamily) el.style.fontFamily = a.fontFamily + ', "PingFang SC", "Microsoft YaHei", serif';
  if (a.lineSpacing !== undefined) {
    const sz = parseNum(a.size, 16);
    el.style.lineHeight = (sz + parseNum(a.lineSpacing, 0)) + "px";
  }
  if (a.textAlign) {
    el.style.textAlign = a.textAlign;
    if (a.textAlign === "center") el.style.justifyContent = "center";
    else if (a.textAlign === "right") el.style.justifyContent = "flex-end";
    else el.style.justifyContent = "flex-start";
  }
  if (a.verticalAlign === "middle") el.style.alignItems = "center";
  else if (a.verticalAlign === "bottom") el.style.alignItems = "flex-end";
  else el.style.alignItems = "flex-start";
  if (a.stroke && parseNum(a.stroke, 0) > 0 && a.strokeColor) {
    const sc = parseColor(a.strokeColor);
    const sw = Math.min(2, parseNum(a.stroke, 1));
    el.style.textShadow = "-" + sw + "px 0 " + sc + ", " + sw + "px 0 " + sc + ", 0 -" + sw + "px " + sc + ", 0 " + sw + "px " + sc;
  } else if (a.strokeColor) {
    const sc = parseColor(a.strokeColor);
    el.style.textShadow = "-1px 0 " + sc + ", 1px 0 " + sc + ", 0 -1px " + sc + ", 0 1px " + sc;
  }
}

/**
 * Mount a compiled EXML skin (by name or inline skin object).
 * Returns { el, byId, setState, setList, setText, setImg, setVisible, onClick }.
 */
export function mountExml(skinOrName, opts = {}) {
  const bundle = getExmlBundle();
  const skin = typeof skinOrName === "string" ? bundle.skins[skinOrName] : skinOrName;
  if (!skin) {
    const fallback = document.createElement("div");
    fallback.className = "exml-missing";
    fallback.textContent = "[Missing EXML skin: " + String(skinOrName) + "]";
    return { el: fallback, byId: {}, setState() {}, setList() {}, setText() {}, setImg() {}, setVisible() {}, onClick() {} };
  }

  let currentState = opts.state || skin.defaultState || (skin.states && skin.states[0]) || "";
  const byId = {};
  const statefulNodes = [];
  const listsById = {};

  const root = document.createElement("div");
  root.className = "exml-root" + (opts.className ? " " + opts.className : "");
  root.style.position = opts.inFlow ? "relative" : "absolute";
  if (skin.w) root.style.width = parseDim(skin.w);
  if (skin.h) root.style.height = parseDim(skin.h);
  if (!opts.inFlow && skin.w === "960" && skin.h === "540") {
    root.style.left = "0px";
    root.style.top = "0px";
  }

  function buildNode(node, parentInFlow) {
    const a = getEffectiveAttrs(node, currentState);
    const t = node.t;
    let el;

    if (t === "Image") {
      if (a.scale9Grid) {
        el = document.createElement("div");
        el.className = "exml-s9";
      } else {
        el = document.createElement("img");
        el.className = "exml-img";
        el.alt = "";
        el.draggable = false;
      }
      applyImageSource(el, a.source, a.scale9Grid);
    } else if (t === "Label" || t === "BitmapLabel" || t === "EditableText" || t === "TextInput") {
      el = document.createElement("div");
      el.className = "exml-label";
      applyLabelStyle(el, a);
    } else if (t === "Rect") {
      el = document.createElement("div");
      el.className = "exml-rect";
      if (a.fillColor) el.style.backgroundColor = parseColor(a.fillColor);
      if (a.fillAlpha !== undefined) el.style.opacity = String(parseNum(a.fillAlpha, 1));
      if (a.ellipseWidth) el.style.borderRadius = (parseNum(a.ellipseWidth) / 2) + "px";
      if (a.strokeWeight && a.strokeColor) {
        el.style.border = parseNum(a.strokeWeight) + "px solid " + parseColor(a.strokeColor);
      }
    } else if (t === "Button" || t === "ToggleButton" || t === "CheckBox") {
      el = document.createElement("button");
      el.type = "button";
      el.className = "exml-btn";
      const subSkin = node.skin || (a.skinName ? bundle.skins[a.skinName] : null);
      if (subSkin) {
        const sub = mountExml(subSkin, { state: a.selected === "true" ? "downAndSelected" : "up" });
        sub.el.style.position = "relative";
        sub.el.style.width = "100%";
        sub.el.style.height = "100%";
        el.appendChild(sub.el);
        if (a.label && sub.byId.labelDisplay) {
          sub.byId.labelDisplay.textContent = a.label;
        }
        el._sub = sub;
        if (!a.width && !a.height && subSkin.w && subSkin.h) {
          el.style.width = parseDim(subSkin.w);
          el.style.height = parseDim(subSkin.h);
        } else if (!a.width && !a.height) {
          const firstImg = (subSkin.c || []).find(ch => ch.t === "Image" && ch.a && ch.a.source);
          if (firstImg) {
            const info = resolveExmlAsset(firstImg.a.source);
            if (info && info.w) { el.style.width = info.w + "px"; el.style.height = info.h + "px"; }
          }
        }
      } else if (a.label) {
        el.textContent = a.label;
      }
      if (a.label) el.setAttribute("aria-label", a.label);
    } else if (t === "Scroller") {
      el = document.createElement("div");
      el.className = "exml-scroller";
      el.style.overflowX = a.scrollPolicyH === "off" ? "hidden" : "auto";
      el.style.overflowY = a.scrollPolicyV === "off" ? "hidden" : "auto";
    } else if (t === "List" || t === "TabBar" || t === "DataGroup") {
      el = document.createElement("div");
      el.className = t === "TabBar" ? "exml-tabbar" : "exml-list";
      applyLayoutStyles(el, node.layout);
      const itemSkin = node.itemSkin || (a.itemRendererSkinName ? bundle.skins[a.itemRendererSkinName] : null);
      el._itemSkin = itemSkin;
      el._layout = node.layout;
      if (node.id) listsById[node.id] = el;
    } else if (t === "SubSkin") {
      const subSkin = a.skinName ? bundle.skins[a.skinName] : null;
      if (subSkin) {
        const sub = mountExml(subSkin, { inFlow: parentInFlow });
        el = sub.el;
        el._sub = sub;
      } else {
        el = document.createElement("div");
        el.className = "exml-group";
      }
    } else {
      el = document.createElement("div");
      el.className = "exml-group";
      applyLayoutStyles(el, node.layout);
    }

    applyGeometry(el, a, parentInFlow);

    const included = isIncludedInState(a, currentState);
    if (!included || a.visible === "false") {
      el.style.display = "none";
    }

    if (node.id) {
      el.dataset.exmlId = node.id;
      byId[node.id] = el;
    }

    if (node.sa || (node.a && (node.a.includeIn || node.a.excludeFrom))) {
      statefulNodes.push({ node, el, parentInFlow });
    }

    const childInFlow = Boolean(node.layout);
    if (node.c && t !== "Button" && t !== "ToggleButton" && t !== "CheckBox") {
      for (const ch of node.c) {
        el.appendChild(buildNode(ch, childInFlow));
      }
    }
    return el;
  }

  for (const ch of skin.c || []) {
    root.appendChild(buildNode(ch, false));
  }

  const api = {
    el: root,
    byId,
    setState(newState) {
      currentState = newState;
      for (const rec of statefulNodes) {
        const a = getEffectiveAttrs(rec.node, currentState);
        const show = isIncludedInState(a, currentState) && a.visible !== "false";
        if (!show) {
          rec.el.style.display = "none";
        } else {
          rec.el.style.display = rec.node.layout
            ? (rec.node.layout.t === "TileLayout" ? "grid" : "flex")
            : (rec.node.t === "Label" ? "flex" : "");
        }
        applyGeometry(rec.el, a, rec.parentInFlow);
        if (rec.node.t === "Image" && a.source) {
          applyImageSource(rec.el, a.source, a.scale9Grid);
        }
        if (rec.node.t === "Label") {
          applyLabelStyle(rec.el, a);
        }
      }
    },
    setText(id, text) {
      const el = byId[id];
      if (!el) return;
      if (el._sub && el._sub.byId.labelDisplay) el._sub.byId.labelDisplay.textContent = String(text ?? "");
      else el.textContent = String(text ?? "");
    },
    setVisible(id, vis) {
      const el = byId[id];
      if (!el) return;
      el.style.display = vis ? "" : "none";
    },
    setImg(id, srcKey) {
      const el = byId[id];
      if (!el) return;
      applyImageSource(el, srcKey, el.className.includes("exml-s9") ? "10,10,10,10" : null);
    },
    onClick(id, fn) {
      const el = byId[id];
      if (!el) return;
      el.style.cursor = "pointer";
      el.style.pointerEvents = "auto";
      el.addEventListener("click", fn);
    },
    setList(id, items, bindItem) {
      const listEl = listsById[id] || byId[id];
      if (!listEl) return;
      listEl.innerHTML = "";
      const itemSkin = listEl._itemSkin;
      items.forEach((item, idx) => {
        if (itemSkin) {
          const mounted = mountExml(itemSkin, { inFlow: true });
          if (bindItem) bindItem(mounted, item, idx);
          listEl.appendChild(mounted.el);
        } else if (bindItem) {
          const row = document.createElement("div");
          bindItem({ el: row, byId: {}, setText() {}, setImg() {}, setVisible() {}, onClick() {} }, item, idx);
          listEl.appendChild(row);
        }
      });
    },
  };

  if (opts.bind) opts.bind(api);
  return api;
}

export function createExmlStage(mounted, opts = {}) {
  const wrap = document.createElement("div");
  wrap.className = "exml-stage-wrap" + (opts.className ? " " + opts.className : "");
  const stage = document.createElement("div");
  stage.className = "exml-stage";
  stage.appendChild(mounted.el);
  wrap.appendChild(stage);

  const updateScale = () => {
    const r = wrap.getBoundingClientRect();
    if (!r.width || !r.height) return;
    const s = Math.min(r.width / 960, r.height / 540);
    stage.style.transform = "translate(-50%, -50%) scale(" + s + ")";
  };
  if (typeof ResizeObserver !== "undefined") {
    const ro = new ResizeObserver(updateScale);
    ro.observe(wrap);
    wrap._ro = ro;
  }
  requestAnimationFrame(updateScale);
  wrap._updateScale = updateScale;
  return wrap;
}
