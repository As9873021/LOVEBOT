require('dotenv').config();
const express = require('express');
const cron = require('node-cron');
const crypto = require('crypto');

const { client, config } = require('./lineClient');
const {
  memories,
  loadMemories,
  saveMemories,
  ensureUser,
  ensureGroup,
  FIXED_VALENTINES
} = require('./memories');
const { handleUserText } = require('./userHandler');
const { handleGroupText, handleGroupImage } = require('./groupHandler');
const { daysDiff, getTodayTaiwanLunarFestival } = require('./utils');

const app = express();
app.use(express.json());
app.use('/public', express.static('public'));

// 簽章驗證
function verifyLineSignature(req, res, next) {
  const signature = req.headers['x-line-signature'];
  if (!signature) return res.status(401).end();

  const body = JSON.stringify(req.body || {});
  const hmac = crypto.createHmac('sha256', config.channelSecret);
  hmac.update(body);
  const digest = hmac.digest('base64');

  if (signature !== digest) return res.status(401).end();
  next();
}

// Webhook
app.post('/webhook', verifyLineSignature, async (req, res) => {
  const events = req.body.events || [];
  await Promise.all(events.map(handleEvent));
  res.status(200).end();
});

// 事件分流
async function handleEvent(event) {
  if (event.type !== 'message') return;
  const msg = event.message;
  const source = event.source;

  if (source.type === 'user') {
    if (msg.type === 'text') {
      await handleUserText(source.userId, msg.text.trim(), event.replyToken);
    }
    return;
  }

  if (source.type === 'group') {
    const groupId = source.groupId;
    if (msg.type === 'image') {
      await handleGroupImage(groupId, msg.id, event.replyToken);
    } else if (msg.type === 'text') {
      await handleGroupText(groupId, msg.text.trim(), event.replyToken);
    }
  }
}

/* 每月 14 號 00:00：紀念日 + 每月情人節 */
cron.schedule(
  '0 0 14 * *',
  async () => {
    await loadMemories();

    const today = new Date();
    const tMonth = today.getMonth() + 1;
    const tDay = today.getDate();

    const todayValentine = FIXED_VALENTINES.find(
      v => v.month === tMonth && v.day === tDay
    );

    // 個人
    for (const [userId, data] of Object.entries(memories.users)) {
      const level = data.settings?.notifyLevel || 'all';
      if (level === 'none') continue;

      const messages = [];

      // 紀念日倒數（一般事件，只在 all 時推）
      if (level === 'all') {
        for (const cd of data.countdowns || []) {
          const d = daysDiff(cd.date);
          if (d === 0) {
            messages.push(`🎉 今天是「${cd.title}」！`);
          } else if (d === 7 || d === 30) {
            messages.push(`⏳ 距離「${cd.title}」還有 ${d} 天`);
          }
        }
      }

      // 每月情人節：大節日，all / big 都推
      if (todayValentine) {
        messages.push(
          `💘 今天是「${todayValentine.name}」！\n${todayValentine.meaning}`
        );
      }

      if (!messages.length) continue;

      try {
        await client.pushMessage(userId, {
          type: 'text',
          text: messages.join('\n')
        });
      } catch (err) {
        console.error('Push to user error:', userId, err.statusMessage || err.message);
      }
    }

    // 群組（不做 notifyLevel）
    for (const [groupId, g] of Object.entries(memories.groups)) {
      const messages = [];

      for (const cd of g.countdowns || []) {
        const d = daysDiff(cd.date);
        if (d === 0) {
          messages.push(`🎉 今天是群組活動「${cd.title}」！`);
        } else if (d === 7 || d === 1) {
          messages.push(`⏳ 距離群組活動「${cd.title}」還有 ${d} 天`);
        }
      }

      if (todayValentine) {
        messages.push(
          `💘 今天是「${todayValentine.name}」！\n${todayValentine.meaning}`
        );
      }

      if (!messages.length) continue;

      try {
        await client.pushMessage(groupId, {
          type: 'text',
          text: messages.join('\n')
        });
      } catch (err) {
        console.error('Push to group error:', groupId, err.statusMessage || err.message);
      }
    }
  },
  { timezone: 'Asia/Taipei' }
);

/* 每天 00:00：台灣 6 個農曆大節慶（大節日） */
cron.schedule(
  '0 0 * * *',
  async () => {
    await loadMemories();

    const todayFestival = getTodayTaiwanLunarFestival();
    if (!todayFestival) return;

    const text = `🎊 今天是「${todayFestival.name}」！\n${todayFestival.meaning}`;

    // 個人：notifyLevel != none 都推
    for (const [userId, data] of Object.entries(memories.users)) {
      const level = data.settings?.notifyLevel || 'all';
      if (level === 'none') continue;

      try {
        await client.pushMessage(userId, {
          type: 'text',
          text
        });
      } catch (err) {
        console.error(
          'Festival push to user error:',
          userId,
          err.statusMessage || err.message
        );
      }
    }

    // 群組
    for (const groupId of Object.keys(memories.groups)) {
      try {
        await client.pushMessage(groupId, {
          type: 'text',
          text
        });
      } catch (err) {
        console.error(
          'Festival push to group error:',
          groupId,
          err.statusMessage || err.message
        );
      }
    }
  },
  { timezone: 'Asia/Taipei' }
);

/* 每天 00:05：使用者自訂節日倒數與當天提醒 */
cron.schedule(
  '5 0 * * *',
  async () => {
    await loadMemories();

    for (const [userId, data] of Object.entries(memories.users)) {
      const level = data.settings?.notifyLevel || 'all';
      if (level === 'none') continue;

      const list = data.customFestivals || [];
      if (!list.length) continue;

      const messages = [];

      for (const f of list) {
        const d = daysDiff(f.date);
        if (d === 0) {
          messages.push(`🎉 今天是你的自訂節日「${f.title}」！`);
        } else if (d === 7 || d === 1) {
          messages.push(`⏳ 距離你的自訂節日「${f.title}」還有 ${d} 天。`);
        }
      }

      if (!messages.length) continue;

      try {
        await client.pushMessage(userId, {
          type: 'text',
          text: messages.join('\n')
        });
      } catch (err) {
        console.error(
          'Custom festival push to user error:',
          userId,
          err.statusMessage || err.message
        );
      }
    }
  },
  { timezone: 'Asia/Taipei' }
);

// 啟動 server
const port = process.env.PORT || 3000;
app.listen(port, () => {
  console.log('Server running on ' + port);
});
