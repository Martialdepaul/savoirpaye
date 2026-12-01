// Lecture des réglages de la plateforme en base (serveur uniquement), mise en cache jusqu'à leur modification.
import { eq } from "drizzle-orm";
import { unstable_cache } from "next/cache";
import { db } from "./db";
import { platformSetting } from "./db/schema";
import { DEFAULT_SETTINGS, normalizeSettings, type PlatformSettings } from "./settings";

export const SETTINGS_TAG = "platform-settings";
const ID = "main";

export const getSettings = unstable_cache(
  async (): Promise<PlatformSettings> => {
    try {
      const [row] = await db.select({ value: platformSetting.value }).from(platformSetting).where(eq(platformSetting.id, ID)).limit(1);
      return normalizeSettings(row?.value);
    } catch (e) {
      // Base indisponible : le site reste utilisable avec les valeurs par défaut
      console.error("[réglages] Lecture impossible :", e);
      return DEFAULT_SETTINGS;
    }
  },
  ["platform-settings"],
  { tags: [SETTINGS_TAG], revalidate: 3600 },
);

export async function saveSettings(value: PlatformSettings) {
  await db.insert(platformSetting).values({ id: ID, value }).onConflictDoUpdate({ target: platformSetting.id, set: { value, updatedAt: new Date() } });
}
