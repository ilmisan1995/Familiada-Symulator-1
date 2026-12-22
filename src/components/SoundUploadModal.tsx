import { useRef, useState } from 'react';
import { AudioLines, Play, RotateCcw, Trash2, Upload, Volume2, X } from 'lucide-react';
import {
  SOUND_EFFECT_LIST,
  type CustomSoundInfo,
  type SoundEffectKey,
} from '../game/customSounds';

interface SoundUploadModalProps {
  open: boolean;
  muted: boolean;
  customSounds: Record<string, CustomSoundInfo>;
  uploadingKey: SoundEffectKey | null;
  error: string | null;
  storageWarning: boolean;
  onClose: () => void;
  onUpload: (key: SoundEffectKey, file: File) => void;
  onPreview: (key: SoundEffectKey) => void;
  onVolumeChange: (key: SoundEffectKey, volume: number) => void;
  onRemove: (key: SoundEffectKey) => void;
  onResetAll: () => void;
}

export function SoundUploadModal({
  open,
  muted,
  customSounds,
  uploadingKey,
  error,
  storageWarning,
  onClose,
  onUpload,
  onPreview,
  onVolumeChange,
  onRemove,
  onResetAll,
}: SoundUploadModalProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [pendingKey, setPendingKey] = useState<SoundEffectKey | null>(null);

  if (!open) return null;

  const customCount = Object.keys(customSounds).length;

  const triggerUpload = (key: SoundEffectKey) => {
    setPendingKey(key);
    fileInputRef.current?.click();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-[2px]"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="sfx-upload-title"
        className="w-full max-w-2xl max-h-[88vh] flex flex-col rounded-md border border-[#2c2c22] bg-[#0b0b09] shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <input
          ref={fileInputRef}
          type="file"
          accept=".mp3,.wav,.ogg,.m4a,.aac,.webm,.flac,audio/*"
          className="hidden"
          onChange={(e) => {
            const file = e.target.files?.[0];
            if (file && pendingKey) {
              onUpload(pendingKey, file);
            }
            setPendingKey(null);
            e.target.value = '';
          }}
        />

        {/* Header */}
        <div className="flex items-start justify-between gap-4 border-b border-[#22221a] px-5 py-4 shrink-0">
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded border border-[#343427] bg-[#161611] text-[#eeee36]">
              <AudioLines className="h-4 w-4" />
            </div>
            <div>
              <h2 id="sfx-upload-title" className="text-sm font-semibold text-neutral-100">
                Upload Sound Effect (SFX)
              </h2>
              <p className="text-xs text-neutral-400">
                Ganti efek suara bawaan dengan file MP3, WAV, OGG, M4A, atau WEBM (maks. 10 MB)
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup dialog sound effect"
            className="rounded p-1.5 text-neutral-400 hover:bg-[#191913] hover:text-neutral-100 cursor-pointer transition-colors"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Notices */}
        {(error || storageWarning || muted) && (
          <div className="px-5 pt-3 space-y-2 shrink-0">
            {error && (
              <p className="rounded border border-rose-500/40 bg-rose-500/10 px-3 py-2 text-xs text-rose-300">
                {error}
              </p>
            )}
            {storageWarning && (
              <p className="rounded border border-amber-500/40 bg-amber-500/10 px-3 py-2 text-xs text-amber-200">
                Audio aktif untuk sesi ini, tetapi browser membatasi penyimpanan otomatis setelah refresh.
              </p>
            )}
            {muted && (
              <p className="rounded border border-[#4f4f26] bg-[#1a1a0e] px-3 py-2 text-xs text-[#eeee36]">
                Mode bisu sedang aktif — tombol Tes Putar tetap bisa didengar, aktifkan suara di header untuk bermain.
              </p>
            )}
          </div>
        )}

        {/* Sound Effect Slots */}
        <div className="flex-1 overflow-y-auto px-5 py-4 divide-y divide-[#1a1a14]">
          {SOUND_EFFECT_LIST.map((item) => {
            const custom = customSounds[item.key];
            const isUploading = uploadingKey === item.key;

            return (
              <div
                key={item.key}
                className="py-3 first:pt-0 last:pb-0 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
              >
                <div className="min-w-0 space-y-0.5">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="text-sm font-medium text-neutral-100">{item.label}</span>
                    <span
                      className={`text-[11px] px-1.5 py-0.5 rounded font-mono truncate max-w-[200px] ${
                        custom
                          ? 'bg-[#212110] border border-[#5f5f27] text-[#eeee36]'
                          : 'bg-[#14140f] border border-[#24241b] text-neutral-500'
                      }`}
                      title={custom ? custom.name : 'Bawaan Synth'}
                    >
                      {custom ? custom.name : 'Bawaan'}
                    </span>
                  </div>
                  <p className="text-xs text-neutral-500">{item.desc}</p>
                  {custom && (
                    <div className="flex items-center gap-2 pt-1 max-w-[220px]">
                      <Volume2 className="h-3.5 w-3.5 text-neutral-400 shrink-0" />
                      <input
                        type="range"
                        min={0}
                        max={1}
                        step={0.05}
                        value={custom.volume}
                        onChange={(e) => onVolumeChange(item.key, Number(e.target.value))}
                        aria-label={`Volume ${item.label}`}
                        className="w-full accent-[#eeee36] cursor-pointer"
                      />
                      <span className="text-[11px] font-mono tabular-nums text-neutral-300 w-8 text-right">
                        {Math.round(custom.volume * 100)}%
                      </span>
                    </div>
                  )}
                </div>

                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => onPreview(item.key)}
                    title={`Putar pratinjau ${item.label}`}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded border border-[#2c2c22] bg-[#14140f] hover:border-[#66662b] hover:text-[#eeee36] text-xs text-neutral-200 cursor-pointer transition-colors whitespace-nowrap"
                  >
                    <Play className="h-3 w-3 fill-current" />
                    Tes
                  </button>
                  <button
                    type="button"
                    disabled={isUploading}
                    onClick={() => triggerUpload(item.key)}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded border border-[#3a3a2b] bg-[#191911] hover:border-[#eeee36] hover:text-[#eeee36] disabled:opacity-50 text-xs font-medium text-neutral-100 cursor-pointer transition-colors whitespace-nowrap"
                  >
                    <Upload className="h-3 w-3" />
                    {isUploading ? 'Memuat...' : custom ? 'Ganti' : 'Upload'}
                  </button>
                  {custom && (
                    <button
                      type="button"
                      onClick={() => onRemove(item.key)}
                      title={`Kembalikan ${item.label} ke bawaan`}
                      className="p-1.5 rounded border border-[#2c2c22] bg-[#12120e] text-neutral-400 hover:border-rose-500/40 hover:text-rose-400 cursor-pointer transition-colors"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between gap-3 border-t border-[#22221a] px-5 py-3.5 shrink-0">
          <button
            type="button"
            disabled={customCount === 0}
            onClick={onResetAll}
            className="inline-flex items-center gap-1.5 text-xs text-neutral-400 hover:text-[#eeee36] disabled:opacity-35 disabled:cursor-not-allowed cursor-pointer transition-colors"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Reset Semua ({customCount})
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
