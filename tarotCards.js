// tarotCards.js

const TAROT_CARDS = [
  // Major Arcana
  {
    id: 0,
    code: "major_00",
    nameZh: "愚者",
    nameEn: "The Fool",
    arcana: "major",
    number: 0,
    meanings: {
      love: {
        up: "新的邂逅與自由的感情氛圍，鼓勵你勇敢踏出第一步，但也要尊重對方的節奏。",
        rev: "衝動投入或一時興起的關係，容易忽略承諾與責任，先想清楚再答應。"
      },
      career: {
        up: "適合嘗試新計畫或轉換跑道，保持好奇與彈性會帶來機會。",
        rev: "缺乏規劃與準備，貿然行動可能造成錯誤或資源浪費。"
      },
      health: {
        up: "整體狀態輕鬆、有活力，持續活動與戶外走走會更好。",
        rev: "粗心大意，小心旅遊或通勤中的意外與跌倒。"
      }
    }
  },
  {
    id: 1,
    code: "major_01",
    nameZh: "魔術師",
    nameEn: "The Magician",
    arcana: "major",
    number: 1,
    meanings: {
      love: {
        up: "溝通順暢、魅力提升，適合主動表達與告白。",
        rev: "言語包裝過多或心口不一，需留意操控與欺瞞。"
      },
      career: {
        up: "能力被看見，有機會主導專案或展現專業技術。",
        rev: "目標不清或資源運用不當，容易用錯方法。"
      },
      health: {
        up: "身心反應敏銳，適合開始新的訓練或調整作息。",
        rev: "作息不穩、過度用腦，留意頭痛與神經緊繃。"
      }
    }
  },
  {
    id: 2,
    code: "major_02",
    nameZh: "女祭司",
    nameEn: "The High Priestess",
    arcana: "major",
    number: 2,
    meanings: {
      love: {
        up: "理性觀察與穩定距離，感情進展緩慢但有深度。",
        rev: "過度冷靜或壓抑情感，導致誤會與疏離。"
      },
      career: {
        up: "適合做研究、分析與靜態工作，相信自己的直覺判斷。",
        rev: "資訊不透明或自己忽略內在聲音，容易判斷失準。"
      },
      health: {
        up: "需要安靜休息與調整身心平衡，睡眠品質很重要。",
        rev: "情緒悶在心裡，可能影響內分泌或生理週期。"
      }
    }
  },
  { id: 3,  code: "major_03", nameZh: "女皇",     nameEn: "The Empress",       arcana: "major", number: 3 },
  { id: 4,  code: "major_04", nameZh: "皇帝",     nameEn: "The Emperor",       arcana: "major", number: 4 },
  { id: 5,  code: "major_05", nameZh: "教皇",     nameEn: "The Hierophant",    arcana: "major", number: 5 },
  { id: 6,  code: "major_06", nameZh: "戀人",     nameEn: "The Lovers",        arcana: "major", number: 6 },
  { id: 7,  code: "major_07", nameZh: "戰車",     nameEn: "The Chariot",       arcana: "major", number: 7 },
  { id: 8,  code: "major_08", nameZh: "力量",     nameEn: "Strength",          arcana: "major", number: 8 },
  { id: 9,  code: "major_09", nameZh: "隱者",     nameEn: "The Hermit",        arcana: "major", number: 9 },
  { id: 10, code: "major_10", nameZh: "命運之輪", nameEn: "Wheel of Fortune",  arcana: "major", number: 10 },
  { id: 11, code: "major_11", nameZh: "正義",     nameEn: "Justice",           arcana: "major", number: 11 },
  { id: 12, code: "major_12", nameZh: "倒吊人",   nameEn: "The Hanged Man",    arcana: "major", number: 12 },
  { id: 13, code: "major_13", nameZh: "死亡",     nameEn: "Death",             arcana: "major", number: 13 },
  { id: 14, code: "major_14", nameZh: "節制",     nameEn: "Temperance",        arcana: "major", number: 14 },
  { id: 15, code: "major_15", nameZh: "惡魔",     nameEn: "The Devil",         arcana: "major", number: 15 },
  { id: 16, code: "major_16", nameZh: "高塔",     nameEn: "The Tower",         arcana: "major", number: 16 },
  { id: 17, code: "major_17", nameZh: "星星",     nameEn: "The Star",          arcana: "major", number: 17 },
  { id: 18, code: "major_18", nameZh: "月亮",     nameEn: "The Moon",          arcana: "major", number: 18 },
  { id: 19, code: "major_19", nameZh: "太陽",     nameEn: "The Sun",           arcana: "major", number: 19 },
  { id: 20, code: "major_20", nameZh: "審判",     nameEn: "Judgement",         arcana: "major", number: 20 },
  { id: 21, code: "major_21", nameZh: "世界",     nameEn: "The World",         arcana: "major", number: 21 },

  // Wands
  { id: 22, code: "wands_01", nameZh: "權杖一",   nameEn: "Ace of Wands",      arcana: "minor", suit: "wands", rank: "A" },
  { id: 23, code: "wands_02", nameZh: "權杖二",   nameEn: "Two of Wands",      arcana: "minor", suit: "wands", rank: "2" },
  { id: 24, code: "wands_03", nameZh: "權杖三",   nameEn: "Three of Wands",    arcana: "minor", suit: "wands", rank: "3" },
  { id: 25, code: "wands_04", nameZh: "權杖四",   nameEn: "Four of Wands",     arcana: "minor", suit: "wands", rank: "4" },
  { id: 26, code: "wands_05", nameZh: "權杖五",   nameEn: "Five of Wands",     arcana: "minor", suit: "wands", rank: "5" },
  { id: 27, code: "wands_06", nameZh: "權杖六",   nameEn: "Six of Wands",      arcana: "minor", suit: "wands", rank: "6" },
  { id: 28, code: "wands_07", nameZh: "權杖七",   nameEn: "Seven of Wands",    arcana: "minor", suit: "wands", rank: "7" },
  { id: 29, code: "wands_08", nameZh: "權杖八",   nameEn: "Eight of Wands",    arcana: "minor", suit: "wands", rank: "8" },
  { id: 30, code: "wands_09", nameZh: "權杖九",   nameEn: "Nine of Wands",     arcana: "minor", suit: "wands", rank: "9" },
  { id: 31, code: "wands_10", nameZh: "權杖十",   nameEn: "Ten of Wands",      arcana: "minor", suit: "wands", rank: "10" },
  { id: 32, code: "wands_pg", nameZh: "權杖侍者", nameEn: "Page of Wands",     arcana: "minor", suit: "wands", rank: "page" },
  { id: 33, code: "wands_kn", nameZh: "權杖騎士", nameEn: "Knight of Wands",   arcana: "minor", suit: "wands", rank: "knight" },
  { id: 34, code: "wands_qn", nameZh: "權杖皇后", nameEn: "Queen of Wands",    arcana: "minor", suit: "wands", rank: "queen" },
  { id: 35, code: "wands_kg", nameZh: "權杖國王", nameEn: "King of Wands",     arcana: "minor", suit: "wands", rank: "king" },

  // Cups
  { id: 36, code: "cups_01", nameZh: "聖杯一",    nameEn: "Ace of Cups",       arcana: "minor", suit: "cups", rank: "A" },
  { id: 37, code: "cups_02", nameZh: "聖杯二",    nameEn: "Two of Cups",       arcana: "minor", suit: "cups", rank: "2" },
  { id: 38, code: "cups_03", nameZh: "聖杯三",    nameEn: "Three of Cups",     arcana: "minor", suit: "cups", rank: "3" },
  { id: 39, code: "cups_04", nameZh: "聖杯四",    nameEn: "Four of Cups",      arcana: "minor", suit: "cups", rank: "4" },
  { id: 40, code: "cups_05", nameZh: "聖杯五",    nameEn: "Five of Cups",      arcana: "minor", suit: "cups", rank: "5" },
  { id: 41, code: "cups_06", nameZh: "聖杯六",    nameEn: "Six of Cups",       arcana: "minor", suit: "cups", rank: "6" },
  { id: 42, code: "cups_07", nameZh: "聖杯七",    nameEn: "Seven of Cups",     arcana: "minor", suit: "cups", rank: "7" },
  { id: 43, code: "cups_08", nameZh: "聖杯八",    nameEn: "Eight of Cups",     arcana: "minor", suit: "cups", rank: "8" },
  { id: 44, code: "cups_09", nameZh: "聖杯九",    nameEn: "Nine of Cups",      arcana: "minor", suit: "cups", rank: "9" },
  { id: 45, code: "cups_10", nameZh: "聖杯十",    nameEn: "Ten of Cups",       arcana: "minor", suit: "cups", rank: "10" },
  { id: 46, code: "cups_pg", nameZh: "聖杯侍者",  nameEn: "Page of Cups",      arcana: "minor", suit: "cups", rank: "page" },
  { id: 47, code: "cups_kn", nameZh: "聖杯騎士",  nameEn: "Knight of Cups",    arcana: "minor", suit: "cups", rank: "knight" },
  { id: 48, code: "cups_qn", nameZh: "聖杯皇后",  nameEn: "Queen of Cups",     arcana: "minor", suit: "cups", rank: "queen" },
  { id: 49, code: "cups_kg", nameZh: "聖杯國王",  nameEn: "King of Cups",      arcana: "minor", suit: "cups", rank: "king" },

  // Swords
  { id: 50, code: "swords_01", nameZh: "寶劍一",  nameEn: "Ace of Swords",     arcana: "minor", suit: "swords", rank: "A" },
  { id: 51, code: "swords_02", nameZh: "寶劍二",  nameEn: "Two of Swords",     arcana: "minor", suit: "swords", rank: "2" },
  { id: 52, code: "swords_03", nameZh: "寶劍三",  nameEn: "Three of Swords",   arcana: "minor", suit: "swords", rank: "3" },
  { id: 53, code: "swords_04", nameZh: "寶劍四",  nameEn: "Four of Swords",    arcana: "minor", suit: "swords", rank: "4" },
  { id: 54, code: "swords_05", nameZh: "寶劍五",  nameEn: "Five of Swords",    arcana: "minor", suit: "swords", rank: "5" },
  { id: 55, code: "swords_06", nameZh: "寶劍六",  nameEn: "Six of Swords",     arcana: "minor", suit: "swords", rank: "6" },
  { id: 56, code: "swords_07", nameZh: "寶劍七",  nameEn: "Seven of Swords",   arcana: "minor", suit: "swords", rank: "7" },
  { id: 57, code: "swords_08", nameZh: "寶劍八",  nameEn: "Eight of Swords",   arcana: "minor", suit: "swords", rank: "8" },
  { id: 58, code: "swords_09", nameZh: "寶劍九",  nameEn: "Nine of Swords",    arcana: "minor", suit: "swords", rank: "9" },
  { id: 59, code: "swords_10", nameZh: "寶劍十",  nameEn: "Ten of Swords",     arcana: "minor", suit: "swords", rank: "10" },
  { id: 60, code: "swords_pg", nameZh: "寶劍侍者",nameEn: "Page of Swords",    arcana: "minor", suit: "swords", rank: "page" },
  { id: 61, code: "swords_kn", nameZh: "寶劍騎士",nameEn: "Knight of Swords",  arcana: "minor", suit: "swords", rank: "knight" },
  { id: 62, code: "swords_qn", nameZh: "寶劍皇后",nameEn: "Queen of Swords",   arcana: "minor", suit: "swords", rank: "queen" },
  { id: 63, code: "swords_kg", nameZh: "寶劍國王",nameEn: "King of Swords",    arcana: "minor", suit: "swords", rank: "king" },

  // Pentacles
  { id: 64, code: "pent_01", nameZh: "錢幣一",    nameEn: "Ace of Pentacles",  arcana: "minor", suit: "pentacles", rank: "A" },
  { id: 65, code: "pent_02", nameZh: "錢幣二",    nameEn: "Two of Pentacles",  arcana: "minor", suit: "pentacles", rank: "2" },
  { id: 66, code: "pent_03", nameZh: "錢幣三",    nameEn: "Three of Pentacles",arcana: "minor", suit: "pentacles", rank: "3" },
  { id: 67, code: "pent_04", nameZh: "錢幣四",    nameEn: "Four of Pentacles", arcana: "minor", suit: "pentacles", rank: "4" },
  { id: 68, code: "pent_05", nameZh: "錢幣五",    nameEn: "Five of Pentacles", arcana: "minor", suit: "pentacles", rank: "5" },
  { id: 69, code: "pent_06", nameZh: "錢幣六",    nameEn: "Six of Pentacles",  arcana: "minor", suit: "pentacles", rank: "6" },
  { id: 70, code: "pent_07", nameZh: "錢幣七",    nameEn: "Seven of Pentacles",arcana: "minor", suit: "pentacles", rank: "7" },
  { id: 71, code: "pent_08", nameZh: "錢幣八",    nameEn: "Eight of Pentacles",arcana: "minor", suit: "pentacles", rank: "8" },
  { id: 72, code: "pent_09", nameZh: "錢幣九",    nameEn: "Nine of Pentacles", arcana: "minor", suit: "pentacles", rank: "9" },
  { id: 73, code: "pent_10", nameZh: "錢幣十",    nameEn: "Ten of Pentacles",  arcana: "minor", suit: "pentacles", rank: "10" },
  { id: 74, code: "pent_pg", nameZh: "錢幣侍者",  nameEn: "Page of Pentacles", arcana: "minor", suit: "pentacles", rank: "page" },
  { id: 75, code: "pent_kn", nameZh: "錢幣騎士",  nameEn: "Knight of Pentacles",arcana: "minor", suit: "pentacles", rank: "knight" },
  { id: 76, code: "pent_qn", nameZh: "錢幣皇后",  nameEn: "Queen of Pentacles",arcana: "minor", suit: "pentacles", rank: "queen" },
  { id: 77, code: "pent_kg", nameZh: "錢幣國王",  nameEn: "King of Pentacles", arcana: "minor", suit: "pentacles", rank: "king" }
];

// 抽 n 張不重複＋隨機正逆位
function drawCards(n = 3) {
  const indices = [...Array(TAROT_CARDS.length).keys()];
  for (let i = indices.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [indices[i], indices[j]] = [indices[j], indices[i]];
  }
  return indices.slice(0, n).map(i => {
    const card = TAROT_CARDS[i];
    const reversed = Math.random() < 0.5;
    return { id: card.id, reversed };
  });
}

function getCardById(id) {
  return TAROT_CARDS.find(c => c.id === id);
}

module.exports = { TAROT_CARDS, drawCards, getCardById };
