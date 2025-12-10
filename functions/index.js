const { setGlobalOptions } = require("firebase-functions");
const { onRequest } = require("firebase-functions/v2/https");
const { onSchedule } = require("firebase-functions/v2/scheduler");
const logger = require("firebase-functions/logger");

const line = require("@line/bot-sdk");

// 全域設定（可保留）
setGlobalOptions({ maxInstances: 10 });

// 從你的 .env 或直接寫死（建議改成用環境變數）
// 先用 process.env，等等在 Firebase console 裡設定
const config = {
  channelAccessToken: process.env.LINE_CHANNEL_ACCESS_TOKEN,
  channelSecret: process.env.LINE_CHANNEL_SECRET
};

const client = new line.Client(config);

/**
 * LINE Webhook（Functions 版）
 * 部署後的 URL 會長得像：
 * https://<region>-<project>.cloudfunctions.net/lineWebhook
 * 再拿去貼到 LINE Developers Webhook URL。
 */
exports.lineWebhook = onRequest(async (req, res) => {
  // LINE Webhook 只接受 POST
  if (req.method !== "POST") {
    return res.status(405).send("Method Not Allowed");
  }

  try {
    const events = req.body.events || [];

    // 這裡先做一個最小示範：收到文字就回「OK」
    const results = await Promise.all(
      events.map(async (event) => {
        if (event.type === "message" && event.message.type === "text") {
          return client.replyMessage(event.replyToken, {
            type: "text",
            text: "OK（Firebase Functions 已連上）"
          });
        }
        return Promise.resolve(null);
      })
    );

    logger.info("Handled events", { count: results.length });
    return res.status(200).send("OK");
  } catch (err) {
    logger.error("LINE Webhook error", err);
    return res.status(500).send("Error");
  }
});

/**
 * 每天 00:00 觸發一次的排程示範（台北時間）
 * 先只寫 log，之後你可以把原本 node-cron 的情人節 / 自訂節日邏輯搬進來。
 */
exports.dailyJob = onSchedule(
  {
    schedule: "0 0 * * *",
    timeZone: "Asia/Taipei"
  },
  async (event) => {
    logger.info("DailyJob triggered", { at: new Date().toISOString() });
    // 之後：在這裡讀 memories.json、做節慶推播等
  }
);
