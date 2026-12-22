import { useRef, useState, type DragEvent } from 'react';
import { RotateCcw, Trash2, Type, Upload, X } from 'lucide-react';
import type { CustomFontSettings, LedFontMode } from '../game/customFont';

interface FontUploadModalProps {
  open: boolean;
  settings: CustomFontSettings;
  uploading: boolean;
  error: string | null;
  storageWarning: boolean;
  onClose: () => void;
  onUploadFile: (file: File) => void;
  onUpdateSettings: (patch: Partial<CustomFontSettings>) => void;
  onRemoveFont: () => void;
}

const LED_MODES: Array<{ id: LedFontMode; label: string; desc: string }> = [
  { id: 'bitmap', label: 'Klasik 5×7', desc: 'Bitmap asli papan LED Familiada' },
  { id: 'uploaded-dots', label: 'Dot-Matrix', desc: 'Font upload diubah jadi titik LED' },
  { id: 'uploaded-smooth', label: 'Teks Halus', desc: 'Font upload tampil tajam & bercahaya' },
];

export function FontUploadModal({
  open,
  settings,
  uploading,
  error,
  storageWarning,
  onClose,
  onUploadFile,
  onUpdateSettings,
  onRemoveFont,
}: FontUploadModalProps) {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [dragging, setDragging] = useState(false);

  if (!open) return null;

  const handleDrop = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file) onUploadFile(file);
  };

  const hasFont = Boolean(settings.font);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-[2px]"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="font-upload-title"
        className="w-full max-w-lg rounded-md border border-[#2c2c22] bg-[#0b0b09] p-5 shadow-2xl space-y-5"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-4 border-b border-[#22221a] pb-3.5">
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded border border-[#343427] bg-[#161611] text-[#eeee36]">
              <Type className="h-4 w-4" />
            </div>
            <div>
              <h2 id="font-upload-title" className="text-sm font-semibold text-neutral-100">
                Upload Font Kustom
              </h2>
              <p className="text-xs text-neutral-400">
                Gunakan file .ttf, .otf, .woff, atau .woff2 (maks. 2,5 MB)
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup dialog font"
            className="rounded p-1.5 text-neutral-400 hover:bg-[#191913] hover:text-neutral-100 cursor-pointer transition-colors"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Upload Dropzone */}
        <div
          onDragOver={(e) => {
            e.preventDefault();
            setDragging(true);
          }}
          onDragLeave={() => setDragging(false)}
          onDrop={handleDrop}
          onClick={() => inputRef.current?.click()}
          className={`flex flex-col items-center justify-center gap-2 rounded-md border border-dashed px-4 py-6 text-center transition-colors cursor-pointer ${
            dragging
              ? 'border-[#eeee36] bg-[#1c1c10]'
              : 'border-[#38382a] bg-[#0d0d0a] hover:border-[#66662b]'
          }`}
        >
          <input
            ref={inputRef}
            type="file"
            accept=".ttf,.otf,.woff,.woff2"
            className="hidden"
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) onUploadFile(file);
              e.target.value = '';
            }}
          />
          <Upload className="h-5 w-5 text-[#eeee36]" />
          <div className="space-y-0.5">
            <p className="text-sm font-medium text-neutral-100">
              {uploading ? 'Memuat font...' : 'Klik untuk pilih file font atau tarik ke sini'}
            </p>
            <p className="text-xs text-neutral-500">
              Langsung diterapkan ke papan LED & pratinjau seketika
            </p>
          </div>
        </div>

        {error && (
          <p className="rounded border border-rose-500/40 bg-rose-500/10 px-3 py-2 text-xs text-rose-300">
            {error}
          </p>
        )}

        {storageWarning && (
          <p className="rounded border border-amber-500/40 bg-amber-500/10 px-3 py-2 text-xs text-amber-200">
            Font aktif untuk sesi ini, tetapi ukurannya terlalu besar untuk disimpan otomatis setelah refresh.
          </p>
        )}

        {/* Active Font Preview */}
        {settings.font && (
          <div className="rounded-md border border-[#2a2a20] bg-black p-3.5 space-y-2">
            <div className="flex items-center justify-between gap-2 text-xs">
              <span className="text-neutral-400 truncate">
                Font aktif: <strong className="text-neutral-100">{settings.font.name}</strong>
              </span>
              <button
                type="button"
                onClick={onRemoveFont}
                className="inline-flex items-center gap-1 text-rose-400 hover:text-rose-300 whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Trash2 className="h-3.5 w-3.5" />
                Hapus
              </button>
            </div>
            <div
              className="text-2xl tracking-wider uppercase text-[#eeee36] truncate py-1"
              style={{
                fontFamily: `"${settings.font.family}", var(--font-mono)`,
                textShadow: '0 0 10px rgba(232, 232, 42, 0.45)',
              }}
            >
              FAMILIADA 12345
            </div>
          </div>
        )}

        {/* Display Mode */}
        <div className="space-y-2">
          <span className="block text-xs font-medium text-neutral-300">
            Gaya Huruf di Papan LED
          </span>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
            {LED_MODES.map((m) => {
              const disabled = m.id !== 'bitmap' && !hasFont;
              const active = settings.ledMode === m.id;
              return (
                <button
                  key={m.id}
                  type="button"
                  disabled={disabled}
                  onClick={() => onUpdateSettings({ ledMode: m.id })}
                  className={`rounded-md border p-2.5 text-left transition-colors ${
                    disabled
                      ? 'border-[#1d1d17] bg-[#0a0a08] opacity-40 cursor-not-allowed'
                      : active
                        ? 'border-[#eeee36] bg-[#1e1e10] cursor-pointer'
                        : 'border-[#28281f] bg-[#12120e] hover:border-[#4b4b32] cursor-pointer'
                  }`}
                >
                  <span
                    className={`block text-xs font-semibold ${
                      active ? 'text-[#eeee36]' : 'text-neutral-100'
                    }`}
                  >
                    {m.label}
                  </span>
                  <span className="block text-[11px] text-neutral-400 mt-0.5 leading-snug">
                    {m.desc}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Dot-Matrix Thickness Threshold */}
        {hasFont && settings.ledMode === 'uploaded-dots' && (
          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-xs">
              <span className="text-neutral-300">Ketebalan Titik LED</span>
              <span className="font-mono tabular-nums text-[#eeee36]">
                {Math.round((1 - settings.threshold) * 100)}%
              </span>
            </div>
            <input
              type="range"
              min={0.18}
              max={0.7}
              step={0.02}
              value={settings.threshold}
              onChange={(e) => onUpdateSettings({ threshold: Number(e.target.value) })}
              className="w-full accent-[#eeee36] cursor-pointer"
            />
          </div>
        )}

        {/* Apply to UI toggle */}
        <label
          className={`flex items-center justify-between gap-3 rounded-md border border-[#24241b] bg-[#0f0f0b] px-3 py-2.5 text-xs ${
            hasFont ? 'cursor-pointer' : 'opacity-45 cursor-not-allowed'
          }`}
        >
          <span className="text-neutral-200">
            Terapkan font upload juga ke teks antarmuka / panel host
          </span>
          <input
            type="checkbox"
            disabled={!hasFont}
            checked={hasFont && settings.applyToUi}
            onChange={(e) => onUpdateSettings({ applyToUi: e.target.checked })}
            className="h-4 w-4 accent-[#eeee36] cursor-pointer disabled:cursor-not-allowed"
          />
        </label>

        {/* Footer */}
        <div className="flex items-center justify-between gap-3 border-t border-[#22221a] pt-3.5">
          <button
            type="button"
            onClick={() => onUpdateSettings({ ledMode: 'bitmap', applyToUi: false })}
            className="inline-flex items-center gap-1.5 text-xs text-neutral-400 hover:text-[#eeee36] cursor-pointer transition-colors"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Pakai Font Klasik
          </button>
          <button
            type="button"
            onClick={onClose}
            className="rounded-md bg-[#eeee36] px-4 py-2 text-xs font-semibold text-black hover:bg-[#ffff5c] cursor-pointer transition-colors"
          >
            Selesai
          </button>
        </div>
      </div>
    </div>
  );
}
