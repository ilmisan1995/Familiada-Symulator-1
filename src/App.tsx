import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AudioLines, Maximize2, Minimize2, Type, Volume2, VolumeX } from 'lucide-react';
import { LedBoardCanvas } from './components/LedBoardCanvas';
import { HostDock } from './components/HostDock';
import { FontUploadModal } from './components/FontUploadModal';
import { SoundUploadModal } from './components/SoundUploadModal';
import {
  DEFAULT_FONT_SETTINGS,
  loadFontSettings,
  readFontFile,
  registerCustomFont,
  removeSavedFontSettings,
  saveFontSettings,
  type CustomFontSettings,
} from './game/customFont';
import {
  readAudioFile,
  type CustomSoundInfo,
  type SoundEffectKey,
} from './game/customSounds';
import {
  DEFAULT_FAST_MONEY_SETS,
  DEFAULT_QUESTIONS,
  buildRoundAnswers,
  fitLedText,
  loadCustomQuestions,
  loadQuestionOverrides,
  matchSurveyAnswer,
  normalizeText,
  pickRandomAnswerCount,
  saveCustomQuestions,
  saveQuestionOverrides,
} from './game/questions';
import { soundEngine } from './game/soundEngine';
import {
  DEFAULT_OPENING_THEME,
  type FastMoneyEntry,
  type GameScreen,
  type LastFeedback,
  type OpeningTheme,
  type SurveyQuestion,
  type TeamSide,
  type TeamState,
} from './game/types';

const OPENING_THEME_KEY = 'familiada_opening_theme_v1';

function loadOpeningTheme(): OpeningTheme {
  try {
    const raw = localStorage.getItem(OPENING_THEME_KEY);
    if (!raw) return DEFAULT_OPENING_THEME;
    const parsed = JSON.parse(raw);
    if (parsed && typeof parsed === 'object') {
      return { ...DEFAULT_OPENING_THEME, ...parsed };
    }
    return DEFAULT_OPENING_THEME;
  } catch {
    return DEFAULT_OPENING_THEME;
  }
}

const createEmptyFmEntries = (): FastMoneyEntry[] =>
  Array.from({ length: 5 }, () => ({
    answerText: '',
    points: 0,
    revealedText: false,
    revealedScore: false,
    isDuplicate: false,
  }));

function rollRandomMultiplier(): 1 | 2 | 3 {
  const pool: Array<1 | 2 | 3> = [1, 2, 3];
  return pool[Math.floor(Math.random() * pool.length)];
}

function getRoundMultiplier(roundNum: number): 1 | 2 | 3 {
  if (roundNum <= 2) return 1; // Ronde 1 & 2: Single Point
  if (roundNum === 3) return 2; // Ronde 3: Double Points
  if (roundNum === 4) return 2; // Ronde 4: Double Points / Triple Points (host/player can toggle 2× or 3×)
  if (roundNum === 5 || roundNum === 6) return 3; // Ronde 5 & 6: Triple Points
  return rollRandomMultiplier(); // Ronde 7 dst: Random
}

function getMultiplierLabel(mult: 1 | 2 | 3): string {
  if (mult === 1) return 'Single Point';
  if (mult === 2) return 'Double Points';
  return 'Triple Points';
}

export default function App() {
  const appRootRef = useRef<HTMLDivElement | null>(null);

  // Screen & audio state
  const [screen, setScreen] = useState<GameScreen>('OPENING');
  const [screenEnteredAt, setScreenEnteredAt] = useState<number>(() => performance.now());
  const [muted, setMuted] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [openingTheme, setOpeningTheme] = useState<OpeningTheme>(() => loadOpeningTheme());
  const [fontSettings, setFontSettings] = useState<CustomFontSettings>(() => loadFontSettings());
  const [fontModalOpen, setFontModalOpen] = useState(false);
  const [fontUploading, setFontUploading] = useState(false);
  const [fontError, setFontError] = useState<string | null>(null);
  const [fontStorageWarning, setFontStorageWarning] = useState(false);
  const [, setFontReadyTick] = useState(0);

  // Register any previously saved custom font on mount
  useEffect(() => {
    const saved = fontSettings.font;
    if (!saved) return;
    let cancelled = false;
    registerCustomFont(saved).then((ok) => {
      if (!cancelled && ok) setFontReadyTick((t) => t + 1);
    });
    return () => {
      cancelled = true;
    };
  }, [fontSettings.font]);

  // Apply custom font to studio UI CSS variable when toggled on
  useEffect(() => {
    const root = document.documentElement;
    if (fontSettings.applyToUi && fontSettings.font) {
      root.style.setProperty(
        '--font-sans',
        `"${fontSettings.font.family}", "Plus Jakarta Sans", system-ui, -apple-system, sans-serif`,
      );
    } else {
      root.style.removeProperty('--font-sans');
    }
    return () => {
      root.style.removeProperty('--font-sans');
    };
  }, [fontSettings.applyToUi, fontSettings.font]);

  const handleUploadFontFile = useCallback(async (file: File) => {
    setFontError(null);
    setFontStorageWarning(false);
    setFontUploading(true);
    try {
      const fontData = await readFontFile(file);
      const ok = await registerCustomFont(fontData);
      if (!ok) {
        setFontError('File font tidak valid atau rusak. Coba file font lain.');
        return;
      }
      const next: CustomFontSettings = {
        ...fontSettings,
        font: fontData,
        ledMode:
          fontSettings.ledMode === 'bitmap' ? 'uploaded-dots' : fontSettings.ledMode,
      };
      setFontSettings(next);
      setFontReadyTick((t) => t + 1);
      const savedOk = saveFontSettings(next);
      if (!savedOk) setFontStorageWarning(true);
    } catch (err) {
      setFontError(err instanceof Error ? err.message : 'Gagal memuat file font.');
    } finally {
      setFontUploading(false);
    }
  }, [fontSettings]);

  const handleUpdateFontSettings = useCallback((patch: Partial<CustomFontSettings>) => {
    setFontSettings((prev) => {
      const next = { ...prev, ...patch };
      const savedOk = saveFontSettings(next);
      setFontStorageWarning(Boolean(next.font && !savedOk));
      return next;
    });
    setFontReadyTick((t) => t + 1);
  }, []);

  const handleRemoveFont = useCallback(() => {
    setFontSettings(DEFAULT_FONT_SETTINGS);
    setFontError(null);
    setFontStorageWarning(false);
    removeSavedFontSettings();
    setFontReadyTick((t) => t + 1);
  }, []);

  // Custom Sound Effects (persisted in IndexedDB via soundEngine)
  const [sfxModalOpen, setSfxModalOpen] = useState(false);
  const [customSounds, setCustomSounds] = useState<Record<string, CustomSoundInfo>>({});
  const [sfxUploadingKey, setSfxUploadingKey] = useState<SoundEffectKey | null>(null);
  const [sfxError, setSfxError] = useState<string | null>(null);
  const [sfxStorageWarning, setSfxStorageWarning] = useState(false);

  useEffect(() => {
    let cancelled = false;
    soundEngine.hydrateFromDb().then((map) => {
      if (!cancelled) setCustomSounds(map);
    });
    return () => {
      cancelled = true;
    };
  }, []);

  const handleUploadSfx = useCallback(
    async (key: SoundEffectKey, file: File) => {
      setSfxError(null);
      setSfxStorageWarning(false);
      setSfxUploadingKey(key);
      try {
        const currentVol = customSounds[key]?.volume ?? 1;
        const entry = await readAudioFile(file, key, currentVol);
        const { saved } = await soundEngine.setCustomSound(entry);
        setCustomSounds(soundEngine.getCustomInfoMap());
        if (!saved) setSfxStorageWarning(true);
        soundEngine.preview(key);
      } catch (err) {
        setSfxError(err instanceof Error ? err.message : 'Gagal memuat file audio.');
      } finally {
        setSfxUploadingKey(null);
      }
    },
    [customSounds],
  );

  const handlePreviewSfx = useCallback((key: SoundEffectKey) => {
    soundEngine.preview(key);
  }, []);

  const handleSfxVolumeChange = useCallback((key: SoundEffectKey, volume: number) => {
    setCustomSounds((prev) => {
      const existing = prev[key];
      if (!existing) return prev;
      return { ...prev, [key]: { ...existing, volume } };
    });
    soundEngine.setCustomVolume(key, volume).catch(() => {});
  }, []);

  const handleRemoveSfx = useCallback(async (key: SoundEffectKey) => {
    await soundEngine.removeCustomSound(key);
    setCustomSounds(soundEngine.getCustomInfoMap());
  }, []);

  const handleResetAllSfx = useCallback(async () => {
    await soundEngine.clearAllCustomSounds();
    setCustomSounds({});
    setSfxError(null);
    setSfxStorageWarning(false);
  }, []);

  const handleUpdateOpeningTheme = useCallback((patch: Partial<OpeningTheme>) => {
    setOpeningTheme((prev) => {
      const next = { ...prev, ...patch };
      try {
        localStorage.setItem(OPENING_THEME_KEY, JSON.stringify(next));
      } catch {
        // ignore storage quota errors
      }
      return next;
    });
    if (patch.animation === 'sweep' || patch.animation === 'shimmer') {
      setScreenEnteredAt(performance.now());
    }
  }, []);

  const handleResetOpeningTheme = useCallback(() => {
    setOpeningTheme(DEFAULT_OPENING_THEME);
    setScreenEnteredAt(performance.now());
    try {
      localStorage.removeItem(OPENING_THEME_KEY);
    } catch {
      // ignore storage errors
    }
  }, []);

  // Teams state
  const [leftTeam, setLeftTeam] = useState<TeamState>({
    name: 'TIM GARUDA',
    score: 0,
    strikes: 0,
  });
  const [rightTeam, setRightTeam] = useState<TeamState>({
    name: 'TIM RAJAWALI',
    score: 0,
    strikes: 0,
  });
  const [activeTeam, setActiveTeam] = useState<TeamSide>('left');

  // Questions state (with localStorage persistence for custom user questions & edits)
  const [customQuestions, setCustomQuestions] = useState<SurveyQuestion[]>(() =>
    loadCustomQuestions(),
  );
  const [questionOverrides, setQuestionOverrides] = useState<Record<string, SurveyQuestion>>(
    () => loadQuestionOverrides(),
  );
  const allQuestions = useMemo(
    () => [
      ...DEFAULT_QUESTIONS.map((q) => questionOverrides[q.id] ?? q),
      ...customQuestions,
    ],
    [customQuestions, questionOverrides],
  );
  const [questionIndex, setQuestionIndex] = useState(0);
  const [roundNumber, setRoundNumber] = useState(1);
  const baseQuestion = allQuestions[questionIndex] ?? DEFAULT_QUESTIONS[0];

  // Randomized 3..8 answers active for the current round
  const [roundAnswers, setRoundAnswers] = useState(() =>
    buildRoundAnswers(baseQuestion.answers, pickRandomAnswerCount(baseQuestion.answers.length)),
  );
  const currentQuestion = useMemo<SurveyQuestion>(
    () => ({ ...baseQuestion, answers: roundAnswers }),
    [baseQuestion, roundAnswers],
  );

  // Round gameplay state
  const [revealed, setRevealed] = useState<boolean[]>(() =>
    new Array(roundAnswers.length).fill(false),
  );
  const [revealTimestamps, setRevealTimestamps] = useState<number[]>(() =>
    new Array(roundAnswers.length).fill(0),
  );
  const [multiplier, setMultiplier] = useState<1 | 2 | 3>(1);
  const [bankAwarded, setBankAwarded] = useState(false);
  const [strikeFlash, setStrikeFlash] = useState<{ side: TeamSide; at: number } | null>(null);
  const [lastFeedback, setLastFeedback] = useState<LastFeedback | null>(null);

  // Fast Money state
  const [fmSetIndex, setFmSetIndex] = useState(0);
  const [fmActivePlayer, setFmActivePlayer] = useState<1 | 2>(1);
  const [fmActiveRow, setFmActiveRow] = useState(0);
  const [fmLeft, setFmLeft] = useState<FastMoneyEntry[]>(() => createEmptyFmEntries());
  const [fmRight, setFmRight] = useState<FastMoneyEntry[]>(() => createEmptyFmEntries());
  const [fmTimer, setFmTimer] = useState(20);
  const [fmTimerRunning, setFmTimerRunning] = useState(false);
  const [fmCelebrationAt, setFmCelebrationAt] = useState(0);

  const pushFeedback = useCallback((type: LastFeedback['type'], message: string) => {
    setLastFeedback({ type, message, timestamp: Date.now() });
  }, []);

  // Round bank computed dynamically from revealed answers x multiplier
  const roundBank = useMemo(() => {
    if (bankAwarded) return 0;
    const rawSum = currentQuestion.answers.reduce(
      (sum, ans, idx) => sum + (revealed[idx] ? ans.points : 0),
      0,
    );
    return rawSum * multiplier;
  }, [currentQuestion.answers, revealed, multiplier, bankAwarded]);

  // Fast Money combined revealed score
  const fmTotal = useMemo(() => {
    const leftSum = fmLeft.reduce((s, e) => s + (e.revealedScore ? e.points : 0), 0);
    const rightSum = fmRight.reduce((s, e) => s + (e.revealedScore ? e.points : 0), 0);
    return leftSum + rightSum;
  }, [fmLeft, fmRight]);

  const fmWinnerScore = Math.max(leftTeam.score, rightTeam.score);

  // Sync mute state
  useEffect(() => {
    soundEngine.muted = muted;
  }, [muted]);

  // Listen to fullscreen changes
  useEffect(() => {
    const onFsChange = () => {
      setIsFullscreen(Boolean(document.fullscreenElement));
    };
    document.addEventListener('fullscreenchange', onFsChange);
    return () => document.removeEventListener('fullscreenchange', onFsChange);
  }, []);

  // Fast Money countdown timer
  useEffect(() => {
    if (screen !== 'FAST_MONEY' || !fmTimerRunning) return;
    if (fmTimer <= 0) {
      setFmTimerRunning(false);
      soundEngine.playBuzzer();
      pushFeedback('wrong', 'Waktu habis!');
      return;
    }
    const id = window.setTimeout(() => {
      const next = Math.max(0, fmTimer - 1);
      setFmTimer(next);
      if (next > 0) {
        soundEngine.playTick(next <= 5);
      }
    }, 1000);
    return () => window.clearTimeout(id);
  }, [screen, fmTimerRunning, fmTimer, pushFeedback]);

  // Celebrate when Fast Money hits >= 200
  const celebratedRef = useRef(false);
  useEffect(() => {
    if (screen === 'FAST_MONEY' && fmTotal >= 200 && !celebratedRef.current) {
      celebratedRef.current = true;
      setFmCelebrationAt(performance.now());
      soundEngine.playVictory();
      pushFeedback('award', 'Selamat! Fast Money tembus 200+ poin!');
    }
    if (fmTotal < 200) {
      celebratedRef.current = false;
    }
  }, [screen, fmTotal, pushFeedback]);

  const goToScreen = useCallback((target: GameScreen) => {
    setScreen(target);
    setScreenEnteredAt(performance.now());
    setFmTimerRunning(false);
    setLastFeedback(null);
    if (target === 'OPENING') {
      soundEngine.playIntroFanfare();
    } else if (target === 'FAST_MONEY') {
      soundEngine.playFlip();
    }
  }, []);

  const handleRenameTeam = useCallback((side: TeamSide, name: string) => {
    const safe = name.toUpperCase().slice(0, 15);
    if (side === 'left') {
      setLeftTeam((t) => ({ ...t, name: safe }));
    } else {
      setRightTeam((t) => ({ ...t, name: safe }));
    }
  }, []);

  const handleSelectQuestion = useCallback(
    (idx: number, targetRound?: number) => {
      const safeIdx = ((idx % allQuestions.length) + allQuestions.length) % allQuestions.length;
      const nextRound = targetRound ?? safeIdx + 1;
      const nextMult = getRoundMultiplier(nextRound);
      const q = allQuestions[safeIdx];
      const nextCount = pickRandomAnswerCount(q.answers.length);
      const nextAnswers = buildRoundAnswers(q.answers, nextCount);
      setQuestionIndex(safeIdx);
      setRoundNumber(nextRound);
      setMultiplier(nextMult);
      setRoundAnswers(nextAnswers);
      setRevealed(new Array(nextAnswers.length).fill(false));
      setRevealTimestamps(new Array(nextAnswers.length).fill(0));
      setLeftTeam((t) => ({ ...t, strikes: 0 }));
      setRightTeam((t) => ({ ...t, strikes: 0 }));
      setBankAwarded(false);
      setStrikeFlash(null);
      if (nextRound === 4) {
        pushFeedback(
          'info',
          `Ronde 4 (${nextAnswers.length} jawaban): Double / Triple Points — pilih 2× atau 3×.`,
        );
      } else if (nextRound >= 7) {
        pushFeedback(
          'info',
          `Ronde ${nextRound} (${nextAnswers.length} jawaban, Random): ${getMultiplierLabel(nextMult)} (${nextMult}×).`,
        );
      } else {
        pushFeedback(
          'info',
          `Ronde ${nextRound} (${nextAnswers.length} jawaban): ${getMultiplierLabel(nextMult)} (${nextMult}×).`,
        );
      }
      soundEngine.playFlip();
    },
    [allQuestions, pushFeedback],
  );

  const handleNextQuestion = useCallback(() => {
    handleSelectQuestion(questionIndex + 1, roundNumber + 1);
  }, [handleSelectQuestion, questionIndex, roundNumber]);

  const handleRerollMultiplier = useCallback(() => {
    const nextMult = rollRandomMultiplier();
    setMultiplier(nextMult);
    soundEngine.playFlip();
    pushFeedback('info', `Acak ulang: ${getMultiplierLabel(nextMult)} (${nextMult}×).`);
  }, [pushFeedback]);

  const handleRevealRow = useCallback(
    (idx: number) => {
      if (idx < 0 || idx >= currentQuestion.answers.length) return;
      const turningOn = !revealed[idx];
      setRevealed((prev) => {
        const next = [...prev];
        next[idx] = turningOn;
        return next;
      });
      if (turningOn) {
        const now = performance.now();
        soundEngine.playCorrect(idx + 1);
        setRevealTimestamps((ts) => {
          const copy = [...ts];
          copy[idx] = now;
          return copy;
        });
        pushFeedback(
          'correct',
          `Jawaban #${idx + 1}: ${currentQuestion.answers[idx].text} (+${currentQuestion.answers[idx].points * multiplier} poin)`,
        );
      } else {
        soundEngine.playFlip();
      }
    },
    [currentQuestion.answers, revealed, multiplier, pushFeedback],
  );

  const handleRevealAll = useCallback(() => {
    const now = performance.now();
    setRevealTimestamps((ts) =>
      currentQuestion.answers.map((_, i) => (revealed[i] ? ts[i] || now : now + i * 95)),
    );
    setRevealed(currentQuestion.answers.map(() => true));
    soundEngine.playFlip();
    pushFeedback('info', 'Semua jawaban dibuka.');
  }, [currentQuestion.answers, revealed, pushFeedback]);

  const handleStrike = useCallback(
    (side: TeamSide) => {
      soundEngine.playBuzzer();
      setStrikeFlash({ side, at: performance.now() });

      const updateTeam = (prev: TeamState): TeamState => {
        const nextStrikes = Math.min(3, prev.strikes + 1);
        return { ...prev, strikes: nextStrikes };
      };

      if (side === 'left') {
        const nextCount = Math.min(3, leftTeam.strikes + 1);
        setLeftTeam(updateTeam);
        if (nextCount >= 3 && rightTeam.strikes === 0) {
          setActiveTeam('right');
          pushFeedback('steal', `3 kali salah! Kesempatan rebut poin untuk ${rightTeam.name}.`);
        } else {
          pushFeedback('wrong', `Salah! ${leftTeam.name} mendapat tanda X (${nextCount}/3).`);
        }
      } else {
        const nextCount = Math.min(3, rightTeam.strikes + 1);
        setRightTeam(updateTeam);
        if (nextCount >= 3 && leftTeam.strikes === 0) {
          setActiveTeam('left');
          pushFeedback('steal', `3 kali salah! Kesempatan rebut poin untuk ${leftTeam.name}.`);
        } else {
          pushFeedback('wrong', `Salah! ${rightTeam.name} mendapat tanda X (${nextCount}/3).`);
        }
      }
    },
    [leftTeam.strikes, leftTeam.name, rightTeam.strikes, rightTeam.name, pushFeedback],
  );

  const handleGuessSubmit = useCallback(
    (rawGuess: string) => {
      const idx = matchSurveyAnswer(rawGuess, currentQuestion.answers);
      if (idx === -1) {
        handleStrike(activeTeam);
        return;
      }
      if (revealed[idx]) {
        soundEngine.playDuplicate();
        pushFeedback('duplicate', `"${rawGuess.trim()}" sudah ada di papan (#${idx + 1}).`);
        return;
      }
      handleRevealRow(idx);
    },
    [currentQuestion.answers, revealed, activeTeam, handleStrike, handleRevealRow, pushFeedback],
  );

  const handleAwardBank = useCallback(
    (side: TeamSide) => {
      if (roundBank <= 0) return;
      const earned = roundBank;
      if (side === 'left') {
        setLeftTeam((t) => ({ ...t, score: t.score + earned }));
        pushFeedback('award', `${earned} poin diberikan ke ${leftTeam.name}!`);
      } else {
        setRightTeam((t) => ({ ...t, score: t.score + earned }));
        pushFeedback('award', `${earned} poin diberikan ke ${rightTeam.name}!`);
      }
      setBankAwarded(true);
      soundEngine.playBankAward();
    },
    [roundBank, leftTeam.name, rightTeam.name, pushFeedback],
  );

  const handleAdjustScore = useCallback((side: TeamSide, delta: number) => {
    if (side === 'left') {
      setLeftTeam((t) => ({ ...t, score: Math.max(0, t.score + delta) }));
    } else {
      setRightTeam((t) => ({ ...t, score: Math.max(0, t.score + delta) }));
    }
  }, []);

  const handleClearStrikes = useCallback(() => {
    setLeftTeam((t) => ({ ...t, strikes: 0 }));
    setRightTeam((t) => ({ ...t, strikes: 0 }));
    setStrikeFlash(null);
    pushFeedback('info', 'Tanda X dibersihkan.');
  }, [pushFeedback]);

  const handleResetMatch = useCallback(() => {
    const firstQ = allQuestions[0] ?? DEFAULT_QUESTIONS[0];
    const nextAnswers = buildRoundAnswers(firstQ.answers, pickRandomAnswerCount(firstQ.answers.length));
    setLeftTeam((t) => ({ ...t, score: 0, strikes: 0 }));
    setRightTeam((t) => ({ ...t, score: 0, strikes: 0 }));
    setBankAwarded(false);
    setRoundAnswers(nextAnswers);
    setRevealed(new Array(nextAnswers.length).fill(false));
    setRevealTimestamps(new Array(nextAnswers.length).fill(0));
    setRoundNumber(1);
    setQuestionIndex(0);
    setMultiplier(1);
    pushFeedback('info', `Skor direset ke Ronde 1 (${nextAnswers.length} jawaban, Single Point).`);
  }, [allQuestions, pushFeedback]);

  const handleAddCustomQuestion = useCallback(
    (q: SurveyQuestion) => {
      const updated = [...customQuestions, q];
      setCustomQuestions(updated);
      saveCustomQuestions(updated);
      const newIdx = DEFAULT_QUESTIONS.length + updated.length - 1;
      const nextAnswers = buildRoundAnswers(q.answers, pickRandomAnswerCount(q.answers.length));
      setQuestionIndex(newIdx);
      setRoundAnswers(nextAnswers);
      setRevealed(new Array(nextAnswers.length).fill(false));
      setRevealTimestamps(new Array(nextAnswers.length).fill(0));
      setBankAwarded(false);
      pushFeedback('correct', `Soal kustom "${q.category}" disimpan & dimuat (${nextAnswers.length} jawaban).`);
    },
    [customQuestions, pushFeedback],
  );

  const handleUpdateQuestion = useCallback(
    (updatedQ: SurveyQuestion) => {
      if (updatedQ.isCustom) {
        const nextCustom = customQuestions.map((q) => (q.id === updatedQ.id ? updatedQ : q));
        setCustomQuestions(nextCustom);
        saveCustomQuestions(nextCustom);
      } else {
        const nextOverrides = { ...questionOverrides, [updatedQ.id]: updatedQ };
        setQuestionOverrides(nextOverrides);
        saveQuestionOverrides(nextOverrides);
      }

      if (baseQuestion.id === updatedQ.id) {
        const nextAnswers = updatedQ.answers.slice(0, 8);
        setRoundAnswers(nextAnswers);
        setRevealed((prev) => nextAnswers.map((_, i) => prev[i] ?? false));
        setRevealTimestamps((prev) => nextAnswers.map((_, i) => prev[i] ?? 0));
      }
      pushFeedback('correct', `Soal "${updatedQ.category}" berhasil diperbarui.`);
    },
    [customQuestions, questionOverrides, baseQuestion.id, pushFeedback],
  );

  const handleEditRoundAnswer = useCallback(
    (idx: number, text: string, points: number) => {
      const safeText = text.toUpperCase().slice(0, 16);
      const safePoints = Math.max(0, Math.min(99, Number.isFinite(points) ? points : 0));
      setRoundAnswers((prev) => {
        if (idx < 0 || idx >= prev.length) return prev;
        const copy = [...prev];
        copy[idx] = { ...copy[idx], text: safeText, points: safePoints };
        return copy;
      });
    },
    [],
  );

  const handleAddRoundAnswer = useCallback(() => {
    setRoundAnswers((prev) => {
      if (prev.length >= 8) return prev;
      return [...prev, { text: `JAWABAN ${prev.length + 1}`, points: 5 }];
    });
    setRevealed((prev) => (prev.length >= 8 ? prev : [...prev, false]));
    setRevealTimestamps((prev) => (prev.length >= 8 ? prev : [...prev, 0]));
    pushFeedback('info', 'Baris jawaban baru ditambahkan.');
  }, [pushFeedback]);

  const handleRemoveRoundAnswer = useCallback(
    (idx: number) => {
      if (roundAnswers.length <= 3) {
        pushFeedback('info', 'Minimal 3 jawaban harus ada di papan.');
        return;
      }
      setRoundAnswers((prev) => prev.filter((_, i) => i !== idx));
      setRevealed((prev) => prev.filter((_, i) => i !== idx));
      setRevealTimestamps((prev) => prev.filter((_, i) => i !== idx));
    },
    [roundAnswers.length, pushFeedback],
  );

  const handleDeleteCustomQuestion = useCallback(
    (id: string) => {
      const updated = customQuestions.filter((q) => q.id !== id);
      setCustomQuestions(updated);
      saveCustomQuestions(updated);
      if (
        baseQuestion.id === id ||
        questionIndex >= DEFAULT_QUESTIONS.length + updated.length
      ) {
        const fallback = questionOverrides[DEFAULT_QUESTIONS[0].id] ?? DEFAULT_QUESTIONS[0];
        const nextAnswers = buildRoundAnswers(
          fallback.answers,
          pickRandomAnswerCount(fallback.answers.length),
        );
        setQuestionIndex(0);
        setRoundAnswers(nextAnswers);
        setRevealed(new Array(nextAnswers.length).fill(false));
        setRevealTimestamps(new Array(nextAnswers.length).fill(0));
        setBankAwarded(false);
      }
    },
    [customQuestions, questionOverrides, baseQuestion.id, questionIndex],
  );

  // Fast Money handlers
  const handleSelectFmSet = useCallback((idx: number) => {
    setFmSetIndex(idx);
    setFmLeft(createEmptyFmEntries());
    setFmRight(createEmptyFmEntries());
    setFmActivePlayer(1);
    setFmActiveRow(0);
    setFmTimer(20);
    setFmTimerRunning(false);
    setFmCelebrationAt(0);
    soundEngine.playFlip();
  }, []);

  const handleFmSubmitAnswer = useCallback(
    (rawAnswer: string) => {
      const activeSet = DEFAULT_FAST_MONEY_SETS[fmSetIndex];
      const q = activeSet.questions[fmActiveRow];
      const trimmed = fitLedText(rawAnswer, 11);
      if (!trimmed) return;

      // Duplicate check when Player 2 answers the same thing as Player 1
      if (fmActivePlayer === 2 && fmLeft[fmActiveRow].answerText) {
        const p1Norm = normalizeText(fmLeft[fmActiveRow].answerText);
        const p2Norm = normalizeText(rawAnswer);
        const p1Match = matchSurveyAnswer(fmLeft[fmActiveRow].answerText, q.answers);
        const p2Match = matchSurveyAnswer(rawAnswer, q.answers);
        const isDup =
          p1Norm === p2Norm || (p1Match >= 0 && p1Match === p2Match);

        if (isDup) {
          soundEngine.playDuplicate();
          pushFeedback(
            'duplicate',
            `Jawaban duplikat dengan Pemain 1 ("${fmLeft[fmActiveRow].answerText}")! Coba jawaban lain.`,
          );
          return;
        }
      }

      const matchIdx = matchSurveyAnswer(rawAnswer, q.answers);
      const pts = matchIdx >= 0 ? q.answers[matchIdx].points : 0;
      const display = matchIdx >= 0 ? fitLedText(q.answers[matchIdx].text, 11) : trimmed;

      const nextEntry: FastMoneyEntry = {
        answerText: display,
        points: pts,
        revealedText: false, // Keep hidden like TV until Host clicks "Buka Berikutnya"!
        revealedScore: false,
        isDuplicate: false,
      };

      if (fmActivePlayer === 1) {
        setFmLeft((prev) => {
          const copy = [...prev];
          copy[fmActiveRow] = nextEntry;
          return copy;
        });
      } else {
        setFmRight((prev) => {
          const copy = [...prev];
          copy[fmActiveRow] = nextEntry;
          return copy;
        });
      }

      soundEngine.playFlip();
      pushFeedback(
        'info',
        `Tercatat Pemain ${fmActivePlayer} #${fmActiveRow + 1}: ${display} (${pts} poin — siap dibuka).`,
      );

      // Advance smoothly to next unanswered row
      if (fmActiveRow < 4) {
        setFmActiveRow((r) => r + 1);
      } else if (fmActivePlayer === 1) {
        setFmTimerRunning(false);
        setFmActivePlayer(2);
        setFmActiveRow(0);
        setFmTimer(25);
        pushFeedback('info', 'Semua jawaban Pemain 1 selesai! Lanjut buka jawaban atau giliran Pemain 2 (25d).');
      } else {
        setFmTimerRunning(false);
      }
    },
    [fmSetIndex, fmActiveRow, fmActivePlayer, fmLeft, pushFeedback],
  );

  const handleFmRevealNext = useCallback(() => {
    // Sequence: reveal all P1 (text then score), then all P2 (text then score)
    for (let i = 0; i < 5; i++) {
      if (fmLeft[i].answerText && !fmLeft[i].revealedText) {
        setFmLeft((prev) => {
          const copy = [...prev];
          copy[i] = { ...copy[i], revealedText: true };
          return copy;
        });
        soundEngine.playFlip();
        return;
      }
      if (fmLeft[i].answerText && !fmLeft[i].revealedScore) {
        const pts = fmLeft[i].points;
        setFmLeft((prev) => {
          const copy = [...prev];
          copy[i] = { ...copy[i], revealedScore: true };
          return copy;
        });
        soundEngine.playFastScore(pts);
        return;
      }
    }
    for (let i = 0; i < 5; i++) {
      if (fmRight[i].answerText && !fmRight[i].revealedText) {
        setFmRight((prev) => {
          const copy = [...prev];
          copy[i] = { ...copy[i], revealedText: true };
          return copy;
        });
        soundEngine.playFlip();
        return;
      }
      if (fmRight[i].answerText && !fmRight[i].revealedScore) {
        const pts = fmRight[i].points;
        setFmRight((prev) => {
          const copy = [...prev];
          copy[i] = { ...copy[i], revealedScore: true };
          return copy;
        });
        soundEngine.playFastScore(pts);
        return;
      }
    }
    pushFeedback('info', 'Semua jawaban yang dicatat sudah terbuka.');
  }, [fmLeft, fmRight, pushFeedback]);

  const handleFmToggleSlotReveal = useCallback(
    (player: 1 | 2, row: number, field: 'text' | 'score') => {
      const currentEntries = player === 1 ? fmLeft : fmRight;
      const cur = currentEntries[row];
      if (!cur) return;
      const setter = player === 1 ? setFmLeft : setFmRight;
      if (field === 'text') {
        setter((prev) => {
          const copy = [...prev];
          copy[row] = { ...copy[row], revealedText: !copy[row].revealedText };
          return copy;
        });
        soundEngine.playFlip();
      } else {
        const nextShow = !cur.revealedScore;
        setter((prev) => {
          const copy = [...prev];
          copy[row] = { ...copy[row], revealedScore: nextShow };
          return copy;
        });
        if (nextShow) soundEngine.playFastScore(cur.points);
        else soundEngine.playFlip();
      }
    },
    [fmLeft, fmRight],
  );

  const handleFmManualText = useCallback((player: 1 | 2, row: number, text: string) => {
    const safeText = text.toUpperCase().slice(0, 11);
    const setter = player === 1 ? setFmLeft : setFmRight;
    setter((prev) => {
      const copy = [...prev];
      copy[row] = { ...copy[row], answerText: safeText };
      return copy;
    });
  }, []);

  const handleFmManualScore = useCallback((player: 1 | 2, row: number, pts: number) => {
    const setter = player === 1 ? setFmLeft : setFmRight;
    setter((prev) => {
      const copy = [...prev];
      copy[row] = { ...copy[row], points: pts };
      return copy;
    });
  }, []);

  // Keyboard shortcuts during Gameplay (ignored when typing in inputs)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      if (screen !== 'GAMEPLAY') return;

      if (e.key >= '1' && e.key <= '8') {
        handleRevealRow(Number(e.key) - 1);
      } else if (e.key.toLowerCase() === 'x') {
        handleStrike(activeTeam);
      } else if (e.key.toLowerCase() === 'a') {
        handleRevealAll();
      } else if (e.key === ' ') {
        e.preventDefault();
        setActiveTeam((t) => (t === 'left' ? 'right' : 'left'));
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [screen, activeTeam, handleRevealRow, handleStrike, handleRevealAll]);

  const toggleFullscreen = async () => {
    try {
      if (!document.fullscreenElement) {
        await appRootRef.current?.requestFullscreen();
      } else {
        await document.exitFullscreen();
      }
    } catch {
      // Ignore if browser/iframe disallows fullscreen
    }
  };

  return (
    <div
      ref={appRootRef}
      className="min-h-screen bg-black text-neutral-100 flex flex-col font-sans"
    >
      {/* Clean 3-zone top navigation bar */}
      <header className="w-full max-w-[1180px] mx-auto px-4 py-3 flex items-center justify-between gap-8 border-b border-[#191913]">
        <button
          type="button"
          onClick={() => goToScreen('OPENING')}
          className="text-base font-bold tracking-tight text-[#eeee36] whitespace-nowrap shrink-0 cursor-pointer"
        >
          Familiada LED
        </button>

        <nav className="flex items-center gap-6 text-sm font-medium">
          {(
            [
              ['OPENING', 'Opening'],
              ['GAMEPLAY', 'Gameplay'],
              ['FAST_MONEY', 'Fast Money'],
            ] as const
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              onClick={() => goToScreen(id)}
              className={`whitespace-nowrap shrink-0 py-1 border-b-2 transition-colors cursor-pointer ${
                screen === id
                  ? 'border-[#eeee36] text-[#eeee36]'
                  : 'border-transparent text-neutral-400 hover:text-neutral-100'
              }`}
            >
              {label}
            </button>
          ))}
        </nav>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => {
              setFontError(null);
              setFontModalOpen(true);
            }}
            aria-label="Upload font kustom"
            title="Upload font kustom"
            className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md border text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
              fontSettings.font && fontSettings.ledMode !== 'bitmap'
                ? 'border-[#5f5f27] bg-[#1a1a10] text-[#eeee36]'
                : 'border-transparent text-neutral-400 hover:text-[#eeee36] hover:bg-[#14140e]'
            }`}
          >
            <Type className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Font</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setSfxError(null);
              setSfxModalOpen(true);
            }}
            aria-label="Upload sound effect"
            title="Upload sound effect"
            className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md border text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
              Object.keys(customSounds).length > 0
                ? 'border-[#5f5f27] bg-[#1a1a10] text-[#eeee36]'
                : 'border-transparent text-neutral-400 hover:text-[#eeee36] hover:bg-[#14140e]'
            }`}
          >
            <AudioLines className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">SFX</span>
          </button>
          <button
            type="button"
            onClick={() => setMuted((m) => !m)}
            aria-label={muted ? 'Aktifkan suara' : 'Bisukan suara'}
            title={muted ? 'Aktifkan suara' : 'Bisukan suara'}
            className="p-2 rounded-md text-neutral-400 hover:text-[#eeee36] hover:bg-[#14140e] transition-colors cursor-pointer"
          >
            {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
          </button>
          <button
            type="button"
            onClick={toggleFullscreen}
            aria-label={isFullscreen ? 'Keluar layar penuh' : 'Layar penuh'}
            title={isFullscreen ? 'Keluar layar penuh' : 'Layar penuh'}
            className="p-2 rounded-md text-neutral-400 hover:text-[#eeee36] hover:bg-[#14140e] transition-colors cursor-pointer"
          >
            {isFullscreen ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
          </button>
        </div>
      </header>

      {/* Main focal anchor: Authentic Yellow Dot-Matrix LED Board */}
      <main className="flex-1 flex flex-col">
        <div className="w-full max-w-[1180px] mx-auto px-4 pt-4">
          <LedBoardCanvas
            screen={screen}
            leftTeam={leftTeam}
            rightTeam={rightTeam}
            activeTeam={activeTeam}
            answers={currentQuestion.answers}
            revealed={revealed}
            roundBank={roundBank}
            revealTimestamps={revealTimestamps}
            strikeFlash={strikeFlash}
            onRowClick={handleRevealRow}
            fmLeft={fmLeft}
            fmRight={fmRight}
            fmTimer={fmTimer}
            fmTotal={fmTotal}
            fmCenterDisplay={String(Math.min(999, fmTotal)).padStart(3, '0')}
            fmWinnerScore={fmWinnerScore}
            fmActiveRow={fmActiveRow}
            fmActivePlayer={fmActivePlayer}
            fmCelebrationAt={fmCelebrationAt}
            screenEnteredAt={screenEnteredAt}
            openingTheme={openingTheme}
            fontSettings={fontSettings}
          />
        </div>

        {/* Clean dark studio control console below the LED board */}
        <HostDock
          screen={screen}
          openingTheme={openingTheme}
          onUpdateOpeningTheme={handleUpdateOpeningTheme}
          onResetOpeningTheme={handleResetOpeningTheme}
          uploadedFontName={fontSettings.font?.name ?? null}
          uploadedFontModeLabel={
            fontSettings.ledMode === 'uploaded-dots'
              ? 'Dot-Matrix'
              : fontSettings.ledMode === 'uploaded-smooth'
                ? 'Teks Halus'
                : 'Klasik 5×7'
          }
          onOpenFontModal={() => {
            setFontError(null);
            setFontModalOpen(true);
          }}
          customSfxCount={Object.keys(customSounds).length}
          onOpenSfxModal={() => {
            setSfxError(null);
            setSfxModalOpen(true);
          }}
          leftTeam={leftTeam}
          rightTeam={rightTeam}
          activeTeam={activeTeam}
          onRenameTeam={handleRenameTeam}
          onStartGameplay={() => {
            soundEngine.playIntroFanfare();
            goToScreen('GAMEPLAY');
          }}
          onOpenFastMoney={() => goToScreen('FAST_MONEY')}
          onAdjustScore={handleAdjustScore}
          onSetActiveTeam={setActiveTeam}
          question={currentQuestion}
          allQuestions={allQuestions}
          questionIndex={questionIndex}
          roundNumber={roundNumber}
          revealed={revealed}
          multiplier={multiplier}
          roundBank={roundBank}
          lastFeedback={lastFeedback}
          onSelectQuestion={(idx) => handleSelectQuestion(idx)}
          onNextQuestion={handleNextQuestion}
          onRerollMultiplier={handleRerollMultiplier}
          onGuessSubmit={handleGuessSubmit}
          onRevealRow={handleRevealRow}
          onRevealAll={handleRevealAll}
          onStrike={handleStrike}
          onClearStrikes={handleClearStrikes}
          onAwardBank={handleAwardBank}
          onSetMultiplier={setMultiplier}
          onResetMatch={handleResetMatch}
          onAddCustomQuestion={handleAddCustomQuestion}
          onUpdateQuestion={handleUpdateQuestion}
          onDeleteCustomQuestion={handleDeleteCustomQuestion}
          onEditRoundAnswer={handleEditRoundAnswer}
          onAddRoundAnswer={handleAddRoundAnswer}
          onRemoveRoundAnswer={handleRemoveRoundAnswer}
          fmSets={DEFAULT_FAST_MONEY_SETS}
          fmSetIndex={fmSetIndex}
          fmActivePlayer={fmActivePlayer}
          fmActiveRow={fmActiveRow}
          fmLeft={fmLeft}
          fmRight={fmRight}
          fmTimer={fmTimer}
          fmTimerRunning={fmTimerRunning}
          fmTotal={fmTotal}
          onSelectFmSet={handleSelectFmSet}
          onSetFmPlayer={(p) => {
            setFmActivePlayer(p);
            setFmTimerRunning(false);
            setFmTimer(p === 1 ? 20 : 25);
          }}
          onSetFmRow={setFmActiveRow}
          onFmSubmitAnswer={handleFmSubmitAnswer}
          onFmRevealNext={handleFmRevealNext}
          onFmToggleSlotReveal={handleFmToggleSlotReveal}
          onFmManualText={handleFmManualText}
          onFmManualScore={handleFmManualScore}
          onFmToggleTimer={() => {
            if (fmTimer <= 0) setFmTimer(fmActivePlayer === 1 ? 20 : 25);
            setFmTimerRunning((r) => !r);
          }}
          onFmResetTimer={(sec) => {
            setFmTimerRunning(false);
            setFmTimer(sec ?? (fmActivePlayer === 1 ? 20 : 25));
          }}
          onFmResetAll={() => handleSelectFmSet(fmSetIndex)}
        />
      </main>

      <FontUploadModal
        open={fontModalOpen}
        settings={fontSettings}
        uploading={fontUploading}
        error={fontError}
        storageWarning={fontStorageWarning}
        onClose={() => setFontModalOpen(false)}
        onUploadFile={handleUploadFontFile}
        onUpdateSettings={handleUpdateFontSettings}
        onRemoveFont={handleRemoveFont}
      />

      <SoundUploadModal
        open={sfxModalOpen}
        muted={muted}
        customSounds={customSounds}
        uploadingKey={sfxUploadingKey}
        error={sfxError}
        storageWarning={sfxStorageWarning}
        onClose={() => setSfxModalOpen(false)}
        onUpload={handleUploadSfx}
        onPreview={handlePreviewSfx}
        onVolumeChange={handleSfxVolumeChange}
        onRemove={handleRemoveSfx}
        onResetAll={handleResetAllSfx}
      />
    </div>
  );
}
