const Seed = {
  build() {
    const now = new Date().toISOString();
    const tiers = [
      { id: "ss", label: "SS", color: "#ff4d6d", caption: "it's so over" },
      { id: "s", label: "S", color: "#ff7f7f", caption: "goated" },
      { id: "a", label: "A", color: "#ffbf7f", caption: "fire" },
      { id: "b", label: "B", color: "#ffdf7f", caption: "solid" },
      { id: "c", label: "C", color: "#ffff7f", caption: "mid" },
      { id: "d", label: "D", color: "#bfff7f", caption: "we stay losing" },
    ];

    const items = [
      item("i_lindor", "Lindor Sea Salt", "Lindt", "🍫", 18, 10, "ss",
        ["chocolate", "lindt"],
        "Milk chocolate shell, salted caramel-adjacent truffle. The one you eat standing at the cupboard.",
        "This is not a chocolate, it is a personality. The salt is actually doing a job. SS because I have hidden the bag from myself and failed.",
        [{ name: "Taste", tier: "ss" }, { name: "Value", tier: "b" }, { name: "Texture", tier: "ss" }]),
      item("i_exc70", "Excellence 70% Cacao", "Lindt", "🍫", 8, 9, "s",
        ["chocolate", "lindt", "dark"],
        "Thin dark bar. Snap, cocoa, no nonsense.",
        "The adult in the room. Not a party trick, just correctly chocolate. I would take this over 90% of 'craft' bars that taste like a campfire apology.",
        [{ name: "Taste", tier: "s" }, { name: "Value", tier: "a" }, { name: "Snap", tier: "s" }]),
      item("i_orange", "Excellence Intense Orange", "Lindt", "🍫", 28, 8, "a",
        ["chocolate", "lindt", "citrus"],
        "Dark chocolate with orange oil / pieces. Marmalade energy.",
        "Christmas in a rectangle. A little perfume-y if you eat the whole bar, perfect in two squares with tea.",
        [{ name: "Taste", tier: "a" }, { name: "Value", tier: "a" }]),
      item("i_creamy", "Extra Creamy Milk", "Lindt", "🍫", 32, 8, "a",
        ["chocolate", "lindt", "milk"],
        "The default gold-wrapper milk bar.",
        "Objectively fine, subjectively the taste of being twelve and allowed one square. Not exciting. Comfortable. A-tier furniture chocolate.",
        [{ name: "Taste", tier: "a" }, { name: "Nostalgia", tier: "ss" }]),
      item("i_white", "White Chocolate Truffle", "Lindt", "🍫", 42, 6, "b",
        ["chocolate", "lindt", "white"],
        "White chocolate Lindor. Vanilla-wax, very sweet.",
        "I respect the commitment to dessert. I do not respect what it does to my teeth. Solid if you actually like white chocolate; mid if you don't.",
        [{ name: "Taste", tier: "c" }, { name: "Texture", tier: "a" }]),
      item("i_vegan", "Hello Vegan Salted Caramel", "Lindt", "🍫", 48, 5, "c",
        ["chocolate", "lindt", "vegan"],
        "Oat-era caramel. Trying.",
        "The caramel idea is right. The cocoa butter substitute is doing a bit. I wanted to love it. C-tier: I would eat it, I would not buy it twice.",
        [{ name: "Taste", tier: "c" }, { name: "Idea", tier: "a" }]),
      item("i_bunny", "Gold Bunny", "Lindt", "🍫", 50, 3, "d",
        ["chocolate", "lindt", "seasonal"],
        "Hollow foil rabbit. Bell. Easter tax.",
        "The foil is the product. The chocolate is a structural element for the foil. D-tier as food, SS-tier as a childhood object. We are rating the chocolate.",
        [{ name: "Taste", tier: "d" }, { name: "Icon", tier: "ss" }]),

      item("i_jet", "Jetstream 0.5", "Uni", "🖊", 210, 10, "ss",
        ["pen", "ballpoint", "desk"],
        "Hybrid ink ballpoint. Low pressure, dark line, dries immediately.",
        "The pen people mean when they say 'just a good pen'. Writes on receipt paper, cheap notebooks, and the back of your hand. I have opinions and they are this pen.",
        [{ name: "Line", tier: "ss" }, { name: "Value", tier: "s" }, { name: "Skip", tier: "ss" }]),
      item("i_signo", "Signo 207 0.7", "Uni-ball", "🖊", 200, 9, "s",
        ["pen", "gel", "desk"],
        "Gel, pigment, fraud-resistant marketing, actually just a great black.",
        "Slightly more drama than a Jetstream, in a good way. The click is correct. S-tier daily driver if you like gel.",
        [{ name: "Line", tier: "s" }, { name: "Value", tier: "a" }]),
      item("i_bic", "Cristal", "Bic", "🖊", 195, 8, "a",
        ["pen", "ballpoint", "icon"],
        "Hexagonal barrel, cap you lose, 1.0mm blob of civilization.",
        "It is a joke until you need one. Then it is architecture. A-tier because it works in a glove box in July.",
        [{ name: "Line", tier: "b" }, { name: "Myth", tier: "ss" }, { name: "Value", tier: "ss" }]),
      item("i_g2", "G2 07", "Pilot", "🖊", 188, 7, "b",
        ["pen", "gel", "office"],
        "The office gel pen. Everywhere. Refill ecosystem.",
        "Smears if you are a lefty and in a hurry. Comfortable. Ubiquitous. B-tier: I will use yours, I will not miss mine.",
        [{ name: "Line", tier: "b" }, { name: "Smear", tier: "c" }]),
      item("i_flair", "Flair Felt Tip", "Paper Mate", "🖊", 175, 5, "c",
        ["pen", "felt", "school"],
        "Porous point. Teacher energy. Dries out if you look at it.",
        "A vibe, not a tool. Good for annotating a printout once. Then the nib mushrooms and you live with it.",
        [{ name: "Line", tier: "c" }, { name: "Vibe", tier: "a" }]),

      item("i_shoyeido", "Golden Pavilion", "Shoyeido", "🕯", 32, 10, "ss",
        ["incense", "japanese"],
        "Kyoto stick. Sandalwood, clove, a temple you have not been to.",
        "Quiet on purpose. No grocery-store perfume cloud. This is what people think incense is before they buy the blue box at the pharmacy.",
        [{ name: "Scent", tier: "ss" }, { name: "Smoke", tier: "s" }, { name: "Value", tier: "b" }]),
      item("i_nag", "Nag Champa", "Satya Sai Baba", "🕯", 38, 9, "s",
        ["incense", "classic"],
        "The yellow box. Halmaddi, sandalwood, every dorm in 2004.",
        "It is a cliché because it slaps. Thick, sweet, a little dirty. S-tier cultural object and also actually good.",
        [{ name: "Scent", tier: "s" }, { name: "Nostalgia", tier: "ss" }]),
      item("i_palo", "Palo Santo sticks", "Various", "🕯", 30, 8, "a",
        ["incense", "wood"],
        "Not a stick incense — a wood you light badly.",
        "Smells like a good idea. Technique-gated. When it works: citrus resin. When it doesn't: you are waving a sad twig. A because the ceiling is high.",
        [{ name: "Scent", tier: "a" }, { name: "Effort", tier: "c" }]),
      item("i_morning", "Morning Star Lavender", "Nippon Kodo", "🕯", 280, 7, "b",
        ["incense", "japanese", "cheap"],
        "Short sticks, little burner, drugstore lavender.",
        "Honest. Not complex. Lights easy, dies quick, smells like a clean towel that went to Japan. B-tier household.",
        [{ name: "Scent", tier: "b" }, { name: "Value", tier: "s" }]),
      item("i_sand", "Grocery sandalwood", "Unknown", "🕯", 40, 3, "d",
        ["incense", "cheap"],
        "The plastic pouch. 'Sandalwood'. It is not.",
        "This is a smoke machine with a fragrance oil problem. D-tier. Open a window and go buy Satya.",
        [{ name: "Scent", tier: "d" }, { name: "Headache", tier: "ss" }]),
    ];

    function item(id, name, maker, emoji, hue, score, tier, tags, description, review, axes) {
      return {
        id, name, maker, emoji, hue, score, tier, tags, description, review, axes,
        image: "",
        createdAt: now,
        updatedAt: now,
      };
    }

    function placements(pairs) {
      const out = {};
      pairs.forEach(([id, tier], i) => {
        out[id] = { tier, order: i };
      });
      return out;
    }

    const lists = [
      {
        id: "l_lindt",
        name: "Lindt flavour Olympics",
        description: "Every square I have opinions about. Ranked the way the timeline intended: SS down to D.",
        itemIds: ["i_lindor", "i_exc70", "i_orange", "i_creamy", "i_white", "i_vegan", "i_bunny"],
        placements: placements([
          ["i_lindor", "ss"],
          ["i_exc70", "s"],
          ["i_orange", "a"],
          ["i_creamy", "a"],
          ["i_white", "b"],
          ["i_vegan", "c"],
          ["i_bunny", "d"],
        ]),
        tiers: structuredClone(tiers),
        createdAt: now,
        updatedAt: now,
      },
      {
        id: "l_pens",
        name: "Desk pens that don't skip",
        description: "Ballpoints, gels, and one felt-tip that does skip. This is a working list, not a museum.",
        itemIds: ["i_jet", "i_signo", "i_bic", "i_g2", "i_flair"],
        placements: placements([
          ["i_jet", "ss"],
          ["i_signo", "s"],
          ["i_bic", "a"],
          ["i_g2", "b"],
          ["i_flair", "c"],
        ]),
        tiers: structuredClone(tiers),
        createdAt: now,
        updatedAt: now,
      },
      {
        id: "l_smoke",
        name: "Smoke signals",
        description: "Incense and woods I have actually burned in a room I have to keep living in.",
        itemIds: ["i_shoyeido", "i_nag", "i_palo", "i_morning", "i_sand"],
        placements: placements([
          ["i_shoyeido", "ss"],
          ["i_nag", "s"],
          ["i_palo", "a"],
          ["i_morning", "b"],
          ["i_sand", "d"],
        ]),
        tiers: structuredClone(tiers),
        createdAt: now,
        updatedAt: now,
      },
    ];

    return {
      version: 1,
      profile: {
        name: "Harley",
        bio: "Ballpoints, incense, Lindt. Anything else that needs a number and a letter.",
      },
      items,
      lists,
    };
  },
};
