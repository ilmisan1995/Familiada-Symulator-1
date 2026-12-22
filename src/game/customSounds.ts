export type SoundEffectKey =
  | 'correct'
  | 'buzzer'
  | 'duplicate'
  | 'flip'
  | 'introFanfare'
  | 'bankAward'
  | 'tick'
  | 'fastScore'
  | 'victory';

export interface SoundEffectMeta {
  key: SoundEffectKey;
  label: string;
  desc: string;
}

export const SOUND_EFFECT_LIST: SoundEffectMeta[] = [
  { key: 'introFanfare', label: 'Intro / Opening', desc: 'Saat membuka Opening atau mulai game' },
  { key: 'correct', label: 'Jawaban Benar', desc: 'Bel chime saat jawaban survei terbuka' },
  { key: 'buzzer', label: 'Salah (Buzzer X)', desc: 'Saat jawaban salah atau waktu habis' },
  { key: 'duplicate', label: 'Jawaban Duplikat', desc: 'Saat jawaban sudah ada / sama di Fast Money' },
  { key: 'flip', label: 'Transisi / Buka Kartu', desc: 'Saat berpindah soal atau membuka teks' },
  { key: 'bankAward', label: 'Beri Poin Bank', desc: 'Saat skor ronde diberikan ke tim pemenang' },
  { key: 'tick', label: 'Detik Timer', desc: 'Detak waktu pada ronde Fast Money' },
  { key: 'fastScore', label: 'Skor Fast Money', desc: 'Saat angka poin pemain dibuka' },
  { key: 'victory', label: 'Menang Fast Money', desc: 'Selebrasi saat total tembus 200+ poin' },
];

export interface StoredCustomSound {
  key: SoundEffectKey;
  name: string;
  mime: string;
  volume: number; // 0..1
  data: ArrayBuffer;
}

export interface CustomSoundInfo {
  key: SoundEffectKey;
  name: string;
  volume: number;
}

export const MAX_SOUND_BYTES = 10 * 1024 * 1024; // 10 MB per sound effect
const ALLOWED_AUDIO_EXT = /\.(mp3|wav|ogg|m4a|aac|webm|flac)$/i;

const DB_NAME = 'familiada_custom_sfx_v1';
const STORE_NAME = 'sounds';
const DB_VERSION = 1;

function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('IndexedDB tidak tersedia'));
      return;
    }
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME, { keyPath: 'key' });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error ?? new Error('Gagal membuka penyimpanan audio'));
  });
}

export async function readAudioFile(
  file: File,
  key: SoundEffectKey,
  volume: number = 1,
): Promise<StoredCustomSound> {
  const validMime = file.type.startsWith('audio/');
  if (!validMime && !ALLOWED_AUDIO_EXT.test(file.name)) {
    throw new Error('Format audio tidak didukung. Gunakan MP3, WAV, OGG, M4A, atau WEBM.');
  }
  if (file.size > MAX_SOUND_BYTES) {
    throw new Error('Ukuran file audio terlalu besar (maks. 10 MB).');
  }
  const data = await file.arrayBuffer();
  return {
    key,
    name: file.name,
    mime: file.type || 'audio/mpeg',
    volume: Math.max(0, Math.min(1, volume)),
    data,
  };
}

export async function saveCustomSoundToDb(entry: StoredCustomSound): Promise<boolean> {
  try {
    const db = await openDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      tx.objectStore(STORE_NAME).put({
        ...entry,
        data: entry.data.slice(0),
      });
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
    db.close();
    return true;
  } catch {
    return false;
  }
}

export async function loadAllCustomSoundsFromDb(): Promise<StoredCustomSound[]> {
  try {
    const db = await openDb();
    const list = await new Promise<StoredCustomSound[]>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const req = tx.objectStore(STORE_NAME).getAll();
      req.onsuccess = () => resolve((req.result as StoredCustomSound[]) || []);
      req.onerror = () => reject(req.error);
    });
    db.close();
    return list;
  } catch {
    return [];
  }
}

export async function deleteCustomSoundFromDb(key: SoundEffectKey): Promise<void> {
  try {
    const db = await openDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      tx.objectStore(STORE_NAME).delete(key);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
    db.close();
  } catch {
    // ignore storage errors
  }
}

export async function clearAllCustomSoundsFromDb(): Promise<void> {
  try {
    const db = await openDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      tx.objectStore(STORE_NAME).clear();
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
    db.close();
  } catch {
    // ignore storage errors
  }
}
