export const SITE_FONT_IDS = ["Vazir", "Dastkhat", "Vazirmatn", "Estedad", "Shabnam", "Sahel", "Samim", "Yekan", "NotoNastaliqUrdu"] as const;
export const SITE_FONT_OPTIONS = [
  { value: "NotoNastaliqUrdu", label: "نستعلیق" },
  { value: "Vazir", label: "وزیر" },
  { value: "Dastkhat", label: "دست‌خط" },
  { value: "Vazirmatn", label: "وزیرمتن" },
  { value: "Estedad", label: "استعداد" },
  { value: "Shabnam", label: "شبنم" },
  { value: "Sahel", label: "ساحل" },
  { value: "Samim", label: "صمیم" },
  { value: "Yekan", label: "یکان" },
] as const;

export function siteFontStack(value: string): string {
  const font = SITE_FONT_OPTIONS.find(option => option.value === value)?.value ?? "Vazir";
  return `"${font}", "Vazir", Tahoma, Arial, sans-serif`;
}
