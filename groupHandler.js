const fs = require("fs-extra");
const { client } = require("./lineClient");
const {
  loadMemories,
  saveMemories,
  ensureGroup
} = require("./memories");
const { daysDiff } = require("./utils");
const { handleUserText } = require("./userHandler");

const ATTRACTIONS_HOT_PATH = "./data/attractions_hot.json";
let HOT_BY_CITY = {};

async function loadHotByCity() {
  try {
    HOT_BY_CITY = await fs.readJson(ATTRACTIONS_HOT_PATH);
  } catch {
    HOT_BY_CITY = {};
  }
}
loadHotByCity();

function getAllAttractionNames() {
  const result = [];
  for (const cityKey of Object.keys(HOT_BY_CITY)) {
    const arr = HOT_BY_CITY[cityKey] || [];
    for (const a of arr) {
      if (a && a.name) result.push(a.name);
    }
  }
  return result;
}

/* ---------- Flex builders ---------- */

function buildHotAttractionsFlex(city, list) {
  const top10 = list.slice(0, 10);
  return {
    type: "flex",
    altText: `${city}熱門景點`,
    contents: {
      type: "bubble",
      size: "mega",
      body: {
        type: "box",
        layout: "vertical",
        spacing: "md",
        contents: [
          {
            type: "text",
            text: `${city}熱門景點（共 ${list.length} 個）`,
            weight: "bold",
            size: "lg",
            wrap: true
          },
          {
            type: "box",
            layout: "vertical",
            spacing: "sm",
            contents: top10.map((a, i) => ({
              type: "text",
              text: `${i + 1}. ${a.name}`,
              size: "sm",
              wrap: true
            }))
          }
        ]
      }
    }
  };
}

function buildGroupMenuFlex() {
  return {
    type: "flex",
    altText: "群組功能選單",
    contents: {
      type: "bubble",
      size: "mega",
      hero: {
        type: "image",
        url: "https://i.postimg.cc/nhmQdcnW/images.jpg",
        size: "full",
        aspectRatio: "20:9",
        aspectMode: "cover"
      },
      body: {
        type: "box",
        layout: "vertical",
        spacing: "md",
        contents: [
          {
            type: "text",
            text: "情侶群組小幫手",
            weight: "bold",
            size: "lg",
            color: "#d6336c"
          },
          {
            type: "text",
            text: "常用功能：相簿、景點打卡、活動倒數。",
            size: "sm",
            wrap: true
          }
        ]
      },
      footer: {
        type: "box",
        layout: "vertical",
        spacing: "sm",
        contents: [
          {
            type: "button",
            style: "primary",
            color: "#ff8fab",
            action: {
              type: "message",
              label: "看相簿提示",
              text: "@小幫手 相簿"
            }
          },
          {
            type: "button",
            style: "secondary",
            action: {
              type: "message",
              label: "看景點剩餘",
              text: "@小幫手 景點"
            }
          },
          {
            type: "button",
            style: "secondary",
            action: {
              type: "message",
              label: "看統計總覽",
              text: "@小幫手 統計"
            }
          },
          {
            type: "button",
            style: "secondary",
            action: {
              type: "message",
              label: "新增群組活動",
              text: "@小幫手 新增活動"
            }
          },
          {
            type: "button",
            style: "secondary",
            action: {
              type: "message",
              label: "查看活動倒數",
              text: "@小幫手 活動倒數"
            }
          }
        ]
      }
    }
  };
}

function buildCityAttractionBubble(city, citySpots, visitedNames) {
  const cityAllNames = citySpots.map(s => s.name);
  const visitedInCity = cityAllNames.filter(n => visitedNames.includes(n));
  const remainingInCity = cityAllNames.filter(n => !visitedNames.includes(n));

  const visitedPreview = visitedInCity.slice(0, 4);
  const remainingPreview = remainingInCity.slice(0, 10);

  const total = cityAllNames.length || 1;
  const ratio = visitedInCity.length / total;
  let doneFlex = Math.round(ratio * 10);
  if (doneFlex < 1 && visitedInCity.length > 0) doneFlex = 1;
  const leftFlex = 10 - doneFlex;

  return {
    type: "bubble",
    size: "mega",
    body: {
      type: "box",
      layout: "vertical",
      spacing: "md",
      contents: [
        {
          type: "text",
          text: `${city}景點進度`,
          weight: "bold",
          size: "lg"
        },
        {
          type: "text",
          text: `已去過：${visitedInCity.length} / ${cityAllNames.length}`,
          size: "sm",
          color: "#555555"
        },
        {
          type: "box",
          layout: "horizontal",
          margin: "sm",
          contents: [
            {
              type: "box",
              layout: "vertical",
              flex: doneFlex,
              backgroundColor: "#63e6be",
              contents: []
            },
            {
              type: "box",
              layout: "vertical",
              flex: leftFlex,
              backgroundColor: "#e9ecef",
              contents: []
            }
          ]
        },
        {
          type: "text",
          text: visitedInCity.length
            ? `✅ 已去過：${visitedPreview.join("、")}${
                visitedInCity.length > visitedPreview.length
                  ? `…等 ${visitedInCity.length} 個`
                  : ""
              }`
            : "✅ 這個縣市還沒有任何打卡紀錄",
          size: "sm",
          wrap: true
        },
        {
          type: "text",
          text: remainingPreview.length
            ? `📍 還沒去過：${remainingPreview.join("、")}${
                remainingInCity.length > remainingPreview.length
                  ? `…等 ${remainingInCity.length} 個`
                  : ""
              }`
            : "🎉 這個縣市的預設景點都去過啦！",
          size: "sm",
          wrap: true
        }
      ]
    }
  };
}

function buildAllCityAttractionCarousel(visitedNames, customByCity) {
  const cityKeys = Object.keys(HOT_BY_CITY);
  const bubbles = [];

  for (const city of cityKeys) {
    const official = HOT_BY_CITY[city] || [];
    const customList = (customByCity && customByCity[city]) || [];
    const mergedSpots = [
      ...official,
      ...customList.map(name => ({ name }))
    ];
    if (!mergedSpots.length) continue;

    bubbles.push(buildCityAttractionBubble(city, mergedSpots, visitedNames));
    if (bubbles.length >= 10) break;
  }

  return {
    type: "flex",
    altText: "全台景點打卡進度",
    contents: {
      type: "carousel",
      contents: bubbles
    }
  };
}

/* ---------- pendingFlow ---------- */

async function handlePendingFlow(groupId, g, text, replyToken) {
  const flow = g.pendingFlow;
  if (!flow) return false;

  if (text === "取消") {
    g.pendingFlow = null;
    await saveMemories();
    await client.replyMessage(replyToken, {
      type: "text",
      text: "已取消目前的操作。"
    });
    return true;
  }

  if (flow.type === "addGroupEvent") {
    if (flow.step === 1) {
      const dateStr = text.trim();
      if (!/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) {
        await client.replyMessage(replyToken, {
          type: "text",
          text:
            "日期格式錯誤，請輸入 YYYY-MM-DD，例如：2026-01-01\n或輸入「取消」放棄新增。"
        });
        return true;
      }
      g.pendingFlow = { type: "addGroupEvent", step: 2, tempDate: dateStr };
      await saveMemories();
      await client.replyMessage(replyToken, {
        type: "text",
        text: `日期已設定為 ${dateStr}\n請輸入活動名稱，例如：「新年出遊」。\n或輸入「取消」放棄新增。`
      });
      return true;
    }

    if (flow.step === 2) {
      const title = text.trim() || "未命名活動";
      const dateStr = flow.tempDate;

      g.countdowns = g.countdowns || [];
      g.countdowns.push({ id: `gcd-${Date.now()}`, title, date: dateStr });
      g.pendingFlow = null;
      await saveMemories();

      const d = daysDiff(dateStr);
      await client.replyMessage(replyToken, {
        type: "text",
        text: `✅ 已為這個群組新增活動：${title}\n日期：${dateStr}\n還有 ${d} 天`
      });
      return true;
    }
  }

  if (flow.type === "confirm" && flow.action === "clearAlbums") {
    if (text === "確定清空相簿") {
      const count = Object.values(g.albums || {}).reduce(
        (sum, arr) => sum + arr.length,
        0
      );
      g.albums = {};
      g.stats.photos = 0;
      g.pendingFlow = null;
      await saveMemories();
      await client.replyMessage(replyToken, {
        type: "text",
        text:
          count > 0
            ? `🧹 已清空相簿，刪除 ${count} 張照片紀錄。`
            : "目前本來就沒有任何相簿照片紀錄。"
      });
      return true;
    }
    await client.replyMessage(replyToken, {
      type: "text",
      text: "請輸入「確定清空相簿」或「取消」。"
    });
    return true;
  }

  if (flow.type === "confirm" && flow.action === "clearAttractions") {
    if (text === "確定清空景點") {
      const count = g.attractions.length;
      g.attractions = [];
      g.customAttractionsByCity = {};
      g.stats.checkins = 0;
      g.pendingFlow = null;
      await saveMemories();
      await client.replyMessage(replyToken, {
        type: "text",
        text:
          count > 0
            ? `🧹 已清空這個群組的 ${count} 筆景點打卡紀錄。`
            : "目前本來就沒有任何景點打卡紀錄。"
      });
      return true;
    }
    await client.replyMessage(replyToken, {
      type: "text",
      text: "請輸入「確定清空景點」或「取消」。"
    });
    return true;
  }

  return false;
}

/* ---------- 群組文字主處理 ---------- */

async function handleGroupText(groupId, rawText, replyToken) {
  await loadMemories();
  await loadHotByCity();
  const g = ensureGroup(groupId);

  const raw = rawText.trim();

  // 只有開頭是 @小幫手 才處理，其餘一律不回應
  if (!raw.startsWith("@小幫手")) {
    return;
  }

  const text = raw.replace(/^@小幫手\s*/, "");
  console.log("group text =", JSON.stringify(rawText), "=>", JSON.stringify(text));

  if (g.pendingFlow) {
    const handled = await handlePendingFlow(groupId, g, text, replyToken);
    if (handled) return;
  }

  // 群組塔羅入口
  if (text.includes("塔羅") || text.toLowerCase().includes("tarot")) {
    return handleUserText(groupId, "塔羅", replyToken);
  }

  if (text === "新增活動") {
    g.pendingFlow = { type: "addGroupEvent", step: 1 };
    await saveMemories();
    return client.replyMessage(replyToken, {
      type: "text",
      text:
        "要新增群組活動～\n請先輸入活動日期（YYYY-MM-DD），例如：2026-01-01\n或輸入「取消」放棄新增。"
    });
  }

  if (text.startsWith("新增活動 ")) {
    const parts = text.replace("新增活動", "").trim().split(/\s+/);
    const dateStr = parts[0];
    const title = parts.slice(1).join(" ") || "未命名活動";

    if (!/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) {
      return client.replyMessage(replyToken, {
        type: "text",
        text:
          "格式錯誤，請輸入：\n" +
          "@小幫手 新增活動 2026-01-01 新年出遊\n" +
          "或只輸入「@小幫手 新增活動」改用引導式方式。"
      });
    }
    g.countdowns = g.countdowns || [];
    g.countdowns.push({ id: `gcd-${Date.now()}`, title, date: dateStr });
    await saveMemories();

    const d = daysDiff(dateStr);
    return client.replyMessage(replyToken, {
      type: "text",
      text: `✅ 已為這個群組新增活動：${title}\n日期：${dateStr}\n還有 ${d} 天`
    });
  }

  if (text === "新增活動教學") {
    return client.replyMessage(replyToken, {
      type: "text",
      text:
        "你可以用兩種方式新增活動：\n\n" +
        "1️⃣ 引導式：\n" +
        "@小幫手 新增活動\n" +
        "→ 依照機器人提示依序輸入日期與名稱。\n\n" +
        "2️⃣ 一次打完：\n" +
        "@小幫手 新增活動 2026-01-01 新年出遊"
    });
  }

  if (/清空相簿/.test(text)) {
    g.pendingFlow = { type: "confirm", action: "clearAlbums" };
    await saveMemories();
    return client.replyMessage(replyToken, {
      type: "text",
      text:
        "⚠️ 真的要清空這個群組的相簿嗎？\n此動作會刪除所有照片紀錄。\n\n請輸入「確定清空相簿」或「取消」。"
    });
  }

  const hotMatch = text.match(/^(.+?)熱門$/);
  if (hotMatch) {
    const city = hotMatch[1];
    const list = (HOT_BY_CITY[city] || []).slice(0, 10);
    if (!list.length) {
      return client.replyMessage(replyToken, {
        type: "text",
        text: `目前沒有「${city}」的熱門景點資料。`
      });
    }
    return client.replyMessage(replyToken, buildHotAttractionsFlex(city, list));
  }

  if (text.startsWith("移除活動")) {
    const keyword = text.replace("移除活動", "").trim();
    if (!keyword) {
      return client.replyMessage(replyToken, {
        type: "text",
        text:
          "請在「移除活動」後面加上關鍵字，例如：\n" +
          "@小幫手 移除活動 新年出遊"
      });
    }

    g.countdowns = g.countdowns || [];
    const beforeLen = g.countdowns.length;
    g.countdowns = g.countdowns.filter(cd => !cd.title.includes(keyword));
    await saveMemories();

    const removed = beforeLen - g.countdowns.length;
    return client.replyMessage(replyToken, {
      type: "text",
      text: removed
        ? `🗑 已移除 ${removed} 個活動（關鍵字：「${keyword}」）。`
        : `找不到標題含有「${keyword}」的活動倒數。`
    });
  }

  if (/活動倒數/.test(text)) {
    const list = (g.countdowns || []).map(cd => {
      const d = daysDiff(cd.date);
      const label = d === 0 ? "就是今天！" : `還有 ${d} 天`;
      return `${cd.title}：${cd.date}（${label}）`;
    });

    if (!list.length) {
      return client.replyMessage(replyToken, {
        type: "text",
        text:
          "目前這個群組還沒有任何活動倒數。\n" +
          "可以試試：\n" +
          "1. @小幫手 新增活動（引導式）\n" +
          "2. @小幫手 新增活動 2026-01-01 新年出遊"
      });
    }

    return client.replyMessage(replyToken, {
      type: "text",
      text: `📅 群組活動倒數：\n` + list.join("\n")
    });
  }

  if (/相簿/.test(text)) {
    return replyGroupAlbumHint(groupId, replyToken);
  }

  if (/景點|打卡|剩餘|取消打卡|解除打卡|移除打卡|清空景點|新增景點/.test(text)) {
    return handleGroupAttractions(groupId, text, replyToken);
  }

  if (/統計|總覽/.test(text)) {
    return replyGroupStats(groupId, replyToken);
  }

  if (/^(選單|主選單|menu)$/i.test(text)) {
    return client.replyMessage(replyToken, buildGroupMenuFlex());
  }

  return client.replyMessage(replyToken, {
    type: "text",
    text:
      "這個群組的小幫手聽得懂的關鍵字有：\n" +
      "- 相簿\n" +
      "- 景點 / 打卡\n" +
      "- 統計\n" +
      "- 新增活動 / 移除活動\n" +
      "- 活動倒數\n" +
      "- 選單（叫出主選單）\n" +
      "- 塔羅 / tarot（抽 3 張塔羅牌）"
  });
}

/* ---------- 其它群組功能 ---------- */

async function replyGroupAlbumHint(groupId, replyToken) {
  return client.replyMessage(replyToken, {
    type: "text",
    text:
      "📸 在群組裡傳照片，就會自動加入群組相簿！\n之後你可以用 LIFF 做漂亮相簿頁。"
  });
}

async function replyGroupStats(groupId, replyToken) {
  const g = ensureGroup(groupId);
  const years = Object.keys(g.albums);
  const albumCount = years.reduce((sum, y) => sum + g.albums[y].length, 0);

  const text =
    `📊 群組總覽\n\n` +
    `📸 相簿：${albumCount} 張\n` +
    `🗺️ 景點打卡：${g.attractions.length} 個\n` +
    `📅 活動倒數：${(g.countdowns || []).length} 個\n`;

  return client.replyMessage(replyToken, { type: "text", text });
}

async function handleGroupImage(groupId, messageId, replyToken) {
  await loadMemories();
  const g = ensureGroup(groupId);

  const year = new Date().getFullYear().toString();
  g.albums[year] = g.albums[year] || [];
  g.albums[year].push({
    url: `https://example.com/images/${messageId}.jpg`,
    at: new Date().toISOString()
  });
  g.stats.photos += 1;
  await saveMemories();

  return client.replyMessage(replyToken, {
    type: "text",
    text: `📸 已加入 ${year} 年群組相簿！目前共 ${g.stats.photos} 張照片`
  });
}

async function handleGroupAttractions(groupId, text, replyToken) {
  await loadMemories();
  await loadHotByCity();
  const g = ensureGroup(groupId);
  const name = text
    .replace(/打卡|景點|去過|取消打卡|解除打卡|移除打卡/g, "")
    .trim();

  const ALL_ATTR_NAMES = getAllAttractionNames();
  const cityKeys = Object.keys(HOT_BY_CITY);

  if (/清空景點/.test(text)) {
    g.pendingFlow = { type: "confirm", action: "clearAttractions" };
    await saveMemories();
    return client.replyMessage(replyToken, {
      type: "text",
      text:
        "⚠️ 真的要清空這個群組的所有景點打卡嗎？\n此動作會刪除所有景點紀錄。\n\n請輸入「確定清空景點」或「取消」。"
    });
  }

  if (text.startsWith("新增景點")) {
    const raw = text.replace("新增景點", "").trim();
    const parts = raw.split(/\s+/);

    if (parts.length < 2) {
      return client.replyMessage(replyToken, {
        type: "text",
        text:
          "格式錯誤，請輸入：\n" +
          "新增景點 縣市 景點名稱\n\n" +
          "例如：\n" +
          "@小幫手 新增景點 嘉義 嘉義小木屋咖啡"
      });
    }

    const city = parts[0];
    const spotName = parts.slice(1).join(" ");

    g.customAttractionsByCity = g.customAttractionsByCity || {};
    g.customAttractionsByCity[city] =
      g.customAttractionsByCity[city] || [];
    g.attractions = g.attractions || [];

    const existsInCity = g.customAttractionsByCity[city].includes(spotName);
    const existsInGlobal = g.attractions.includes(spotName);

    if (existsInCity || existsInGlobal) {
      return client.replyMessage(replyToken, {
        type: "text",
        text: `⚠️ 「${city}」已經有景點「${spotName}」，不需重複新增。`
      });
    }

    g.customAttractionsByCity[city].push(spotName);
    g.attractions.push(spotName);
    g.stats.checkins += 1;
    await saveMemories();

    return client.replyMessage(replyToken, {
      type: "text",
      text: `✅ 已在「${city}」新增自訂景點「${spotName}」，並加入打卡清單。`
    });
  }

  if (/取消打卡|解除打卡|移除打卡/.test(text)) {
    const keyword = name;
    if (!keyword) {
      return client.replyMessage(replyToken, {
        type: "text",
        text:
          "請在「取消打卡」後面加上景點名稱，例如：\n@小幫手 取消打卡 嘉義公園與射日塔"
      });
    }

    const target = g.attractions.find(
      a => a.includes(keyword) || keyword.includes(a)
    );
    if (!target) {
      return client.replyMessage(replyToken, {
        type: "text",
        text: `目前打卡紀錄裡找不到「${keyword}」。`
      });
    }

    g.attractions = g.attractions.filter(a => a !== target);
    if (g.stats.checkins > 0) g.stats.checkins -= 1;

    if (g.customAttractionsByCity) {
      for (const city of Object.keys(g.customAttractionsByCity)) {
        g.customAttractionsByCity[city] =
          g.customAttractionsByCity[city].filter(n => n !== target);
      }
    }

    await saveMemories();

    return client.replyMessage(replyToken, {
      type: "text",
      text: `🗑 已取消景點「${target}」的打卡紀錄。`
    });
  }

  const city = cityKeys.find(c => text.startsWith(c) && /景點/.test(text));
  if (city) {
    const official = HOT_BY_CITY[city] || [];
    const customList =
      (g.customAttractionsByCity && g.customAttractionsByCity[city]) ||
      [];
    const mergedSpots = [
      ...official,
      ...customList.map(name => ({ name }))
    ];

    if (!mergedSpots.length) {
      return client.replyMessage(replyToken, {
        type: "text",
        text: `目前沒有「${city}」的景點資料。`
      });
    }

    return client.replyMessage(replyToken, {
      type: "flex",
      altText: `${city}景點打卡進度`,
      contents: buildCityAttractionBubble(city, mergedSpots, g.attractions)
    });
  }

  if (!name) {
    return client.replyMessage(
      replyToken,
      buildAllCityAttractionCarousel(g.attractions, g.customAttractionsByCity)
    );
  }

  const found = ALL_ATTR_NAMES.find(
    a => a.includes(name) || name.includes(a)
  );
  if (!found) {
    return client.replyMessage(replyToken, {
      type: "text",
      text:
        `找不到景點「${name}」，試試：` +
        ALL_ATTR_NAMES.slice(0, 10).join("、") +
        " ..."
    });
  }

  if (!g.attractions.includes(found)) {
    g.attractions.push(found);
    g.stats.checkins += 1;
    await saveMemories();
  }

  return client.replyMessage(
    replyToken,
    buildAllCityAttractionCarousel(g.attractions, g.customAttractionsByCity)
  );
}

module.exports = {
  handleGroupText,
  handleGroupImage,
  handleGroupAttractions,
  replyGroupStats,
  replyGroupAlbumHint,
  buildGroupMenuFlex
};
