const Store = (() => {
  const KEY = "sundry.v1";

  const defaultTiers = () => [
    { id: "ss", label: "SS", color: "#ff4d6d", caption: "it's so over" },
    { id: "s", label: "S", color: "#ff7f7f", caption: "goated" },
    { id: "a", label: "A", color: "#ffbf7f", caption: "fire" },
    { id: "b", label: "B", color: "#ffdf7f", caption: "solid" },
    { id: "c", label: "C", color: "#ffff7f", caption: "mid" },
    { id: "d", label: "D", color: "#bfff7f", caption: "we stay losing" },
  ];

  function blank() {
    return {
      version: 1,
      profile: { name: "You", bio: "Rating the unrateable." },
      items: [],
      lists: [],
    };
  }

  function load() {
    try {
      const raw = localStorage.getItem(KEY);
      if (!raw) return null;
      const data = JSON.parse(raw);
      if (!data || data.version !== 1) return null;
      data.items ||= [];
      data.lists ||= [];
      data.profile ||= { name: "You", bio: "" };
      data.lists.forEach((list) => {
        if (!Array.isArray(list.tiers) || !list.tiers.length) list.tiers = defaultTiers();
        list.placements ||= {};
        list.itemIds ||= [];
      });
      return data;
    } catch {
      return null;
    }
  }

  function save(state) {
    localStorage.setItem(KEY, JSON.stringify(state));
  }

  function uid(prefix) {
    return `${prefix}_${Math.random().toString(36).slice(2, 8)}${Date.now().toString(36).slice(-4)}`;
  }

  let state = load();
  if (!state) {
    state = typeof Seed !== "undefined" ? Seed.build() : blank();
    save(state);
  }

  function get() {
    return state;
  }

  function mutate(fn) {
    fn(state);
    save(state);
    return state;
  }

  function item(id) {
    return state.items.find((i) => i.id === id) || null;
  }

  function list(id) {
    return state.lists.find((l) => l.id === id) || null;
  }

  function createItem(payload) {
    const now = new Date().toISOString();
    const next = {
      id: uid("i"),
      name: (payload.name || "Untitled").trim() || "Untitled",
      maker: (payload.maker || "").trim(),
      emoji: payload.emoji || pickEmoji(payload.name),
      hue: Number.isFinite(+payload.hue) ? +payload.hue : hashHue(payload.name || "x"),
      image: (payload.image || "").trim(),
      description: payload.description || "",
      review: payload.review || "",
      score: normalizeScore(payload.score),
      tier: payload.tier || null,
      tags: normalizeTags(payload.tags),
      axes: normalizeAxes(payload.axes),
      createdAt: now,
      updatedAt: now,
    };
    mutate((s) => s.items.unshift(next));
    return next;
  }

  function updateItem(id, payload) {
    const now = new Date().toISOString();
    mutate((s) => {
      const existing = s.items.find((i) => i.id === id);
      if (!existing) return;
      Object.assign(existing, {
        name: (payload.name ?? existing.name).trim() || existing.name,
        maker: payload.maker ?? existing.maker,
        emoji: payload.emoji || existing.emoji,
        hue: payload.hue ?? existing.hue,
        image: payload.image ?? existing.image,
        description: payload.description ?? existing.description,
        review: payload.review ?? existing.review,
        score: payload.score === undefined ? existing.score : normalizeScore(payload.score),
        tier: payload.tier === undefined ? existing.tier : payload.tier,
        tags: payload.tags === undefined ? existing.tags : normalizeTags(payload.tags),
        axes: payload.axes === undefined ? existing.axes : normalizeAxes(payload.axes),
        updatedAt: now,
      });
    });
    return item(id);
  }

  function deleteItem(id) {
    mutate((s) => {
      s.items = s.items.filter((i) => i.id !== id);
      s.lists.forEach((l) => {
        l.itemIds = l.itemIds.filter((x) => x !== id);
        delete l.placements[id];
      });
    });
  }

  function createList(payload) {
    const now = new Date().toISOString();
    const next = {
      id: uid("l"),
      name: (payload.name || "Untitled list").trim() || "Untitled list",
      description: payload.description || "",
      itemIds: payload.itemIds ? [...payload.itemIds] : [],
      placements: payload.placements || {},
      tiers: payload.tiers && payload.tiers.length ? payload.tiers : defaultTiers(),
      createdAt: now,
      updatedAt: now,
    };
    mutate((s) => s.lists.unshift(next));
    return next;
  }

  function updateList(id, payload) {
    mutate((s) => {
      const existing = s.lists.find((l) => l.id === id);
      if (!existing) return;
      Object.assign(existing, payload, { updatedAt: new Date().toISOString() });
    });
    return list(id);
  }

  function deleteList(id) {
    mutate((s) => {
      s.lists = s.lists.filter((l) => l.id !== id);
    });
  }

  function addToList(listId, itemId) {
    mutate((s) => {
      const l = s.lists.find((x) => x.id === listId);
      if (!l || l.itemIds.includes(itemId)) return;
      l.itemIds.push(itemId);
      l.placements[itemId] = { tier: "dock", order: l.itemIds.length };
      l.updatedAt = new Date().toISOString();
    });
  }

  function removeFromList(listId, itemId) {
    mutate((s) => {
      const l = s.lists.find((x) => x.id === listId);
      if (!l) return;
      l.itemIds = l.itemIds.filter((x) => x !== itemId);
      delete l.placements[itemId];
      l.updatedAt = new Date().toISOString();
    });
  }

  function place(listId, itemId, tier, beforeId) {
    mutate((s) => {
      const l = s.lists.find((x) => x.id === listId);
      if (!l || !l.itemIds.includes(itemId)) return;
      const row = l.itemIds
        .filter((id) => id !== itemId)
        .filter((id) => (l.placements[id]?.tier || "dock") === tier)
        .sort((a, b) => (l.placements[a].order ?? 0) - (l.placements[b].order ?? 0));
      let idx = beforeId ? row.indexOf(beforeId) : -1;
      if (idx < 0) row.push(itemId);
      else row.splice(idx, 0, itemId);
      row.forEach((id, i) => {
        l.placements[id] = { tier, order: i };
      });
      l.updatedAt = new Date().toISOString();
    });
  }

  function resetDemo() {
    state = Seed.build();
    save(state);
    return state;
  }

  function wipe() {
    state = blank();
    save(state);
    return state;
  }

  function importAll(data) {
    if (!data || !Array.isArray(data.items) || !Array.isArray(data.lists)) {
      throw new Error("Not a Sundry export");
    }
    state = {
      version: 1,
      profile: data.profile || { name: "You", bio: "" },
      items: data.items,
      lists: data.lists,
    };
    save(state);
    return state;
  }

  function normalizeScore(value) {
    if (value === "" || value === null || value === undefined) return null;
    const n = Number(value);
    if (!Number.isFinite(n)) return null;
    return Math.min(10, Math.max(1, Math.round(n)));
  }

  function normalizeTags(tags) {
    if (typeof tags === "string") {
      return tags
        .split(",")
        .map((t) => t.trim().toLowerCase())
        .filter(Boolean)
        .slice(0, 12);
    }
    return Array.isArray(tags) ? tags.map((t) => String(t).trim().toLowerCase()).filter(Boolean) : [];
  }

  function normalizeAxes(axes) {
    if (!Array.isArray(axes)) return [];
    return axes
      .map((a) => ({
        name: String(a.name || "").trim(),
        tier: a.tier || null,
      }))
      .filter((a) => a.name)
      .slice(0, 8);
  }

  function hashHue(str) {
    let h = 0;
    for (let i = 0; i < str.length; i++) h = (h * 31 + str.charCodeAt(i)) >>> 0;
    return h % 360;
  }

  function pickEmoji(name = "") {
    const n = name.toLowerCase();
    if (/choco|lindt|cocoa|truffle/.test(n)) return "🍫";
    if (/pen|ink|bic|pilot|jetstream/.test(n)) return "🖊";
    if (/incense|smoke|champa|palo|sandal/.test(n)) return "🕯";
    if (/tea|coffee/.test(n)) return "🍵";
    if (/book/.test(n)) return "📕";
    return "✦";
  }

  const TIER_ORDER = ["ss", "s", "a", "b", "c", "d"];

  function tierRank(id) {
    const i = TIER_ORDER.indexOf((id || "").toLowerCase());
    return i === -1 ? 99 : i;
  }

  return {
    defaultTiers,
    get,
    item,
    list,
    createItem,
    updateItem,
    deleteItem,
    createList,
    updateList,
    deleteList,
    addToList,
    removeFromList,
    place,
    resetDemo,
    wipe,
    importAll,
    uid,
    TIER_ORDER,
    tierRank,
    KEY,
  };
})();
