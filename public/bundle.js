"use strict";
(() => {
  // src/shared/types.ts
  var SUIT_LABEL = {
    spade: "\u2660",
    heart: "\u2665",
    club: "\u2663",
    diamond: "\u2666"
  };
  var KINGDOM_LABEL = {
    wei: "\u9B4F",
    shu: "\u8700",
    wu: "\u5434",
    qun: "\u7FA4"
  };
  var IDENTITY_LABEL = {
    lord: "\u4E3B\u516C",
    loyalist: "\u5FE0\u81E3",
    rebel: "\u53CD\u8D3C",
    traitor: "\u5185\u5978"
  };
  function cardColor(card) {
    return card.suit === "heart" || card.suit === "diamond" ? "red" : "black";
  }
  function rankLabel(rank) {
    if (rank === 1) return "A";
    if (rank === 11) return "J";
    if (rank === 12) return "Q";
    if (rank === 13) return "K";
    return String(rank);
  }
  function cardLabel(card) {
    return `${SUIT_LABEL[card.suit]}${rankLabel(card.rank)}${card.name}`;
  }

  // src/shared/cards.ts
  var B = "basic";
  var T = "trick";
  var D = "delayed";
  var E = "equip";
  var W = (name, suit, rank, range) => ({ name, suit, rank, type: E, slot: "weapon", range });
  var A = (name, suit, rank) => ({ name, suit, rank, type: E, slot: "armor" });
  var H = (name, suit, rank, slot) => ({ name, suit, rank, type: E, slot });
  var CARD_DEFS = [
    // ── 基本牌 53 ──────────────────────────────────────────────
    // 杀 30
    { name: "\u6740", suit: "spade", rank: 7, type: B },
    { name: "\u6740", suit: "spade", rank: 8, type: B },
    { name: "\u6740", suit: "spade", rank: 9, type: B },
    { name: "\u6740", suit: "spade", rank: 10, type: B },
    { name: "\u6740", suit: "spade", rank: 10, type: B },
    { name: "\u6740", suit: "spade", rank: 11, type: B },
    { name: "\u6740", suit: "spade", rank: 11, type: B },
    { name: "\u6740", suit: "club", rank: 2, type: B },
    { name: "\u6740", suit: "club", rank: 3, type: B },
    { name: "\u6740", suit: "club", rank: 4, type: B },
    { name: "\u6740", suit: "club", rank: 5, type: B },
    { name: "\u6740", suit: "club", rank: 6, type: B },
    { name: "\u6740", suit: "club", rank: 7, type: B },
    { name: "\u6740", suit: "club", rank: 8, type: B },
    { name: "\u6740", suit: "club", rank: 8, type: B },
    { name: "\u6740", suit: "club", rank: 9, type: B },
    { name: "\u6740", suit: "club", rank: 9, type: B },
    { name: "\u6740", suit: "club", rank: 10, type: B },
    { name: "\u6740", suit: "club", rank: 10, type: B },
    { name: "\u6740", suit: "club", rank: 11, type: B },
    { name: "\u6740", suit: "club", rank: 11, type: B },
    { name: "\u6740", suit: "heart", rank: 10, type: B },
    { name: "\u6740", suit: "heart", rank: 10, type: B },
    { name: "\u6740", suit: "heart", rank: 11, type: B },
    { name: "\u6740", suit: "diamond", rank: 6, type: B },
    { name: "\u6740", suit: "diamond", rank: 7, type: B },
    { name: "\u6740", suit: "diamond", rank: 8, type: B },
    { name: "\u6740", suit: "diamond", rank: 9, type: B },
    { name: "\u6740", suit: "diamond", rank: 10, type: B },
    { name: "\u6740", suit: "diamond", rank: 11, type: B },
    // 闪 15
    { name: "\u95EA", suit: "diamond", rank: 2, type: B },
    { name: "\u95EA", suit: "diamond", rank: 2, type: B },
    { name: "\u95EA", suit: "diamond", rank: 3, type: B },
    { name: "\u95EA", suit: "diamond", rank: 4, type: B },
    { name: "\u95EA", suit: "diamond", rank: 5, type: B },
    { name: "\u95EA", suit: "diamond", rank: 6, type: B },
    { name: "\u95EA", suit: "diamond", rank: 7, type: B },
    { name: "\u95EA", suit: "diamond", rank: 8, type: B },
    { name: "\u95EA", suit: "diamond", rank: 9, type: B },
    { name: "\u95EA", suit: "diamond", rank: 10, type: B },
    { name: "\u95EA", suit: "diamond", rank: 11, type: B },
    { name: "\u95EA", suit: "diamond", rank: 11, type: B },
    { name: "\u95EA", suit: "heart", rank: 2, type: B },
    { name: "\u95EA", suit: "heart", rank: 2, type: B },
    { name: "\u95EA", suit: "heart", rank: 13, type: B },
    // 桃 8
    { name: "\u6843", suit: "heart", rank: 3, type: B },
    { name: "\u6843", suit: "heart", rank: 4, type: B },
    { name: "\u6843", suit: "heart", rank: 5, type: B },
    { name: "\u6843", suit: "heart", rank: 6, type: B },
    { name: "\u6843", suit: "heart", rank: 7, type: B },
    { name: "\u6843", suit: "heart", rank: 8, type: B },
    { name: "\u6843", suit: "heart", rank: 9, type: B },
    { name: "\u6843", suit: "heart", rank: 12, type: B },
    // ── 锦囊牌 36 ──────────────────────────────────────────────
    { name: "\u51B3\u6597", suit: "spade", rank: 1, type: T },
    { name: "\u51B3\u6597", suit: "club", rank: 1, type: T },
    { name: "\u51B3\u6597", suit: "diamond", rank: 1, type: T },
    { name: "\u8FC7\u6CB3\u62C6\u6865", suit: "spade", rank: 3, type: T },
    { name: "\u8FC7\u6CB3\u62C6\u6865", suit: "spade", rank: 4, type: T },
    { name: "\u8FC7\u6CB3\u62C6\u6865", suit: "spade", rank: 12, type: T },
    { name: "\u8FC7\u6CB3\u62C6\u6865", suit: "club", rank: 3, type: T },
    { name: "\u8FC7\u6CB3\u62C6\u6865", suit: "club", rank: 4, type: T },
    { name: "\u8FC7\u6CB3\u62C6\u6865", suit: "heart", rank: 12, type: T },
    { name: "\u987A\u624B\u7275\u7F8A", suit: "spade", rank: 3, type: T },
    { name: "\u987A\u624B\u7275\u7F8A", suit: "spade", rank: 4, type: T },
    { name: "\u987A\u624B\u7275\u7F8A", suit: "spade", rank: 11, type: T },
    { name: "\u987A\u624B\u7275\u7F8A", suit: "diamond", rank: 3, type: T },
    { name: "\u987A\u624B\u7275\u7F8A", suit: "diamond", rank: 4, type: T },
    { name: "\u4E07\u7BAD\u9F50\u53D1", suit: "heart", rank: 1, type: T },
    { name: "\u5357\u86EE\u5165\u4FB5", suit: "spade", rank: 7, type: T },
    { name: "\u5357\u86EE\u5165\u4FB5", suit: "spade", rank: 13, type: T },
    { name: "\u5357\u86EE\u5165\u4FB5", suit: "club", rank: 7, type: T },
    { name: "\u6843\u56ED\u7ED3\u4E49", suit: "heart", rank: 1, type: T },
    { name: "\u4E94\u8C37\u4E30\u767B", suit: "heart", rank: 3, type: T },
    { name: "\u4E94\u8C37\u4E30\u767B", suit: "heart", rank: 4, type: T },
    { name: "\u65E0\u4E2D\u751F\u6709", suit: "heart", rank: 7, type: T },
    { name: "\u65E0\u4E2D\u751F\u6709", suit: "heart", rank: 8, type: T },
    { name: "\u65E0\u4E2D\u751F\u6709", suit: "heart", rank: 9, type: T },
    { name: "\u65E0\u4E2D\u751F\u6709", suit: "heart", rank: 11, type: T },
    { name: "\u501F\u5200\u6740\u4EBA", suit: "club", rank: 12, type: T },
    { name: "\u501F\u5200\u6740\u4EBA", suit: "club", rank: 13, type: T },
    { name: "\u65E0\u61C8\u53EF\u51FB", suit: "spade", rank: 11, type: T },
    { name: "\u65E0\u61C8\u53EF\u51FB", suit: "spade", rank: 12, type: T },
    { name: "\u65E0\u61C8\u53EF\u51FB", suit: "club", rank: 1, type: T },
    { name: "\u65E0\u61C8\u53EF\u51FB", suit: "diamond", rank: 12, type: T },
    { name: "\u95EA\u7535", suit: "spade", rank: 1, type: D },
    { name: "\u95EA\u7535", suit: "heart", rank: 12, type: D },
    { name: "\u4E50\u4E0D\u601D\u8700", suit: "spade", rank: 6, type: D },
    { name: "\u4E50\u4E0D\u601D\u8700", suit: "club", rank: 6, type: D },
    { name: "\u4E50\u4E0D\u601D\u8700", suit: "heart", rank: 6, type: D },
    // ── 装备牌 19 ──────────────────────────────────────────────
    W("\u8BF8\u845B\u8FDE\u5F29", "club", 1, 1),
    W("\u8BF8\u845B\u8FDE\u5F29", "diamond", 1, 1),
    W("\u5BD2\u51B0\u5251", "spade", 2, 2),
    W("\u9752\u91ED\u5251", "spade", 6, 2),
    W("\u96CC\u96C4\u53CC\u80A1\u5251", "spade", 2, 2),
    W("\u9752\u9F99\u5043\u6708\u5200", "spade", 5, 3),
    W("\u4E08\u516B\u86C7\u77DB", "spade", 12, 3),
    W("\u8D2F\u77F3\u65A7", "diamond", 5, 3),
    W("\u65B9\u5929\u753B\u621F", "diamond", 12, 4),
    W("\u9E92\u9E9F\u5F13", "heart", 5, 5),
    A("\u516B\u5366\u9635", "spade", 2),
    A("\u516B\u5366\u9635", "club", 2),
    A("\u4EC1\u738B\u76FE", "club", 2),
    H("\u7684\u5362", "club", 5, "horsePlus"),
    H("\u7EDD\u5F71", "spade", 5, "horsePlus"),
    H("\u722A\u9EC4\u98DE\u7535", "heart", 13, "horsePlus"),
    H("\u8D64\u5154", "heart", 5, "horseMinus"),
    H("\u5927\u5B9B", "spade", 13, "horseMinus"),
    H("\u7D2B\u9A8D", "diamond", 13, "horseMinus")
  ];
  var CARD_TEXT = {
    \u6740: "\u51FA\u724C\u9636\u6BB5\u5BF9\u653B\u51FB\u8303\u56F4\u5185\u4E00\u540D\u89D2\u8272\u4F7F\u7528\uFF0C\u76EE\u6807\u9700\u6253\u51FA\u95EA\uFF0C\u5426\u5219\u53D7\u5230 1 \u70B9\u4F24\u5BB3\u3002\u6BCF\u56DE\u5408\u9650\u4E00\u6B21\u3002",
    \u95EA: "\u54CD\u5E94\u6740\u6216\u4E07\u7BAD\u9F50\u53D1\u65F6\u6253\u51FA\uFF0C\u62B5\u6D88\u6548\u679C\u3002",
    \u6843: "\u51FA\u724C\u9636\u6BB5\u5BF9\u81EA\u5DF1\u4F7F\u7528\u56DE\u590D 1 \u70B9\u4F53\u529B\uFF1B\u4ED6\u4EBA\u6FD2\u6B7B\u65F6\u53EF\u5BF9\u5176\u4F7F\u7528\u3002",
    \u51B3\u6597: "\u6307\u5B9A\u4E00\u540D\u5176\u4ED6\u89D2\u8272\uFF0C\u53CC\u65B9\u8F6E\u6D41\u6253\u51FA\u6740\uFF0C\u5148\u4E0D\u51FA\u6740\u8005\u53D7\u5230\u5BF9\u65B9 1 \u70B9\u4F24\u5BB3\u3002",
    \u8FC7\u6CB3\u62C6\u6865: "\u5F03\u7F6E\u4E00\u540D\u5176\u4ED6\u89D2\u8272\u533A\u57DF\u91CC\u7684\u4E00\u5F20\u724C\u3002",
    \u987A\u624B\u7275\u7F8A: "\u83B7\u5F97\u8DDD\u79BB 1 \u4EE5\u5185\u4E00\u540D\u5176\u4ED6\u89D2\u8272\u533A\u57DF\u91CC\u7684\u4E00\u5F20\u724C\u3002",
    \u4E07\u7BAD\u9F50\u53D1: "\u6240\u6709\u5176\u4ED6\u89D2\u8272\u9700\u6253\u51FA\u95EA\uFF0C\u5426\u5219\u53D7\u5230 1 \u70B9\u4F24\u5BB3\u3002",
    \u5357\u86EE\u5165\u4FB5: "\u6240\u6709\u5176\u4ED6\u89D2\u8272\u9700\u6253\u51FA\u6740\uFF0C\u5426\u5219\u53D7\u5230 1 \u70B9\u4F24\u5BB3\u3002",
    \u6843\u56ED\u7ED3\u4E49: "\u6240\u6709\u89D2\u8272\u56DE\u590D 1 \u70B9\u4F53\u529B\u3002",
    \u4E94\u8C37\u4E30\u767B: "\u4EAE\u51FA\u7B49\u540C\u5B58\u6D3B\u4EBA\u6570\u7684\u724C\uFF0C\u7531\u4F7F\u7528\u8005\u5F00\u59CB\u4F9D\u6B21\u9009\u4E00\u5F20\u83B7\u5F97\u3002",
    \u65E0\u4E2D\u751F\u6709: "\u6478\u4E24\u5F20\u724C\u3002",
    \u501F\u5200\u6740\u4EBA: "\u4EE4\u6709\u6B66\u5668\u7684\u89D2\u8272\u5BF9\u5176\u653B\u51FB\u8303\u56F4\u5185\u53E6\u4E00\u540D\u89D2\u8272\u4F7F\u7528\u6740\uFF0C\u5426\u5219\u4EA4\u51FA\u6B66\u5668\u3002",
    \u65E0\u61C8\u53EF\u51FB: "\u62B5\u6D88\u4E00\u5F20\u9526\u56CA\u724C\u7684\u6548\u679C\uFF0C\u6216\u62B5\u6D88\u53E6\u4E00\u5F20\u65E0\u61C8\u53EF\u51FB\u3002",
    \u95EA\u7535: "\u5224\u5B9A\uFF1A\u82E5\u4E3A\u9ED1\u6843 2~9\uFF0C\u53D7\u5230 3 \u70B9\u96F7\u7535\u4F24\u5BB3\uFF1B\u5426\u5219\u79FB\u52A8\u5230\u4E0B\u5BB6\u5224\u5B9A\u533A\u3002",
    \u4E50\u4E0D\u601D\u8700: "\u5224\u5B9A\uFF1A\u82E5\u4E0D\u4E3A\u7EA2\u6843\uFF0C\u8DF3\u8FC7\u51FA\u724C\u9636\u6BB5\u3002",
    \u8BF8\u845B\u8FDE\u5F29: "\u653B\u51FB\u8303\u56F4 1\u3002\u51FA\u724C\u9636\u6BB5\u4F7F\u7528\u6740\u65E0\u6B21\u6570\u9650\u5236\u3002",
    \u5BD2\u51B0\u5251: "\u653B\u51FB\u8303\u56F4 2\u3002\u4F60\u7684\u6740\u9020\u6210\u4F24\u5BB3\u65F6\uFF0C\u53EF\u9632\u6B62\u4F24\u5BB3\u5E76\u5F03\u7F6E\u76EE\u6807\u4E24\u5F20\u724C\u3002",
    \u9752\u91ED\u5251: "\u653B\u51FB\u8303\u56F4 2\u3002\u4F60\u7684\u6740\u65E0\u89C6\u76EE\u6807\u9632\u5177\u3002",
    \u96CC\u96C4\u53CC\u80A1\u5251: "\u653B\u51FB\u8303\u56F4 2\u3002\u4F60\u7684\u6740\u6307\u5B9A\u5F02\u6027\u76EE\u6807\u65F6\uFF0C\u5176\u9700\u5F03\u4E00\u5F20\u624B\u724C\uFF0C\u5426\u5219\u4F60\u6478\u4E00\u5F20\u724C\u3002",
    \u9752\u9F99\u5043\u6708\u5200: "\u653B\u51FB\u8303\u56F4 3\u3002\u4F60\u7684\u6740\u88AB\u95EA\u62B5\u6D88\u540E\uFF0C\u53EF\u518D\u4F7F\u7528\u4E00\u5F20\u6740\u3002",
    \u4E08\u516B\u86C7\u77DB: "\u653B\u51FB\u8303\u56F4 3\u3002\u4F60\u53EF\u4EE5\u5C06\u4E24\u5F20\u624B\u724C\u5F53\u6740\u4F7F\u7528\u6216\u6253\u51FA\u3002",
    \u8D2F\u77F3\u65A7: "\u653B\u51FB\u8303\u56F4 3\u3002\u4F60\u7684\u6740\u88AB\u95EA\u62B5\u6D88\u540E\uFF0C\u53EF\u5F03\u4E24\u5F20\u724C\u4EE4\u5176\u4ECD\u7136\u751F\u6548\u3002",
    \u65B9\u5929\u753B\u621F: "\u653B\u51FB\u8303\u56F4 4\u3002\u4F60\u4F7F\u7528\u7684\u6740\u82E5\u4E3A\u6700\u540E\u4E00\u5F20\u624B\u724C\uFF0C\u53EF\u989D\u5916\u6307\u5B9A\u81F3\u591A\u4E24\u4E2A\u76EE\u6807\u3002",
    \u9E92\u9E9F\u5F13: "\u653B\u51FB\u8303\u56F4 5\u3002\u4F60\u7684\u6740\u9020\u6210\u4F24\u5BB3\u65F6\uFF0C\u53EF\u5F03\u7F6E\u76EE\u6807\u7684\u4E00\u5339\u5750\u9A91\u3002",
    \u516B\u5366\u9635: "\u9700\u8981\u4F7F\u7528\u95EA\u65F6\u53EF\u5224\u5B9A\uFF0C\u82E5\u4E3A\u7EA2\u8272\u5219\u89C6\u4E3A\u6253\u51FA\u95EA\u3002",
    \u4EC1\u738B\u76FE: "\u9ED1\u8272\u6740\u5BF9\u4F60\u65E0\u6548\u3002",
    \u7684\u5362: "\u5176\u4ED6\u89D2\u8272\u8BA1\u7B97\u4E0E\u4F60\u7684\u8DDD\u79BB +1\u3002",
    \u7EDD\u5F71: "\u5176\u4ED6\u89D2\u8272\u8BA1\u7B97\u4E0E\u4F60\u7684\u8DDD\u79BB +1\u3002",
    \u722A\u9EC4\u98DE\u7535: "\u5176\u4ED6\u89D2\u8272\u8BA1\u7B97\u4E0E\u4F60\u7684\u8DDD\u79BB +1\u3002",
    \u8D64\u5154: "\u4F60\u8BA1\u7B97\u4E0E\u5176\u4ED6\u89D2\u8272\u7684\u8DDD\u79BB -1\u3002",
    \u5927\u5B9B: "\u4F60\u8BA1\u7B97\u4E0E\u5176\u4ED6\u89D2\u8272\u7684\u8DDD\u79BB -1\u3002",
    \u7D2B\u9A8D: "\u4F60\u8BA1\u7B97\u4E0E\u5176\u4ED6\u89D2\u8272\u7684\u8DDD\u79BB -1\u3002"
  };
  var DECK_SIZE = CARD_DEFS.length;

  // src/client/audio.ts
  var SOUND_NAMES = [
    "click",
    "card",
    "draw",
    "slash",
    "dodge",
    "damage",
    "heal",
    "skill",
    "turn",
    "death",
    "sha",
    "shan",
    "tao",
    "duel",
    "dismantle",
    "steal",
    "arrows",
    "barbarians",
    "oath",
    "harvest",
    "creation",
    "nullify",
    "lightning",
    "indulgence",
    "weapon",
    "armor",
    "horse",
    "judge"
  ];
  var clips = /* @__PURE__ */ new Map();
  var enabled = localStorage.getItem("sgs.sound") !== "off";
  var savedVolume = localStorage.getItem("sgs.volume");
  var parsedVolume = savedVolume === null ? 0.75 : Number(savedVolume);
  var volume = Number.isFinite(parsedVolume) ? Math.min(1, Math.max(0, parsedVolume)) : 0.75;
  function isSoundEnabled() {
    return enabled;
  }
  function soundVolume() {
    return volume;
  }
  function setSoundEnabled(value) {
    enabled = value;
    localStorage.setItem("sgs.sound", value ? "on" : "off");
    if (!value) {
      for (const clip of clips.values()) clip.pause();
    }
  }
  function setSoundVolume(value) {
    volume = Math.min(1, Math.max(0, value));
    localStorage.setItem("sgs.volume", String(volume));
  }
  function createClip(name) {
    const clip = new Audio(`./assets/audio/${name}.mp3`);
    clip.preload = "auto";
    clip.addEventListener("error", () => {
      if (clip.dataset.fallback === "1") return;
      clip.dataset.fallback = "1";
      clip.src = `./assets/audio/${name}.wav`;
      clip.load();
      if (enabled && volume > 0) {
        clip.volume = volume;
        void clip.play().catch(() => {
        });
      }
    });
    return clip;
  }
  function clipFor(name) {
    let clip = clips.get(name);
    if (!clip) {
      clip = createClip(name);
      clips.set(name, clip);
    }
    return clip;
  }
  function primeAudio() {
    if (!enabled || volume === 0) return;
    for (const name of SOUND_NAMES) clipFor(name);
  }
  function playSound(name) {
    if (!enabled || volume === 0) return;
    const clip = clipFor(name);
    clip.volume = volume;
    try {
      clip.currentTime = 0;
    } catch {
    }
    void clip.play().catch(() => {
    });
  }

  // src/client/main.ts
  var $ = (sel) => document.querySelector(sel);
  function h(tag, props = {}, ...children) {
    const node = document.createElement(tag);
    for (const [k, v] of Object.entries(props)) {
      if (v === void 0 || v === null) continue;
      if (k === "className") node.className = String(v);
      else if (k === "textContent") node.textContent = String(v);
      else if (k === "innerHTML") node.innerHTML = String(v);
      else if (k === "dataset") Object.assign(node.dataset, v);
      else if (k.startsWith("on") && typeof v === "function") node.addEventListener(k.slice(2).toLowerCase(), v);
      else if (k === "disabled") node.disabled = !!v;
      else if (k in node) node[k] = v;
      else node.setAttribute(k, String(v));
    }
    for (const c of children) {
      if (c === null || c === void 0) continue;
      node.append(typeof c === "string" ? document.createTextNode(c) : c);
    }
    return node;
  }
  function esc(s) {
    return s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
  }
  var TYPE_LABEL = { basic: "\u57FA\u672C", trick: "\u9526\u56CA", delayed: "\u5EF6\u65F6", equip: "\u88C5\u5907" };
  var SLOT_PREFIX = { weapon: "\u6B66\u5668", armor: "\u9632\u5177", horsePlus: "+1\u9A6C", horseMinus: "-1\u9A6C" };
  var IDENTITY_CLASS = { lord: "lord", loyalist: "loyal", rebel: "rebel", traitor: "traitor" };
  var CARD_ART = {
    \u6740: { src: "sha" },
    \u95EA: { src: "shan" },
    \u6843: { src: "tao" },
    \u51B3\u6597: { src: "duel" },
    \u8FC7\u6CB3\u62C6\u6865: { src: "bridge" },
    \u987A\u624B\u7275\u7F8A: { src: "sheep" },
    \u4E07\u7BAD\u9F50\u53D1: { src: "arrows" },
    \u5357\u86EE\u5165\u4FB5: { src: "barbarians" },
    \u6843\u56ED\u7ED3\u4E49: { src: "oath" },
    \u4E94\u8C37\u4E30\u767B: { src: "harvest" },
    \u65E0\u4E2D\u751F\u6709: { src: "creation" },
    \u501F\u5200\u6740\u4EBA: { src: "duel", filter: "sepia(.35) hue-rotate(-18deg) saturate(.9)" },
    \u65E0\u61C8\u53EF\u51FB: { src: "nullify" },
    \u95EA\u7535: { src: "lightning" },
    \u4E50\u4E0D\u601D\u8700: { src: "indulgence" },
    \u8BF8\u845B\u8FDE\u5F29: { src: "bow" },
    \u5BD2\u51B0\u5251: { src: "sword", filter: "hue-rotate(160deg) brightness(1.18) saturate(.75)" },
    \u9752\u91ED\u5251: { src: "sword", filter: "hue-rotate(200deg) brightness(.9) saturate(1.15)" },
    \u96CC\u96C4\u53CC\u80A1\u5251: { src: "sword", filter: "sepia(.3) hue-rotate(-25deg)" },
    \u9752\u9F99\u5043\u6708\u5200: { src: "polearm" },
    \u4E08\u516B\u86C7\u77DB: { src: "polearm", filter: "hue-rotate(35deg) saturate(.9)" },
    \u8D2F\u77F3\u65A7: { src: "polearm", filter: "grayscale(.25) contrast(1.12)" },
    \u65B9\u5929\u753B\u621F: { src: "polearm", filter: "hue-rotate(-20deg) brightness(1.08)" },
    \u9E92\u9E9F\u5F13: { src: "bow", filter: "hue-rotate(25deg) saturate(1.1)" },
    \u516B\u5366\u9635: { src: "armor", filter: "hue-rotate(45deg)" },
    \u4EC1\u738B\u76FE: { src: "armor", filter: "hue-rotate(-45deg) saturate(1.15)" },
    \u7684\u5362: { src: "horse-dark", filter: "grayscale(1) brightness(1.55) contrast(.9)" },
    \u7EDD\u5F71: { src: "horse-dark" },
    \u722A\u9EC4\u98DE\u7535: { src: "horse-red", filter: "hue-rotate(25deg) brightness(1.15) saturate(.9)" },
    \u8D64\u5154: { src: "horse-red" },
    \u5927\u5B9B: { src: "horse-dark", filter: "sepia(.35) brightness(1.12)" },
    \u7D2B\u9A8D: { src: "horse-red", filter: "hue-rotate(265deg) saturate(.75) brightness(1.05)" }
  };
  var OFFICIAL_ART_ROOT = "./assets/art/official";
  var officialCards = /* @__PURE__ */ new Set();
  var officialBig = /* @__PURE__ */ new Set();
  var officialGenerals = /* @__PURE__ */ new Set();
  var officialAvatars = /* @__PURE__ */ new Set();
  var officialPreloaded = false;
  function officialPath(name, big) {
    return `${OFFICIAL_ART_ROOT}/${big ? "big" : "card"}/${encodeURIComponent(name)}.webp`;
  }
  function officialGeneralPath(name, avatar) {
    return `${OFFICIAL_ART_ROOT}/${avatar ? "general-avatar" : "general"}/${encodeURIComponent(name)}.webp`;
  }
  function heroArtSrc(name, kingdom, preferCard) {
    if (name) {
      if (preferCard && officialGenerals.has(name)) return officialGeneralPath(name, false);
      if (officialAvatars.has(name)) return officialGeneralPath(name, true);
    }
    return `./assets/art/hero-${kingdom}.webp`;
  }
  function preloadOfficialArt() {
    if (officialPreloaded || officialCards.size === 0) return;
    officialPreloaded = true;
    for (const name of Object.keys(CARD_ART)) {
      if (!officialCards.has(name)) continue;
      const img = new Image();
      img.src = officialPath(name, false);
      if (officialBig.has(name)) {
        const big = new Image();
        big.src = officialPath(name, true);
      }
    }
  }
  function loadOfficialArt() {
    fetch(`${OFFICIAL_ART_ROOT}/manifest.json`, { cache: "no-cache" }).then((res) => res.ok ? res.json() : null).then((manifest) => {
      if (!manifest) return;
      officialCards = new Set(manifest.cards ?? []);
      officialBig = new Set(manifest.big ?? []);
      officialGenerals = new Set(manifest.generals ?? []);
      officialAvatars = new Set(manifest.avatars ?? []);
      preloadOfficialArt();
      if (room && view) render();
    }).catch(() => {
    });
  }
  var cardArtPrimed = false;
  function primeCardArt() {
    if (cardArtPrimed) return;
    cardArtPrimed = true;
    preloadOfficialArt();
    for (const art of Object.values(CARD_ART)) {
      const img = new Image();
      img.src = `./assets/art/cards/${art.src}.webp`;
    }
  }
  var CARD_SOUND = {
    \u6740: "sha",
    \u95EA: "shan",
    \u6843: "tao",
    \u51B3\u6597: "duel",
    \u8FC7\u6CB3\u62C6\u6865: "dismantle",
    \u987A\u624B\u7275\u7F8A: "steal",
    \u4E07\u7BAD\u9F50\u53D1: "arrows",
    \u5357\u86EE\u5165\u4FB5: "barbarians",
    \u6843\u56ED\u7ED3\u4E49: "oath",
    \u4E94\u8C37\u4E30\u767B: "harvest",
    \u65E0\u4E2D\u751F\u6709: "creation",
    \u501F\u5200\u6740\u4EBA: "duel",
    \u65E0\u61C8\u53EF\u51FB: "nullify",
    \u95EA\u7535: "lightning",
    \u4E50\u4E0D\u601D\u8700: "indulgence"
  };
  var ws = null;
  var profile = null;
  var identityState = "pending";
  var deviceId = getDeviceId();
  var room = null;
  var view = null;
  var joinedCode = localStorage.getItem("sgs.room") ?? "";
  var pendingRoom = (new URLSearchParams(location.search).get("room") ?? "").trim().toUpperCase();
  var aiParam = new URLSearchParams(location.search).get("ai");
  var pendingAi = aiParam !== null && aiParam !== "0";
  var settingsOpen = false;
  var reconnectTimer = null;
  var manualClose = false;
  var countdownEnabled = localStorage.getItem("sgs.countdown") !== "0";
  var countdownReqId = -1;
  var countdownDeadline = null;
  var countdownUnlimited = false;
  var countdownSyncedRoom = "";
  function getDeviceId() {
    let id = localStorage.getItem("sgs.device") ?? "";
    if (!id) {
      const m = document.cookie.match(/(?:^|;\s*)sgs_device=([^;]+)/);
      if (m) id = decodeURIComponent(m[1]);
    }
    if (!/^[A-Za-z0-9_-]{6,64}$/.test(id)) {
      id = (crypto.randomUUID?.() ?? `dev-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`).replace(
        /[^A-Za-z0-9_-]/g,
        ""
      );
    }
    localStorage.setItem("sgs.device", id);
    document.cookie = `sgs_device=${encodeURIComponent(id)}; max-age=63072000; path=/; samesite=lax`;
    return id;
  }
  function inviteUrl(code) {
    return `${location.origin}${location.pathname}?room=${encodeURIComponent(code)}`;
  }
  async function copyText(text, okMsg) {
    try {
      await navigator.clipboard.writeText(text);
      toast(okMsg);
    } catch {
      toast(text);
    }
  }
  var busyButtons = /* @__PURE__ */ new Map();
  function busyButton(btn, label, ms = 4e3) {
    if (!btn || busyButtons.has(btn) || btn.disabled) return;
    busyButtons.set(btn, btn.textContent ?? "");
    btn.dataset.busy = "1";
    btn.disabled = true;
    btn.textContent = label;
    window.setTimeout(() => releaseBusy(btn), ms);
  }
  function releaseBusy(btn) {
    const old = busyButtons.get(btn);
    if (old === void 0) return;
    busyButtons.delete(btn);
    if (!document.body.contains(btn)) return;
    delete btn.dataset.busy;
    btn.disabled = false;
    btn.textContent = old;
  }
  function releaseAllBusy() {
    for (const btn of [...busyButtons.keys()]) releaseBusy(btn);
  }
  var lastReqId = -1;
  var selectedCardId = null;
  var selectedAsName = null;
  var selectedTargets = [];
  var selectedCardIds = /* @__PURE__ */ new Set();
  var toastTimer = null;
  var lastEventId = 0;
  var eventQueue = [];
  var eventBusy = false;
  var stageTimer = null;
  var freshGame = false;
  var eventsPrimed = false;
  var ackedCursor = -1;
  var latestView = null;
  var pendingAction = false;
  var hpPreview = /* @__PURE__ */ new Map();
  function hpOf(p) {
    const o = hpPreview.get(p.id);
    return o ?? { hp: p.hp, max: p.maxHp };
  }
  function applyHpPreview(id, hp, max) {
    hpPreview.set(id, { hp, max });
    const node = playerNode(id);
    if (!node) return;
    node.querySelectorAll(".hp-dot").forEach((d, i) => d.classList.toggle("on", i < hp));
    const num = node.querySelector(".hp-num");
    if (num) num.textContent = `${Math.max(0, hp)}/${max}`;
  }
  function send(msg) {
    if (msg.t === "action") {
      pendingAction = true;
      render();
      window.setTimeout(() => {
        if (pendingAction && latestView === view) {
          pendingAction = false;
          renderAction();
        }
      }, 8e3);
    }
    if (ws && ws.readyState === WebSocket.OPEN) ws.send(JSON.stringify(msg));
  }
  function myPid() {
    return profile?.id ?? "";
  }
  function isHostMe() {
    return !!room && room.hostId === myPid();
  }
  function sleep(ms) {
    return new Promise((r) => window.setTimeout(r, ms));
  }
  function playerName(id) {
    if (!id) return "";
    return view?.players.find((p) => p.id === id)?.name ?? "?";
  }
  function playerNode(id) {
    if (!id) return null;
    return document.querySelector(`[data-pid="${id}"]`);
  }
  function floatOn(id, text, cls) {
    const node = playerNode(id);
    const table = $("#table");
    const fx = $("#fx");
    if (!node || !table || !fx) return;
    const nr = node.getBoundingClientRect();
    const tr = table.getBoundingClientRect();
    const el = h("span", { className: `float ${cls}`, textContent: text });
    el.style.left = `${nr.left - tr.left + nr.width / 2}px`;
    el.style.top = `${nr.top - tr.top + 10}px`;
    fx.append(el);
    window.setTimeout(() => el.remove(), 1e3);
  }
  function seatBox(id) {
    const node = playerNode(id);
    const table = $("#table");
    if (!node || !table) return null;
    const nr = node.getBoundingClientRect();
    const tr = table.getBoundingClientRect();
    return { x: nr.left - tr.left, y: nr.top - tr.top, w: nr.width, h: nr.height };
  }
  function ringSeat(id, tone, ms = 1200) {
    const box = seatBox(id);
    const fx = $("#fx");
    if (!box || !fx) return;
    const el = h("div", { className: tone === "gold" ? "ring" : `ring ${tone}` });
    el.style.left = `${box.x - 4}px`;
    el.style.top = `${box.y - 4}px`;
    el.style.width = `${box.w + 8}px`;
    el.style.height = `${box.h + 8}px`;
    fx.append(el);
    window.setTimeout(() => el.remove(), ms);
  }
  function drawArrow(fromId, toId, ms = 1200) {
    const a = seatBox(fromId);
    const b = seatBox(toId);
    const fx = $("#fx");
    if (!a || !b || !fx) return;
    const x1 = a.x + a.w / 2;
    const y1 = a.y + a.h / 2;
    const x2 = b.x + b.w / 2;
    const y2 = b.y + b.h / 2;
    const el = h("div", { className: "arrow" });
    el.style.left = `${x1}px`;
    el.style.top = `${y1}px`;
    el.style.width = `${Math.hypot(x2 - x1, y2 - y1)}px`;
    el.style.transform = `rotate(${Math.atan2(y2 - y1, x2 - x1)}rad)`;
    fx.append(el);
    window.setTimeout(() => el.remove(), ms);
  }
  function bigCard(card) {
    const el = cardEl(card);
    el.classList.add("stage-card");
    const img = el.querySelector(".official-face");
    if (img && officialBig.has(card.name)) {
      img.onerror = () => {
        img.onerror = null;
        img.src = officialPath(card.name, false);
      };
      img.src = officialPath(card.name, true);
    }
    return el.outerHTML;
  }
  function midCard(card) {
    const el = cardEl(card, "small");
    el.classList.add("stage-mid");
    return el.outerHTML;
  }
  function showStage(html, ms, opts = {}) {
    const el = $("#stage");
    const table = $("#table");
    if (!el || !table) return;
    if (stageTimer) window.clearTimeout(stageTimer);
    el.innerHTML = html;
    el.classList.remove("hidden");
    table.classList.add("staging");
    const inner = el.firstElementChild;
    if (inner && opts.fly && opts.originId) {
      const box = seatBox(opts.originId);
      if (box) {
        const tr = table.getBoundingClientRect();
        inner.style.setProperty("--sx", `${box.x + box.w / 2 - tr.width / 2}px`);
        inner.style.setProperty("--sy", `${box.y + box.h / 2 - tr.height / 2}px`);
        inner.classList.add("from-seat");
      }
    }
    stageTimer = window.setTimeout(() => {
      el.classList.add("hidden");
      el.innerHTML = "";
      table.classList.remove("staging");
      stageTimer = null;
    }, ms);
  }
  function resetEventLayer() {
    lastEventId = 0;
    eventQueue = [];
    eventBusy = false;
    freshGame = true;
    eventsPrimed = false;
    ackedCursor = -1;
    latestView = null;
    pendingAction = false;
    countdownReqId = -1;
    countdownDeadline = null;
    countdownUnlimited = false;
    hpPreview.clear();
    if (stageTimer) window.clearTimeout(stageTimer);
    stageTimer = null;
    const st = $("#stage");
    if (st) {
      st.classList.add("hidden");
      st.innerHTML = "";
    }
    $("#table")?.classList.remove("staging");
  }
  function syncCountdown(v) {
    const env = v.request;
    if (!env) {
      countdownReqId = -1;
      countdownDeadline = null;
      countdownUnlimited = false;
      return;
    }
    countdownReqId = env.id;
    countdownUnlimited = env.expiresInMs === null;
    countdownDeadline = env.expiresInMs === null ? null : Date.now() + env.expiresInMs;
  }
  function countdownText() {
    if (countdownUnlimited) return "\u4E0D\u9650\u65F6";
    if (countdownDeadline === null) return "";
    const left = Math.max(0, countdownDeadline - Date.now());
    return `\u5269\u4F59 ${Math.ceil(left / 1e3)} \u79D2`;
  }
  function countdownEl() {
    const el = h("span", {
      className: "countdown",
      title: countdownUnlimited ? "\u5DF2\u5173\u95ED\u5012\u8BA1\u65F6\uFF0C\u64CD\u4F5C\u4E0D\u9650\u65F6" : "\u672C\u6B21\u64CD\u4F5C\u5269\u4F59\u65F6\u95F4"
    });
    el.dataset.countdown = "1";
    return el;
  }
  function updateCountdowns() {
    const nodes = document.querySelectorAll("[data-countdown]");
    if (!nodes.length) return;
    const active = !!view?.request && countdownReqId === view.request.id;
    const text = active ? countdownText() : "";
    const urgent = active && !countdownUnlimited && countdownDeadline !== null && countdownDeadline - Date.now() <= 1e4;
    for (const node of Array.from(nodes)) {
      node.textContent = text;
      node.classList.toggle("off", active && countdownUnlimited);
      node.classList.toggle("urgent", urgent);
    }
  }
  window.setInterval(updateCountdowns, 250);
  function ackAnimations(cursor) {
    if (!Number.isFinite(cursor) || cursor <= ackedCursor) return;
    ackedCursor = cursor;
    send({ t: "animDone", id: cursor });
  }
  function maybeAdoptView() {
    if (!latestView) return;
    if (eventBusy || eventQueue.length > 0) return;
    if (view !== latestView) {
      view = latestView;
      pendingAction = false;
      hpPreview.clear();
    }
  }
  function handleIncomingView(v) {
    latestView = v;
    const evs = v.events ?? [];
    let skipHistory = false;
    if (!eventsPrimed) {
      eventsPrimed = true;
      if (!freshGame) {
        lastEventId = evs.length > 0 ? evs[evs.length - 1].id : 0;
        skipHistory = true;
      }
    }
    if (skipHistory) {
      maybeAdoptView();
      ackAnimations(v.eventCursor);
      return;
    }
    const fresh = evs.filter((e) => e.id > lastEventId);
    if (fresh.length > 0) {
      lastEventId = fresh[fresh.length - 1].id;
      if (freshGame) freshGame = false;
      eventQueue.push(...fresh);
      void pumpEvents();
      return;
    }
    maybeAdoptView();
    if (!eventBusy && eventQueue.length === 0) ackAnimations(v.eventCursor);
  }
  async function pumpEvents() {
    if (eventBusy) return;
    eventBusy = true;
    try {
      while (eventQueue.length > 0) {
        const ev = eventQueue.shift();
        const ms = applyEvent(ev);
        await sleep(ms);
      }
    } catch (e) {
      console.error("\u52A8\u753B\u64AD\u653E\u5931\u8D25", e);
      eventQueue = [];
    } finally {
      eventBusy = false;
      maybeAdoptView();
      render();
      if (latestView) ackAnimations(latestView.eventCursor);
    }
  }
  function applyEvent(ev) {
    const name = playerName(ev.playerId);
    const p = ev.playerId ? view?.players.find((x) => x.id === ev.playerId) : void 0;
    const maxHp = p?.maxHp ?? 0;
    const playedSound = (cardName, card) => {
      if (card?.type === "equip") return card.slot === "armor" ? "armor" : card.slot?.startsWith("horse") ? "horse" : "weapon";
      return CARD_SOUND[cardName] ?? "card";
    };
    switch (ev.t) {
      case "turn": {
        const ms = 1600;
        playSound("turn");
        ringSeat(ev.playerId, "gold", ms);
        showStage(`<div class="stage-turn">${esc(name)} \u7684\u56DE\u5408</div>`, ms);
        return ms;
      }
      case "play": {
        const ms = 2200;
        playSound(playedSound(ev.name, ev.card));
        ringSeat(ev.playerId, "gold", ms);
        for (const t of ev.targets) {
          if (t === ev.playerId) continue;
          drawArrow(ev.playerId, t, ms);
          ringSeat(t, "gold", ms);
        }
        const targets = ev.targets.map(playerName).filter(Boolean).join("\u3001");
        const card = ev.card ? bigCard(ev.card) : "";
        showStage(
          `<div class="stage-inner">${card}<div class="stage-who">${esc(name)}</div><div class="stage-text">\u4F7F\u7528 <b>\u3010${esc(
            ev.name
          )}\u3011</b>${targets ? ` <span class="stage-sub">\u2192 ${esc(targets)}</span>` : ""}</div></div>`,
          ms,
          { originId: ev.playerId, fly: true }
        );
        return ms;
      }
      case "respond": {
        const ms = 1500;
        playSound(playedSound(ev.name, ev.card));
        ringSeat(ev.playerId, "gold", ms);
        const card = ev.card ? bigCard(ev.card) : "";
        showStage(
          `<div class="stage-inner">${card}<div class="stage-text">${esc(name)} \u6253\u51FA <b>\u3010${esc(ev.name)}\u3011</b></div></div>`,
          ms,
          { originId: ev.playerId, fly: true }
        );
        return ms;
      }
      case "judge": {
        const ms = 2100;
        playSound("judge");
        ringSeat(ev.playerId, "gold", ms);
        const card = ev.card ? bigCard(ev.card) : "";
        showStage(
          `<div class="stage-inner">${card}<div class="stage-who">${esc(name)}</div><div class="stage-text">\u5224\u5B9A <b>${ev.card ? cardLabel(ev.card) : "\u65E0\u724C"}</b></div><div class="stage-sub">${esc(ev.reason)}</div></div>`,
          ms
        );
        return ms;
      }
      case "damage": {
        const ms = 1400;
        playSound("damage");
        ringSeat(ev.playerId, "red", ms);
        floatOn(ev.playerId, `-${ev.amount}`, "dmg");
        applyHpPreview(ev.playerId, ev.hp, maxHp);
        showStage(
          `<div class="stage-inner"><div class="stage-big dmg">-${ev.amount}</div><div class="stage-text">${esc(name)} ${ev.loseHp ? "\u5931\u53BB" : "\u53D7\u5230"} <b>${ev.amount}</b> \u70B9${ev.loseHp ? "\u4F53\u529B" : "\u4F24\u5BB3"}</div><div class="stage-sub">\u4F53\u529B ${ev.hp}${maxHp ? `/${maxHp}` : ""}</div></div>`,
          ms
        );
        return ms;
      }
      case "heal": {
        const ms = 1300;
        playSound("heal");
        ringSeat(ev.playerId, "green", ms);
        floatOn(ev.playerId, `+${ev.amount}`, "heal");
        applyHpPreview(ev.playerId, ev.hp, maxHp);
        showStage(
          `<div class="stage-inner"><div class="stage-big heal">+${ev.amount}</div><div class="stage-text">${esc(
            name
          )} \u56DE\u590D <b>${ev.amount}</b> \u70B9\u4F53\u529B</div><div class="stage-sub">\u4F53\u529B ${ev.hp}${maxHp ? `/${maxHp}` : ""}</div></div>`,
          ms
        );
        return ms;
      }
      case "draw": {
        const ms = 800;
        playSound("draw");
        ringSeat(ev.playerId, "gold", ms);
        floatOn(ev.playerId, `+${ev.count} \u5F20`, "draw");
        showStage(
          `<div class="stage-inner"><div class="stage-big draw">+${ev.count}</div><div class="stage-text">${esc(
            name
          )} \u6478 <b>${ev.count}</b> \u5F20\u724C</div></div>`,
          ms
        );
        return ms;
      }
      case "skill": {
        const ms = 1400;
        playSound("skill");
        ringSeat(ev.playerId, "gold", ms);
        showStage(
          `<div class="stage-inner"><div class="stage-text">${esc(name)} \u53D1\u52A8 <b>\u3010${esc(ev.name)}\u3011</b></div></div>`,
          ms
        );
        return ms;
      }
      case "dying": {
        const ms = 2e3;
        playSound("damage");
        ringSeat(ev.playerId, "red", ms);
        floatOn(ev.playerId, "\u6FD2\u6B7B!", "dying");
        showStage(
          `<div class="stage-turn" style="color:#ff6b64;border-color:rgba(224,87,79,.65)">${esc(name)} \u6FD2\u6B7B\uFF01</div>`,
          ms
        );
        return ms;
      }
      case "death": {
        const ms = 2e3;
        playSound("death");
        ringSeat(ev.playerId, "gray", ms);
        showStage(`<div class="stage-turn" style="color:#c9b48c">${esc(name)} \u9635\u4EA1</div>`, ms);
        return ms;
      }
      case "equip": {
        const ms = 1700;
        playSound(playedSound(ev.card.name, ev.card));
        ringSeat(ev.playerId, "gold", ms);
        showStage(
          `<div class="stage-inner">${bigCard(ev.card)}<div class="stage-text">${esc(name)} \u88C5\u5907 <b>\u3010${esc(
            ev.card.name
          )}\u3011</b></div></div>`,
          ms,
          { originId: ev.playerId, fly: true }
        );
        return ms;
      }
      case "discard": {
        const ms = 2e3;
        playSound("card");
        ringSeat(ev.playerId, "gold", ms);
        const cards = ev.cards.slice(0, 4).map((c) => midCard(c)).join("");
        showStage(
          `<div class="stage-inner"><div class="stage-cards">${cards}</div><div class="stage-text">${esc(
            name
          )} \u5F03\u7F6E <b>${ev.cards.length}</b> \u5F20\u724C</div></div>`,
          ms
        );
        return ms;
      }
      case "gain": {
        const ms = 1700;
        playSound("draw");
        ringSeat(ev.playerId, "gold", ms);
        const card = ev.card ? bigCard(ev.card) : "";
        showStage(
          `<div class="stage-inner">${card}<div class="stage-text">${esc(name)} \u83B7\u5F97 ${ev.card ? `<b>\u3010${esc(ev.card.name)}\u3011</b>` : `<b>${ev.count ?? 1}</b> \u5F20\u724C`}</div></div>`,
          ms
        );
        return ms;
      }
      case "note": {
        const ms = 1600;
        if (ev.playerId) ringSeat(ev.playerId, ev.tone === "damage" ? "red" : "gold", ms);
        showStage(`<div class="stage-inner"><div class="stage-text">${esc(ev.text)}</div></div>`, ms);
        return ms;
      }
    }
    return 800;
  }
  function toast(text) {
    const t = $("#toast");
    t.textContent = text;
    t.classList.remove("hidden");
    if (toastTimer) window.clearTimeout(toastTimer);
    toastTimer = window.setTimeout(() => t.classList.add("hidden"), 3200);
  }
  function connect() {
    const proto = location.protocol === "https:" ? "wss" : "ws";
    ws = new WebSocket(`${proto}://${location.host}/ws`);
    ws.addEventListener("open", () => {
      countdownSyncedRoom = "";
      send({ t: "hello", deviceId });
      render();
    });
    ws.addEventListener("message", (ev) => {
      let msg;
      try {
        msg = JSON.parse(String(ev.data));
      } catch {
        return;
      }
      onMessage(msg);
    });
    ws.addEventListener("close", () => {
      room = null;
      render();
      if (manualClose) return;
      toast("\u8FDE\u63A5\u5DF2\u65AD\u5F00\uFF0C\u6B63\u5728\u91CD\u8FDE\u2026");
      if (reconnectTimer) window.clearTimeout(reconnectTimer);
      reconnectTimer = window.setTimeout(connect, 1500);
    });
  }
  function onMessage(msg) {
    switch (msg.t) {
      case "welcome":
        profile = msg.user;
        identityState = "ready";
        if (pendingAi) {
          pendingAi = false;
          history.replaceState(null, "", location.pathname);
          send({ t: "createBotRoom", maxPlayers: 5 });
        } else if (pendingRoom) {
          send({ t: "joinRoom", code: pendingRoom });
        } else if (joinedCode) {
          send({ t: "joinRoom", code: joinedCode });
        }
        break;
      case "loginRequired":
        profile = null;
        identityState = "login";
        room = null;
        view = null;
        joinedCode = "";
        localStorage.removeItem("sgs.room");
        settingsOpen = false;
        $("#screen-home").dataset.mode = "";
        break;
      case "loggedOut":
        profile = null;
        identityState = "login";
        room = null;
        view = null;
        joinedCode = "";
        localStorage.removeItem("sgs.room");
        settingsOpen = false;
        $("#screen-home").dataset.mode = "";
        resetEventLayer();
        toast("\u5DF2\u9000\u51FA\u767B\u5F55");
        break;
      case "profile":
        profile = msg.user;
        if (settingsOpen) toast("\u5DF2\u4FDD\u5B58");
        break;
      case "room":
        room = msg.room;
        joinedCode = room.code;
        localStorage.setItem("sgs.room", joinedCode);
        if (countdownSyncedRoom !== room.code) {
          countdownSyncedRoom = room.code;
          send({ t: "countdown", enabled: countdownEnabled });
        }
        if (pendingRoom && room.code === pendingRoom) {
          pendingRoom = "";
          history.replaceState(null, "", location.pathname);
        }
        if (room.state === "lobby") {
          view = null;
          resetEventLayer();
        }
        break;
      case "game": {
        handleIncomingView(msg.view);
        syncCountdown(msg.view);
        const rid = msg.view.request?.id ?? -1;
        if (rid !== lastReqId) {
          lastReqId = rid;
          selectedCardId = null;
          selectedAsName = null;
          selectedTargets = [];
          selectedCardIds = /* @__PURE__ */ new Set();
        }
        break;
      }
      case "left":
        room = null;
        view = null;
        joinedCode = "";
        localStorage.removeItem("sgs.room");
        resetEventLayer();
        break;
      case "error":
        releaseAllBusy();
        toast(msg.message);
        break;
    }
    render();
  }
  function render() {
    const inGame = !!room && room.state !== "lobby";
    $("#screen-home").classList.toggle("hidden", inGame);
    $("#screen-game").classList.toggle("hidden", !inGame);
    if (!inGame) {
      if (room) renderLobby();
      else renderHome();
      renderOverlay();
      return;
    }
    primeCardArt();
    renderTopbar();
    renderMe();
    renderSeats();
    renderCenter();
    renderAction();
    renderOverlay();
    updateCountdowns();
  }
  function renderHome() {
    const box = $("#screen-home");
    if (identityState === "pending") {
      box.dataset.mode = "pending";
      box.innerHTML = "";
      box.append(
        h(
          "div",
          { className: "home-box" },
          h("h1", { className: "home-title", textContent: "\u4E09\u56FD\u6740" }),
          h("div", { className: "home-sub", textContent: "\u6B63\u5728\u8FDB\u5165\u2026" })
        )
      );
      return;
    }
    if (identityState === "login") {
      if (box.dataset.mode === "login") return;
      box.dataset.mode = "login";
      box.innerHTML = "";
      const input = h("input", {
        id: "login-input",
        maxLength: 24,
        placeholder: "\u7528\u6237\u540D\uFF08\u552F\u4E00ID\uFF0C2~24 \u4F4D\uFF09",
        autocomplete: "off",
        spellcheck: "false"
      });
      const err2 = h("div", { className: "err" });
      let enterBtn = null;
      const submit = () => {
        const username = input.value.trim();
        if (!username) {
          err2.textContent = "\u8BF7\u8F93\u5165\u7528\u6237\u540D";
          return;
        }
        err2.textContent = "";
        busyButton(enterBtn, "\u8FDB\u5165\u4E2D\u2026", 5e3);
        send({ t: "login", username });
      };
      input.addEventListener("keydown", (e) => {
        if (e.key === "Enter") submit();
      });
      enterBtn = h("button", {
        className: "btn primary login-btn",
        textContent: "\u8FDB\u5165",
        onclick: submit
      });
      box.append(
        h(
          "div",
          { className: "home-box" },
          h("h1", { className: "home-title", textContent: "\u4E09\u56FD\u6740" }),
          h("div", { className: "home-sub", textContent: "\u8FD9\u53F0\u8BBE\u5907\u7B2C\u4E00\u6B21\u6765\uFF0C\u5148\u8D77\u4E2A\u7528\u6237\u540D" }),
          h("div", { className: "field" }, h("label", { textContent: "\u7528\u6237\u540D" }), input),
          err2,
          enterBtn,
          h(
            "div",
            { className: "home-tip" },
            "\u7528\u6237\u540D\u5C31\u662F\u4F60\u7684\u552F\u4E00ID\uFF0C\u5C55\u793A\u540D\u9ED8\u8BA4\u4E0E\u5B83\u76F8\u540C\uFF0C\u8FDB\u5165\u540E\u53EF\u5728\u8BBE\u7F6E\u91CC\u4FEE\u6539\u3002",
            h("br"),
            "\u540C\u4E00\u8BBE\u5907\u4E0B\u6B21\u4F1A\u81EA\u52A8\u8FDB\u5165\u8FD9\u4E2A\u7528\u6237\uFF1B\u65E0\u9700\u5BC6\u7801\u3002"
          )
        )
      );
      window.setTimeout(() => input.focus(), 10);
      return;
    }
    if (box.dataset.mode === "home" && box.contains(document.activeElement)) return;
    box.dataset.mode = "home";
    box.innerHTML = "";
    const me = profile;
    const codeInput = h("input", {
      id: "code-input",
      maxLength: 6,
      placeholder: "4 \u4F4D\u623F\u95F4\u53F7",
      value: pendingRoom
    });
    const err = h("div", { className: "err" });
    const aiBtn = h("button", {
      className: "btn primary ai-btn",
      textContent: "\u4EBA\u673A 5 \u4EBA\u5C40\uFF08\u4F60 + 4 \u4E2A\u7535\u8111\uFF09",
      onclick: (e) => {
        busyButton(e.currentTarget, "\u521B\u5EFA\u4E2D\u2026", 5e3);
        send({ t: "createBotRoom", maxPlayers: 5 });
      }
    });
    const joinBtn = h("button", {
      className: "btn",
      textContent: "\u52A0\u5165",
      onclick: (e) => {
        const code = codeInput.value.trim().toUpperCase();
        if (!code) {
          err.textContent = "\u8BF7\u8F93\u5165\u623F\u95F4\u53F7";
          return;
        }
        err.textContent = "";
        busyButton(e.currentTarget, "\u52A0\u5165\u4E2D\u2026");
        send({ t: "joinRoom", code });
      }
    });
    codeInput.addEventListener("keydown", (e) => {
      if (e.key === "Enter") joinBtn.click();
    });
    const createGrid = h("div", { className: "create-grid" });
    for (const n of [5, 6, 7, 8]) {
      createGrid.append(
        h("button", {
          className: "btn create-btn",
          textContent: `${n} \u4EBA\u623F`,
          title: `\u521B\u5EFA\u4E00\u4E2A ${n} \u4EBA\u623F\u95F4`,
          onclick: (e) => {
            err.textContent = "";
            busyButton(e.currentTarget, "\u521B\u5EFA\u4E2D\u2026");
            send({ t: "createRoom", maxPlayers: n });
          }
        })
      );
    }
    box.append(
      h(
        "div",
        { className: "home-box" },
        h("h1", { className: "home-title", textContent: "\u4E09\u56FD\u6740" }),
        h("div", { className: "home-sub", textContent: "\u6807\u51C6\u5305\u8EAB\u4EFD\u573A \xB7 \u5C40\u57DF\u7F51\u8054\u673A" }),
        h(
          "div",
          { className: "profile-card" },
          h(
            "div",
            { className: "profile-main" },
            h("div", { className: "profile-name", textContent: me.name }),
            h("div", { className: "profile-id", textContent: `@${me.id}` })
          ),
          h("button", { className: "btn small", textContent: "\u8BBE\u7F6E", onclick: openSettings })
        ),
        aiBtn,
        h("div", { className: "home-section-title", textContent: "\u521B\u5EFA\u8054\u673A\u623F\u95F4" }),
        createGrid,
        h("div", { className: "home-section-title", textContent: "\u52A0\u5165\u623F\u95F4" }),
        h("div", { className: "join-row" }, codeInput, joinBtn),
        err,
        h(
          "div",
          { className: "home-tip" },
          "\u4EBA\u673A\u5C40\u76F4\u63A5\u5F00\u5C40\uFF1B\u8054\u673A\u623F\u95F4\u521B\u5EFA\u540E\u628A\u9080\u8BF7\u94FE\u63A5\u53D1\u7ED9\u670B\u53CB\uFF0C\u6253\u5F00\u5373\u81EA\u52A8\u52A0\u5165\u3002",
          h("br"),
          "5~8 \u4EBA\u8EAB\u4EFD\u573A\uFF0C\u8EAB\u4EFD\u4E0E\u6B66\u5C06\u968F\u673A\uFF0C\u4E3B\u516C\u9996\u56DE\u5408\u3002"
        )
      )
    );
  }
  function renderLobby() {
    const box = $("#screen-home");
    box.dataset.mode = "lobby";
    box.innerHTML = "";
    if (!room) return;
    const isHost = isHostMe();
    const hostId = room.hostId;
    const link = inviteUrl(room.code);
    const copyBtn = h("button", {
      className: "btn small",
      textContent: "\u590D\u5236\u9080\u8BF7\u94FE\u63A5",
      onclick: () => void copyText(link, "\u9080\u8BF7\u94FE\u63A5\u5DF2\u590D\u5236")
    });
    const list = h("div", { className: "player-list" });
    room.players.forEach((p) => {
      list.append(
        h(
          "div",
          { className: "player-row" },
          h("span", { className: "seatno", textContent: `${p.seat + 1}` }),
          h("span", { className: "pname", textContent: p.name }),
          h("span", { className: "pid", textContent: `@${p.id}` }),
          p.id === hostId ? h("span", { className: "tag", textContent: "\u623F\u4E3B" }) : null,
          !p.connected ? h("span", { className: "offline", textContent: "\u79BB\u7EBF" }) : null,
          p.id === myPid() ? h("span", { className: "tag", textContent: "\u4F60" }) : null
        )
      );
    });
    const canStart = room.players.length >= 5 && room.players.length <= room.maxPlayers;
    const startBtn = h("button", {
      className: "btn primary",
      textContent: canStart ? "\u5F00\u59CB\u6E38\u620F" : `\u8FD8\u5DEE ${Math.max(0, 5 - room.players.length)} \u4EBA`,
      disabled: !canStart || !isHost,
      onclick: (e) => {
        busyButton(e.currentTarget, "\u5F00\u59CB\u4E2D\u2026", 6e3);
        send({ t: "start" });
      }
    });
    const leaveBtn = h("button", {
      className: "btn ghost",
      textContent: "\u79BB\u5F00",
      onclick: () => {
        send({ t: "leave" });
        joinedCode = "";
        localStorage.removeItem("sgs.room");
        room = null;
        render();
      }
    });
    box.append(
      h(
        "div",
        { className: "home-box lobby-box" },
        h("div", { className: "room-code-label", textContent: "\u623F\u95F4\u53F7" }),
        h("div", { className: "room-code", textContent: room.code }),
        h("div", { className: "home-sub", textContent: `${room.players.length} / ${room.maxPlayers} \u4EBA \xB7 \u9700\u8981 5~8 \u4EBA` }),
        h(
          "div",
          { className: "invite-row" },
          h("input", { className: "invite-input", readOnly: true, value: link }),
          copyBtn
        ),
        list,
        h(
          "div",
          { className: "home-row" },
          startBtn,
          leaveBtn,
          h("button", { className: "btn ghost", textContent: "\u8BBE\u7F6E", onclick: openSettings })
        ),
        h(
          "div",
          { className: "home-tip" },
          "\u5F00\u59CB\u540E\u6BCF\u4EBA\u4ECE 3 \u540D\u6B66\u5C06\u4E2D\u9009\u62E9 1 \u540D\uFF0C\u4E3B\u516C\u989D\u5916 +1 \u4F53\u529B\u4E0A\u9650\u3002",
          h("br"),
          "\u628A\u4E0A\u9762\u7684\u9080\u8BF7\u94FE\u63A5\u53D1\u7ED9\u670B\u53CB\uFF0C\u4ED6\u4EEC\u6253\u5F00\u540E\u4F1A\u76F4\u63A5\u8FDB\u5165\u8FD9\u4E2A\u623F\u95F4\u3002"
        )
      )
    );
  }
  function renderTopbar() {
    const bar = $("#topbar");
    bar.innerHTML = "";
    if (!room || !view) return;
    bar.append(
      h("span", { className: "top-code", textContent: `\u623F\u95F4 ${room.code}` }),
      h("span", { className: "top-meta", textContent: `\u7B2C ${view.round} \u8F6E \xB7 ${phaseName(view.phase)}` }),
      h("span", { className: "top-meta", textContent: `\u724C\u5806 ${view.deckCount} \xB7 \u5F03\u724C ${view.discardCount}` }),
      h("span", { className: "top-spacer" }),
      h("span", {
        className: "top-meta",
        textContent: `${profile?.name ?? ""}${view.yourIdentity ? `\uFF08${IDENTITY_LABEL[view.yourIdentity]}\uFF09` : ""}`,
        title: profile ? `@${profile.id}` : ""
      }),
      h("button", {
        className: "btn small",
        textContent: "\u9080\u8BF7",
        title: "\u590D\u5236\u623F\u95F4\u9080\u8BF7\u94FE\u63A5",
        onclick: () => void copyText(inviteUrl(room.code), "\u9080\u8BF7\u94FE\u63A5\u5DF2\u590D\u5236")
      }),
      h("button", {
        className: "btn small ghost",
        textContent: "\u8BBE\u7F6E",
        onclick: openSettings
      }),
      h("button", {
        className: "btn small ghost",
        textContent: "\u79BB\u5F00",
        onclick: () => {
          if (confirm("\u79BB\u5F00\u5F53\u524D\u5BF9\u5C40\uFF1F")) {
            manualClose = false;
            send({ t: "leave" });
            joinedCode = "";
            localStorage.removeItem("sgs.room");
            room = null;
            view = null;
            render();
          }
        }
      })
    );
  }
  function phaseName(p) {
    return { start: "\u5F00\u59CB", judge: "\u5224\u5B9A", draw: "\u6478\u724C", play: "\u51FA\u724C", discard: "\u5F03\u724C", end: "\u7ED3\u675F" }[p] ?? p;
  }
  function renderSeats() {
    const box = $("#seats");
    box.innerHTML = "";
    if (!view) return;
    const me = view.players.find((p) => p.seat === view.yourSeat);
    const mySeat = me?.seat ?? view.yourSeat;
    const n = view.players.length;
    const others = view.players.filter((p) => p.seat !== mySeat);
    const targetable = targetablePlayers();
    const table = $("#table");
    const tableW = table?.clientWidth ?? 1200;
    const tableH = table?.clientHeight ?? 800;
    const meH = $("#me")?.offsetHeight ?? 160;
    const areaH = Math.max(280, tableH - meH - 12);
    const cx = tableW / 2;
    const cy = areaH / 2 + 6;
    const rx = Math.max(130, Math.min(tableW * 0.4, tableW / 2 - 96));
    const ry = Math.max(70, Math.min(areaH * 0.4, areaH / 2 - 60, 300));
    for (const p of others) {
      const d = (p.seat - mySeat + n) % n;
      const angle = (90 + d * 360 / n) * Math.PI / 180;
      const x = cx + rx * Math.cos(angle);
      const y = cy + ry * Math.sin(angle);
      const node = seatEl(p, targetable.has(p.id), selectedTargets.includes(p.id));
      node.style.left = `${x}px`;
      node.style.top = `${y}px`;
      box.append(node);
    }
  }
  function seatEl(p, canTarget, chosen) {
    const cls = ["seat"];
    if (p.isCurrent) cls.push("current");
    if (!p.alive) cls.push("dead");
    if (canTarget) cls.push("targetable");
    if (chosen) cls.push("targetchosen");
    const el = h("div", { className: cls.join(" ") });
    el.dataset.pid = p.id;
    const hero = p.heroName ?? "\u672A\u9009\u5C06";
    const hp = hpOf(p);
    const ident = p.identity ? IDENTITY_LABEL[p.identity] : "?";
    el.append(
      h("img", {
        className: "seat-portrait",
        src: heroArtSrc(p.heroName, p.kingdom, false),
        alt: "",
        draggable: false,
        onerror: (event) => {
          const img = event.currentTarget;
          img.onerror = null;
          img.src = `./assets/art/hero-${p.kingdom}.webp`;
        }
      }),
      h(
        "div",
        { className: "seat-content" },
        h(
          "div",
          { className: "seat-head" },
          h("span", { className: `kingdom ${p.kingdom}`, textContent: KINGDOM_LABEL[p.kingdom] }),
          h("span", { className: "seat-name", textContent: p.name }),
          h("span", { className: `chip ${p.identity ? IDENTITY_CLASS[p.identity] : ""}`, textContent: ident })
        ),
        h("div", { className: "seat-hero", textContent: `${hero}${p.alive ? "" : " \xB7 \u9635\u4EA1"}` }),
        h(
          "div",
          { className: "seat-hp" },
          ...Array.from({ length: Math.max(hp.max, 0) }, (_, i) => h("span", { className: `hp-dot ${i < hp.hp ? "on" : ""}` })),
          h("span", { className: "hp-num", textContent: `${Math.max(0, hp.hp)}/${hp.max}` })
        ),
        h(
          "div",
          { className: "seat-cards" },
          h("span", { className: "handcount", textContent: `\u624B\u724C ${p.handCount}` }),
          !p.connected ? h("span", { className: "offline", textContent: "\u6389\u7EBF" }) : null
        )
      )
    );
    const equips = Object.entries(p.equips).filter(([, c]) => !!c);
    if (equips.length) {
      el.append(
        h(
          "div",
          { className: "seat-equips" },
          ...equips.map(
            ([slot, c]) => h("span", { className: `chip ${cardColor(c) === "red" ? "red" : ""}`, textContent: `${SLOT_PREFIX[slot] ?? ""} ${c.name}` })
          )
        )
      );
    }
    if (p.judgeZone.length) {
      el.append(
        h("div", { className: "seat-equips" }, ...p.judgeZone.map((c) => h("span", { className: "chip warn", textContent: c.name })))
      );
    }
    if (canTarget) {
      el.addEventListener("click", () => toggleTarget(p.id));
    }
    return el;
  }
  function renderCenter() {
    const c = $("#center");
    c.innerHTML = "";
    if (!view) return;
    if (view.winner) {
      c.append(
        h("div", { className: "result-banner" }, h("div", { className: "result-title", textContent: view.winner.text }))
      );
      return;
    }
    const current = view.players.find((p) => p.id === view.currentPlayerId);
    c.append(
      h("div", { className: "center-phase", textContent: phaseName(view.phase) }),
      h("div", { className: "center-sub", textContent: current ? `${current.name} \u7684\u56DE\u5408` : "" }),
      h(
        "div",
        { className: "center-piles" },
        h(
          "span",
          { className: "pile draw-pile" },
          h("img", { src: "./assets/art/card-back.webp", alt: "", draggable: false }),
          `\u724C\u5806 ${view.deckCount}`
        ),
        h("span", { className: "pile", textContent: `\u5F03\u724C ${view.discardCount}` })
      )
    );
  }
  function renderMe() {
    const box = $("#me");
    box.innerHTML = "";
    if (!view) return;
    const me = view.players.find((p) => p.seat === view.yourSeat);
    if (!me) return;
    const info = h("div", { className: "my-info" });
    info.dataset.pid = me.id;
    const hp = hpOf(me);
    info.append(
      h("img", {
        className: "my-portrait",
        src: heroArtSrc(me.heroName, me.kingdom, false),
        alt: me.heroName ?? "",
        draggable: false,
        onerror: (event) => {
          const img = event.currentTarget;
          img.onerror = null;
          img.src = `./assets/art/hero-${me.kingdom}.webp`;
        }
      }),
      h("div", { className: "my-name", textContent: `${me.name}${me.identity ? ` \xB7 ${IDENTITY_LABEL[me.identity]}` : ""}` }),
      h("div", { className: "my-sub", textContent: `${me.heroName ?? ""}\uFF08${KINGDOM_LABEL[me.kingdom]}\uFF09` }),
      h(
        "div",
        { className: "seat-hp" },
        ...Array.from({ length: Math.max(hp.max, 0) }, (_, i) => h("span", { className: `hp-dot ${i < hp.hp ? "on" : ""}` })),
        h("span", { className: "hp-num", textContent: `${Math.max(0, hp.hp)}/${hp.max}` })
      )
    );
    if (view.yourSkills.length) {
      info.append(
        h(
          "div",
          { className: "my-equips" },
          ...view.yourSkills.map((s) => h("span", { className: "chip warn", title: s.desc, textContent: s.name }))
        )
      );
    }
    const equips = Object.entries(me.equips).filter(([, c]) => !!c);
    if (equips.length) {
      info.append(
        h(
          "div",
          { className: "my-equips" },
          ...equips.map(([slot, c]) => h("span", { className: "chip", textContent: `${SLOT_PREFIX[slot] ?? ""} ${c.name}` }))
        )
      );
    }
    if (me.judgeZone.length) {
      info.append(h("div", { className: "my-equips" }, ...me.judgeZone.map((c) => h("span", { className: "chip warn", textContent: c.name }))));
    }
    const hand = h("div", { className: "hand" });
    if (view.yourHand.length === 0) {
      hand.append(h("div", { className: "hand-empty", textContent: "\u624B\u724C\u4E3A\u7A7A" }));
    } else {
      const req = view.request?.request;
      const interactive = !pendingAction && (!latestView || view === latestView);
      for (const card of view.yourHand) {
        const node = cardEl(card);
        let mode = null;
        if (!interactive) mode = null;
        else if (req?.kind === "play" && req.options.some((o) => o.cardId === card.id)) mode = "play";
        else if (req?.kind === "cards" && req.cards.some((c) => c.id === card.id)) mode = "cards";
        else if (req?.kind === "respond" && req.cards.some((c) => c.id === card.id)) mode = "respond";
        if (!mode) {
          node.classList.add("disabled");
          hand.append(node);
          continue;
        }
        node.classList.add("selectable");
        if (mode === "play" && selectedCardId === card.id) node.classList.add("selected");
        if (mode === "cards" && selectedCardIds.has(card.id)) node.classList.add("selected");
        node.addEventListener("click", () => {
          if (mode === "play" && req?.kind === "play") onPickHandCard(card, req);
          else if (mode === "cards" && req?.kind === "cards") toggleCardSel(card.id, req);
          else if (mode === "respond" && req?.kind === "respond") {
            send({ t: "action", id: view.request.id, response: { cards: [card.id] } });
          }
        });
        hand.append(node);
      }
    }
    box.append(info, hand);
  }
  function toggleCardSel(id, req) {
    if (selectedCardIds.has(id)) selectedCardIds.delete(id);
    else if (selectedCardIds.size < req.max) selectedCardIds.add(id);
    render();
  }
  function onPickHandCard(card, req) {
    const opts = req.options.filter((o) => o.cardId === card.id);
    if (opts.length === 0) return;
    if (selectedCardId === card.id) {
      selectedCardId = null;
      selectedAsName = null;
      selectedTargets = [];
    } else {
      selectedCardId = card.id;
      selectedAsName = opts.length === 1 ? opts[0].asName : null;
      selectedTargets = [];
    }
    render();
  }
  function currentOption(req) {
    if (!selectedCardId || !selectedAsName) return void 0;
    return req.options.find((o) => o.cardId === selectedCardId && o.asName === selectedAsName);
  }
  function targetablePlayers() {
    const set = /* @__PURE__ */ new Set();
    const req = view?.request?.request;
    if (!req) return set;
    if (req.kind === "targets") req.targets.forEach((id) => set.add(id));
    if (req.kind === "play") {
      const opt = currentOption(req);
      if (opt) opt.targets.forEach((id) => set.add(id));
    }
    return set;
  }
  function toggleTarget(id) {
    const req = view?.request?.request;
    if (!req) return;
    if (req.kind === "targets") {
      if (selectedTargets.includes(id)) selectedTargets = selectedTargets.filter((x) => x !== id);
      else if (selectedTargets.length < req.max) selectedTargets.push(id);
      render();
      return;
    }
    if (req.kind === "play") {
      const opt = currentOption(req);
      if (!opt) return;
      if (selectedTargets.includes(id)) selectedTargets = selectedTargets.filter((x) => x !== id);
      else if (selectedTargets.length < opt.maxTargets) selectedTargets.push(id);
      render();
    }
  }
  function renderAction() {
    const box = $("#action");
    box.innerHTML = "";
    const table = $("#table");
    if (!view) {
      box.classList.add("hidden");
      table?.classList.remove("actioning");
      return;
    }
    const env = view.request;
    const stale = !!latestView && view !== latestView;
    const canAct = !!env && !pendingAction && !stale;
    const show = canAct || !!view.winner;
    box.classList.toggle("hidden", !show);
    table?.classList.toggle("actioning", show);
    if (!show) return;
    box.classList.toggle("attention", canAct);
    if (canAct) box.append(countdownEl());
    if (view.winner) {
      if (room && isHostMe()) {
        box.append(
          h("span", { className: "act-title", textContent: view.winner.text }),
          h("span", { className: "act-spacer" }),
          h("button", {
            className: "btn primary",
            textContent: "\u518D\u6765\u4E00\u5C40",
            onclick: (e) => {
              busyButton(e.currentTarget, "\u51C6\u5907\u4E2D\u2026", 6e3);
              send({ t: "restart" });
            }
          })
        );
      } else {
        box.append(h("span", { className: "waiting", textContent: "\u5BF9\u5C40\u7ED3\u675F\uFF0C\u7B49\u5F85\u623F\u4E3B\u5F00\u542F\u4E0B\u4E00\u5C40\u2026" }));
      }
      return;
    }
    if (!canAct || !env) return;
    const req = env.request;
    switch (req.kind) {
      case "play":
        renderPlayAction(box, req);
        return;
      case "respond":
        renderRespondAction(box, req);
        return;
      case "cards":
        renderCardsAction(box, req);
        return;
      case "targets":
        renderTargetsAction(box, req);
        return;
      case "option":
        renderOptionAction(box, req);
        return;
      default:
        box.append(h("span", { className: "waiting", textContent: req.title }));
    }
  }
  function renderPlayAction(box, req) {
    const opt = currentOption(req);
    const opts = selectedCardId ? req.options.filter((o) => o.cardId === selectedCardId) : [];
    const left = h(
      "div",
      { className: "act-prompt" },
      h("div", { className: "act-title", textContent: "\u51FA\u724C\u9636\u6BB5" }),
      h("div", {
        className: "act-hint",
        textContent: opt ? opt.targets.length === 0 ? "\u65E0\u9700\u9009\u62E9\u76EE\u6807" : opt.targets.length === 1 && opt.targets[0] === myPid() ? "\u76EE\u6807\uFF1A\u81EA\u5DF1" : `\u70B9\u51FB\u5EA7\u4F4D\u9009\u62E9\u76EE\u6807\uFF08\u5DF2\u9009 ${selectedTargets.length}/${opt.maxTargets}\uFF09` : selectedCardId ? "\u9009\u62E9\u4E00\u79CD\u4F7F\u7528\u65B9\u5F0F" : "\u70B9\u51FB\u624B\u724C\u4F7F\u7528\uFF0C\u6216\u76F4\u63A5\u7ED3\u675F\u51FA\u724C"
      })
    );
    box.append(left);
    if (opts.length > 1) {
      const group = h("div", { className: "act-group" });
      for (const o of opts) {
        group.append(
          h("button", {
            className: `btn small ${selectedAsName === o.asName ? "primary" : ""}`,
            textContent: o.label,
            onclick: () => {
              selectedAsName = o.asName;
              selectedTargets = [];
              render();
            }
          })
        );
      }
      box.append(group);
    }
    const skills = h("div", { className: "act-group" });
    for (const s of req.skills) {
      skills.append(
        h("button", {
          className: "btn small",
          textContent: s.label,
          title: s.desc ?? "",
          onclick: () => {
            send({ t: "action", id: view.request.id, response: { option: s.value } });
            selectedCardId = null;
            selectedAsName = null;
            selectedTargets = [];
          }
        })
      );
    }
    if (req.skills.length) box.append(skills);
    box.append(h("span", { className: "act-spacer" }));
    if (selectedCardId) {
      box.append(
        h("button", {
          className: "btn small ghost",
          textContent: "\u53D6\u6D88",
          onclick: () => {
            selectedCardId = null;
            selectedAsName = null;
            selectedTargets = [];
            render();
          }
        })
      );
      const need = opt ? opt.targets.length === 1 && opt.targets[0] === myPid() ? 0 : opt.targets.length ? 1 : 0 : 99;
      const ok = !!opt && selectedTargets.length >= need && selectedTargets.length <= (opt.maxTargets || 1);
      box.append(
        h("button", {
          className: "btn primary",
          textContent: "\u786E\u5B9A",
          disabled: !ok,
          onclick: () => {
            if (!opt) return;
            send({
              t: "action",
              id: view.request.id,
              response: {
                option: "play",
                asName: opt.asName,
                cards: [opt.cardId],
                targets: opt.targets.length === 1 && opt.targets[0] === myPid() ? [myPid()] : selectedTargets
              }
            });
            selectedCardId = null;
            selectedAsName = null;
            selectedTargets = [];
            render();
          }
        })
      );
    } else {
      box.append(
        h("button", {
          className: "btn",
          textContent: "\u7ED3\u675F\u51FA\u724C",
          onclick: () => {
            send({ t: "action", id: view.request.id, response: { option: "end" } });
            render();
          }
        })
      );
    }
  }
  function renderRespondAction(box, req) {
    const inHand = (id) => (view?.yourHand ?? []).some((c) => c.id === id);
    const extra = req.cards.filter((c) => !inHand(c.id));
    box.append(
      h(
        "div",
        { className: "act-prompt" },
        h("div", { className: "act-title", textContent: `\u8BF7\u6253\u51FA\u3010${req.asName}\u3011` }),
        h("div", { className: "act-hint", textContent: req.title })
      )
    );
    const row = h("div", { className: "act-cards" });
    for (const c of extra) {
      const node = cardEl(c, "small");
      node.classList.add("selectable");
      node.addEventListener("click", () => {
        send({ t: "action", id: view.request.id, response: { cards: [c.id] } });
      });
      row.append(node);
    }
    if (extra.length) box.append(row);
    for (const o of req.options) {
      box.append(
        h("button", {
          className: "btn small",
          textContent: o.label,
          title: o.desc ?? "",
          onclick: () => send({ t: "action", id: view.request.id, response: { option: o.value } })
        })
      );
    }
    if (req.allowPass) {
      box.append(
        h("button", {
          className: "btn small ghost",
          textContent: "\u653E\u5F03",
          onclick: () => send({ t: "action", id: view.request.id, response: { pass: true } })
        })
      );
    }
  }
  function renderCardsAction(box, req) {
    const inHand = (id) => (view?.yourHand ?? []).some((c) => c.id === id);
    const extra = req.cards.filter((c) => !inHand(c.id));
    box.append(
      h(
        "div",
        { className: "act-prompt" },
        h("div", { className: "act-title", textContent: req.title }),
        h("div", {
          className: "act-hint",
          textContent: `\u9009\u62E9 ${req.min === req.max ? req.min : `${req.min}~${req.max}`} \u5F20\uFF08\u5DF2\u9009 ${selectedCardIds.size}\uFF09${req.cards.length > extra.length ? " \xB7 \u624B\u724C\u8BF7\u76F4\u63A5\u70B9\u4E0A\u65B9" : ""}`
        })
      )
    );
    const row = h("div", { className: "act-cards" });
    for (const c of extra) {
      const node = cardEl(c, "small");
      if (selectedCardIds.has(c.id)) node.classList.add("selected");
      node.classList.add("selectable");
      node.addEventListener("click", () => toggleCardSel(c.id, req));
      row.append(node);
    }
    if (extra.length) box.append(row);
    box.append(h("span", { className: "act-spacer" }));
    if (req.allowPass) {
      box.append(
        h("button", {
          className: "btn small ghost",
          textContent: "\u53D6\u6D88",
          onclick: () => {
            send({ t: "action", id: view.request.id, response: { pass: true } });
            selectedCardIds = /* @__PURE__ */ new Set();
          }
        })
      );
    }
    box.append(
      h("button", {
        className: "btn primary",
        textContent: "\u786E\u5B9A",
        disabled: selectedCardIds.size < req.min || selectedCardIds.size > req.max,
        onclick: () => {
          send({ t: "action", id: view.request.id, response: { cards: [...selectedCardIds] } });
          selectedCardIds = /* @__PURE__ */ new Set();
          render();
        }
      })
    );
  }
  function renderTargetsAction(box, req) {
    box.append(
      h(
        "div",
        { className: "act-prompt" },
        h("div", { className: "act-title", textContent: req.title }),
        h("div", { className: "act-hint", textContent: `\u70B9\u51FB\u5EA7\u4F4D\u9009\u62E9\u76EE\u6807\uFF08\u5DF2\u9009 ${selectedTargets.length}/${req.max}\uFF09` })
      ),
      h("span", { className: "act-spacer" })
    );
    if (req.allowPass) {
      box.append(
        h("button", {
          className: "btn small ghost",
          textContent: "\u653E\u5F03",
          onclick: () => {
            send({ t: "action", id: view.request.id, response: { pass: true } });
            selectedTargets = [];
          }
        })
      );
    }
    box.append(
      h("button", {
        className: "btn primary",
        textContent: "\u786E\u5B9A",
        disabled: selectedTargets.length < req.min || selectedTargets.length > req.max,
        onclick: () => {
          send({ t: "action", id: view.request.id, response: { targets: selectedTargets } });
          selectedTargets = [];
          render();
        }
      })
    );
  }
  function renderOptionAction(box, req) {
    box.append(h("div", { className: "act-prompt" }, h("div", { className: "act-title", textContent: req.title })));
    for (const o of req.options) {
      box.append(
        h("button", {
          className: "btn small primary",
          textContent: o.label,
          title: o.desc ?? "",
          onclick: () => send({ t: "action", id: view.request.id, response: { option: o.value } })
        })
      );
    }
    if (req.allowPass) {
      box.append(
        h("button", {
          className: "btn small ghost",
          textContent: "\u653E\u5F03",
          onclick: () => send({ t: "action", id: view.request.id, response: { pass: true } })
        })
      );
    }
  }
  function openSettings() {
    settingsOpen = true;
    render();
  }
  function closeSettings() {
    settingsOpen = false;
    const ov = $("#overlay");
    ov.dataset.mode = "";
    delete ov.dataset.sig;
    render();
  }
  function renderSettings(ov) {
    if (!profile) return;
    const sig = `${profile.id}|${profile.name}`;
    if (ov.dataset.mode === "settings" && ov.dataset.sig === sig && ov.querySelector(".settings-box")) return;
    ov.dataset.mode = "settings";
    ov.dataset.sig = sig;
    ov.classList.remove("hidden");
    ov.innerHTML = "";
    const box = h("div", { className: "overlay-box settings-box" });
    const nameInput = h("input", { maxLength: 16, value: profile.name });
    const soundToggle = h("input", {
      type: "checkbox",
      checked: isSoundEnabled(),
      onchange: (event) => {
        const checked = event.currentTarget.checked;
        setSoundEnabled(checked);
        if (checked) playSound("click");
      }
    });
    const volumeInput = h("input", {
      className: "volume-input",
      type: "range",
      min: 0,
      max: 100,
      step: 5,
      value: Math.round(soundVolume() * 100),
      oninput: (event) => {
        setSoundVolume(Number(event.currentTarget.value) / 100);
      },
      onchange: () => playSound("click")
    });
    const err = h("div", { className: "err" });
    const save = () => {
      const name = nameInput.value.trim();
      if (!name) {
        err.textContent = "\u5C55\u793A\u540D\u5B57\u4E0D\u80FD\u4E3A\u7A7A";
        return;
      }
      err.textContent = "";
      send({ t: "updateName", name });
    };
    nameInput.addEventListener("keydown", (e) => {
      if (e.key === "Enter") save();
    });
    const countdownInput = h("input", {
      type: "checkbox",
      checked: countdownEnabled
    });
    countdownInput.addEventListener("change", () => {
      countdownEnabled = countdownInput.checked;
      localStorage.setItem("sgs.countdown", countdownEnabled ? "1" : "0");
      if (room) countdownSyncedRoom = room.code;
      send({ t: "countdown", enabled: countdownEnabled });
      updateCountdowns();
      toast(countdownEnabled ? "\u64CD\u4F5C\u5012\u8BA1\u65F6\u5DF2\u5F00\u542F" : "\u64CD\u4F5C\u5012\u8BA1\u65F6\u5DF2\u5173\u95ED\uFF0C\u4F60\u7684\u64CD\u4F5C\u4E0D\u518D\u9650\u65F6");
    });
    box.append(
      h("div", { className: "overlay-title", textContent: "\u8BBE\u7F6E" }),
      h("div", { className: "overlay-sub", textContent: "\u7528\u6237\u540D\u662F\u552F\u4E00ID\uFF0C\u5C55\u793A\u540D\u5B57\u53EA\u5F71\u54CD\u522B\u4EBA\u770B\u5230\u7684\u540D\u5B57\u3002" }),
      h(
        "div",
        { className: "settings-row" },
        h("span", { className: "settings-label", textContent: "\u7528\u6237\u540D" }),
        h("b", { textContent: `@${profile.id}` })
      ),
      h(
        "div",
        { className: "settings-row" },
        h("span", { className: "settings-label", textContent: "\u8BBE\u5907ID" }),
        h("code", { title: deviceId, textContent: deviceId.length > 20 ? `${deviceId.slice(0, 20)}\u2026` : deviceId })
      ),
      h(
        "div",
        { className: "settings-row" },
        h("span", { className: "settings-label", textContent: "\u5012\u8BA1\u65F6" }),
        h("label", { className: "settings-check" }, countdownInput, h("span", { textContent: "\u542F\u7528\u64CD\u4F5C\u5012\u8BA1\u65F6" }))
      ),
      h("div", {
        className: "settings-note",
        textContent: "\u5173\u95ED\u540E\u4E0D\u518D\u663E\u793A\u5012\u8BA1\u65F6\uFF0C\u8F6E\u5230\u4F60\u64CD\u4F5C\u65F6\u4E5F\u4E0D\u4F1A\u56E0\u8D85\u65F6\u88AB\u81EA\u52A8\u8DF3\u8FC7\u3002"
      }),
      h("div", { className: "field" }, h("label", { textContent: "\u5C55\u793A\u540D\u5B57" }), nameInput),
      h("div", { className: "settings-sep" }),
      h(
        "div",
        { className: "settings-row" },
        h("span", { className: "settings-label", textContent: "\u6E38\u620F\u97F3\u6548" }),
        h("label", { className: "sound-toggle" }, soundToggle, "\u51FA\u724C\u3001\u4F24\u5BB3\u4E0E\u56DE\u5408\u63D0\u793A"),
        h("button", {
          className: "btn small ghost",
          textContent: "\u8BD5\u542C",
          onclick: () => playSound("skill")
        })
      ),
      h(
        "div",
        { className: "settings-row" },
        h("span", { className: "settings-label", textContent: "\u97F3\u91CF" }),
        volumeInput
      ),
      err,
      h(
        "div",
        { className: "settings-actions" },
        h("button", { className: "btn primary", textContent: "\u4FDD\u5B58", onclick: (e) => {
          busyButton(e.currentTarget, "\u4FDD\u5B58\u4E2D\u2026");
          save();
        } }),
        h("button", { className: "btn ghost", textContent: "\u5173\u95ED", onclick: closeSettings })
      ),
      h("div", { className: "settings-sep" }),
      h("div", {
        className: "overlay-sub",
        textContent: "\u9000\u51FA\u767B\u5F55\u53EA\u4F1A\u89E3\u7ED1\u8FD9\u53F0\u8BBE\u5907\uFF0C\u7528\u6237\u6570\u636E\u4FDD\u7559\uFF1B\u6362\u53F0\u8BBE\u5907\u8F93\u5165\u7528\u6237\u540D\u5373\u53EF\u91CD\u65B0\u767B\u5F55\u3002"
      }),
      h("button", {
        className: "btn danger",
        textContent: "\u9000\u51FA\u767B\u5F55",
        onclick: (e) => {
          if (room && !confirm("\u9000\u51FA\u767B\u5F55\u4F1A\u79BB\u5F00\u5F53\u524D\u623F\u95F4\uFF0C\u7EE7\u7EED\uFF1F")) return;
          busyButton(e.currentTarget, "\u9000\u51FA\u4E2D\u2026", 6e3);
          send({ t: "logout" });
        }
      })
    );
    ov.append(box);
  }
  function renderOverlay() {
    const ov = $("#overlay");
    if (settingsOpen && profile) {
      renderSettings(ov);
      return;
    }
    if (pendingAction) {
      ov.classList.add("hidden");
      ov.innerHTML = "";
      if (ov.dataset.mode !== "settings") ov.dataset.mode = "";
      return;
    }
    const req = view?.request?.request;
    if (!req || req.kind !== "pickCard" && req.kind !== "chooseHero") {
      ov.classList.add("hidden");
      ov.innerHTML = "";
      return;
    }
    ov.classList.remove("hidden");
    ov.innerHTML = "";
    const box = h("div", { className: "overlay-box" });
    if (req.kind === "pickCard") {
      const onlyPool = req.players.every((g) => g.id === "__pool");
      box.append(
        h(
          "div",
          { className: "overlay-head" },
          h("div", { className: "overlay-title", textContent: req.title }),
          countdownEl()
        )
      );
      box.append(
        h("div", {
          className: "overlay-sub",
          textContent: onlyPool ? "\u70B9\u51FB\u4E00\u5F20\u4EAE\u51FA\u7684\u724C\u83B7\u5F97\u3002" : "\u70B9\u51FB\u4E00\u5F20\u724C\uFF1B\u624B\u724C\u53EA\u663E\u793A\u6570\u91CF\uFF0C\u968F\u673A\u62BD\u53D6\u3002"
        })
      );
      const groups = h("div", { className: "pick-groups" });
      for (const g of req.players) {
        const group = h("div", { className: "pick-group" });
        group.append(
          h(
            "div",
            { className: "pick-group-head" },
            h("b", { textContent: g.name }),
            g.id === "__pool" ? null : h("span", { className: "act-hint", textContent: `\u624B\u724C ${g.handCount}` })
          )
        );
        const cards = h("div", { className: "pick-cards" });
        for (const c of g.cards) {
          const node = cardEl(c, "small");
          node.classList.add("selectable");
          node.addEventListener("click", () => {
            send({ t: "action", id: view.request.id, response: { pick: { playerId: g.id, cardId: c.id } } });
          });
          cards.append(node);
        }
        if (g.id !== "__pool" && g.handCount > 0) {
          cards.append(
            h("button", {
              className: "pick-hand",
              textContent: `\u968F\u673A\u624B\u724C \xD7${g.handCount}`,
              onclick: () => send({ t: "action", id: view.request.id, response: { pick: { playerId: g.id, hand: true } } })
            })
          );
        }
        group.append(cards);
        groups.append(group);
      }
      box.append(groups);
      if (req.allowPass) {
        box.append(
          h(
            "div",
            { style: "margin-top:14px;text-align:right" },
            h("button", {
              className: "btn ghost",
              textContent: "\u53D6\u6D88",
              onclick: () => send({ t: "action", id: view.request.id, response: { pass: true } })
            })
          )
        );
      }
    } else {
      box.append(
        h(
          "div",
          { className: "overlay-head" },
          h("div", { className: "overlay-title", textContent: "\u9009\u62E9\u6B66\u5C06" }),
          countdownEl()
        )
      );
      box.append(h("div", { className: "overlay-sub", textContent: "\u6BCF\u4EBA\u4ECE 3 \u540D\u6B66\u5C06\u4E2D\u9009\u62E9 1 \u540D\uFF0C\u9009\u5B9A\u540E\u4E0D\u53EF\u66F4\u6539\u3002" }));
      const grid = h("div", { className: "hero-grid" });
      for (const hero of req.heroes) {
        grid.append(heroCardEl(hero, () => {
          send({ t: "action", id: view.request.id, response: { option: hero.key } });
          toast(`\u5DF2\u9009\u62E9 ${hero.name}`);
        }));
      }
      box.append(grid);
    }
    ov.append(box);
  }
  function heroCardEl(hero, onclick) {
    const card = h("button", { className: "hero-card", onclick });
    card.append(
      h(
        "div",
        { className: `hero-art ${hero.kingdom}` },
        h("img", {
          src: heroArtSrc(hero.name, hero.kingdom, false),
          alt: `${KINGDOM_LABEL[hero.kingdom]}\u52BF\u529B\u6B66\u5C06`,
          draggable: false,
          onerror: (event) => {
            const img = event.currentTarget;
            img.onerror = null;
            img.src = `./assets/art/hero-${hero.kingdom}.webp`;
          }
        })
      ),
      h(
        "div",
        { className: "hero-name" },
        h("span", { className: `kingdom ${hero.kingdom}`, textContent: KINGDOM_LABEL[hero.kingdom] }),
        hero.name
      ),
      h("div", { className: "hero-meta", textContent: `\u4F53\u529B\u4E0A\u9650 ${hero.hp}` })
    );
    for (const s of hero.skills) {
      card.append(
        h("div", { className: "hero-skill" }, h("b", { textContent: s.name }), h("br"), h("span", { textContent: s.desc }))
      );
    }
    return card;
  }
  function cardEl(card, size) {
    const cls = ["card", cardColor(card) === "red" ? "red" : "black", `t-${card.type}`];
    if (size === "small") cls.push("small");
    if (card.name.length >= 4) cls.push("name-long");
    if (card.name.length >= 5) cls.push("name-xlong");
    const official = officialCards.has(card.name);
    if (official) cls.push("official");
    const node = h("button", { className: cls.join(" "), title: CARD_TEXT[card.name] ?? cardLabel(card) });
    const art = CARD_ART[card.name];
    const artBox = h("span", { className: "card-art" });
    if (art) {
      artBox.append(
        h("img", {
          src: `./assets/art/cards/${art.src}.webp`,
          alt: "",
          draggable: false,
          style: art.filter ? `filter:${art.filter}` : void 0
        })
      );
    }
    artBox.append(
      h("span", { className: "card-seal", textContent: card.type === "equip" ? "\u5668" : card.type === "basic" ? "\u6B66" : "\u7B56" })
    );
    const nameBox = h("span", { className: "cname" });
    for (const ch of card.name) nameBox.append(h("span", { textContent: ch }));
    const slotText = card.slot === "weapon" ? `\u653B${card.range}` : card.slot === "armor" ? "\u9632\u5177" : card.slot === "horsePlus" ? "+1\u9A6C" : card.slot === "horseMinus" ? "-1\u9A6C" : "";
    node.append(
      h(
        "span",
        { className: "card-corner" },
        h("span", { className: "rank", textContent: rankLabel(card.rank) }),
        h("span", { className: "suit", textContent: SUIT_LABEL[card.suit] })
      ),
      nameBox,
      artBox,
      h(
        "span",
        { className: "card-foot" },
        h("span", { className: "ctype", textContent: TYPE_LABEL[card.type] }),
        slotText ? h("span", { className: "cslot", textContent: slotText }) : null
      )
    );
    if (official) {
      const face = h("img", {
        className: "official-face",
        src: officialPath(card.name, false),
        alt: "",
        draggable: false,
        onerror: () => {
          node.classList.remove("official");
          face.remove();
        }
      });
      node.append(face);
    }
    return node;
  }
  document.addEventListener(
    "click",
    (e) => {
      const btn = e.target?.closest("button");
      if (!btn || btn.disabled) return;
      primeAudio();
      playSound("click");
      btn.classList.add("pressed");
      window.setTimeout(() => btn.classList.remove("pressed"), 160);
    },
    true
  );
  loadOfficialArt();
  connect();
  render();
  var resizeTimer = 0;
  window.addEventListener("resize", () => {
    window.clearTimeout(resizeTimer);
    resizeTimer = window.setTimeout(() => {
      if (room && view) render();
    }, 80);
  });
})();
//# sourceMappingURL=bundle.js.map
