export interface QrPass {
  id: string;
  activityId: string;
  label: string;
  subtitle?: string;
  code?: string;
  dataUrl: string;
  createdAt: string;
}

const DB_NAME = "japan-trip-qr-vault-v1";
const STORE_NAME = "passes";
const DB_VERSION = 1;

function hasIndexedDb(): boolean {
  return typeof indexedDB !== "undefined";
}

function openVault(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME, { keyPath: "id" });
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error ?? new Error("No se pudo abrir la bóveda de QRs"));
  });
}

export async function listQrPasses(): Promise<QrPass[]> {
  if (!hasIndexedDb()) return [];
  try {
    const db = await openVault();
    return await new Promise<QrPass[]>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, "readonly");
      const req = tx.objectStore(STORE_NAME).getAll();
      req.onsuccess = () => {
        const items = (req.result as QrPass[]) ?? [];
        items.sort((a, b) => a.createdAt.localeCompare(b.createdAt) || a.label.localeCompare(b.label));
        resolve(items);
      };
      req.onerror = () => reject(req.error ?? new Error("Error leyendo QRs"));
    });
  } catch {
    return [];
  }
}

export async function saveQrPassesBatch(passes: QrPass[]): Promise<void> {
  if (!hasIndexedDb() || !passes.length) return;
  const db = await openVault();
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, "readwrite");
    const store = tx.objectStore(STORE_NAME);
    for (const pass of passes) {
      store.put(pass);
    }
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error ?? new Error("Error guardando QRs"));
  });
}

export async function saveQrPass(pass: QrPass): Promise<void> {
  await saveQrPassesBatch([pass]);
}

export async function deleteQrPass(id: string): Promise<void> {
  if (!hasIndexedDb()) return;
  const db = await openVault();
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, "readwrite");
    tx.objectStore(STORE_NAME).delete(id);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error ?? new Error("Error eliminando QR"));
  });
}

export function exportQrVaultJson(passes: QrPass[]): void {
  const payload = JSON.stringify(
    {
      format: "japan-trip-qr-vault-v1",
      exportedAt: new Date().toISOString(),
      passes,
    },
    null,
    2,
  );
  const blob = new Blob([payload], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = "JapanTrip_QRs_PRIVADO.json";
  a.click();
  URL.revokeObjectURL(url);
}

export function parseQrVaultImport(raw: string): QrPass[] {
  const parsed = JSON.parse(raw) as { format?: string; passes?: Partial<QrPass>[] };
  if (!parsed || !Array.isArray(parsed.passes)) {
    throw new Error("El archivo no tiene el formato de paquete QR esperado.");
  }
  const valid: QrPass[] = [];
  for (const item of parsed.passes) {
    if (!item || !item.id || !item.activityId || !item.label || !item.dataUrl) continue;
    if (!String(item.dataUrl).startsWith("data:image/")) continue;
    valid.push({
      id: String(item.id),
      activityId: String(item.activityId),
      label: String(item.label),
      subtitle: item.subtitle ? String(item.subtitle) : undefined,
      code: item.code ? String(item.code) : undefined,
      dataUrl: String(item.dataUrl),
      createdAt: item.createdAt ? String(item.createdAt) : new Date().toISOString(),
    });
  }
  if (!valid.length) {
    throw new Error("No se encontraron códigos QR válidos en el archivo.");
  }
  return valid;
}

export function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(reader.error ?? new Error("No se pudo leer la imagen"));
    reader.readAsDataURL(file);
  });
}
