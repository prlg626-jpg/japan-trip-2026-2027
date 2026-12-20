export const OFFLINE_ACCESS_KEY = "japan-trip-2026-2027-offline-access-v1";

export interface OfflineAccessRecord {
  uid: string;
  email: string;
  displayName: string;
  unlockedAt: string;
  offlineEnabled: boolean;
  offlineSavedAt?: string;
}

export function readOfflineAccess(): OfflineAccessRecord | null {
  try {
    if (typeof localStorage === "undefined") return null;
    const raw = localStorage.getItem(OFFLINE_ACCESS_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<OfflineAccessRecord>;
    if (!parsed || !parsed.uid || !parsed.offlineEnabled) return null;
    return {
      uid: String(parsed.uid),
      email: String(parsed.email ?? ""),
      displayName: String(parsed.displayName ?? ""),
      unlockedAt: String(parsed.unlockedAt ?? ""),
      offlineEnabled: Boolean(parsed.offlineEnabled),
      offlineSavedAt: parsed.offlineSavedAt ? String(parsed.offlineSavedAt) : undefined,
    };
  } catch {
    return null;
  }
}

export function saveOfflineAccess(record: OfflineAccessRecord): void {
  try {
    if (typeof localStorage === "undefined") return;
    localStorage.setItem(OFFLINE_ACCESS_KEY, JSON.stringify(record));
  } catch {
    // Ignore storage quota errors in restricted webviews.
  }
}

export function clearOfflineAccess(): void {
  try {
    if (typeof localStorage === "undefined") return;
    if (typeof localStorage.removeItem === "function") {
      localStorage.removeItem(OFFLINE_ACCESS_KEY);
    } else {
      localStorage.setItem(OFFLINE_ACCESS_KEY, "");
    }
  } catch {
    // Ignore storage errors.
  }
}

export function formatOfflineTimestamp(iso?: string): string {
  if (!iso) return "Aún no guardada manualmente";
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  try {
    return new Intl.DateTimeFormat("es-CO", {
      day: "2-digit",
      month: "short",
      hour: "2-digit",
      minute: "2-digit",
    }).format(date);
  } catch {
    return date.toISOString();
  }
}

export interface OfflineSaveResult {
  ok: boolean;
  message: string;
  savedAt?: string;
  persisted?: boolean;
  cachedAssets?: number;
}

/** Warms the Service Worker cache, asks iOS/browser for persistent storage, and records a timestamp. */
export async function saveOfflineCopy(): Promise<OfflineSaveResult> {
  const savedAt = new Date().toISOString();
  let persisted = false;
  let cachedAssets = 0;

  try {
    if (typeof navigator !== "undefined" && navigator.storage?.persist) {
      persisted = await navigator.storage.persist().catch(() => false);
    }

    if (typeof caches !== "undefined") {
      const keys = await caches.keys();
      const tripKeys = keys.filter((key) => key.startsWith("japan-trip-2026-2027-"));
      const cacheName = tripKeys[tripKeys.length - 1] ?? "japan-trip-2026-2027-manual";
      const cache = await caches.open(cacheName);
      const base = new URL(import.meta.env.BASE_URL || "/", window.location.href).href;
      const toCache = [
        base,
        new URL("manifest.webmanifest", base).href,
        new URL("icons/icon.svg", base).href,
      ];

      // Include all currently loaded local JS/CSS assets so the app opens offline cleanly.
      const resources = Array.from(
        document.querySelectorAll<HTMLScriptElement | HTMLLinkElement>(
          'script[src], link[rel="stylesheet"][href]',
        ),
      )
        .map((el) => ("src" in el ? el.src : el.href))
        .filter((href) => href && href.startsWith(window.location.origin));

      const uniqueUrls = Array.from(new Set([...toCache, ...resources]));
      for (const url of uniqueUrls) {
        try {
          const existing = await cache.match(url);
          if (existing) {
            cachedAssets += 1;
            continue;
          }
          if (navigator.onLine) {
            const response = await fetch(url, { cache: "no-cache" });
            if (response.ok) {
              await cache.put(url, response.clone());
              cachedAssets += 1;
            }
          }
        } catch {
          // Skip individual asset errors if already offline.
        }
      }
    }

    if (typeof navigator !== "undefined" && "serviceWorker" in navigator) {
      const reg = await navigator.serviceWorker.getRegistration();
      if (reg && navigator.onLine) {
        await reg.update().catch(() => undefined);
      }
    }

    const existing = readOfflineAccess();
    if (existing) {
      saveOfflineAccess({ ...existing, offlineEnabled: true, offlineSavedAt: savedAt });
    }

    return {
      ok: true,
      savedAt,
      persisted,
      cachedAssets,
      message: navigator.onLine
        ? `Copia offline guardada (${cachedAssets} archivos listos). Se actualizará sola cuando haya internet.`
        : `Copia offline lista con los datos locales actuales (${cachedAssets} archivos en caché).`,
    };
  } catch (error) {
    return {
      ok: false,
      message:
        error instanceof Error
          ? `No se pudo completar la copia offline: ${error.message}`
          : "No se pudo completar la copia offline.",
    };
  }
}

export async function checkForAppUpdate(): Promise<{
  ok: boolean;
  updateReady: boolean;
  message: string;
}> {
  if (typeof navigator !== "undefined" && !navigator.onLine) {
    return {
      ok: true,
      updateReady: false,
      message: "Estás sin internet. Cuando te conectes se buscarán actualizaciones.",
    };
  }
  try {
    if (typeof navigator !== "undefined" && "serviceWorker" in navigator) {
      const reg = await navigator.serviceWorker.getRegistration();
      if (reg) {
        await reg.update();
        if (reg.waiting || reg.installing) {
          return {
            ok: true,
            updateReady: true,
            message: "Hay una versión nueva descargándose. Recarga para usarla.",
          };
        }
      }
    }
    return {
      ok: true,
      updateReady: false,
      message: "Ya tienes la última versión disponible.",
    };
  } catch (error) {
    return {
      ok: false,
      updateReady: false,
      message:
        error instanceof Error
          ? error.message
          : "No se pudo comprobar actualizaciones.",
    };
  }
}
