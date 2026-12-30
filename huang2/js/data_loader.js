/**
 * Lazy JSON chunk loader for 皇帝成长计划2 (works in Browser fetch and Node.js tests).
 */
export class DataLoader {
  constructor(baseUrl = "./data", customFetch = null) {
    this.baseUrl = baseUrl.replace(/\/+$/, "");
    this.customFetch = customFetch;
    this.cache = new Map();
  }

  async loadJson(relPath) {
    if (this.cache.has(relPath)) return this.cache.get(relPath);
    const url = this.baseUrl + "/" + relPath;
    let data;
    if (this.customFetch) {
      data = await this.customFetch(url);
    } else {
      const res = await fetch(url);
      if (!res.ok) throw new Error("Failed to load " + url + " (" + res.status + ")");
      data = await res.json();
    }
    this.cache.set(relPath, data);
    return data;
  }

  async loadBoot() {
    const [manifest, core, cards, benjiIndex] = await Promise.all([
      this.loadJson("manifest.json"),
      this.loadJson("core.json"),
      this.loadJson("cards.json"),
      this.loadJson("benji_index.json"),
    ]);
    return { manifest, core, cards, benjiIndex };
  }

  async loadCourt() { return this.loadJson("court.json"); }
  async loadRosters() { return this.loadJson("rosters.json"); }
  async loadHarem() { return this.loadJson("harem.json"); }
  async loadMilitary() { return this.loadJson("military.json"); }
  async loadEvents() { return this.loadJson("events.json"); }
  async loadModes() { return this.loadJson("modes.json"); }
  async loadMaps() { return this.loadJson("maps.json"); }
  async loadTreasures() { return this.loadJson("treasures.json"); }
  async loadWorldgen() { return this.loadJson("worldgen.json"); }
  async loadM16Tables() { return this.loadJson("m16_tables.json"); }
  async loadSectionAOrig() { return this.loadJson("section_a_orig.json"); }

  async loadAllM2() {
    const [harem, military, events, modes, maps, treasures, worldgen, m16Tables, sectionAOrig] = await Promise.all([
      this.loadHarem(),
      this.loadMilitary(),
      this.loadEvents(),
      this.loadModes(),
      this.loadMaps(),
      this.loadTreasures(),
      this.loadWorldgen(),
      this.loadM16Tables(),
      this.loadSectionAOrig(),
    ]);
    return { harem, military, events, modes, maps, treasures, worldgen, m16Tables, sectionAOrig };
  }

  async loadBenjiForEmperor(cardId, benjiIndex) {
    const entry = benjiIndex && benjiIndex[String(cardId)];
    if (!entry) return { events: [], dialogues: {}, plots: {} };
    const bucket = await this.loadJson("benji/b" + entry.bucket + ".json");
    return {
      events: bucket.events[String(cardId)] || [],
      dialogues: bucket.dialogues || {},
      plots: bucket.plots || {},
    };
  }
}
