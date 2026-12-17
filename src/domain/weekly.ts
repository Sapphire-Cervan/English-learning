import { itemLabel, type Catalog } from "./catalog";
import { addDays, formatChineseDate, isSunday, mondayOf, mostRecentSunday } from "./date";
import type { AppData, DayLog, LessonType } from "./types";

export interface FormalWeek {
  start: string;
  end: string;
  title: string;
}

export function formalWeek(today: string): FormalWeek {
  if (isSunday(today)) {
    return { start: mondayOf(today), end: today, title: "本週回顧" };
  }
  const end = mostRecentSunday(today);
  return { start: addDays(end, -6), end, title: "上週回顧" };
}

function inWeek(date: string, week: FormalWeek): boolean {
  return date >= week.start && date <= week.end;
}

export function currentWeek(today: string): FormalWeek {
  const start = mondayOf(today);
  return { start, end: addDays(start, 6), title: "本週進度" };
}

export function renderWeeklyReview(data: AppData, catalog: Catalog, today: string): string {
  return renderWeek(data, catalog, formalWeek(today));
}

export function renderWeek(data: AppData, catalog: Catalog, week: FormalWeek): string {
  const days = data.days.filter((day) => day.completed && inWeek(day.date, week));
  const lines: string[] = [];
  lines.push(`${week.title}`);
  lines.push(`${formatChineseDate(week.start)} – ${formatChineseDate(week.end)}`);
  lines.push("學習者：Cervan");
  lines.push("程度參考：約 TOEIC 350，目標 IELTS 7");
  lines.push("");
  lines.push(`完成天數：${days.length} 天`);
  lines.push(`目前連續學習：${data.meta.streak} 天`);
  lines.push("");
  lines.push("新學的內容");
  const learned = collectLearned(days, catalog);
  if (learned.length === 0) lines.push("（這週沒有完成的新內容）");
  else learned.forEach((line) => lines.push(`- ${line}`));
  const practiced = collectPracticed(days, catalog);
  if (practiced.length > 0) {
    lines.push("");
    lines.push("再練過的內容");
    practiced.forEach((line) => lines.push(`- ${line}`));
  }
  lines.push("");
  lines.push("複習與發音自評");
  const ratings = days.flatMap((day) => day.ratings);
  const good = ratings.filter((rating) => rating.rating === "good").length;
  const hard = ratings.filter((rating) => rating.rating === "hard").length;
  const again = ratings.filter((rating) => rating.rating === "again").length;
  const total = good + hard + again;
  lines.push(`- 張數：${total}`);
  lines.push(`- 記得：${good}`);
  lines.push(`- 有點難：${hard}`);
  lines.push(`- 忘了：${again}`);
  lines.push(`- 正確率（記得 ÷ 全部）：${total === 0 ? "這週沒有複習" : `${Math.round((good / total) * 100)}%`}`);
  lines.push("");
  lines.push("還不夠接近的發音");
  const flagged = unique(days.flatMap((day) => day.flaggedSoundIds));
  if (flagged.length === 0) lines.push("（沒有）");
  else flagged.forEach((id) => lines.push(`- ${itemLabel(catalog, "pronunciation", id)}`));
  lines.push("");
  lines.push("錯題");
  const misses = days.flatMap((day) => day.quizMisses);
  const forgotten = days.flatMap((day) =>
    day.ratings.filter((rating) => rating.rating === "again").map((rating) => ({
      type: rating.type,
      contentId: rating.contentId,
    })),
  );
  if (misses.length === 0 && forgotten.length === 0) lines.push("（沒有）");
  misses.forEach((miss) => {
    lines.push(`- [${label(miss.type)}] ${itemLabel(catalog, miss.type, miss.contentId)}`);
    lines.push(`  題目：${oneLine(miss.prompt)}`);
    lines.push(`  她的答案：${miss.wrong}`);
    lines.push(`  正解：${miss.correct}`);
    lines.push(`  解析：${oneLine(miss.explanation)}`);
  });
  forgotten
    .filter((item) => item.type !== "pronunciation")
    .forEach((item) => {
      lines.push(`- [${label(item.type)}] 複習時忘了：${itemLabel(catalog, item.type, item.contentId)}`);
    });
  lines.push("");
  lines.push("她寫或說的句子");
  const sentences = data.outputs.filter((output) => days.some((day) => day.date === output.date) && output.text);
  if (sentences.length === 0) lines.push("（沒有留下文字。如果只有錄音，錄音留在她的手機裡。）");
  else {
    sentences.forEach((output) => {
      const audio = output.recordingId ? "（有錄音）" : "";
      lines.push(`- ${output.date}：${output.text}${audio}`);
    });
  }
  lines.push("");
  lines.push("給家教：可依錯題和還不夠接近的音，調整下週計畫。");
  lines.push(`下一次要學的新內容類型：${nextTypeLabel(data)}（每完成一天才換類型，缺席不會跳過）`);
  return lines.join("\n");
}

function nextTypeLabel(data: AppData): string {
  const order = ["發音", "單字", "文法"] as const;
  return order[((data.meta.completedStudyDays % 3) + 3) % 3];
}

function label(type: LessonType): string {
  if (type === "vocab") return "單字";
  if (type === "grammar") return "文法";
  return "發音";
}

function oneLine(text: string): string {
  return text.replace(/\s+/g, " ").trim();
}

function unique(ids: string[]): string[] {
  return [...new Set(ids)];
}

function collectLearned(days: DayLog[], catalog: Catalog): string[] {
  const lines: string[] = [];
  for (const day of days) {
    for (const id of day.learnedIds) lines.push(`${day.date} ${label(day.type)}：${itemLabel(catalog, day.type, id)}`);
  }
  return lines;
}

function collectPracticed(days: DayLog[], catalog: Catalog): string[] {
  const lines: string[] = [];
  for (const day of days) {
    for (const id of day.practicedIds) {
      lines.push(`${day.date} ${label(day.type)}：${itemLabel(catalog, day.type, id)}`);
    }
  }
  return lines;
}

export function currentWeekCount(data: AppData, today: string): { start: string; end: string; completed: number } {
  const start = mondayOf(today);
  const end = addDays(start, 6);
  const completed = data.days.filter((day) => day.completed && day.date >= start && day.date <= end).length;
  return { start, end, completed };
}
