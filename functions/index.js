const { setGlobalOptions } = require("firebase-functions");
const { onRequest } = require("firebase-functions/v2/https");
const { onSchedule } = require("firebase-functions/v2/scheduler");
const logger = require("firebase-functions/logger");
const line = require("@line/bot-sdk");

const { handleUserText } = require("./userHandler");
const { handleGroupText, handleGroupImage } = require("./groupHandler");

setGlobalOptions({ maxInstances: 10 });

const config = {
  channelAccessToken: process.env.LINE_CHANNEL_ACCESS_TOKEN,
  channelSecret: process.env.LINE_CHANNEL_SECRET
};

const client = new line.Client(config);
exports.client = client; // 若其他檔案要用 client，可這樣導出

exports.lineWebhook = onRequest(async (req, res) => {
  if (req.method !== "POST") {
    return res.status(405).send("Method Not Allowed");
  }

  try {
    const events = req.body.events || [];

    await Promise.all(
      events.map(async event => {
        // 只處理 message 事件
        if (event.type !== "message") return;

        const replyToken = event.replyToken;
        const message = event.message;

        // 私聊
        if (event.source.type === "user" && message.type === "text") {
          const userId = event.source.userId;
          return handleUserText(userId, message.text, replyToken);
        }

        // 群組文字
        if (event.source.type === "group" && message.type === "text") {
          const groupId = event.source.groupId;
          return handleGroupText(groupId, message.text, replyToken);
        }

        // 群組圖片（若要用）
        if (event.source.type === "group" && message.type === "image") {
          const groupId = event.source.groupId;
          const messageId = message.id;
          return handleGroupImage(groupId, messageId, replyToken);
        }

        return;
      })
    );

    logger.info("Handled events", { count: events.length });
    return res.status(200).send("OK");
  } catch (err) {
    logger.error("LINE Webhook error", err);
    return res.status(500).send("Error");
  }
});

exports.dailyJob = onSchedule(
  {
    schedule: "0 0 * * *",
    timeZone: "Asia/Taipei"
  },
  async () => {
    logger.info("DailyJob triggered", { at: new Date().toISOString() });
  }
);
