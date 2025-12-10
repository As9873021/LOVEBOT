const fs = require('fs-extra');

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
      holidays: defaultHolidays(),
      settings: {
        notifyLevel: 'all' // 'all' | 'big' | 'none'
      },
      // 使用者自訂節日
      customFestivals: [] // { id, date: 'YYYY-MM-DD', title }
    };
  } else {
    if (!memories.users[userId].settings) {
      memories.users[userId].settings = { notifyLevel: 'all' };
    } else if (!memories.users[userId].settings.notifyLevel) {
      memories.users[userId].settings.notifyLevel = 'all';
    }
    if (!memories.users[userId].customFestivals) {
      memories.users[userId].customFestivals = [];
    }
  }
  return memories.users[userId];
}

function ensureGroup(groupId) {
  if (!memories.groups[groupId]) {
    memories.groups[groupId] = {
      albums: {},
      attractions: [],
      customAttractionsByCity: {},
      stats: { photos: 0, checkins: 0 },
      countdowns: [],
      holidays: [],
      pendingFlow: null
    };
  } else if (typeof memories.groups[groupId].pendingFlow === 'undefined') {
    memories.groups[groupId].pendingFlow = null;
  }
  return memories.groups[groupId];
}

// 12 個每月 14 號情人節＋含意
const FIXED_VALENTINES = [
  {
    id: 'val-0114',
    month: 1,
    day: 14,
    name: '1/14 日記情人節',
    meaning: '互送日記本，一起紀錄新一年的戀愛與生活。'
  },
  {
    id: 'val-0214',
    month: 2,
    day: 14,
    name: '2/14 西洋情人節',
    meaning: '以巧克力和禮物表達愛意，是一年中最經典的情人節。'
  },
  {
    id: 'val-0314',
    month: 3,
    day: 14,
    name: '3/14 白色情人節',
    meaning: '回應 2/14 收到的告白，用白色禮物說「我也喜歡你」。'
  },
  {
    id: 'val-0414',
    month: 4,
    day: 14,
    name: '4/14 黑色情人節',
    meaning: '單身的人也有專屬節日，一起吃黑色食物自嘲又放鬆。'
  },
  {
    id: 'val-0514',
    month: 5,
    day: 14,
    name: '5/14 玫瑰情人節',
    meaning: '用不同顏色與朵數的玫瑰表達各種愛的訊息。'
  },
  {
    id: 'val-0614',
    month: 6,
    day: 14,
    name: '6/14 親吻情人節',
    meaning: '用親吻和擁抱拉近距離，讓感情升溫的一天。'
  },
  {
    id: 'val-0714',
    month: 7,
    day: 14,
    name: '7/14 銀色情人節',
    meaning: '象徵把另一半介紹給家人朋友，關係更正式。'
  },
  {
    id: 'val-0814',
    month: 8,
    day: 14,
    name: '8/14 綠色情人節',
    meaning: '一起到戶外踏青或露營，在大自然中約會放鬆。'
  },
  {
    id: 'val-0914',
    month: 9,
    day: 14,
    name: '9/14 音樂 / 相片情人節',
    meaning: '聽音樂、拍合照，為兩人的回憶新增一頁。'
  },
  {
    id: 'val-1014',
    month: 10,
    day: 14,
    name: '10/14 葡萄酒情人節',
    meaning: '小酌紅酒配晚餐，聊聊彼此的未來與心裡話。'
  },
  {
    id: 'val-1114',
    month: 11,
    day: 14,
    name: '11/14 電影情人節',
    meaning: '一起看電影或追劇，把這天當成專屬約會夜。'
  },
  {
    id: 'val-1214',
    month: 12,
    day: 14,
    name: '12/14 擁抱情人節',
    meaning: '用擁抱感謝這一年的陪伴，也迎接新的開始。'
  }
];

module.exports = {
  MEM_PATH,
  memories,
  loadMemories,
  saveMemories,
  ensureUser,
  ensureGroup,
  FIXED_VALENTINES
};
