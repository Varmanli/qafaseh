import type { GolestanSampleStory } from "./sample";

export const GOLESTAN_CHAPTERS = [
  "دیباچه",
  "باب اول در سیرت پادشاهان",
  "باب دوم در اخلاق درویشان",
  "باب سوم در فضیلت قناعت",
  "باب چهارم در فواید خاموشی",
  "باب پنجم در عشق و جوانی",
  "باب ششم در ضعف و پیری",
  "باب هفتم در تأثیر تربیت",
  "باب هشتم در آداب صحبت",
  "خاتمهٔ گلستان",
];

export function getGolestanChapter(story: GolestanSampleStory) {
  if (story.slug === "dibache") return 0;
  if (story.source.title === "خاتمهٔ گلستان") return 9;
  return Number(story.source.path.match(/gbab(\d+)\//)?.[1] ?? 0);
}
