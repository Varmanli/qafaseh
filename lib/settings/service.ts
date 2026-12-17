import { cache } from "react";
import { db } from "@/db";
import { SiteSetting } from "@/db/schema";
import {
  BOOLEAN_SETTING_KEYS,
  SITE_SETTINGS_DEFAULTS,
  type SiteSettings,
} from "@/lib/settings/types";

const BOOLEAN_KEYS = new Set<string>(BOOLEAN_SETTING_KEYS as string[]);

function rowsToSettings(rows: { key: string; value: string | null }[]): SiteSettings {
  const map = new Map(rows.map((r) => [r.key, r.value]));
  const out = { ...SITE_SETTINGS_DEFAULTS };

  for (const key of Object.keys(out) as (keyof SiteSettings)[]) {
    if (!map.has(key)) continue;
    const raw = map.get(key);
    if (raw === null || raw === undefined) continue;

    if (BOOLEAN_KEYS.has(key)) {
      (out[key] as boolean) = raw === "true";
    } else {
      (out[key] as string) = raw;
    }
  }
  return out;
}

// Share reads within a server render, without retaining stale settings across requests.
export const getSiteSettings = cache(async (): Promise<SiteSettings> => {
  let value: SiteSettings;
  try {
    const rows = await db
      .select({ key: SiteSetting.key, value: SiteSetting.value })
      .from(SiteSetting);
    value = rowsToSettings(rows);
  } catch {
    // اگر جدول هنوز migrate نشده باشد، به‌جای کرش‌کردنِ صفحه‌های عمومی،
    // به پیش‌فرض‌ها برمی‌گردیم.
    value = { ...SITE_SETTINGS_DEFAULTS };
  }

  return value;
});

function settingsToRows(
  settings: SiteSettings,
): { key: string; value: string }[] {
  return (Object.keys(settings) as (keyof SiteSettings)[]).map((key) => {
    const v = settings[key];
    return { key, value: typeof v === "boolean" ? String(v) : String(v ?? "") };
  });
}

/**
 * تنظیمات را به‌صورت اتمیک ذخیره می‌کند: کل مجموعه در یک تراکنش upsert می‌شود،
 * پس یا همه‌ی تغییرات اعمال می‌شوند یا هیچ‌کدام. مقدار نهاییِ ذخیره‌شده برمی‌گردد.
 */
export async function updateSiteSettings(
  settings: SiteSettings,
): Promise<SiteSettings> {
  const now = new Date();
  const rows = settingsToRows(settings).map((r) => ({ ...r, updatedAt: now }));

  await db.transaction(async (tx) => {
    for (const row of rows) {
      await tx
        .insert(SiteSetting)
        .values(row)
        .onConflictDoUpdate({
          target: SiteSetting.key,
          set: { value: row.value, updatedAt: now },
        });
    }
  });

  // تضمین تازگی: مستقیماً مقدار ذخیره‌شده را برمی‌گردانیم.
  const saved = { ...SITE_SETTINGS_DEFAULTS, ...settings };
  return saved;
}
