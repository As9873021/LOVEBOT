const LunarCalendar = require('lunar-calendar-zh');

// 計算日期差（天）
function daysDiff(dateStr) {
  const today = new Date();
  const target = new Date(dateStr + 'T00:00:00+08:00');
  const diff = target.setHours(0, 0, 0, 0) - today.setHours(0, 0, 0, 0);
  return Math.round(diff / 86400000);
}

function daysToMonthDay(month, day) {
  const today = new Date();
  let year = today.getFullYear();
  let target = new Date(year, month - 1, day);
  const today0 = new Date(
    today.getFullYear(),
    today.getMonth(),
    today.getDate()
  );
  if (target < today0) {
    year += 1;
    target = new Date(year, month - 1, day);
  }
  const diff = target - new Date();
  return Math.round(diff / 86400000);
}

function pad2(n) {
  return n.toString().padStart(2, '0');
}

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

// 台灣大節慶（農曆）6 個
const TAIWAN_LUNAR_FESTIVALS = [
  {
    id: 'lunar-new-year',
    month: 1,
    day: 1,
    name: '農曆新年（春節）',
    meaning: '農曆正月初一，是一年中最重要的團圓節。'
  },
  {
    id: 'lantern',
    month: 1,
    day: 15,
    name: '元宵節',
    meaning: '賞花燈、吃元宵或湯圓，也是台灣燈會的重要節日。'
  },
  {
    id: 'dragon-boat',
    month: 5,
    day: 5,
    name: '端午節',
    meaning: '划龍舟、吃粽子、掛香包與菖蒲艾草祈福。'
  },
  {
    id: 'ghost',
    month: 7,
    day: 15,
    name: '中元節（中元普渡）',
    meaning: '祭祀好兄弟、普渡供品是台灣常見習俗。'
  },
  {
    id: 'mid-autumn',
    month: 8,
    day: 15,
    name: '中秋節',
    meaning: '賞月、烤肉、吃月餅與柚子，共度團圓時光。'
  },
  {
    id: 'double-ninth',
    month: 9,
    day: 9,
    name: '重陽節',
    meaning: '登高、敬老，在台灣也象徵敬老節。'
  }
];

// 今天是否為上述 6 個農曆節慶
function getTodayTaiwanLunarFestival() {
  const today = new Date();
  const lunar = LunarCalendar.solarToLunar(
    today.getFullYear(),
    today.getMonth() + 1,
    today.getDate()
  );
  const hit = TAIWAN_LUNAR_FESTIVALS.find(
    f => f.month === lunar.lunarMonth && f.day === lunar.lunarDay
  );
  return hit || null;
}

module.exports = {
  daysDiff,
  daysToMonthDay,
  pad2,
  buildQuickReply,
  getTodayTaiwanLunarFestival
};
