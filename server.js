require('dotenv').config();
const line = require('@line/bot-sdk');
const express = require('express');
const fs = require('fs-extra');
const cron = require('node-cron');
const crypto = require('crypto'); // 自己驗證簽章用

const app = express();
app.use(express.json());
app.use('/public', express.static('public'));

// LINE 設定
const config = {
  channelSecret: process.env.LINE_CHANNEL_SECRET,
  channelAccessToken: process.env.LINE_CHANNEL_ACCESS_TOKEN
};
const client = new line.Client(config);

// 自製簽章驗證 middleware（取代 line.middleware）
function verifyLineSignature(req, res, next) {
  const signature = req.headers['x-line-signature'];
  if (!signature) {
    console.error('No x-line-signature header');
    return res.status(401).end();
  }

  const body = JSON.stringify(req.body || {});
  const hmac = crypto.createHmac('sha256', config.channelSecret);
  hmac.update(body);
  const digest = hmac.digest('base64');

  if (signature !== digest) {
    console.error('Signature mismatch');
    console.error('header :', signature);
    console.error('digest :', digest);
    return res.status(401).end();
  }

  next();
}

// Webhook 入口（使用自製簽章驗證）
app.post('/webhook', verifyLineSignature, async (req, res) => {
  const events = req.body.events || [];
  await Promise.all(events.map(handleEvent));
  res.status(200).end();
});

// 記憶檔案：熱門景點
const ATTRACTIONS_HOT_PATH = './data/attractions_hot.json';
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

// 記憶檔案：使用者 / 群組
const MEM_PATH = './data/memories.json';
let memories = { users: {}, groups: {} };

async function loadMemories() {
  try {
    memories = await fs.readJson(MEM_PATH);
  } catch {
    memories = { users: {}, groups: {} };
  }
}
async function saveMemories() {
  await fs.ensureDir('./data');
  await fs.writeJson(MEM_PATH, memories, { spaces: 2 });
}
loadMemories();

function defaultHolidays() {
  return [
    { id: 'val-214', title: '2/14 情人節', month: 2, day: 14 },
    { id: 'white-314', title: '3/14 白色情人節', month: 3, day: 14 },
    { id: 'xmas-1225', title: '12/25 聖誕節', month: 12, day: 25 }
  ];
}

function ensureUser(userId) {
  if (!memories.users[userId]) {
    memories.users[userId] = {
      countdowns: [],
      holidays: defaultHolidays()
    };
  }
  return memories.users[userId];
}
function ensureGroup(groupId) {
  if (!memories.groups[groupId]) {
    memories.groups[groupId] = {
      albums: {},                 // { "2025": [ {url, at}, ... ] }
      attractions: [],            // 已打卡景點（官方＋自訂）
      customAttractionsByCity: {},// { "嘉義": ["嘉義小木屋咖啡", ...] }
      stats: { photos: 0, checkins: 0 },
      countdowns: [],             // 群組活動倒數
      holidays: []                // 之後若要做群組節日可用
    };
  }
  return memories.groups[groupId];
}

// 小工具
function daysDiff(dateStr) {
  const today = new Date();
  const target = new Date(dateStr + 'T00:00:00+08:00');
  const diff = target.setHours(0,0,0,0) - today.setHours(0,0,0,0);
  return Math.round(diff / 86400000);
}
function daysToMonthDay(month, day) {
  const today = new Date();
  let year = today.getFullYear();
  let target = new Date(year, month - 1, day);
  const today0 = new Date(today.getFullYear(), today.getMonth(), today.getDate());
  if (target < today0) {
    year += 1;
    target = new Date(year, month - 1, day);
  }
  const diff = target - new Date();
  return Math.round(diff / 86400000);
}
function pad2(n) { return n.toString().padStart(2, '0'); }

// Quick Reply 小工具
function buildQuickReply(items) {
  return {
    items: items.map(i => ({
      type: 'action',
      action: {
        type: 'message',
        label: i.label,
        text: i.text
      }
    }))
  };
}

// 事件入口
async function handleEvent(event) {
  if (event.type !== 'message') return;
  const msg = event.message;
  const source = event.source;

  // 個人聊天：只支援倒數 & 節日
  if (source.type === 'user') {
    if (msg.type === 'text') {
      await handleUserText(source.userId, msg.text.trim(), event.replyToken);
    }
    return;
  }

  // 群組聊天：相簿/景點/統計/活動
  if (source.type === 'group') {
    const groupId = source.groupId;
    if (msg.type === 'image') {
      await handleGroupImage(groupId, msg.id, event.replyToken);
    } else if (msg.type === 'text') {
      await handleGroupText(groupId, msg.text.trim(), event.replyToken);
    }
  }
}

/* ------------------ 個人：倒數 & 節日 ------------------ */

async function handleUserText(userId, text, replyToken) {
  await loadMemories();
  const u = ensureUser(userId);

  // 新增倒數
  if (text.startsWith('新增倒數')) {
    const parts = text.replace('新增倒數', '').trim().split(/\s+/);
    const dateStr = parts[0];
    const title = parts.slice(1).join(' ') || '未命名紀念日';

    if (!/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) {
      return client.replyMessage(replyToken, {
        type: 'text',
        text: '格式錯誤，請輸入：\n新增倒數 2025-06-01 交往一週年'
      });
    }

    u.countdowns.push({ id: `cd-${Date.now()}`, title, date: dateStr });
    await saveMemories();

    const d = daysDiff(dateStr);
    return client.replyMessage(replyToken, {
      type: 'text',
      text: `✅ 已新增倒數日：${title}\n日期：${dateStr}\n還有 ${d} 天`,
      quickReply: buildQuickReply([
        { label: '看所有倒數', text: '倒數' },
        { label: '看節日', text: '節日' }
      ])
    });
  }

  // 移除單一倒數
  if (text.startsWith('移除倒數')) {
    const keyword = text.replace('移除倒數', '').trim();
    if (!keyword) {
      return client.replyMessage(replyToken, {
        type: 'text',
        text: '請在「移除倒數」後面加上關鍵字，例如：\n「移除倒數 交往一週年」'
      });
    }

    const beforeLen = u.countdowns.length;
    u.countdowns = u.countdowns.filter(cd => !cd.title.includes(keyword));
    await saveMemories();

    const removed = beforeLen - u.countdowns.length;
    if (!removed) {
      return client.replyMessage(replyToken, {
        type: 'text',
        text: `找不到標題含有「${keyword}」的倒數日。`
      });
    }

    return client.replyMessage(replyToken, {
      type: 'text',
      text: `🗑 已移除 ${removed} 個倒數日（關鍵字：「${keyword}」）。`
    });
  }

  // 清空所有倒數
  if (/清空倒數/.test(text)) {
    const count = u.countdowns.length;
    u.countdowns = [];
    await saveMemories();
    return client.replyMessage(replyToken, {
      type: 'text',
      text: count
        ? `🧹 已清空你的 ${count} 個倒數日。`
        : '目前本來就沒有任何倒數日。'
    });
  }

  // 查看倒數
  if (/倒數/.test(text)) {
    if (!u.countdowns.length) {
      return client.replyMessage(replyToken, {
        type: 'text',
        text: '目前還沒有紀念日，試試：\n「新增倒數 2025-06-01 交往一週年」'
      });
    }
    const sorted = [...u.countdowns].sort((a, b) => daysDiff(a.date) - daysDiff(b.date));
    const top = sorted.slice(0, 5).map(cd => {
      const d = daysDiff(cd.date);
      const label = d === 0 ? '就是今天！' : `還有 ${d} 天`;
      return `${cd.title}：${cd.date}（${label}）`;
    }).join('\n');

    return client.replyMessage(replyToken, {
      type: 'text',
      text: `🕰 你的紀念日倒數：\n${top}`,
      quickReply: buildQuickReply([
        { label: '新增倒數', text: '新增倒數 2025-06-01 交往一週年' },
        { label: '看節日', text: '節日' }
      ])
    });
  }

  // 新增節日
  if (text.startsWith('新增節日')) {
    const parts = text.replace('新增節日', '').trim().split(/\s+/);
    const dateStr = parts[0];
    const title = parts.slice(1).join(' ') || '未命名節日';
    const [y, m, d] = (dateStr || '').split('-').map(Number);
    if (!y || !m || !d) {
      return client.replyMessage(replyToken, {
        type: 'text',
        text: '格式錯誤，請輸入：\n「新增節日 2025-07-01 第一次見面」'
      });
    }

    u.holidays.push({ id: `hol-${Date.now()}`, title, month: m, day: d });
    await saveMemories();

    const diff = daysToMonthDay(m, d);
    return client.replyMessage(replyToken, {
      type: 'text',
      text: `✅ 已新增節日：${title}\n日期：${dateStr}\n還有 ${diff} 天`
    });
  }

  // 移除節日
  if (text.startsWith('移除節日')) {
    const keyword = text.replace('移除節日', '').trim();
    if (!keyword) {
      return client.replyMessage(replyToken, {
        type: 'text',
        text: '請在「移除節日」後面加上關鍵字，例如：\n「移除節日 第一次見面」'
      });
    }
    const beforeLen = u.holidays.length;
    u.holidays = u.holidays.filter(h => !h.title.includes(keyword));
    await saveMemories();
    const removed = beforeLen - u.holidays.length;
    return client.replyMessage(replyToken, {
      type: 'text',
      text: removed
        ? `🗑 已移除 ${removed} 個節日（關鍵字：「${keyword}」）。`
        : `找不到標題含有「${keyword}」的節日。`
    });
  }

  // 查看情人節 / 節日
  if (/情人節|節日/.test(text)) {
    const list = u.holidays.map(h => {
      const d = daysToMonthDay(h.month, h.day);
      const label = d === 0 ? '就是今天！' : `還有 ${d} 天`;
      return `${h.title}（${pad2(h.month)}/${pad2(h.day)}）：${label}`;
    }).join('\n');

    return client.replyMessage(replyToken, {
      type: 'text',
      text: `🌹 你的情人節 / 節日倒數：\n${list}`,
      quickReply: buildQuickReply([
        { label: '新增節日', text: '新增節日 2025-07-01 第一次見面' },
        { label: '移除節日', text: '移除節日 ' }
      ])
    });
  }

  // 本週提醒
  if (/本週提醒|這週提醒/.test(text)) {
    const within7Days = [];

    for (const cd of u.countdowns || []) {
      const d = daysDiff(cd.date);
      if (d >= 0 && d <= 7) {
        within7Days.push(`📌 ${cd.title}（${cd.date}）還有 ${d} 天`);
      }
    }
    for (const h of u.holidays || []) {
      const d = daysToMonthDay(h.month, h.day);
      if (d >= 0 && d <= 7) {
        within7Days.push(`🌹 ${h.title}（${pad2(h.month)}/${pad2(h.day)}）還有 ${d} 天`);
      }
    }

    if (!within7Days.length) {
      return client.replyMessage(replyToken, {
        type: 'text',
        text: '這 7 天內沒有特別的倒數或節日。'
      });
    }

    return client.replyMessage(replyToken, {
      type: 'text',
      text: `📅 這週的小提醒：\n${within7Days.join('\n')}`
    });
  }

  // 其他：提示
  return client.replyMessage(replyToken, {
    type: 'text',
    text:
      '這裡是你的個人紀念日小幫手～\n\n指令例：\n' +
      '- 新增倒數 2025-06-01 交往一週年\n' +
      '- 倒數\n' +
      '- 移除倒數 交往一週年\n' +
      '- 清空倒數\n' +
      '- 新增節日 2025-07-01 第一次見面\n' +
      '- 移除節日 第一次見面\n' +
      '- 節日\n' +
      '- 本週提醒'
  });
}

/* 每天 09:00 自動推播個人 & 群組倒數/節日提醒 */
cron.schedule('0 9 * * *', async () => {
  await loadMemories();

  // 個人
  for (const [userId, data] of Object.entries(memories.users)) {
    const messages = [];

    for (const cd of data.countdowns || []) {
      const d = daysDiff(cd.date);
      if (d === 0) messages.push(`🎉 今天是「${cd.title}」！`);
      else if (d === 7 || d === 30) messages.push(`⏳ 距離「${cd.title}」還有 ${d} 天`);
    }

    for (const h of data.holidays || []) {
      const d = daysToMonthDay(h.month, h.day);
      if (d === 0) messages.push(`🌹 今天是「${h.title}」！`);
      else if (d === 7 || d === 1) messages.push(`🌹 距離「${h.title}」還有 ${d} 天`);
    }

    if (messages.length) {
      try {
        await client.pushMessage(userId, {
          type: 'text',
          text: messages.join('\n')
        });
      } catch (err) {
        console.error('Push to user error:', userId, err.statusMessage || err.message);
      }
    }
  }

  // 群組：活動倒數
  for (const [groupId, g] of Object.entries(memories.groups)) {
    const messages = [];
    for (const cd of g.countdowns || []) {
      const d = daysDiff(cd.date);
      if (d === 0) messages.push(`🎉 今天是群組活動「${cd.title}」！`);
      else if (d === 7 || d === 1) messages.push(`⏳ 距離群組活動「${cd.title}」還有 ${d} 天`);
    }
    if (messages.length) {
      try {
        await client.pushMessage(groupId, {
          type: 'text',
          text: messages.join('\n')
        });
      } catch (err) {
        console.error('Push to group error:', groupId, err.statusMessage || err.message);
      }
    }
  }
}, { timezone: 'Asia/Taipei' });

/* ------------------ 群組：相簿 / 景點 / 統計 / 活動 ------------------ */

// 熱門景點清單（例如：台中熱門）
function buildHotAttractionsFlex(city, list) {
  const top10 = list.slice(0, 10);
  return {
    type: 'flex',
    altText: `${city}熱門景點`,
    contents: {
      type: 'bubble',
      size: 'mega',
      body: {
        type: 'box',
        layout: 'vertical',
        spacing: 'md',
        contents: [
          {
            type: 'text',
            text: `${city}熱門景點（共 ${list.length} 個）`,
            weight: 'bold',
            size: 'lg',
            wrap: true
          },
          {
            type: 'box',
            layout: 'vertical',
            spacing: 'sm',
            contents: top10.map((a, i) => ({
              type: 'text',
              text: `${i + 1}. ${a.name}`,
              size: 'sm',
              wrap: true
            }))
          }
        ]
      }
    }
  };
}

// 群組主選單（輸入「選單」才顯示）
function buildGroupMenuFlex() {
  return {
    type: 'flex',
    altText: '群組功能選單',
    contents: {
      type: 'bubble',
      size: 'mega',
      body: {
        type: 'box',
        layout: 'vertical',
        spacing: 'md',
        backgroundColor: '#fff0f6',
        contents: [
          {
            type: 'text',
            text: '情侶群組小幫手',
            weight: 'bold',
            size: 'lg',
            color: '#d6336c'
          },
          {
            type: 'box',
            layout: 'vertical',
            spacing: 'xs',
            margin: 'md',
            contents: [
              {
                type: 'text',
                text: '📸 相簿',
                weight: 'bold',
                size: 'sm'
              },
              {
                type: 'text',
                text: '在群組傳照片，就會自動存到年份相簿。',
                size: 'sm',
                wrap: true
              }
            ]
          },
          {
            type: 'box',
            layout: 'vertical',
            spacing: 'xs',
            margin: 'md',
            contents: [
              {
                type: 'text',
                text: '🗺️ 景點打卡',
                weight: 'bold',
                size: 'sm'
              },
              {
                type: 'text',
                text: '查熱門景點、打卡、查看尚未去過的清單。',
                size: 'sm',
                wrap: true
              }
            ]
          },
          {
            type: 'box',
            layout: 'vertical',
            spacing: 'xs',
            margin: 'md',
            contents: [
              {
                type: 'text',
                text: '📅 活動倒數',
                weight: 'bold',
                size: 'sm'
              },
              {
                type: 'text',
                text: '新增群組活動，會在 7 天前 / 前一天 / 當天自動提醒。',
                size: 'sm',
                wrap: true
              }
            ]
          }
        ]
      },
      footer: {
        type: 'box',
        layout: 'vertical',
        spacing: 'sm',
        contents: [
          {
            type: 'button',
            style: 'primary',
            color: '#ff8fab',
            action: {
              type: 'message',
              label: '看相簿提示',
              text: '@機器人 相簿'
            }
          },
          {
            type: 'button',
            style: 'secondary',
            action: {
              type: 'message',
              label: '看景點剩餘',
              text: '@機器人 景點'
            }
          },
          {
            type: 'button',
            style: 'secondary',
            action: {
              type: 'message',
              label: '看統計總覽',
              text: '@機器人 統計'
            }
          },
          {
            type: 'button',
            style: 'secondary',
            action: {
              type: 'message',
              label: '新增群組活動',
              text: '@機器人 新增活動教學'
            }
          },
          {
            type: 'button',
            style: 'secondary',
            action: {
              type: 'message',
              label: '查看活動倒數',
              text: '@機器人 活動倒數'
            }
          }
        ]
      }
    }
  };
}

// 單一縣市的景點進度 bubble（spots 已含官方＋自訂）
function buildCityAttractionBubble(city, citySpots, visitedNames) {
  const cityAllNames = citySpots.map(s => s.name);
  const visitedInCity = cityAllNames.filter(n => visitedNames.includes(n));
  const remainingInCity = cityAllNames.filter(n => !visitedNames.includes(n));

  const visitedPreview = visitedInCity.slice(0, 4);
  const remainingPreview = remainingInCity.slice(0, 10);

  return {
    type: 'bubble',
    size: 'mega',
    body: {
      type: 'box',
      layout: 'vertical',
      spacing: 'md',
      contents: [
        {
          type: 'text',
          text: `${city}景點進度`,
          weight: 'bold',
          size: 'lg'
        },
        {
          type: 'text',
          text: `已去過：${visitedInCity.length} / ${cityAllNames.length}`,
          size: 'sm',
          color: '#555555'
        },
        {
          type: 'box',
          layout: 'vertical',
          spacing: 'xs',
          contents: [
            {
              type: 'text',
              text: '✅ 已去過（前幾筆）：',
              size: 'sm',
              weight: 'bold'
            },
            {
              type: 'text',
              text: visitedInCity.length
                ? (visitedPreview.length ? visitedPreview.join('、') : '已去過但清單為空')
                : '這個縣市還沒有任何打卡紀錄',
              size: 'sm',
              wrap: true
            },
            visitedInCity.length > visitedPreview.length
              ? {
                  type: 'text',
                  text: `…還有 ${visitedInCity.length - visitedPreview.length} 個`,
                  size: 'xs',
                  color: '#999999'
                }
              : { type: 'filler' }
          ]
        },
        {
          type: 'separator',
          margin: 'md'
        },
        {
          type: 'box',
          layout: 'vertical',
          spacing: 'xs',
          contents: [
            {
              type: 'text',
              text: '📍 還沒去過（前幾筆）：',
              size: 'sm',
              weight: 'bold'
            },
            {
              type: 'text',
              text: remainingPreview.length
                ? remainingPreview.join('、')
                : '🎉 這個縣市的預設景點都去過啦！',
              size: 'sm',
              wrap: true
            },
            remainingInCity.length > remainingPreview.length
              ? {
                  type: 'text',
                  text: `…還有 ${remainingInCity.length - remainingPreview.length} 個`,
                  size: 'xs',
                  color: '#999999'
                }
              : { type: 'filler' }
          ]
        }
      ]
    }
  };
}

// 全台縣市景點進度 carousel（官方＋自訂）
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
    if (bubbles.length >= 10) break; // LINE carousel 最多 10 個 bubble
  }

  return {
    type: 'flex',
    altText: '全台景點打卡進度',
    contents: {
      type: 'carousel',
      contents: bubbles
    }
  };
}

// 群組文字處理
async function handleGroupText(groupId, rawText, replyToken) {
  await loadMemories();
  await loadHotByCity();
  const g = ensureGroup(groupId);

  const text = rawText.trim().replace(/^@?機器人\s*/, ''); // ★ 關鍵修正
  console.log('group text =', JSON.stringify(rawText), '=>', JSON.stringify(text));

  // 教學
  if (text === '新增活動教學') {
    return client.replyMessage(replyToken, {
      type: 'text',
      text:
        '要新增群組活動，請這樣輸入：\n' +
        '@機器人 新增活動 2026-01-01 新年出遊\n\n' +
        '日期格式：YYYY-MM-DD，後面接活動名稱，你可以改成任何日期與標題。'
    });
  }

  // 清空相簿
  if (/清空相簿/.test(text)) {
    g.albums = {};
    g.stats.photos = 0;
    await saveMemories();
    return client.replyMessage(replyToken, {
      type: 'text',
      text: '🧹 已清空這個群組的相簿與照片統計。'
    });
  }

  // 熱門景點
  const hotMatch = text.match(/^(.+?)熱門$/);
  if (hotMatch) {
    const city = hotMatch[1];
    const list = (HOT_BY_CITY[city] || []).slice(0, 10);
    if (!list.length) {
      return client.replyMessage(replyToken, {
        type: 'text',
        text: `目前沒有「${city}」的熱門景點資料。`
      });
    }
    return client.replyMessage(replyToken, buildHotAttractionsFlex(city, list));
  }

  // 新增活動
  if (text.startsWith('新增活動')) {
    const parts = text.replace('新增活動', '').trim().split(/\s+/);
    const dateStr = parts[0];
    const title = parts.slice(1).join(' ') || '未命名活動';

    if (!/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) {
      return client.replyMessage(replyToken, {
        type: 'text',
        text:
          '格式錯誤，請輸入：\n' +
          '@機器人 新增活動 2026-01-01 新年出遊\n' +
          '（日期可以換成你要的 YYYY-MM-DD）'
      });
    }
    g.countdowns = g.countdowns || [];
    g.countdowns.push({ id: `gcd-${Date.now()}`, title, date: dateStr });
    await saveMemories();

    const d = daysDiff(dateStr);
    return client.replyMessage(replyToken, {
      type: 'text',
      text: `✅ 已為這個群組新增活動：${title}\n日期：${dateStr}\n還有 ${d} 天`
    });
  }

  // 移除活動
  if (text.startsWith('移除活動')) {
    const keyword = text.replace('移除活動', '').trim();
    if (!keyword) {
      return client.replyMessage(replyToken, {
        type: 'text',
        text:
          '請在「移除活動」後面加上關鍵字，例如：\n' +
          '@機器人 移除活動 新年出遊'
      });
    }

    g.countdowns = g.countdowns || [];
    const beforeLen = g.countdowns.length;
    g.countdowns = g.countdowns.filter(cd => !cd.title.includes(keyword));
    await saveMemories();

    const removed = beforeLen - g.countdowns.length;
    return client.replyMessage(replyToken, {
      type: 'text',
      text: removed
        ? `🗑 已移除 ${removed} 個活動（關鍵字：「${keyword}」）。`
        : `找不到標題含有「${keyword}」的活動倒數。`
    });
  }

  // 活動倒數
  if (/活動倒數/.test(text)) {
    const list = (g.countdowns || []).map(cd => {
      const d = daysDiff(cd.date);
      const label = d === 0 ? '就是今天！' : `還有 ${d} 天`;
      return `${cd.title}：${cd.date}（${label}）`;
    });

    if (!list.length) {
      return client.replyMessage(replyToken, {
        type: 'text',
        text: '目前這個群組還沒有任何活動倒數。\n可以試試：@機器人 新增活動 2026-01-01 新年出遊'
      });
    }

    return client.replyMessage(replyToken, {
      type: 'text',
      text: `📅 群組活動倒數：\n` + list.join('\n')
    });
  }

  // 相簿提示
  if (/相簿/.test(text)) {
    return replyGroupAlbumHint(groupId, replyToken);
  }

  // 景點相關
  if (/景點|打卡|剩餘|取消打卡|解除打卡|移除打卡|清空景點|新增景點/.test(text)) {
    return handleGroupAttractions(groupId, text, replyToken);
  }

  // 統計總覽
  if (/統計|總覽/.test(text)) {
    return replyGroupStats(groupId, replyToken);
  }

  // 選單
  if (/^(選單|主選單|menu)$/i.test(text)) {
    return client.replyMessage(replyToken, buildGroupMenuFlex());
  }

  // 其他：只給簡單提示
  return client.replyMessage(replyToken, {
    type: 'text',
    text:
      '這個群組的小幫手聽得懂的關鍵字有：\n' +
      '- 相簿\n' +
      '- 景點 / 打卡\n' +
      '- 統計\n' +
      '- 新增活動 / 移除活動\n' +
      '- 活動倒數\n' +
      '- 選單（叫出主選單）'
  });
}

// 群組相簿提示
async function replyGroupAlbumHint(groupId, replyToken) {
  return client.replyMessage(replyToken, {
    type: 'text',
    text: '📸 在群組裡傳照片，就會自動加入群組相簿！\n之後你可以用 LIFF 做漂亮相簿頁。'
  });
}

// 群組統計
async function replyGroupStats(groupId, replyToken) {
  const g = ensureGroup(groupId);
  const years = Object.keys(g.albums);
  const albumCount = years.reduce((sum, y) => sum + g.albums[y].length, 0);

  const text =
    `📊 群組總覽\n\n` +
    `📸 相簿：${albumCount} 張\n` +
    `🗺️ 景點打卡：${g.attractions.length} 個\n` +
    `📅 活動倒數：${(g.countdowns || []).length} 個\n`;

  return client.replyMessage(replyToken, { type: 'text', text });
}

// 群組圖片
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
    type: 'text',
    text: `📸 已加入 ${year} 年群組相簿！目前共 ${g.stats.photos} 張照片`
  });
}

// 群組景點相關（沿用你原本的寫法）
async function handleGroupAttractions(groupId, text, replyToken) {
  await loadMemories();
  await loadHotByCity();
  const g = ensureGroup(groupId);
  const name = text.replace(/打卡|景點|去過|取消打卡|解除打卡|移除打卡/g, '').trim();

  const ALL_ATTR_NAMES = getAllAttractionNames();
  const cityKeys = Object.keys(HOT_BY_CITY);

  // 新增自訂景點
  if (text.startsWith('新增景點')) {
    const raw = text.replace('新增景點', '').trim();
    const parts = raw.split(/\s+/);

    if (parts.length < 2) {
      return client.replyMessage(replyToken, {
        type: 'text',
        text:
          '格式錯誤，請輸入：\n' +
          '新增景點 縣市 景點名稱\n\n' +
          '例如：\n' +
          '@機器人 新增景點 嘉義 嘉義小木屋咖啡'
      });
    }

    const city = parts[0];
    const spotName = parts.slice(1).join(' ');

    g.customAttractionsByCity = g.customAttractionsByCity || {};
    g.customAttractionsByCity[city] = g.customAttractionsByCity[city] || [];
    g.attractions = g.attractions || [];

    const existsInCity = g.customAttractionsByCity[city].includes(spotName);
    const existsInGlobal = g.attractions.includes(spotName);

    if (existsInCity || existsInGlobal) {
      return client.replyMessage(replyToken, {
        type: 'text',
        text: `⚠️ 「${city}」已經有景點「${spotName}」，不需重複新增。`
      });
    }

    g.customAttractionsByCity[city].push(spotName);
    g.attractions.push(spotName);
    g.stats.checkins += 1;
    await saveMemories();

    return client.replyMessage(replyToken, {
      type: 'text',
      text: `✅ 已在「${city}」新增自訂景點「${spotName}」，並加入打卡清單。`
    });
  }

  // 清空景點
  if (/清空景點/.test(text)) {
    const count = g.attractions.length;
    g.attractions = [];
    g.customAttractionsByCity = {};
    g.stats.checkins = 0;
    await saveMemories();
    return client.replyMessage(replyToken, {
      type: 'text',
      text: count
        ? `🧹 已清空這個群組的 ${count} 筆景點打卡紀錄。`
        : '目前本來就沒有任何景點打卡紀錄。'
    });
  }

  // 取消打卡
  if (/取消打卡|解除打卡|移除打卡/.test(text)) {
    const keyword = name;
    if (!keyword) {
      return client.replyMessage(replyToken, {
        type: 'text',
        text: '請在「取消打卡」後面加上景點名稱，例如：\n@機器人 取消打卡 嘉義公園與射日塔'
      });
    }

    const target = g.attractions.find(a => a.includes(keyword) || keyword.includes(a));
    if (!target) {
      return client.replyMessage(replyToken, {
        type: 'text',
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
      type: 'text',
      text: `🗑 已取消景點「${target}」的打卡紀錄。`
    });
  }

  // 指定縣市景點
  const city = cityKeys.find(c => text.startsWith(c) && /景點/.test(text));
  if (city) {
    const official = HOT_BY_CITY[city] || [];
    const customList =
      (g.customAttractionsByCity && g.customAttractionsByCity[city]) || [];
    const mergedSpots = [
      ...official,
      ...customList.map(name => ({ name }))
    ];

    if (!mergedSpots.length) {
      return client.replyMessage(replyToken, {
        type: 'text',
        text: `目前沒有「${city}」的景點資料。`
      });
    }

    return client.replyMessage(replyToken, {
      type: 'flex',
      altText: `${city}景點打卡進度`,
      contents: buildCityAttractionBubble(city, mergedSpots, g.attractions)
    });
  }

  // 沒指定景點名 → 全台 carousel
  if (!name) {
    return client.replyMessage(
      replyToken,
      buildAllCityAttractionCarousel(g.attractions, g.customAttractionsByCity)
    );
  }

  // 指定景點名稱打卡（只針對官方熱門表）
  const found = ALL_ATTR_NAMES.find(a => a.includes(name) || name.includes(a));
  if (!found) {
    return client.replyMessage(replyToken, {
      type: 'text',
      text: `找不到景點「${name}」，試試：${ALL_ATTR_NAMES.slice(0, 10).join('、')} ...`
    });
  }

  if (!g.attractions.includes(found)) {
    g.attractions.push(found);
    g.stats.checkins += 1;
    await saveMemories();
  }

  // 打卡成功後，也用全台 carousel 更新畫面
  return client.replyMessage(
    replyToken,
    buildAllCityAttractionCarousel(g.attractions, g.customAttractionsByCity)
  );
}

// 啟動 server
const port = process.env.PORT || 3000;
app.listen(port, () => {
  console.log('Server running on ' + port);
});
