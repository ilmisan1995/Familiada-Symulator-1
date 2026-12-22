import { useState, type FormEvent } from 'react';
import {
  ArrowLeftRight,
  AudioLines,
  Check,
  Eye,
  EyeOff,
  Palette,
  Pause,
  Pencil,
  Play,
  Plus,
  RotateCcw,
  SkipForward,
  Trash2,
  Trophy,
  Type,
  X,
} from 'lucide-react';
import type {
  ControlTab,
  FastMoneyEntry,
  FastMoneySet,
  GameScreen,
  LastFeedback,
  OpeningAnimation,
  OpeningTheme,
  SurveyQuestion,
  TeamSide,
  TeamState,
} from '../game/types';
import { fitLedText } from '../game/questions';

const LED_COLOR_PRESETS = [
  { label: 'Kuning', ledColor: '#eeee36', offDotColor: '#262621' },
  { label: 'Amber', ledColor: '#ffaa1d', offDotColor: '#2b2216' },
  { label: 'Hijau', ledColor: '#39ff6a', offDotColor: '#17291c' },
  { label: 'Merah', ledColor: '#ff4942', offDotColor: '#2b1918' },
  { label: 'Biru Es', ledColor: '#4ad8ff', offDotColor: '#16242b' },
  { label: 'Putih', ledColor: '#f4f4ee', offDotColor: '#252525' },
] as const;

const BG_COLOR_PRESETS = [
  { label: 'Hitam', value: '#000000' },
  { label: 'Arang', value: '#0b0c0e' },
  { label: 'Biru Malam', value: '#050a14' },
  { label: 'Hijau Gelap', value: '#040d07' },
] as const;

const ANIMATION_OPTIONS: Array<{ id: OpeningAnimation; label: string }> = [
  { id: 'shimmer', label: 'Kilau Ombak' },
  { id: 'sweep', label: 'Sapuan Masuk' },
  { id: 'pulse', label: 'Berkedip Halus' },
  { id: 'static', label: 'Statis' },
];

interface HostDockProps {
  screen: GameScreen;
  openingTheme: OpeningTheme;
  onUpdateOpeningTheme: (patch: Partial<OpeningTheme>) => void;
  onResetOpeningTheme: () => void;
  uploadedFontName?: string | null;
  uploadedFontModeLabel?: string;
  onOpenFontModal: () => void;
  customSfxCount?: number;
  onOpenSfxModal: () => void;
  leftTeam: TeamState;
  rightTeam: TeamState;
  activeTeam: TeamSide;
  onRenameTeam: (side: TeamSide, name: string) => void;
  onStartGameplay: () => void;
  onOpenFastMoney: () => void;
  onAdjustScore: (side: TeamSide, delta: number) => void;
  onSetActiveTeam: (side: TeamSide) => void;
  // Gameplay props
  question: SurveyQuestion;
  allQuestions: SurveyQuestion[];
  questionIndex: number;
  roundNumber: number;
  revealed: boolean[];
  multiplier: 1 | 2 | 3;
  roundBank: number;
  lastFeedback: LastFeedback | null;
  onSelectQuestion: (idx: number) => void;
  onNextQuestion: () => void;
  onRerollMultiplier: () => void;
  onGuessSubmit: (guess: string) => void;
  onRevealRow: (idx: number) => void;
  onRevealAll: () => void;
  onStrike: (side: TeamSide) => void;
  onClearStrikes: () => void;
  onAwardBank: (side: TeamSide) => void;
  onSetMultiplier: (m: 1 | 2 | 3) => void;
  onResetMatch: () => void;
  onAddCustomQuestion: (q: SurveyQuestion) => void;
  onUpdateQuestion: (q: SurveyQuestion) => void;
  onDeleteCustomQuestion: (id: string) => void;
  onEditRoundAnswer: (idx: number, text: string, points: number) => void;
  onAddRoundAnswer: () => void;
  onRemoveRoundAnswer: (idx: number) => void;
  // Fast Money props
  fmSets: FastMoneySet[];
  fmSetIndex: number;
  fmActivePlayer: 1 | 2;
  fmActiveRow: number;
  fmLeft: FastMoneyEntry[];
  fmRight: FastMoneyEntry[];
  fmTimer: number;
  fmTimerRunning: boolean;
  fmTotal: number;
  onSelectFmSet: (idx: number) => void;
  onSetFmPlayer: (p: 1 | 2) => void;
  onSetFmRow: (r: number) => void;
  onFmSubmitAnswer: (answer: string) => void;
  onFmRevealNext: () => void;
  onFmToggleSlotReveal: (player: 1 | 2, row: number, field: 'text' | 'score') => void;
  onFmManualText: (player: 1 | 2, row: number, text: string) => void;
  onFmManualScore: (player: 1 | 2, row: number, pts: number) => void;
  onFmToggleTimer: () => void;
  onFmResetTimer: (seconds?: number) => void;
  onFmResetAll: () => void;
}

export function HostDock(props: HostDockProps) {
  const [tab, setTab] = useState<ControlTab>('guess');
  const [guessInput, setGuessInput] = useState('');
  const [fmInput, setFmInput] = useState('');
  const [showCustomForm, setShowCustomForm] = useState(false);
  const [editingAnswers, setEditingAnswers] = useState(false);
  const [editingQuestion, setEditingQuestion] = useState<SurveyQuestion | null>(null);
  const [showThemeEditor, setShowThemeEditor] = useState(true);

  // Custom / edit question form fields
  const [newCategory, setNewCategory] = useState('Kustom');
  const [newQuestionText, setNewQuestionText] = useState('');
  const [newAnswers, setNewAnswers] = useState([
    { text: '', points: 28 },
    { text: '', points: 19 },
    { text: '', points: 15 },
    { text: '', points: 11 },
    { text: '', points: 9 },
    { text: '', points: 7 },
    { text: '', points: 6 },
    { text: '', points: 5 },
  ]);

  const handleGuessForm = (e: FormEvent) => {
    e.preventDefault();
    if (!guessInput.trim()) return;
    props.onGuessSubmit(guessInput);
    setGuessInput('');
  };

  const handleFmForm = (e: FormEvent) => {
    e.preventDefault();
    if (!fmInput.trim()) return;
    props.onFmSubmitAnswer(fmInput);
    setFmInput('');
  };

  const handleStartEditQuestion = (q: SurveyQuestion) => {
    setEditingQuestion(q);
    setNewCategory(q.category);
    setNewQuestionText(q.question);
    setNewAnswers(
      Array.from({ length: 8 }, (_, idx) => ({
        text: q.answers[idx]?.text ?? '',
        points: q.answers[idx]?.points ?? 0,
      })),
    );
    setShowCustomForm(true);
  };

  const handleResetQuestionForm = () => {
    setEditingQuestion(null);
    setNewCategory('Kustom');
    setNewQuestionText('');
    setNewAnswers([
      { text: '', points: 28 },
      { text: '', points: 19 },
      { text: '', points: 15 },
      { text: '', points: 11 },
      { text: '', points: 9 },
      { text: '', points: 7 },
      { text: '', points: 6 },
      { text: '', points: 5 },
    ]);
  };

  const handleCreateCustom = (e: FormEvent) => {
    e.preventDefault();
    const cleaned = newAnswers
      .map((a, idx) => ({
        text: fitLedText(a.text, 16),
        points: Math.max(1, Math.min(99, Number(a.points) || 0)),
        aliases: editingQuestion?.answers[idx]?.aliases,
      }))
      .filter((a) => a.text.length > 0);
    if (!newQuestionText.trim() || cleaned.length < 2) return;

    if (editingQuestion) {
      props.onUpdateQuestion({
        ...editingQuestion,
        category: newCategory.trim() || 'Kustom',
        question: newQuestionText.trim(),
        answers: cleaned.sort((a, b) => b.points - a.points),
      });
    } else {
      props.onAddCustomQuestion({
        id: `custom_${Date.now()}`,
        category: newCategory.trim() || 'Kustom',
        question: newQuestionText.trim(),
        answers: cleaned.sort((a, b) => b.points - a.points),
        isCustom: true,
      });
    }

    handleResetQuestionForm();
    setShowCustomForm(false);
  };

  const feedbackTone =
    props.lastFeedback?.type === 'correct' || props.lastFeedback?.type === 'award'
      ? 'text-[#eeee36]'
      : props.lastFeedback?.type === 'wrong' || props.lastFeedback?.type === 'duplicate'
        ? 'text-rose-400'
        : 'text-neutral-300';

  // ─────────────────────────────────────────────
  // 1. OPENING DOCK
  // ─────────────────────────────────────────────
  if (props.screen === 'OPENING') {
    return (
      <section className="w-full max-w-[1180px] mx-auto px-4 pt-5 pb-8">
        <div className="border-t border-[#22221a] pt-5 flex flex-col lg:flex-row lg:items-end justify-between gap-6">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 flex-1 max-w-2xl">
            <label className="block">
              <span className="block text-xs text-neutral-400 mb-1.5">Nama Tim Kiri</span>
              <input
                type="text"
                maxLength={15}
                value={props.leftTeam.name}
                onChange={(e) => props.onRenameTeam('left', e.target.value)}
                placeholder="ALCOLYMPY"
                className="w-full bg-[#0d0d0a] border border-[#2c2c22] focus:border-[#eeee36] focus:outline-none rounded-md px-3.5 py-2.5 text-sm font-mono uppercase tracking-wider text-[#eeee36] transition-colors"
              />
            </label>
            <label className="block">
              <span className="block text-xs text-neutral-400 mb-1.5">Nama Tim Kanan</span>
              <input
                type="text"
                maxLength={15}
                value={props.rightTeam.name}
                onChange={(e) => props.onRenameTeam('right', e.target.value)}
                placeholder="KOMUNIŚCI"
                className="w-full bg-[#0d0d0a] border border-[#2c2c22] focus:border-[#eeee36] focus:outline-none rounded-md px-3.5 py-2.5 text-sm font-mono uppercase tracking-wider text-[#eeee36] transition-colors"
              />
            </label>
          </div>

          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() => setShowThemeEditor((v) => !v)}
              className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-md border text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                showThemeEditor
                  ? 'bg-[#222214] border-[#66662b] text-[#eeee36]'
                  : 'bg-[#161611] hover:bg-[#222219] border-[#343427] text-neutral-200'
              }`}
            >
              <Palette className="w-4 h-4" />
              Edit Tema
            </button>
            <button
              type="button"
              onClick={props.onStartGameplay}
              className="inline-flex items-center gap-2 px-6 py-2.5 rounded-md bg-[#eeee36] hover:bg-[#ffff5c] text-black font-semibold text-sm transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Play className="w-4 h-4 fill-current" />
              Mulai Permainan
            </button>
            <button
              type="button"
              onClick={props.onOpenFastMoney}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-md bg-[#161611] hover:bg-[#222219] border border-[#343427] text-neutral-100 font-medium text-sm transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Trophy className="w-4 h-4 text-[#eeee36]" />
              Fast Money
            </button>
          </div>
        </div>

        {/* Opening Theme Editor */}
        {showThemeEditor && (
          <div className="mt-5 p-4 rounded-md border border-[#2a2a20] bg-[#0a0a08] space-y-4">
            <div className="flex items-center justify-between gap-3">
              <span className="text-xs font-semibold text-neutral-200">
                Pengaturan Tema Opening
              </span>
              <button
                type="button"
                onClick={props.onResetOpeningTheme}
                className="inline-flex items-center gap-1.5 text-xs text-neutral-400 hover:text-[#eeee36] transition-colors cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                Reset Tema Klasik
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <label className="block">
                <span className="block text-xs text-neutral-400 mb-1.5">
                  Judul Besar Opening (ketik <span className="font-mono text-neutral-300">FAMILIADA</span> untuk logo asli)
                </span>
                <input
                  type="text"
                  maxLength={14}
                  value={props.openingTheme.title}
                  onChange={(e) =>
                    props.onUpdateOpeningTheme({ title: e.target.value.toUpperCase() })
                  }
                  placeholder="FAMILIADA"
                  className="w-full bg-[#13130e] border border-[#2e2e24] focus:border-[#eeee36] focus:outline-none rounded-md px-3 py-2 text-sm font-mono uppercase tracking-wider text-neutral-100"
                />
              </label>

              <label className="block">
                <span className="block text-xs text-neutral-400 mb-1.5">
                  Subjudul Bawah (opsional, maks. 29 huruf)
                </span>
                <input
                  type="text"
                  maxLength={29}
                  value={props.openingTheme.subtitle}
                  onChange={(e) =>
                    props.onUpdateOpeningTheme({ subtitle: e.target.value.toUpperCase() })
                  }
                  placeholder="Contoh: EDISI SPESIAL 2026"
                  className="w-full bg-[#13130e] border border-[#2e2e24] focus:border-[#eeee36] focus:outline-none rounded-md px-3 py-2 text-sm font-mono uppercase tracking-wider text-neutral-100 placeholder:text-neutral-600"
                />
              </label>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 pt-1">
              {/* LED Color Presets + Custom Picker */}
              <div className="space-y-2">
                <span className="block text-xs text-neutral-400">Warna LED</span>
                <div className="flex flex-wrap items-center gap-1.5">
                  {LED_COLOR_PRESETS.map((preset) => {
                    const active =
                      props.openingTheme.ledColor.toLowerCase() === preset.ledColor.toLowerCase();
                    return (
                      <button
                        key={preset.ledColor}
                        type="button"
                        onClick={() =>
                          props.onUpdateOpeningTheme({
                            ledColor: preset.ledColor,
                            offDotColor: preset.offDotColor,
                          })
                        }
                        className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded border text-xs cursor-pointer transition-colors ${
                          active
                            ? 'bg-[#1f1f14] border-[#8c8c38] text-white'
                            : 'bg-[#12120e] border-[#28281f] text-neutral-400 hover:text-neutral-100'
                        }`}
                      >
                        <span
                          className="w-2.5 h-2.5 rounded-full shrink-0"
                          style={{ backgroundColor: preset.ledColor }}
                        />
                        {preset.label}
                      </button>
                    );
                  })}
                  <label
                    title="Pilih warna kustom"
                    className="inline-flex items-center gap-1.5 px-2 py-1 rounded border border-[#28281f] bg-[#12120e] text-xs text-neutral-400 hover:text-neutral-100 cursor-pointer"
                  >
                    <input
                      type="color"
                      value={props.openingTheme.ledColor}
                      onChange={(e) =>
                        props.onUpdateOpeningTheme({ ledColor: e.target.value })
                      }
                      className="w-4 h-4 bg-transparent border-0 cursor-pointer"
                    />
                    Kustom
                  </label>
                </div>
              </div>

              {/* Background Bezel Color */}
              <div className="space-y-2">
                <span className="block text-xs text-neutral-400">Warna Latar Papan</span>
                <div className="flex flex-wrap items-center gap-1.5">
                  {BG_COLOR_PRESETS.map((bg) => {
                    const active =
                      props.openingTheme.bgColor.toLowerCase() === bg.value.toLowerCase();
                    return (
                      <button
                        key={bg.value}
                        type="button"
                        onClick={() => props.onUpdateOpeningTheme({ bgColor: bg.value })}
                        className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded border text-xs cursor-pointer transition-colors ${
                          active
                            ? 'bg-[#1f1f14] border-[#8c8c38] text-white'
                            : 'bg-[#12120e] border-[#28281f] text-neutral-400 hover:text-neutral-100'
                        }`}
                      >
                        <span
                          className="w-2.5 h-2.5 rounded-full border border-neutral-600 shrink-0"
                          style={{ backgroundColor: bg.value }}
                        />
                        {bg.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Animation & Glow */}
              <div className="space-y-2">
                <span className="block text-xs text-neutral-400">Animasi & Cahaya Glow</span>
                <div className="flex flex-wrap items-center gap-1.5">
                  {ANIMATION_OPTIONS.map((opt) => {
                    const active = props.openingTheme.animation === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => props.onUpdateOpeningTheme({ animation: opt.id })}
                        className={`px-2.5 py-1.5 rounded border text-xs cursor-pointer transition-colors whitespace-nowrap ${
                          active
                            ? 'bg-[#eeee36] border-[#eeee36] text-black font-semibold'
                            : 'bg-[#12120e] border-[#28281f] text-neutral-300 hover:text-white'
                        }`}
                      >
                        {opt.label}
                      </button>
                    );
                  })}
                  <button
                    type="button"
                    onClick={() =>
                      props.onUpdateOpeningTheme({ glowEnabled: !props.openingTheme.glowEnabled })
                    }
                    className={`px-2.5 py-1.5 rounded border text-xs cursor-pointer transition-colors whitespace-nowrap ${
                      props.openingTheme.glowEnabled
                        ? 'bg-[#1f1f14] border-[#66662b] text-[#eeee36]'
                        : 'bg-[#12120e] border-[#28281f] text-neutral-400 hover:text-neutral-200'
                    }`}
                  >
                    Glow: {props.openingTheme.glowEnabled ? 'Aktif' : 'Mati'}
                  </button>
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-[#1d1d16]">
              <div className="flex items-center gap-2 text-xs text-neutral-400 min-w-0">
                <Type className="w-3.5 h-3.5 text-[#eeee36] shrink-0" />
                <span className="truncate">
                  Font papan:{' '}
                  <strong className="text-neutral-200 font-medium">
                    {props.uploadedFontName
                      ? `${props.uploadedFontName} (${props.uploadedFontModeLabel || 'Aktif'})`
                      : 'Klasik Bitmap 5×7'}
                  </strong>
                </span>
              </div>
              <div className="flex flex-wrap items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={props.onOpenFontModal}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded border border-[#3a3a2b] bg-[#161611] hover:border-[#eeee36] hover:text-[#eeee36] text-xs font-medium text-neutral-100 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <Type className="w-3.5 h-3.5" />
                  Upload Font
                </button>
                <button
                  type="button"
                  onClick={props.onOpenSfxModal}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded border text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    (props.customSfxCount ?? 0) > 0
                      ? 'border-[#66662b] bg-[#212110] text-[#eeee36]'
                      : 'border-[#3a3a2b] bg-[#161611] hover:border-[#eeee36] hover:text-[#eeee36] text-neutral-100'
                  }`}
                >
                  <AudioLines className="w-3.5 h-3.5" />
                  Upload SFX{(props.customSfxCount ?? 0) > 0 ? ` (${props.customSfxCount})` : ''}
                </button>
              </div>
            </div>
          </div>
        )}

        <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-neutral-500">
          <span>Ketik nama tim & atur tema untuk melihat pratinjau langsung di papan LED</span>
          <span aria-hidden="true">·</span>
          <span>14 soal survei bawaan & 2 set Fast Money</span>
          <span aria-hidden="true">·</span>
          <span>Preset tim:</span>
          <button
            type="button"
            onClick={() => {
              props.onRenameTeam('left', 'ALCOLYMPY');
              props.onRenameTeam('right', 'KOMUNIŚCI');
            }}
            className="text-neutral-400 hover:text-[#eeee36] underline underline-offset-4 transition-colors cursor-pointer"
          >
            Nama Klasik Polandia
          </button>
        </div>
      </section>
    );
  }

  // ─────────────────────────────────────────────
  // 2. FAST MONEY DOCK
  // ─────────────────────────────────────────────
  if (props.screen === 'FAST_MONEY') {
    const activeSet = props.fmSets[props.fmSetIndex];
    const currentQ = activeSet?.questions[props.fmActiveRow];
    const allScores =
      props.fmLeft.reduce((sum, e) => sum + (e.revealedScore ? e.points : 0), 0) +
      props.fmRight.reduce((sum, e) => sum + (e.revealedScore ? e.points : 0), 0);

    return (
      <section className="w-full max-w-[1180px] mx-auto px-4 pt-4 pb-10 space-y-5">
        {/* Current Fast Money question & live feedback strip */}
        <div className="border-t border-[#22221a] pt-4 flex flex-col md:flex-row md:items-start justify-between gap-4">
          <div className="space-y-1 min-w-0">
            <div className="flex flex-wrap items-center gap-2 text-xs text-neutral-400">
              <span>Fast Money</span>
              <span aria-hidden="true">·</span>
              <span>{activeSet.title}</span>
              <span aria-hidden="true">·</span>
              <span className="tabular-nums">Soal {props.fmActiveRow + 1} dari 5</span>
              <span aria-hidden="true">·</span>
              <span className="tabular-nums text-[#eeee36]">Target 200 Poin</span>
            </div>
            <h2 className="text-lg md:text-xl font-semibold text-neutral-100 leading-snug">
              {currentQ?.question}
            </h2>
            {props.lastFeedback && (
              <p className={`text-xs font-medium pt-0.5 ${feedbackTone}`}>
                {props.lastFeedback.message}
              </p>
            )}
          </div>

          {/* Timer Controls */}
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={props.onFmToggleTimer}
              className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-md text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                props.fmTimerRunning
                  ? 'bg-rose-500/20 border border-rose-500/50 text-rose-300 hover:bg-rose-500/30'
                  : 'bg-[#eeee36] text-black hover:bg-[#ffff5c]'
              }`}
            >
              {props.fmTimerRunning ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5 fill-current" />}
              {props.fmTimerRunning ? 'Jeda Timer' : 'Mulai Timer'}
            </button>
            <button
              type="button"
              onClick={() => props.onFmResetTimer(props.fmActivePlayer === 1 ? 20 : 25)}
              className="px-3 py-2 rounded-md bg-[#161611] hover:bg-[#222219] border border-[#303023] text-xs text-neutral-200 tabular-nums whitespace-nowrap shrink-0 cursor-pointer"
            >
              Reset {props.fmActivePlayer === 1 ? '20d' : '25d'}
            </button>
          </div>
        </div>

        {/* Player selector & answer input bar */}
        <div className="flex flex-col lg:flex-row lg:items-center gap-3">
          <div className="flex items-center gap-1 p-1 bg-[#12120e] border border-[#26261d] rounded-md shrink-0">
            <button
              type="button"
              onClick={() => props.onSetFmPlayer(1)}
              className={`px-3.5 py-1.5 rounded text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                props.fmActivePlayer === 1
                  ? 'bg-[#eeee36] text-black font-semibold'
                  : 'text-neutral-300 hover:text-white'
              }`}
            >
              Pemain 1 (20d)
            </button>
            <button
              type="button"
              onClick={() => props.onSetFmPlayer(2)}
              className={`px-3.5 py-1.5 rounded text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                props.fmActivePlayer === 2
                  ? 'bg-[#eeee36] text-black font-semibold'
                  : 'text-neutral-300 hover:text-white'
              }`}
            >
              Pemain 2 (25d)
            </button>
          </div>

          <form onSubmit={handleFmForm} className="flex-1 flex items-center gap-2">
            <input
              type="text"
              value={fmInput}
              onChange={(e) => setFmInput(e.target.value)}
              placeholder={`Ketik jawaban Pemain ${props.fmActivePlayer} untuk Soal ${props.fmActiveRow + 1}...`}
              className="flex-1 min-w-0 bg-[#0d0d0a] border border-[#2c2c22] focus:border-[#eeee36] focus:outline-none rounded-md px-3.5 py-2 text-sm text-neutral-100 placeholder:text-neutral-500"
            />
            <button
              type="submit"
              className="px-4 py-2 rounded-md bg-[#eeee36] hover:bg-[#ffff5c] text-black text-sm font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Catat
            </button>
          </form>

          <button
            type="button"
            onClick={props.onFmRevealNext}
            className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-md bg-[#181812] hover:bg-[#24241a] border border-[#3a3a2b] text-xs font-medium text-[#eeee36] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Eye className="w-3.5 h-3.5" />
            Buka Berikutnya
          </button>
        </div>

        {/* 5-row host control matrix */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-1">
          {([1, 2] as const).map((playerNum) => {
            const entries = playerNum === 1 ? props.fmLeft : props.fmRight;
            return (
              <div key={playerNum} className="border border-[#24241b] rounded-md overflow-hidden bg-[#080806]">
                <div className="px-3.5 py-2 border-b border-[#24241b] flex items-center justify-between text-xs">
                  <span className="font-semibold text-neutral-200">
                    Pemain {playerNum}
                  </span>
                  <span className="font-mono tabular-nums text-[#eeee36]">
                    {entries.reduce((s, e) => s + (e.revealedScore ? e.points : 0), 0)} poin terbuka
                  </span>
                </div>
                <div className="divide-y divide-[#1a1a14]">
                  {entries.map((entry, idx) => {
                    const isActive =
                      props.fmActivePlayer === playerNum && props.fmActiveRow === idx;
                    return (
                      <div
                        key={idx}
                        className={`px-3 py-2 flex items-center gap-2 text-xs transition-colors ${
                          isActive ? 'bg-[#17170d]' : ''
                        }`}
                      >
                        <button
                          type="button"
                          onClick={() => {
                            props.onSetFmPlayer(playerNum);
                            props.onSetFmRow(idx);
                          }}
                          className={`w-6 h-6 rounded font-mono tabular-nums shrink-0 cursor-pointer transition-colors ${
                            isActive
                              ? 'bg-[#eeee36] text-black font-bold'
                              : 'bg-[#181813] text-neutral-400 hover:text-white'
                          }`}
                        >
                          {idx + 1}
                        </button>
                        <input
                          type="text"
                          maxLength={11}
                          value={entry.answerText}
                          onChange={(e) => props.onFmManualText(playerNum, idx, e.target.value)}
                          placeholder="Jawaban..."
                          aria-label={`Jawaban Pemain ${playerNum} soal ${idx + 1}`}
                          className="flex-1 min-w-0 bg-[#12120d] border border-[#2c2c22] focus:border-[#eeee36] focus:outline-none rounded px-2 py-1 font-mono uppercase text-xs text-neutral-100 placeholder:text-neutral-600"
                        />
                        <input
                          type="number"
                          min={0}
                          max={99}
                          value={entry.points}
                          onChange={(e) =>
                            props.onFmManualScore(playerNum, idx, Math.max(0, Math.min(99, Number(e.target.value) || 0)))
                          }
                          aria-label={`Skor Pemain ${playerNum} soal ${idx + 1}`}
                          className="w-12 bg-[#12120d] border border-[#2c2c22] rounded px-1.5 py-1 text-center font-mono tabular-nums text-[#eeee36] focus:border-[#eeee36] focus:outline-none"
                        />
                        <button
                          type="button"
                          onClick={() => props.onFmToggleSlotReveal(playerNum, idx, 'text')}
                          title="Tampilkan / sembunyikan teks"
                          className={`px-2 py-1 rounded border text-[11px] whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                            entry.revealedText
                              ? 'border-[#5a5a26] bg-[#212110] text-[#eeee36]'
                              : 'border-[#2c2c22] text-neutral-400 hover:text-neutral-200'
                          }`}
                        >
                          Teks
                        </button>
                        <button
                          type="button"
                          onClick={() => props.onFmToggleSlotReveal(playerNum, idx, 'score')}
                          title="Tampilkan / sembunyikan skor"
                          className={`px-2 py-1 rounded border text-[11px] whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                            entry.revealedScore
                              ? 'border-[#5a5a26] bg-[#212110] text-[#eeee36]'
                              : 'border-[#2c2c22] text-neutral-400 hover:text-neutral-200'
                          }`}
                        >
                          Skor
                        </button>
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>

        {/* Fast Money bottom footer actions */}
        <div className="flex flex-wrap items-center justify-between gap-3 pt-1 border-t border-[#1e1e17]">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs text-neutral-400">Set Soal:</span>
            {props.fmSets.map((s, idx) => (
              <button
                key={s.id}
                type="button"
                onClick={() => props.onSelectFmSet(idx)}
                className={`px-3 py-1.5 rounded text-xs transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  idx === props.fmSetIndex
                    ? 'bg-[#252516] border border-[#5f5f29] text-[#eeee36]'
                    : 'bg-[#11110d] border border-[#24241b] text-neutral-400 hover:text-neutral-100'
                }`}
              >
                {s.title}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-3">
            <span className="text-xs font-mono tabular-nums text-neutral-300">
              Total: <strong className={allScores >= 200 ? 'text-[#eeee36]' : 'text-white'}>{allScores}</strong> / 200
            </span>
            <button
              type="button"
              onClick={props.onFmResetAll}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded bg-[#14140f] hover:bg-[#222219] border border-[#2c2c22] text-xs text-neutral-300 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Ulangi Fast Money
            </button>
          </div>
        </div>
      </section>
    );
  }

  // ─────────────────────────────────────────────
  // 3. MAIN GAMEPLAY DOCK
  // ─────────────────────────────────────────────
  const allRevealed = props.revealed.every(Boolean);

  return (
    <section className="w-full max-w-[1180px] mx-auto px-4 pt-4 pb-10 space-y-4">
      {/* Question prompt strip cleanly beneath pure black LED board */}
      <div className="border-t border-[#22221a] pt-4 flex flex-col lg:flex-row lg:items-start justify-between gap-4">
        <div className="space-y-1 min-w-0">
          <div className="flex flex-wrap items-center gap-2 text-xs text-neutral-400">
            <span className="tabular-nums">Ronde {props.roundNumber}</span>
            <span aria-hidden="true">·</span>
            <span className="tabular-nums">{props.question.answers.length} Jawaban</span>
            <span aria-hidden="true">·</span>
            <span>{props.question.category}</span>
            <span aria-hidden="true">·</span>
            <span className="text-neutral-300">
              Giliran: <strong className="text-[#eeee36]">{props.activeTeam === 'left' ? props.leftTeam.name : props.rightTeam.name}</strong>
            </span>
            <span aria-hidden="true">·</span>
            <span className="text-[#eeee36] font-mono tabular-nums">
              {props.roundNumber >= 7
                ? `Random: ${props.multiplier === 1 ? 'Single Point' : props.multiplier === 2 ? 'Double Points' : 'Triple Points'} (${props.multiplier}×)`
                : props.roundNumber === 4
                  ? `Double / Triple Points (${props.multiplier}×)`
                  : `${props.multiplier === 1 ? 'Single Point' : props.multiplier === 2 ? 'Double Points' : 'Triple Points'} (${props.multiplier}×)`}
            </span>
            {props.roundNumber === 4 && (
              <span className="inline-flex items-center gap-1 ml-1">
                {([2, 3] as const).map((m) => (
                  <button
                    key={m}
                    type="button"
                    onClick={() => props.onSetMultiplier(m)}
                    className={`px-1.5 py-0.5 rounded font-mono text-[11px] cursor-pointer transition-colors ${
                      props.multiplier === m
                        ? 'bg-[#eeee36] text-black font-bold'
                        : 'bg-[#1a1a13] border border-[#323225] text-neutral-300 hover:text-white'
                    }`}
                  >
                    {m}×
                  </button>
                ))}
              </span>
            )}
            {props.roundNumber >= 7 && (
              <button
                type="button"
                onClick={props.onRerollMultiplier}
                className="px-2 py-0.5 rounded bg-[#1a1a13] border border-[#383828] hover:border-[#eeee36] text-[11px] text-neutral-200 hover:text-[#eeee36] cursor-pointer transition-colors"
              >
                Acak
              </button>
            )}
          </div>
          <h2 className="text-lg md:text-xl font-semibold text-neutral-100 leading-snug">
            {props.question.question}
          </h2>
          {props.lastFeedback && (
            <p className={`text-xs font-medium pt-0.5 ${feedbackTone}`}>
              {props.lastFeedback.message}
            </p>
          )}
        </div>

        {/* Mode Tabs */}
        <div className="flex items-center gap-1 p-1 bg-[#12120e] border border-[#26261d] rounded-md shrink-0 self-start">
          {([
            ['guess', 'Tebak'],
            ['host', 'Panel Host'],
            ['questions', 'Daftar Soal'],
          ] as const).map(([key, label]) => (
            <button
              key={key}
              type="button"
              onClick={() => setTab(key)}
              className={`px-3.5 py-1.5 rounded text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                tab === key
                  ? 'bg-[#eeee36] text-black font-semibold'
                  : 'text-neutral-300 hover:text-white'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {/* TAB 1: GUESS MODE */}
      {tab === 'guess' && (
        <div className="space-y-3">
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
            <form onSubmit={handleGuessForm} className="flex-1 flex items-center gap-2">
              <input
                type="text"
                value={guessInput}
                onChange={(e) => setGuessInput(e.target.value)}
                placeholder={`Ketik jawaban ${props.activeTeam === 'left' ? props.leftTeam.name : props.rightTeam.name}...`}
                className="flex-1 min-w-0 bg-[#0d0d0a] border border-[#2c2c22] focus:border-[#eeee36] focus:outline-none rounded-md px-3.5 py-2.5 text-sm text-neutral-100 placeholder:text-neutral-500"
              />
              <button
                type="submit"
                className="px-5 py-2.5 rounded-md bg-[#eeee36] hover:bg-[#ffff5c] text-black text-sm font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                Kirim
              </button>
            </form>

            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => props.onStrike(props.activeTeam)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-md bg-rose-500/15 hover:bg-rose-500/25 border border-rose-500/40 text-rose-300 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
                Salah (X)
              </button>
              <button
                type="button"
                onClick={() => props.onSetActiveTeam(props.activeTeam === 'left' ? 'right' : 'left')}
                className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-md bg-[#161611] hover:bg-[#222219] border border-[#303023] text-neutral-200 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <ArrowLeftRight className="w-3.5 h-3.5" />
                Ganti Tim
              </button>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                disabled={props.roundBank <= 0}
                onClick={() => props.onAwardBank('left')}
                className="px-3.5 py-1.5 rounded-md bg-[#181812] hover:bg-[#252516] disabled:opacity-40 disabled:cursor-not-allowed border border-[#393927] text-xs text-[#eeee36] font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                +{props.roundBank} ke {props.leftTeam.name}
              </button>
              <button
                type="button"
                disabled={props.roundBank <= 0}
                onClick={() => props.onAwardBank('right')}
                className="px-3.5 py-1.5 rounded-md bg-[#181812] hover:bg-[#252516] disabled:opacity-40 disabled:cursor-not-allowed border border-[#393927] text-xs text-[#eeee36] font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                +{props.roundBank} ke {props.rightTeam.name}
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {!allRevealed && (
                <button
                  type="button"
                  onClick={props.onRevealAll}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-[#14140f] hover:bg-[#222219] border border-[#2c2c22] text-xs text-neutral-300 whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <Eye className="w-3.5 h-3.5" />
                  Buka Semua
                </button>
              )}
              <button
                type="button"
                onClick={props.onNextQuestion}
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-md bg-[#181812] hover:bg-[#24241a] border border-[#343427] text-xs text-neutral-100 font-medium whitespace-nowrap shrink-0 cursor-pointer"
              >
                <SkipForward className="w-3.5 h-3.5" />
                Soal Berikutnya
              </button>
              <button
                type="button"
                onClick={props.onOpenFastMoney}
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-md bg-[#181812] hover:bg-[#252516] border border-[#4f4f26] text-xs text-[#eeee36] font-medium whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Trophy className="w-3.5 h-3.5" />
                Ke Fast Money
              </button>
            </div>
          </div>

          <p className="text-[11px] text-neutral-500">
            Tips: Klik langsung baris 1–{props.question.answers.length} di papan LED untuk membuka jawaban. Pintasan keyboard saat di luar kotak ketik: <span className="font-mono text-neutral-400">1–8</span> buka jawaban · <span className="font-mono text-neutral-400">X</span> tanda salah · <span className="font-mono text-neutral-400">Spasi</span> ganti giliran · <span className="font-mono text-neutral-400">A</span> buka semua.
          </p>
        </div>
      )}

      {/* TAB 2: HOST CONTROL PANEL */}
      {tab === 'host' && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs text-neutral-400">
              {editingAnswers
                ? 'Ubah teks atau skor langsung — papan LED ikut berubah seketika.'
                : 'Klik jawaban untuk membuka/menutup di papan LED.'}
              {' '}
              <span className="font-mono tabular-nums text-neutral-300">
                (Total survei: {props.question.answers.reduce((sum, a) => sum + a.points, 0)})
              </span>
            </span>
            <div className="flex items-center gap-2 shrink-0">
              {editingAnswers && props.question.answers.length < 8 && (
                <button
                  type="button"
                  onClick={props.onAddRoundAnswer}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded bg-[#161611] hover:bg-[#222219] border border-[#343427] text-xs text-neutral-200 cursor-pointer whitespace-nowrap"
                >
                  <Plus className="w-3.5 h-3.5" />
                  Tambah Baris
                </button>
              )}
              <button
                type="button"
                onClick={() => setEditingAnswers((v) => !v)}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded border text-xs font-medium cursor-pointer transition-colors whitespace-nowrap ${
                  editingAnswers
                    ? 'bg-[#eeee36] border-[#eeee36] text-black font-semibold'
                    : 'bg-[#161611] hover:bg-[#222219] border-[#383828] text-[#eeee36]'
                }`}
              >
                <Pencil className="w-3.5 h-3.5" />
                {editingAnswers ? 'Selesai Edit' : 'Edit Jawaban & Skor'}
              </button>
            </div>
          </div>

          {/* Quick reveal / live-edit answer grid */}
          {editingAnswers ? (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
              {props.question.answers.map((ans, idx) => {
                const isRev = props.revealed[idx];
                return (
                  <div
                    key={idx}
                    className="px-2.5 py-2 rounded-md border border-[#343425] bg-[#0e0e0a] flex items-center gap-2"
                  >
                    <span className="font-mono tabular-nums text-xs w-4 text-neutral-400 shrink-0">
                      {idx + 1}
                    </span>
                    <input
                      type="text"
                      maxLength={16}
                      value={ans.text}
                      onChange={(e) => props.onEditRoundAnswer(idx, e.target.value, ans.points)}
                      aria-label={`Teks jawaban ${idx + 1}`}
                      className="flex-1 min-w-0 bg-[#171711] border border-[#2f2f23] focus:border-[#eeee36] focus:outline-none rounded px-2.5 py-1.5 text-xs font-mono uppercase text-neutral-100"
                    />
                    <input
                      type="number"
                      min={0}
                      max={99}
                      value={ans.points}
                      onChange={(e) =>
                        props.onEditRoundAnswer(
                          idx,
                          ans.text,
                          Math.max(0, Math.min(99, Number(e.target.value) || 0)),
                        )
                      }
                      aria-label={`Skor jawaban ${idx + 1}`}
                      className="w-14 bg-[#171711] border border-[#2f2f23] focus:border-[#eeee36] focus:outline-none rounded px-1.5 py-1.5 text-xs text-center font-mono tabular-nums text-[#eeee36]"
                    />
                    <button
                      type="button"
                      onClick={() => props.onRevealRow(idx)}
                      title={isRev ? 'Tutup di papan' : 'Buka di papan'}
                      className={`p-1.5 rounded border cursor-pointer transition-colors shrink-0 ${
                        isRev
                          ? 'bg-[#212110] border-[#6b6b28] text-[#eeee36]'
                          : 'bg-[#15150f] border-[#2c2c22] text-neutral-400 hover:text-white'
                      }`}
                    >
                      {isRev ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
                    </button>
                    {props.question.answers.length > 3 && (
                      <button
                        type="button"
                        onClick={() => props.onRemoveRoundAnswer(idx)}
                        title="Hapus baris jawaban"
                        className="p-1.5 rounded border border-[#2c2c22] text-neutral-500 hover:text-rose-400 cursor-pointer shrink-0"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
              {props.question.answers.map((ans, idx) => {
                const isRev = props.revealed[idx];
                return (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => props.onRevealRow(idx)}
                    className={`px-3.5 py-2.5 rounded-md border flex items-center justify-between gap-2 text-left transition-colors cursor-pointer ${
                      isRev
                        ? 'bg-[#1f1f10] border-[#6b6b28] text-[#eeee36]'
                        : 'bg-[#0e0e0b] border-[#26261d] text-neutral-200 hover:border-[#4c4c33]'
                    }`}
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span className="font-mono tabular-nums text-xs w-4 text-neutral-400">{idx + 1}</span>
                      <span className="font-mono text-xs uppercase truncate">{ans.text}</span>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <span className="font-mono tabular-nums text-xs font-semibold">{ans.points}</span>
                      {isRev ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5 text-neutral-500" />}
                    </div>
                  </button>
                );
              })}
            </div>
          )}

          {/* Score, Strikes & Multiplier Console */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3 pt-1">
            {(['left', 'right'] as const).map((side) => {
              const team = side === 'left' ? props.leftTeam : props.rightTeam;
              const isActive = props.activeTeam === side;
              return (
                <div
                  key={side}
                  className={`p-3 rounded-md border space-y-2.5 ${
                    isActive ? 'bg-[#14140c] border-[#5b5b26]' : 'bg-[#0c0c09] border-[#24241b]'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <button
                      type="button"
                      onClick={() => props.onSetActiveTeam(side)}
                      className="text-xs font-semibold uppercase tracking-wide text-neutral-100 hover:text-[#eeee36] truncate cursor-pointer"
                    >
                      {team.name}
                    </button>
                    <span className="font-mono tabular-nums text-sm font-bold text-[#eeee36]">
                      {team.score}
                    </span>
                  </div>
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <button
                      type="button"
                      onClick={() => props.onStrike(side)}
                      className="px-2.5 py-1.5 rounded bg-rose-500/15 hover:bg-rose-500/25 border border-rose-500/40 text-xs text-rose-300 font-medium cursor-pointer whitespace-nowrap"
                    >
                      Strike X ({team.strikes}/3)
                    </button>
                    <button
                      type="button"
                      disabled={props.roundBank <= 0}
                      onClick={() => props.onAwardBank(side)}
                      className="px-2.5 py-1.5 rounded bg-[#212110] hover:bg-[#2c2c15] disabled:opacity-40 border border-[#5f5f27] text-xs text-[#eeee36] cursor-pointer whitespace-nowrap"
                    >
                      Beri Bank
                    </button>
                    <button
                      type="button"
                      onClick={() => props.onAdjustScore(side, 10)}
                      className="px-2 py-1.5 rounded bg-[#161611] border border-[#2c2c22] text-xs text-neutral-300 hover:text-white cursor-pointer font-mono"
                    >
                      +10
                    </button>
                    <button
                      type="button"
                      onClick={() => props.onAdjustScore(side, -10)}
                      className="px-2 py-1.5 rounded bg-[#161611] border border-[#2c2c22] text-xs text-neutral-300 hover:text-white cursor-pointer font-mono"
                    >
                      -10
                    </button>
                  </div>
                </div>
              );
            })}

            <div className="p-3 rounded-md border border-[#24241b] bg-[#0c0c09] space-y-2.5">
              <div className="flex items-center justify-between text-xs">
                <span className="font-semibold text-neutral-200">Pengaturan Ronde</span>
                <span className="font-mono tabular-nums text-neutral-400">Bank {props.roundBank}</span>
              </div>
              <div className="flex items-center gap-1.5 flex-wrap">
                {([1, 2, 3] as const).map((m) => (
                  <button
                    key={m}
                    type="button"
                    onClick={() => props.onSetMultiplier(m)}
                    className={`px-2.5 py-1.5 rounded text-xs font-mono cursor-pointer transition-colors ${
                      props.multiplier === m
                        ? 'bg-[#eeee36] text-black font-bold'
                        : 'bg-[#161611] border border-[#2c2c22] text-neutral-300 hover:text-white'
                    }`}
                  >
                    {m}×
                  </button>
                ))}
                <button
                  type="button"
                  onClick={props.onClearStrikes}
                  className="px-2.5 py-1.5 rounded bg-[#161611] border border-[#2c2c22] text-xs text-neutral-300 hover:text-white cursor-pointer whitespace-nowrap"
                >
                  Hapus X
                </button>
                <button
                  type="button"
                  onClick={props.onResetMatch}
                  className="px-2.5 py-1.5 rounded bg-[#161611] border border-[#2c2c22] text-xs text-neutral-400 hover:text-rose-300 cursor-pointer whitespace-nowrap"
                >
                  Reset Skor
                </button>
              </div>
              <p className="text-[11px] text-neutral-500 leading-relaxed font-mono tabular-nums">
                R1–2: 1× · R3: 2× · R4: 2×/3× · R5–6: 3× · R7+: Acak
              </p>
            </div>
          </div>
        </div>
      )}

      {/* TAB 3: QUESTION LIST & CUSTOM EDITOR */}
      {tab === 'questions' && (
        <div className="space-y-3">
          <div className="flex items-center justify-between gap-3">
            <span className="text-xs text-neutral-400">
              Pilih atau edit soal untuk ditampilkan di papan LED ({props.allQuestions.length} tersedia)
            </span>
            <button
              type="button"
              onClick={() => {
                if (showCustomForm) {
                  setShowCustomForm(false);
                  handleResetQuestionForm();
                } else {
                  handleResetQuestionForm();
                  setShowCustomForm(true);
                }
              }}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-[#181812] hover:bg-[#24241a] border border-[#45452a] text-xs text-[#eeee36] font-medium whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              {showCustomForm ? 'Tutup Form' : 'Tambah Soal Kustom'}
            </button>
          </div>

          {showCustomForm && (
            <form
              onSubmit={handleCreateCustom}
              className="p-4 rounded-md border border-[#3a3a28] bg-[#0b0b08] space-y-3"
            >
              <div className="flex items-center justify-between text-xs">
                <span className="font-semibold text-[#eeee36]">
                  {editingQuestion ? `Edit Soal: ${editingQuestion.category}` : 'Tambah Soal Baru'}
                </span>
                {editingQuestion && (
                  <button
                    type="button"
                    onClick={() => {
                      handleResetQuestionForm();
                      setShowCustomForm(false);
                    }}
                    className="text-neutral-400 hover:text-neutral-200 cursor-pointer"
                  >
                    Batal
                  </button>
                )}
              </div>
              <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
                <label className="md:col-span-3 block">
                  <span className="block text-xs text-neutral-400 mb-1">Pertanyaan Survei</span>
                  <input
                    type="text"
                    required
                    value={newQuestionText}
                    onChange={(e) => setNewQuestionText(e.target.value)}
                    placeholder="Contoh: Benda yang selalu ada di dalam tas kerja?"
                    className="w-full bg-[#14140f] border border-[#2c2c22] focus:border-[#eeee36] focus:outline-none rounded px-3 py-2 text-sm text-neutral-100"
                  />
                </label>
                <label className="block">
                  <span className="block text-xs text-neutral-400 mb-1">Kategori</span>
                  <input
                    type="text"
                    value={newCategory}
                    onChange={(e) => setNewCategory(e.target.value)}
                    className="w-full bg-[#14140f] border border-[#2c2c22] focus:border-[#eeee36] focus:outline-none rounded px-3 py-2 text-sm text-neutral-100"
                  />
                </label>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
                {newAnswers.map((ans, idx) => (
                  <div key={idx} className="flex items-center gap-1.5">
                    <span className="text-xs font-mono text-neutral-500 w-4">{idx + 1}</span>
                    <input
                      type="text"
                      maxLength={16}
                      placeholder={`Jawaban ${idx + 1}`}
                      value={ans.text}
                      onChange={(e) => {
                        const copy = [...newAnswers];
                        copy[idx] = { ...copy[idx], text: e.target.value };
                        setNewAnswers(copy);
                      }}
                      className="flex-1 min-w-0 bg-[#14140f] border border-[#2c2c22] focus:border-[#eeee36] focus:outline-none rounded px-2.5 py-1.5 text-xs font-mono uppercase text-neutral-100"
                    />
                    <input
                      type="number"
                      min={1}
                      max={99}
                      value={ans.points}
                      onChange={(e) => {
                        const copy = [...newAnswers];
                        copy[idx] = { ...copy[idx], points: Number(e.target.value) || 0 };
                        setNewAnswers(copy);
                      }}
                      className="w-12 bg-[#14140f] border border-[#2c2c22] rounded px-1.5 py-1.5 text-xs text-center font-mono tabular-nums text-[#eeee36]"
                    />
                  </div>
                ))}
              </div>
              <div className="flex justify-end gap-2">
                <button
                  type="submit"
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-md bg-[#eeee36] hover:bg-[#ffff5c] text-black text-xs font-semibold cursor-pointer"
                >
                  <Check className="w-3.5 h-3.5" />
                  {editingQuestion ? 'Simpan Perubahan' : 'Simpan Soal'}
                </button>
              </div>
            </form>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 gap-2 max-h-60 overflow-y-auto pr-1">
            {props.allQuestions.map((q, idx) => {
              const isCurrent = idx === props.questionIndex;
              return (
                <div
                  key={q.id}
                  className={`px-3 py-2.5 rounded-md border flex items-start justify-between gap-2 transition-colors ${
                    isCurrent
                      ? 'bg-[#1c1c0f] border-[#616127]'
                      : 'bg-[#0b0b08] border-[#222219] hover:border-[#3e3e2c]'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => {
                      props.onSelectQuestion(idx);
                      setTab('guess');
                    }}
                    className="flex-1 text-left min-w-0 cursor-pointer"
                  >
                    <div className="text-[11px] text-neutral-400">
                      {idx + 1}. {q.category} {q.isCustom ? '· Kustom' : ''}
                    </div>
                    <div className="text-xs text-neutral-100 leading-snug line-clamp-2 mt-0.5">
                      {q.question}
                    </div>
                  </button>
                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={() => handleStartEditQuestion(q)}
                      title="Edit soal, jawaban & skor"
                      className="p-1 text-neutral-500 hover:text-[#eeee36] cursor-pointer"
                    >
                      <Pencil className="w-3.5 h-3.5" />
                    </button>
                    {q.isCustom && (
                      <button
                        type="button"
                        onClick={() => props.onDeleteCustomQuestion(q.id)}
                        title="Hapus soal kustom"
                        className="p-1 text-neutral-500 hover:text-rose-400 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </section>
  );
}
