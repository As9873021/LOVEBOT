const { client } = require("./lineClient");
const { memories, ensureUser, saveMemories, loadMemories } = require("./memories");
const { drawCards, getCardById } = require("./tarotCards");

// 暫存：每個使用者最近一次抽到的 3 張塔羅牌（如果之後要用得到可以保留）
const lastTarotDraw = {};

// 主入口
async function handleUserText(userId, text, replyToken) {
  const lower = text.trim();

  // ========= 塔羅占卜（3 張牌＋三主題） =========

  if (lower === "塔羅" || lower.toLowerCase() === "tarot") {
    const cards = drawCards(3);
    lastTarotDraw[userId] = cards;

    const lines = cards.map((c, idx) => {
      const full = getCardById(c.id);
      const pos = c.reversed ? "逆位" : "正位";
      const dirKey = c.reversed ? "rev" : "up";

      const relation =
        full.meanings?.relation?.[dirKey] ||
        "感情與人際：這張牌的解讀尚未設定。";
      const careerMoney =
        full.meanings?.careerMoney?.[dirKey] ||
        "事業與財務：這張牌的解讀尚未設定。";
      const growth =
        full.meanings?.growth?.[dirKey] ||
        "自我成長與心靈：這張牌的解讀尚未設定。";

      return (
        `${idx + 1}. ${full.nameZh} (${full.nameEn}) - ${pos}\n` +
        `感情與人際：${relation}\n` +
        `事業與財務：${careerMoney}\n` +
        `自我成長與心靈：${growth}`
      );
    });

    await client.replyMessage(replyToken, {
      type: "text",
      text: "你抽到的 3 張牌：\n\n" + lines.join("\n\n")
    });
    return;
  }

  // ========= 通知設定 =========

  // 通知設定選單
  if (lower === "通知設定" || lower === "通知") {
    return replyNotifyMenu(replyToken, userId);
  }

  // 通知設定變更
  if (lower.startsWith("通知設定 ")) {
    return handleNotifyCommand(
      userId,
      lower.replace("通知設定 ", ""),
      replyToken
    );
  }

  // ========= 自訂節日 =========

  // 新增自訂節日：格式「新增節日 2025-12-31 名稱」
  if (lower.startsWith("新增節日 ")) {
    const args = lower.replace("新增節日 ", "").trim();
    return handleAddCustomFestival(userId, args, replyToken);
  }

  // 刪除自訂節日（名稱）
  if (lower.startsWith("刪除節日 ")) {
    const name = lower.replace("刪除節日 ", "").trim();
    return handleRemoveCustomFestival(userId, name, replyToken);
  }

  // 列出自訂節日清單
  if (lower === "節日清單") {
    return handleListCustomFestivals(userId, replyToken);
  }

  // 這裡放你原本的其他指令判斷...
  // 例如：倒數、照片牆、其他功能
}

// ===== 通知設定 =====

async function replyNotifyMenu(replyToken, userId) {
  const user = ensureUser(userId);
  const current = user.settings?.notifyLevel || "all";

  const text =
    "請選擇你的通知偏好：\n" +
    "• 全部：紀念日＋情人節＋大節日＋自訂節日都提醒\n" +
    "• 只大節日：只提醒情人節、春節、中秋等大節\n" +
    "• 關閉：不再收到任何自動提醒\n\n" +
    `目前設定：${
      current === "all" ? "全部" : current === "big" ? "只大節日" : "關閉"
    }`;

  const quickReply = {
    items: [
      {
        type: "action",
        action: { type: "message", label: "全部", text: "通知設定 全部" }
      },
      {
        type: "action",
        action: { type: "message", label: "只大節日", text: "通知設定 只大節日" }
      },
      {
        type: "action",
        action: { type: "message", label: "關閉", text: "通知設定 關閉" }
      }
    ]
  };

  await client.replyMessage(replyToken, {
    type: "text",
    text,
    quickReply
  });
}

async function handleNotifyCommand(userId, optionText, replyToken) {
  const user = ensureUser(userId);
  const opt = optionText.trim();

  let level;
  if (opt === "全部") level = "all";
  else if (opt === "只大節日") level = "big";
  else if (opt === "關閉") level = "none";
  else {
    return client.replyMessage(replyToken, {
      type: "text",
      text:
        "格式：\n「通知設定 全部」或「通知設定 只大節日」或「通知設定 關閉」。"
    });
  }

  user.settings = user.settings || {};
  user.settings.notifyLevel = level;
  await saveMemories();

  const msg =
    level === "all"
      ? "已設定為：全部通知（紀念日、情人節、台灣節慶與自訂節日都會提醒）。"
      : level === "big"
      ? "已設定為：只大節日（情人節、春節、中秋等大節日才會提醒，自訂節日依然會提醒）。"
      : "已關閉所有自動提醒，如需再開啟，輸入「通知設定」即可。";

  await client.replyMessage(replyToken, {
    type: "text",
    text: msg
  });
}

// ===== 自訂節日 =====

function isValidDateStr(str) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(str)) return false;
  const d = new Date(str);
  if (Number.isNaN(d.getTime())) return false;
  const [y, m, day] = str.split("-").map(n => parseInt(n, 10));
  return (
    d.getFullYear() === y &&
    d.getMonth() + 1 === m &&
    d.getDate() === day
  );
}

// 新增自訂節日：args = "2025-12-31 名稱"
async function handleAddCustomFestival(userId, args, replyToken) {
  const [dateStr, ...rest] = args.split(" ");
  const title = rest.join(" ").trim();

  if (!dateStr || !title) {
    return client.replyMessage(replyToken, {
      type: "text",
      text: '格式錯誤，請用：\n「新增節日 2025-12-31 名稱」'
    });
  }
  if (!isValidDateStr(dateStr)) {
    return client.replyMessage(replyToken, {
      type: "text",
      text: "日期格式要是 YYYY-MM-DD，例如：2025-12-31。"
    });
  }

  const user = ensureUser(userId);
  const id = `cf-${Date.now()}`;

  user.customFestivals = user.customFestivals || [];
  user.customFestivals.push({ id, date: dateStr, title });
  await saveMemories();

  return client.replyMessage(replyToken, {
    type: "text",
    text: `已新增自訂節日：${dateStr}「${title}」。`
  });
}

// 刪除自訂節日（依名稱完全比對）
async function handleRemoveCustomFestival(userId, name, replyToken) {
  if (!name) {
    return client.replyMessage(replyToken, {
      type: "text",
      text: '請輸入要刪除的節日名稱，例如：\n「刪除節日 跨年」'
    });
  }

  const user = ensureUser(userId);
  user.customFestivals = user.customFestivals || [];

  const idx = user.customFestivals.findIndex(f => f.title === name);
  if (idx === -1) {
    return client.replyMessage(replyToken, {
      type: "text",
      text: `找不到名稱為「${name}」的自訂節日。`
    });
  }

  const removed = user.customFestivals.splice(idx, 1)[0];
  await saveMemories();

  return client.replyMessage(replyToken, {
    type: "text",
    text: `已刪除自訂節日：${removed.date}「${removed.title}」。`
  });
}

// 列出自訂節日清單
async function handleListCustomFestivals(userId, replyToken) {
  const user = ensureUser(userId);
  const list = user.customFestivals || [];

  if (!list.length) {
    return client.replyMessage(replyToken, {
      type: "text",
      text:
        "目前還沒有任何自訂節日，可以用：\n「新增節日 2025-12-31 名稱」來新增。"
    });
  }

  const lines = list
    .sort((a, b) => (a.date < b.date ? -1 : 1))
    .map(f => `• ${f.date}：${f.title}`);

  return client.replyMessage(replyToken, {
    type: "text",
    text: "你的自訂節日：\n" + lines.join("\n")
  });
}

module.exports = {
  handleUserText
};
