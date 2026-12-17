import source from "./preface-source.json";
import modern from "./preface-modern.json";
import type { GolestanSampleSection, GolestanSampleStory } from "./sample";

const section = source as GolestanSampleSection;
const arabicIndexes = new Set([0, 3, 13, 15, 17, 35, 36, 37, 73]);
const mixedPhrases: Record<number, string> = {
  20: "ما عَبَدْناکَ حقّ عبادتِک",
  28: "الناسُ عَلیٰ دینِ مُلُوکِهم",
  79: "اَلْکریمُ إِذا وَعَدَ وَفا",
  80: "اَلمؤیِّدُ مِنَ السَّماء المنصورُ عَلَی الْأَعْداء",
  84: "أَطالَ اللّهُ عُمرَهُ",
  102: "قَدِّمِ الْخروجَ قبلَ الْوُلوج",
};

export const GOLESTAN_PREFACE: GolestanSampleStory = {
  slug: "dibache",
  number: 0,
  title: "دیباچهٔ گلستان",
  summary: "سعدی دیباچه را با ستایش و سپاس خداوند آغاز می‌کند، از ارزش سخن سنجیده می‌گوید و در حکایت گردش بهاری، اندیشهٔ نوشتن گلستانی ماندگار را بازمی‌گوید.",
  narrative: modern.map((entry) => entry.text),
  image: "/classics/artwork/golestan-stories/dibache.webp",
  imageAlt: "سعدی و دوستش در باغ شیراز، میان گل‌ها و دست‌نوشته‌ای ساده",
  imageCaption: "دوست سعدی گل می‌چیند و سعدی از گلستانی می‌گوید که برگ‌هایش ماندگار می‌ماند.",
  glossary: [
    { word: "قربت", meaning: "نزدیکی به خداوند." },
    { word: "ممدّ حیات", meaning: "نیرو و یاری‌دهندهٔ زندگی." },
    { word: "انابت", meaning: "بازگشت و روی آوردن به خدا." },
    { word: "مکاشفت", meaning: "آشکار شدن حقیقت در تجربهٔ معنوی." },
    { word: "صاحبدل", meaning: "کسی که آگاهی و ذوق معنوی دارد." },
    { word: "عزلت", meaning: "گوشه‌گیری." },
    { word: "محاورت", meaning: "گفت‌وگو." },
    { word: "ایجاز", meaning: "کوتاه و پرمعنا سخن گفتن." },
  ],
  explanations: section.blocks.flatMap((block, index) =>
    block.kind === "couplet" ? [{ sourceIds: [block.sourceId], meaning: modern[index].text }] : [],
  ),
  arabicNotes: section.blocks.flatMap((block, index) => {
    const phrase = mixedPhrases[index] ??
      (arabicIndexes.has(index) ? (block.body ?? block.first ?? "") : "");
    return phrase ? [{ sourceId: block.sourceId, phrase, meaning: modern[index].text }] : [];
  }),
  source: section,
};
