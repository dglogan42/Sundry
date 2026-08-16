const $ = (sel, root = document) => root.querySelector(sel);

function esc(s) {
  return String(s ?? "").replace(/[&<>"']/g, (c) => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;",
  }[c]));
}

function safeUrl(url) {
  try {
    const u = new URL(url, location.href);
    if (u.protocol === "http:" || u.protocol === "https:") return u.href;
  } catch { /* ignore */ }
  return "";
}

const TIER_COLORS = {
  ss: "#ff4d6d",
  s: "#ff7f7f",
  a: "#ffbf7f",
  b: "#ffdf7f",
  c: "#ffff7f",
  d: "#bfff7f",
};

function tierColor(id, list) {
  const found = list?.tiers?.find((t) => t.id === id);
  return found?.color || TIER_COLORS[id] || "#d4cbbd";
}

function formatScore(score) {
  return score == null ? "—" : `${score}/10`;
}

function initialOf(item) {
  const ch = String(item.name || "?").trim().charAt(0);
  return (ch || "?").toUpperCase();
}

function tileFace(item) {
  const img = safeUrl(item.image);
  if (img) return `<img src="${esc(img)}" alt="">`;
  return `<span class="glyph">${esc(initialOf(item))}</span><span class="emoji">${esc(item.emoji || "")}</span>`;
}

function tileBg(item) {
  return `hsl(${item.hue || 30} 62% 62%)`;
}

function route() {
  const hash = location.hash.replace(/^#/, "") || "/";
  const parts = hash.split("/").filter(Boolean);
  return { path: "/" + parts.join("/"), parts };
}

let toastTimer = null;
function toast(msg) {
  let el = $(".toast");
  if (!el) {
    el = document.createElement("div");
    el.className = "toast";
    el.id = "toast";
    document.body.appendChild(el);
  }
  el.textContent = msg;
  el.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { el.hidden = true; }, 2200);
}

function nav(href) {
  location.hash = href;
}

const App = {
  filter: { q: "", tag: "", tier: "" },
  selectedTile: null,
  shareSnapshot: null,

  start() {
    window.addEventListener("hashchange", () => this.render());
    document.addEventListener("click", (e) => this.onClick(e));
    document.addEventListener("submit", (e) => this.onSubmit(e));
    document.addEventListener("input", (e) => this.onInput(e));
    document.addEventListener("change", (e) => this.onChange(e));
    document.addEventListener("dragstart", (e) => this.onDragStart(e));
    document.addEventListener("dragend", (e) => this.onDragEnd(e));
    document.addEventListener("dragover", (e) => this.onDragOver(e));
    document.addEventListener("dragleave", (e) => this.onDragLeave(e));
    document.addEventListener("drop", (e) => this.onDrop(e));
    document.addEventListener("keydown", (e) => this.onKey(e));
    this.render();
  },

  onKey(e) {
    if (!this.selectedTile) return;
    if (e.target.matches("input, textarea, select")) return;
    const { parts } = route();
    if (parts[0] !== "list" || parts[2] !== "board") return;
    const list = Store.list(parts[1]);
    if (!list) return;
    const map = { s: "s", a: "a", b: "b", c: "c", d: "d", 0: "dock", escape: "dock" };
    if (e.key.toLowerCase() === "s" && e.shiftKey) {
      Store.place(list.id, this.selectedTile, "ss");
      this.selectedTile = null;
      this.render();
      return;
    }
    const tier = map[e.key.toLowerCase()];
    if (!tier) return;
    e.preventDefault();
    Store.place(list.id, this.selectedTile, tier);
    this.selectedTile = null;
    this.render();
  },

  onClick(e) {
    const a = e.target.closest("[data-nav]");
    if (a) {
      e.preventDefault();
      nav(a.getAttribute("data-nav"));
      return;
    }
    const act = e.target.closest("[data-act]");
    if (!act) return;
    const name = act.dataset.act;
    const id = act.dataset.id;
    if (name === "delete-item" && confirm("Delete this item?")) {
      Store.deleteItem(id);
      nav("/");
      toast("Item gone.");
    }
    if (name === "delete-list" && confirm("Delete this list?")) {
      Store.deleteList(id);
      nav("/lists");
      toast("List gone.");
    }
    if (name === "reset-demo" && confirm("Replace everything with the demo catalog?")) {
      Store.resetDemo();
      nav("/");
      toast("Demo shelf loaded.");
    }
    if (name === "wipe" && confirm("Erase your catalog? This stays on this browser only.")) {
      Store.wipe();
      nav("/");
      toast("Blank notebook.");
    }
    if (name === "export") this.exportJson();
    if (name === "share-list") this.shareList(id);
    if (name === "copy-share") {
      navigator.clipboard.writeText(act.dataset.url).then(() => toast("Link copied."));
    }
    if (name === "import-share") this.importShare();
    if (name === "add-to-list") {
      Store.addToList(act.dataset.list, id);
      this.render();
      toast("Added to list.");
    }
    if (name === "remove-from-list") {
      Store.removeFromList(act.dataset.list, id);
      this.render();
    }
    if (name === "place") {
      Store.place(act.dataset.list, id, act.dataset.tier);
      this.selectedTile = null;
      this.render();
    }
    if (name === "pick-tile") {
      this.selectedTile = this.selectedTile === id ? null : id;
      this.render();
    }
    if (name === "row-hit") {
      if (this.selectedTile) {
        Store.place(act.dataset.list, this.selectedTile, act.dataset.tier);
        this.selectedTile = null;
        this.render();
      } else if (act.dataset.list && act.dataset.tier) {
        this.editBoardRow(act.dataset.list, act.dataset.tier);
      }
    }
    if (name === "add-axis") {
      const box = $("#axis-list");
      box.insertAdjacentHTML("beforeend", axisRowHtml({ name: "", tier: "s" }));
    }
    if (name === "drop-axis") act.closest(".axis-row")?.remove();
    if (name === "add-row") this.addBoardRow(act.dataset.list, act.dataset.where, act.dataset.tid);
    if (name === "del-row") this.deleteBoardRow(act.dataset.list, act.dataset.tid);
    if (name === "edit-row") this.editBoardRow(act.dataset.list, act.dataset.tid);
  },

  onInput(e) {
    if (e.target.id === "q") {
      this.filter.q = e.target.value;
      this.paintCatalog();
    }
  },

  onChange(e) {
    if (e.target.id === "import-file") {
      const file = e.target.files?.[0];
      if (!file) return;
      file.text().then((text) => {
        Store.importAll(JSON.parse(text));
        toast("Imported.");
        this.render();
      }).catch(() => toast("Could not import that file."));
    }
    if (e.target.dataset.filter) {
      this.filter[e.target.dataset.filter] = e.target.value;
      this.paintCatalog();
    }
  },

  onSubmit(e) {
    const form = e.target.closest("form[data-form]");
    if (!form) return;
    e.preventDefault();
    const fd = new FormData(form);
    const kind = form.dataset.form;
    if (kind === "item") this.saveItem(fd, form.dataset.id);
    if (kind === "list") this.saveList(fd, form.dataset.id);
    if (kind === "profile") {
      const state = Store.get();
      state.profile.name = String(fd.get("name") || "You");
      state.profile.bio = String(fd.get("bio") || "");
      localStorage.setItem(Store.KEY, JSON.stringify(state));
      toast("Saved.");
      this.render();
    }
  },

  saveItem(fd, id) {
    const axes = [...document.querySelectorAll(".axis-row")].map((row) => ({
      name: row.querySelector("[name=axisName]").value,
      tier: row.querySelector("[name=axisTier]").value,
    }));
    const payload = {
      name: fd.get("name"),
      maker: fd.get("maker"),
      emoji: fd.get("emoji"),
      hue: Number(fd.get("hue")),
      image: fd.get("image"),
      description: fd.get("description"),
      review: fd.get("review"),
      score: fd.get("score"),
      tier: fd.get("tier") || null,
      tags: fd.get("tags"),
      axes,
    };
    if (id) {
      Store.updateItem(id, payload);
      nav(`/item/${id}`);
      toast("Updated.");
    } else {
      const item = Store.createItem(payload);
      const listId = fd.get("alsoList");
      if (listId) Store.addToList(listId, item.id);
      nav(`/item/${item.id}`);
      toast("In the catalog.");
    }
  },

  saveList(fd, id) {
    const payload = {
      name: fd.get("name"),
      description: fd.get("description"),
    };
    if (id) {
      Store.updateList(id, payload);
      nav(`/list/${id}`);
    } else {
      const list = Store.createList(payload);
      nav(`/list/${list.id}/board`);
    }
    toast("List saved.");
  },

  exportJson() {
    const blob = new Blob([JSON.stringify(Store.get(), null, 2)], { type: "application/json" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = "sundry-catalog.json";
    a.click();
    URL.revokeObjectURL(a.href);
  },

  async shareList(id) {
    const list = Store.list(id);
    const items = list.itemIds.map((i) => Store.item(i)).filter(Boolean);
    const payload = await Share.encodeList(list, items);
    const url = Share.urlFor(payload);
    try {
      await navigator.clipboard.writeText(url);
      toast("Share link copied.");
    } catch {
      prompt("Copy this share link:", url);
    }
  },

  importShare() {
    if (!this.shareSnapshot) return;
    const snap = this.shareSnapshot;
    const list = Store.createList({
      name: snap.list.name,
      description: snap.list.description,
      tiers: snap.list.tiers,
      placements: {},
      itemIds: [],
    });
    const idMap = {};
    snap.items.forEach((it) => {
      const created = Store.createItem({ ...it });
      idMap[it.id] = created.id;
      Store.addToList(list.id, created.id);
    });
    Object.entries(snap.list.placements || {}).forEach(([oldId, place]) => {
      if (idMap[oldId]) Store.place(list.id, idMap[oldId], place.tier);
    });
    this.shareSnapshot = null;
    nav(`/list/${list.id}/board`);
    toast("Copied into your catalog.");
  },

  addBoardRow(listId, where, tid) {
    const list = Store.list(listId);
    const idx = list.tiers.findIndex((t) => t.id === tid);
    const insertAt = where === "above" ? idx : idx + 1;
    const id = Store.uid("t");
    const tiers = [...list.tiers];
    tiers.splice(insertAt, 0, {
      id,
      label: "?",
      color: "#d0d0d0",
      caption: "new row",
    });
    Store.updateList(listId, { tiers });
    this.render();
  },

  deleteBoardRow(listId, tid) {
    const list = Store.list(listId);
    if (list.tiers.length <= 1) return toast("Need at least one row.");
    if (!confirm("Delete this row? Items go back to the dock.")) return;
    const placements = { ...list.placements };
    Object.keys(placements).forEach((itemId) => {
      if (placements[itemId].tier === tid) placements[itemId] = { tier: "dock", order: 99 };
    });
    Store.updateList(listId, {
      tiers: list.tiers.filter((t) => t.id !== tid),
      placements,
    });
    this.render();
  },

  editBoardRow(listId, tid) {
    const list = Store.list(listId);
    const row = list.tiers.find((t) => t.id === tid);
    const label = prompt("Row label", row.label);
    if (label == null) return;
    const caption = prompt("Tiny caption (optional)", row.caption || "");
    const color = prompt("Label color (hex)", row.color);
    Store.updateList(listId, {
      tiers: list.tiers.map((t) => t.id === tid ? {
        ...t,
        label: label.trim() || t.label,
        caption: caption ?? t.caption,
        color: color || t.color,
      } : t),
    });
    this.render();
  },

  dragItemId: null,

  onDragStart(e) {
    const tile = e.target.closest("[data-tile]");
    if (!tile) return;
    this.dragItemId = tile.dataset.tile;
    e.dataTransfer.setData("text/plain", this.dragItemId);
    e.dataTransfer.effectAllowed = "move";
    tile.classList.add("dragging");
  },
  onDragEnd(e) {
    e.target.closest("[data-tile]")?.classList.remove("dragging");
    this.dragItemId = null;
    document.querySelectorAll(".over").forEach((n) => n.classList.remove("over"));
  },
  onDragOver(e) {
    const zone = e.target.closest("[data-drop]");
    if (!zone) return;
    e.preventDefault();
    zone.classList.add("over");
  },
  onDragLeave(e) {
    const zone = e.target.closest("[data-drop]");
    if (zone && !zone.contains(e.relatedTarget)) zone.classList.remove("over");
  },
  onDrop(e) {
    const zone = e.target.closest("[data-drop]");
    if (!zone) return;
    e.preventDefault();
    const itemId = e.dataTransfer.getData("text/plain") || this.dragItemId;
    const before = e.target.closest("[data-tile]")?.dataset.tile;
    Store.place(zone.dataset.list, itemId, zone.dataset.drop, before === itemId ? null : before);
    this.selectedTile = null;
    this.render();
  },

  render() {
    const { parts } = route();
    const root = $("#app");
    const head = parts[0] || "";
    if (head === "s" && parts[1]) {
      this.renderShare(root, parts[1]);
      return;
    }
    if (head === "item" && parts[1] === "new") return this.renderItemForm(root, null);
    if (head === "item" && parts[2] === "edit") return this.renderItemForm(root, parts[1]);
    if (head === "item") return this.renderItem(root, parts[1]);
    if (head === "lists" && parts[1] === "new") return this.renderListForm(root, null);
    if (head === "list" && parts[2] === "edit") return this.renderListForm(root, parts[1]);
    if (head === "list" && parts[2] === "board") return this.renderBoard(root, parts[1], false);
    if (head === "list") return this.renderList(root, parts[1]);
    if (head === "lists") return this.renderLists(root);
    if (head === "settings") return this.renderSettings(root);
    this.renderHome(root);
  },

  shell(opts) {
    const board = opts.board ? " board-page" : "";
    return `
      <div class="app${board}">
        <header class="topbar">
          <a class="brand" href="#/" data-nav="/">
            <div class="brand-mark">Sun<span>dry</span></div>
            <div class="brand-sub">rate anything · ss to d</div>
          </a>
          <div class="top-actions">
            ${opts.actions || ""}
            <a class="btn ghost" href="#/lists" data-nav="/lists">Lists</a>
            <a class="btn ghost" href="#/settings" data-nav="/settings">Settings</a>
            <a class="btn primary" href="#/item/new" data-nav="/item/new">New item</a>
          </div>
        </header>
        <main class="${opts.wide ? "wrap wide" : "wrap"}">${opts.body}</main>
        <footer class="footer">
          <span>Your catalog lives in this browser. Share a list when you want it out in the world.</span>
          <span>SS · S · A · B · C · D</span>
        </footer>
      </div>`;
  },

  renderHome(root) {
    const s = Store.get();
    const rated = s.items.filter((i) => i.tier).length;
    root.innerHTML = this.shell({
      body: `
        <section class="hero">
          <div>
            <p class="kicker">${esc(s.profile.name)}'s catalog</p>
            <h1>A Goodreads for ballpoints, incense, and whatever else.</h1>
            <p class="lede">${esc(s.profile.bio || "Make the item. Write the note. Slam a letter on it. Build a list you can share.")}</p>
          </div>
          <div class="stats">
            <div class="stat"><b>${s.items.length}</b><span>things</span></div>
            <div class="stat"><b>${s.lists.length}</b><span>lists</span></div>
            <div class="stat"><b>${rated}</b><span>ranked</span></div>
          </div>
        </section>
        ${this.catalogControls(s)}
        <div id="catalog"></div>
      `,
    });
    this.paintCatalog();
  },

  catalogControls(s) {
    const tags = [...new Set(s.items.flatMap((i) => i.tags))].sort();
    return `
      <div class="toolbar">
        <input class="search" id="q" placeholder="Search names, makers, reviews…" value="${esc(this.filter.q)}">
        <select data-filter="tier">
          <option value="">All ranks</option>
          ${Store.defaultTiers().map((t) => `<option value="${t.id}" ${this.filter.tier === t.id ? "selected" : ""}>${t.label}</option>`).join("")}
        </select>
        <select data-filter="tag">
          <option value="">All tags</option>
          ${tags.map((t) => `<option ${this.filter.tag === t ? "selected" : ""}>${esc(t)}</option>`).join("")}
        </select>
      </div>`;
  },

  paintCatalog() {
    const box = $("#catalog");
    if (!box) return;
    const q = this.filter.q.trim().toLowerCase();
    let items = Store.get().items.filter((it) => {
      if (this.filter.tier && it.tier !== this.filter.tier) return false;
      if (this.filter.tag && !it.tags.includes(this.filter.tag)) return false;
      if (!q) return true;
      const blob = [it.name, it.maker, it.review, it.description, ...(it.tags || [])].join(" ").toLowerCase();
      return blob.includes(q);
    });
    items = [...items].sort((a, b) => Store.tierRank(a.tier) - Store.tierRank(b.tier) || (b.score || 0) - (a.score || 0));
    if (!items.length) {
      box.innerHTML = `<div class="empty">Nothing matches. Make an item — pens, chocolate, a bus route, go off.</div>`;
      return;
    }
    box.innerHTML = `<div class="grid">${items.map((it) => this.itemCard(it)).join("")}</div>`;
  },

  itemCard(it) {
    return `
      <a class="card" href="#/item/${it.id}" data-nav="/item/${it.id}">
        <div class="card-tile" data-letter="${esc(initialOf(it))}" style="background:${tileBg(it)}">${tileFace(it)}</div>
        <div class="card-body">
          <div class="card-maker">${esc(it.maker || "unknown origin")}</div>
          <div class="card-name">${esc(it.name)}</div>
          <div class="card-review">${esc(it.review || it.description || "")}</div>
          <div class="card-meta">
            ${it.tier ? `<span class="rank" style="background:${tierColor(it.tier)}">${esc((it.tier || "").toUpperCase())}</span>` : ""}
            <span class="score">${formatScore(it.score)}</span>
            ${(it.tags || []).slice(0, 2).map((t) => `<span class="tag">${esc(t)}</span>`).join("")}
          </div>
        </div>
      </a>`;
  },

  renderItem(root, id) {
    const it = Store.item(id);
    if (!it) {
      root.innerHTML = this.shell({ body: `<div class="empty">That item walked off.</div>` });
      return;
    }
    const lists = Store.get().lists;
    const inLists = lists.filter((l) => l.itemIds.includes(it.id));
    root.innerHTML = this.shell({
      actions: `
        <a class="btn" href="#/item/${it.id}/edit" data-nav="/item/${it.id}/edit">Edit</a>
        <button class="btn warn" data-act="delete-item" data-id="${it.id}">Delete</button>
      `,
      body: `
        <div class="detail">
          <aside>
            <div class="poster" style="background:${tileBg(it)}">${it.image && safeUrl(it.image) ? `<img src="${esc(safeUrl(it.image))}" alt="">` : esc(it.emoji || "✦")}</div>
            <div class="poster-meta">
              ${it.tier ? `<span class="rank" style="background:${tierColor(it.tier)};font-size:42px;padding:8px 14px 4px">${esc(it.tier.toUpperCase())}</span>` : `<span class="dock-note">Unranked</span>`}
              <div class="score">Personal score ${formatScore(it.score)}</div>
            </div>
          </aside>
          <article>
            <p class="kicker">${esc(it.maker || "uncatalogued")}</p>
            <h1>${esc(it.name)}</h1>
            <div class="chiprow" style="margin:12px 0 18px">
              ${(it.tags || []).map((t) => `<span class="tag">${esc(t)}</span>`).join("")}
            </div>
            <div class="prose">
              <p>${esc(it.description || "No description yet.")}</p>
            </div>
            ${it.review ? `<div class="review-block">${esc(it.review)}</div>` : ""}
            ${it.axes?.length ? `
              <h3 style="margin:22px 0 10px">More ranks</h3>
              <div class="axes">
                ${it.axes.map((a) => `
                  <div class="axis">
                    <span>${esc(a.name)}</span>
                    <span class="rank" style="background:${tierColor(a.tier)}">${esc((a.tier || "?").toUpperCase())}</span>
                  </div>`).join("")}
              </div>` : ""}
            <h3 style="margin:28px 0 10px">On lists</h3>
            ${inLists.length ? inLists.map((l) => `
              <div style="margin-bottom:8px">
                <a class="btn" href="#/list/${l.id}/board" data-nav="/list/${l.id}/board">${esc(l.name)}</a>
                <button class="btn ghost" data-act="remove-from-list" data-list="${l.id}" data-id="${it.id}">Remove</button>
              </div>`).join("") : `<p class="dock-note">Not on a list yet.</p>`}
            <div class="toolbar">
              ${lists.filter((l) => !l.itemIds.includes(it.id)).map((l) =>
                `<button class="chip" data-act="add-to-list" data-list="${l.id}" data-id="${it.id}">+ ${esc(l.name)}</button>`).join("")}
              <a class="chip" href="#/lists/new" data-nav="/lists/new">+ new list</a>
            </div>
          </article>
        </div>
      `,
    });
  },

  renderItemForm(root, id) {
    const it = id ? Store.item(id) : {
      name: "", maker: "", emoji: "✦", hue: 24, image: "",
      description: "", review: "", score: "", tier: null, tags: [], axes: [],
    };
    if (id && !it) return this.renderItem(root, id);
    const lists = Store.get().lists;
    root.innerHTML = this.shell({
      body: `
        <p class="kicker">${id ? "Edit item" : "New item"}</p>
        <h1>${id ? "Revise the entry" : "Make up a thing and score it."}</h1>
        <form class="form" data-form="item" data-id="${id || ""}" style="margin-top:20px">
          <div class="row2">
            <label class="field">Name<input name="name" required value="${esc(it.name)}" placeholder="Lindor Sea Salt"></label>
            <label class="field">Maker / origin<input name="maker" value="${esc(it.maker)}" placeholder="Lindt"></label>
          </div>
          <div class="row2">
            <label class="field">Emoji<input name="emoji" maxlength="4" value="${esc(it.emoji)}"></label>
            <label class="field">Tile hue (0–360)<input name="hue" type="number" min="0" max="360" value="${esc(it.hue)}"></label>
          </div>
          <label class="field">Image URL (optional)<input name="image" value="${esc(it.image)}" placeholder="https://…"></label>
          <label class="field">What is it
            <textarea name="description" placeholder="A sentence a stranger could use.">${esc(it.description)}</textarea>
          </label>
          <label class="field">Your review
            <textarea name="review" placeholder="The take. Be unfair if you want.">${esc(it.review)}</textarea>
          </label>
          <div>
            <div class="dock-note" style="margin-bottom:6px">Letter rank — the meme one</div>
            <div class="tier-picker">
              ${Store.defaultTiers().map((t) => `
                <label>
                  <input type="radio" name="tier" value="${t.id}" ${it.tier === t.id ? "checked" : ""} hidden>
                  <span class="tier-btn ${it.tier === t.id ? "on" : ""}" style="background:${t.color}" onclick="this.parentElement.querySelector('input').checked=true;document.querySelectorAll('.tier-btn').forEach(b=>b.classList.remove('on'));this.classList.add('on')">${t.label}</span>
                </label>`).join("")}
              <label>
                <input type="radio" name="tier" value="" ${!it.tier ? "checked" : ""} hidden>
                <span class="tier-btn ${!it.tier ? "on" : ""}" style="background:#ddd" onclick="this.parentElement.querySelector('input').checked=true;document.querySelectorAll('.tier-btn').forEach(b=>b.classList.remove('on'));this.classList.add('on')">?</span>
              </label>
            </div>
          </div>
          <div>
            <div class="dock-note" style="margin-bottom:6px">Score — the Goodreads one, 1–10</div>
            <div class="score-picker">
              ${[1,2,3,4,5,6,7,8,9,10].map((n) => `
                <label>
                  <input type="radio" name="score" value="${n}" ${Number(it.score) === n ? "checked" : ""} hidden>
                  <span class="score-btn ${Number(it.score) === n ? "on" : ""}" onclick="this.parentElement.querySelector('input').checked=true;document.querySelectorAll('.score-btn').forEach(b=>b.classList.remove('on'));this.classList.add('on')">${n}</span>
                </label>`).join("")}
            </div>
          </div>
          <label class="field">Tags <input name="tags" value="${esc((it.tags || []).join(", "))}" placeholder="chocolate, lindt"></label>
          <div>
            <div class="dock-note">Extra axes — rate the same thing more than once (taste, value, smear…)</div>
            <div class="axis-editor" id="axis-list">
              ${(it.axes || []).map((a) => axisRowHtml(a)).join("")}
            </div>
            <button type="button" class="btn ghost" data-act="add-axis" style="margin-top:8px">Add a rank axis</button>
          </div>
          ${!id && lists.length ? `
            <label class="field">Also drop it on a list
              <select name="alsoList">
                <option value="">Not yet</option>
                ${lists.map((l) => `<option value="${l.id}">${esc(l.name)}</option>`).join("")}
              </select>
            </label>` : ""}
          <div class="toolbar">
            <button class="btn primary" type="submit">Save</button>
            <a class="btn ghost" href="#/" data-nav="/">Cancel</a>
          </div>
        </form>
      `,
    });
  },

  renderLists(root) {
    const lists = Store.get().lists;
    root.innerHTML = this.shell({
      actions: `<a class="btn primary" href="#/lists/new" data-nav="/lists/new">New list</a>`,
      body: `
        <p class="kicker">Collections</p>
        <h1>Lists you can shove people toward.</h1>
        <p class="lede">A list is a catalog slice with its own SS–D board. Same item can sit in two lists and land on two different rows.</p>
        <div class="grid" style="margin-top:22px">
          ${lists.map((l) => this.listCard(l)).join("") || `<div class="empty">No lists yet.</div>`}
        </div>
      `,
    });
  },

  listCard(l) {
    const items = l.itemIds.map((id) => Store.item(id)).filter(Boolean);
    return `
      <a class="list-card" href="#/list/${l.id}/board" data-nav="/list/${l.id}/board">
        <h3>${esc(l.name)}</h3>
        <p>${esc(l.description || "")}</p>
        <div class="mini-board">
          ${l.tiers.map((t) => {
            const row = items.filter((it) => l.placements[it.id]?.tier === t.id);
            return `<div class="mini-row">
              <div class="mini-lab" style="background:${t.color}">${esc(t.label)}</div>
              <div class="mini-cells">
                ${row.map((it) => `<div class="mini-dot" style="background:${tileBg(it)}">${esc(it.emoji || "")}</div>`).join("")}
              </div>
            </div>`;
          }).join("")}
        </div>
      </a>`;
  },

  renderList(root, id) {
    const list = Store.list(id);
    if (!list) {
      root.innerHTML = this.shell({ body: `<div class="empty">No such list.</div>` });
      return;
    }
    const items = list.itemIds.map((i) => Store.item(i)).filter(Boolean);
    const unused = Store.get().items.filter((it) => !list.itemIds.includes(it.id));
    root.innerHTML = this.shell({
      actions: `
        <a class="btn primary" href="#/list/${id}/board" data-nav="/list/${id}/board">Open board</a>
        <a class="btn" href="#/list/${id}/edit" data-nav="/list/${id}/edit">Edit</a>
        <button class="btn" data-act="share-list" data-id="${id}">Share</button>
        <button class="btn warn" data-act="delete-list" data-id="${id}">Delete</button>
      `,
      body: `
        <p class="kicker">List</p>
        <h1>${esc(list.name)}</h1>
        <p class="lede">${esc(list.description || "")}</p>
        <div class="grid" style="margin-top:20px">${items.map((it) => this.itemCard(it)).join("") || `<div class="empty">Empty list.</div>`}</div>
        <h3 style="margin:28px 0 10px">Add from catalog</h3>
        <div class="chiprow">
          ${unused.map((it) => `<button class="chip" data-act="add-to-list" data-list="${id}" data-id="${it.id}">+ ${esc(it.name)}</button>`).join("") || `<span class="dock-note">Every item is already on this list.</span>`}
        </div>
      `,
    });
  },

  renderListForm(root, id) {
    const list = id ? Store.list(id) : { name: "", description: "" };
    root.innerHTML = this.shell({
      body: `
        <p class="kicker">${id ? "Edit list" : "New list"}</p>
        <h1>${id ? list.name : "Name a hill to die on."}</h1>
        <form class="form" data-form="list" data-id="${id || ""}" style="margin-top:18px">
          <label class="field">Title<input name="name" required value="${esc(list.name)}" placeholder="Lindt flavour Olympics"></label>
          <label class="field">Pitch<textarea name="description" placeholder="What this ranking is even about.">${esc(list.description)}</textarea></label>
          <div class="toolbar">
            <button class="btn primary">Save</button>
            <a class="btn ghost" href="#/lists" data-nav="/lists">Cancel</a>
          </div>
        </form>
      `,
    });
  },

  renderBoard(root, id, readOnly, snapshot) {
    const list = snapshot ? snapshot.list : Store.list(id);
    if (!list) {
      root.innerHTML = this.shell({ body: `<div class="empty">No such list.</div>` });
      return;
    }
    const itemsById = {};
    (snapshot ? snapshot.items : Store.get().items).forEach((it) => { itemsById[it.id] = it; });
    const items = (list.itemIds || []).map((i) => itemsById[i]).filter(Boolean);
    const unused = readOnly ? [] : Store.get().items.filter((it) => !list.itemIds.includes(it.id));

    const rowHtml = (tier) => {
      const rowItems = items
        .filter((it) => (list.placements[it.id]?.tier || "dock") === tier.id)
        .sort((a, b) => (list.placements[a.id].order ?? 0) - (list.placements[b.id].order ?? 0));
      return `
        <div class="tier-row" data-drop="${tier.id}" data-list="${list.id || ""}">
          <button class="tier-label" type="button" style="background:${tier.color}"
            data-act="${readOnly ? "" : "row-hit"}" data-list="${list.id || ""}" data-tier="${tier.id}"
            title="Click to edit row">
            <span class="lab">${esc(tier.label)}</span>
            <span class="cap">${esc(tier.caption || "")}</span>
          </button>
          <div class="tier-cells">
            ${rowItems.map((it) => this.boardTile(it, list.id, readOnly)).join("")}
          </div>
        </div>`;
    };

    const dockItems = items
      .filter((it) => (list.placements[it.id]?.tier || "dock") === "dock")
      .sort((a, b) => (list.placements[a.id]?.order ?? 0) - (list.placements[b.id]?.order ?? 0));

    root.innerHTML = this.shell({
      board: true,
      wide: true,
      actions: readOnly ? `
        <button class="btn primary" data-act="import-share">Save to my catalog</button>
      ` : `
        <a class="btn" href="#/list/${id}" data-nav="/list/${id}">Catalog</a>
        <button class="btn" data-act="share-list" data-id="${id}">Share</button>
      `,
      body: `
        ${readOnly ? `<div class="share-banner"><span>Shared list — read only until you save it.</span></div>` : ""}
        <div class="board-head">
          <p class="kicker">${readOnly ? "shared board" : "tier board"}</p>
          <h1>${esc(list.name)}</h1>
          <p class="lede">${esc(list.description || "Drag tiles onto a row. On a phone, tap a tile then tap a letter.")}</p>
          ${readOnly ? "" : `
            <div class="board-actions">
              <span class="dock-note">Tap a colored letter to rename / recolor / add a row.</span>
            </div>`}
        </div>
        <div class="board">
          ${list.tiers.map(rowHtml).join("")}
        </div>
        <div class="pool ${readOnly ? "" : ""}" data-drop="dock" data-list="${list.id || ""}">
          <div class="pool-head"><span>Unranked</span><span>${dockItems.length} sitting it out</span></div>
          <div class="pool-cells">${dockItems.map((it) => this.boardTile(it, list.id, readOnly)).join("")}</div>
        </div>
        ${readOnly ? "" : `
          <div style="margin-top:18px">
            <div class="pool-head"><span>From your catalog</span></div>
            <div class="chiprow" style="margin-top:8px">
              ${unused.map((it) => `<button class="chip" data-act="add-to-list" data-list="${id}" data-id="${it.id}">+ ${esc(it.name)}</button>`).join("")}
            </div>
            <div class="board-actions" style="margin-top:16px">
              ${list.tiers.map((t) => `
                <button class="btn ghost" data-act="edit-row" data-list="${id}" data-tid="${t.id}">Edit ${esc(t.label)}</button>
                <button class="btn ghost" data-act="add-row" data-list="${id}" data-tid="${t.id}" data-where="below">+ row under ${esc(t.label)}</button>
                <button class="btn ghost" data-act="del-row" data-list="${id}" data-tid="${t.id}">✕ ${esc(t.label)}</button>
              `).join("")}
            </div>
          </div>`}
      `,
    });
  },

  boardTile(it, listId, readOnly) {
    const sel = this.selectedTile === it.id ? " selected" : "";
    return `
      <div class="tile${sel}" draggable="${readOnly ? "false" : "true"}" data-tile="${it.id}"
        data-act="${readOnly ? "" : "pick-tile"}" data-id="${it.id}"
        style="background:${tileBg(it)}" title="${esc(it.name)}" data-letter="${esc(initialOf(it))}">
        ${tileFace(it)}
        <span class="nm">${esc(it.name)}</span>
      </div>`;
  },

  async renderShare(root, payload) {
    root.innerHTML = this.shell({ board: true, body: `<p class="lede">Opening share…</p>` });
    try {
      this.shareSnapshot = await Share.decodeList(payload);
      this.shareSnapshot.list.id = "shared";
      this.renderBoard(root, "shared", true, this.shareSnapshot);
    } catch (err) {
      root.innerHTML = this.shell({ body: `<div class="empty">This share link did not survive the trip. ${esc(err.message)}</div>` });
    }
  },

  renderSettings(root) {
    const p = Store.get().profile;
    root.innerHTML = this.shell({
      body: `
        <p class="kicker">Settings</p>
        <h1>This is a local catalog.</h1>
        <p class="lede">No account. Export a JSON if you like your notes. Share links encode a list, not your whole life.</p>
        <form class="form" data-form="profile" style="margin-top:18px">
          <label class="field">What to call you<input name="name" value="${esc(p.name)}"></label>
          <label class="field">One-line bio<textarea name="bio">${esc(p.bio)}</textarea></label>
          <button class="btn primary">Save profile</button>
        </form>
        <div class="toolbar" style="margin-top:28px">
          <button class="btn" data-act="export">Export JSON</button>
          <label class="btn">Import JSON<input id="import-file" type="file" accept="application/json" hidden></label>
          <button class="btn" data-act="reset-demo">Reload demo shelf</button>
          <button class="btn warn" data-act="wipe">Start empty</button>
        </div>
      `,
    });
  },
};

function axisRowHtml(a) {
  return `
    <div class="axis-row">
      <input name="axisName" value="${esc(a.name)}" placeholder="Taste">
      <select name="axisTier">
        ${Store.defaultTiers().map((t) => `<option value="${t.id}" ${a.tier === t.id ? "selected" : ""}>${t.label}</option>`).join("")}
      </select>
      <button type="button" class="btn ghost" data-act="drop-axis">✕</button>
    </div>`;
}

document.addEventListener("DOMContentLoaded", () => App.start());
