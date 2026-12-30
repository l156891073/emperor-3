// Save-slot list ported from UILayer.GameArchiveUI / GameArchiveItem and cd_gameArchive.cfg
// (main_1798026194522.min.js @6974591..6981447). Storage is localStorage.

export const LEGACY_SAVE_KEY = "huang2_orig_m5_save_v1";
export const SLOTS_KEY = "huang2_archive_slots_v2";
export const MIGRATED_KEY = "huang2_archive_migrated_v2";

// GameArchive enum: saveArchive=1, readArchive=2
export const SAVE_STATE = 1;
export const READ_STATE = 2;

function readSlots() {
  try { return JSON.parse(localStorage.getItem(SLOTS_KEY) || "{}") || {}; } catch { return {}; }
}
function writeSlots(slots) {
  localStorage.setItem(SLOTS_KEY, JSON.stringify(slots));
}

// Old single save becomes 本地存档1 (cfg id 0, serverPos 100) once.
export function migrateLegacySave() {
  try {
    if (localStorage.getItem(MIGRATED_KEY)) return false;
    const raw = localStorage.getItem(LEGACY_SAVE_KEY);
    localStorage.setItem(MIGRATED_KEY, "1");
    if (!raw) return false;
    const slots = readSlots();
    if (!slots["100"]) {
      const state = JSON.parse(raw);
      slots["100"] = { title: buildTitle(state, null), state };
      writeSlots(slots);
    }
    return true;
  } catch { return false; }
}

export function pad2(n) { return String(n).padStart(2, "0"); }
export function formatArchiveDate(d) {
  return d.getFullYear() + "/" + pad2(d.getMonth() + 1) + "/" + pad2(d.getDate()) + " " + pad2(d.getHours()) + ":" + pad2(d.getMinutes()) + ":" + pad2(d.getSeconds());
}

const SEASON = ["春", "春", "春", "夏", "夏", "夏", "秋", "秋", "秋", "冬", "冬", "冬"];

export function buildTitle(state, version) {
  const own = (state.cities || []).filter(c => c.owner === 0).length;
  const consorts = (state.harem && state.harem.consorts) || state.consorts || [];
  const children = (state.harem && state.harem.children) || state.children || [];
  const treasures = state.treasures || [];
  const danyao = state.danyao || state.medicines || [];
  const season = SEASON[((state.month || 1) - 1) % 12];
  return {
    moshi: state.modeName || "",
    date: formatArchiveDate(new Date()),
    time: (state.eraName || "") + (state.year || 1) + "年" + season,
    zhoufu: own,
    feizi: consorts.length,
    child: children.length,
    dachen: (state.ministers || []).length,
    baowu: Array.isArray(treasures) ? treasures.length : 0,
    danyao: Array.isArray(danyao) ? danyao.length : 0,
    data_ver: version || "",
  };
}

export function getSlot(serverPos) {
  migrateLegacySave();
  return readSlots()[String(serverPos)] || null;
}

export function writeSlot(serverPos, state, version) {
  migrateLegacySave();
  const slots = readSlots();
  const snap = JSON.parse(JSON.stringify(state));
  slots[String(serverPos)] = { title: buildTitle(snap, version), state: snap };
  writeSlots(slots);
}

export function hasAnySave() {
  migrateLegacySave();
  return Object.keys(readSlots()).length > 0;
}

// GameArchiveItem.dataChanged label
export function slotLabel(row, type, title, locked) {
  if (locked) return row.unactiveContent;
  if (type === READ_STATE) {
    return title ? row.readContent + "\u000b\u000b" + title.moshi + "\u000b\u000b" + title.date : row.readEmptyContent;
  }
  return title ? row.saveContent + "\u000b\u000b" + title.moshi + "\u000b\u000b" + title.date : row.saveEmptyContent;
}

export function isLocked(row) {
  // 单机 recordings (play4) have 云读档2 usable, which cfg gates on hasActivation.
  // Paid/activity slots stay locked offline.
  if (row.active === "hasActivation") return false;
  return !!row.active;
}

// GameArchiveUI._onViewShow
export function listSlots(cfg, state) {
  migrateLegacySave();
  const slots = readSlots();
  const out = [];
  for (const n of cfg) {
    if (n.belongs.indexOf(state) === -1 || n.isOpen !== 1) continue;
    // 单机：不展示付费/活动解锁档，只保留可直接使用的本地档与自动档。
    if (isLocked(n)) continue;
    const i = 20 - n.id;
    const r = slots[String(n.serverPos)] || null;
    const title = r ? r.title : null;
    if (n.local >= 1) {
      out.push({ type: state, item: n, serverData: title, priority: (title ? 100 : 0) + i });
    } else {
      if (!n.empty || title) out.push({ type: state, item: n, serverData: title, priority: (title ? 100 : 0) + i });
    }
  }
  if (state === READ_STATE) out.sort((a, b) => b.priority - a.priority);
  return out;
}

// RiChengManager.monthstore: auto archive serverPos 1 when huihe % cd_gameArchive.save[cunDangHuiHe].month == 0
export function shouldAutoSave(archiveTable, clientHuihe, cunDangHuiHe) {
  const row = archiveTable.save[cunDangHuiHe || 0];
  return !!row && clientHuihe % row.month === 0;
}
