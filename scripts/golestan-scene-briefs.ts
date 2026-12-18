import { writeFile } from "node:fs/promises";
import { GOLESTAN_READING_ORDER } from "../lib/classics/golestan/sample";

// Reusable scene briefs derived from the completed artwork descriptions.
const style = "نقاشی تاریخی ایرانی با رنگ مات و بافت قلم‌مو، نور طبیعی، رنگ‌های خاکی و خاموش، پوشش و معماری ساده، چهره‌های طبیعی و متنوع، پوشش نسبی موی زنان ایرانی، طیف طبیعی رنگ پوست، بدون نوشته و واترمارک.";
const scenes = GOLESTAN_READING_ORDER.map(story => ({
  sourceId: story.source.sourceId,
  slug: story.slug,
  image: story.image,
  caption: story.imageCaption,
  prompt: `${story.imageAlt}. ${style} قاب افقی با نسبت ۲ به ۱.`,
}));
writeFile("lib/classics/golestan/scene-briefs.json", JSON.stringify(scenes, null, 2) + "\n")
  .catch(error => { console.error(error.message); process.exitCode = 1; });
