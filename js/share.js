const Share = (() => {
  function bytesToB64(bytes) {
    let bin = "";
    const chunk = 0x8000;
    for (let i = 0; i < bytes.length; i += chunk) {
      bin += String.fromCharCode(...bytes.subarray(i, i + chunk));
    }
    return btoa(bin).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
  }

  function b64ToBytes(b64) {
    const pad = "=".repeat((4 - (b64.length % 4)) % 4);
    const normalized = b64.replace(/-/g, "+").replace(/_/g, "/") + pad;
    const bin = atob(normalized);
    const out = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
    return out;
  }

  async function compress(text) {
    if (typeof CompressionStream === "undefined") {
      return "r" + bytesToB64(new TextEncoder().encode(text));
    }
    const stream = new Blob([text]).stream().pipeThrough(new CompressionStream("deflate-raw"));
    const buf = await new Response(stream).arrayBuffer();
    return "z" + bytesToB64(new Uint8Array(buf));
  }

  async function decompress(payload) {
    const kind = payload[0];
    const body = payload.slice(1);
    const bytes = b64ToBytes(body);
    if (kind === "r") return new TextDecoder().decode(bytes);
    if (kind !== "z") throw new Error("Unknown share payload");
    if (typeof DecompressionStream === "undefined") throw new Error("Can't decode this share in this browser");
    const stream = new Blob([bytes]).stream().pipeThrough(new DecompressionStream("deflate-raw"));
    return await new Response(stream).text();
  }

  function snapshotList(list, items) {
    return {
      v: 1,
      list: {
        name: list.name,
        description: list.description,
        tiers: list.tiers,
        itemIds: list.itemIds,
        placements: list.placements,
      },
      items: items.map((it) => ({
        id: it.id,
        name: it.name,
        maker: it.maker,
        emoji: it.emoji,
        hue: it.hue,
        image: it.image,
        description: it.description,
        review: it.review,
        score: it.score,
        tier: it.tier,
        tags: it.tags,
        axes: it.axes,
      })),
    };
  }

  function encodeListRaw(list, items) {
    return "r" + bytesToB64(new TextEncoder().encode(JSON.stringify(snapshotList(list, items))));
  }

  function decodeListRaw(payload) {
    if (payload[0] !== "r") throw new Error("Not a raw payload");
    const data = JSON.parse(new TextDecoder().decode(b64ToBytes(payload.slice(1))));
    if (!data || !data.list || !Array.isArray(data.items)) throw new Error("Broken share link");
    return data;
  }

  async function encodeList(list, items) {
    return compress(JSON.stringify(snapshotList(list, items)));
  }

  async function decodeList(payload) {
    const json = await decompress(payload);
    const data = JSON.parse(json);
    if (!data || !data.list || !Array.isArray(data.items)) throw new Error("Broken share link");
    return data;
  }

  function urlFor(payload) {
    const base = `${location.origin}${location.pathname}`;
    return `${base}#/s/${payload}`;
  }

  return { encodeList, decodeList, encodeListRaw, decodeListRaw, urlFor };
})();
