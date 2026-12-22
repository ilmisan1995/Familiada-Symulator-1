import { useEffect, useRef, useState } from 'react';
import {
  MODULE_COLS,
  MODULE_ROWS,
  getGlyph,
  isBigXDotLit,
  isFamiliadaLogoDotLit,
} from '../game/dotMatrixFont';
import {
  DEFAULT_FONT_SETTINGS,
  getCustomGlyph,
  getCustomTitleBitmap,
  isFontFamilyLoaded,
  type CustomFontSettings,
} from '../game/customFont';
import {
  DEFAULT_OPENING_THEME,
  type FastMoneyEntry,
  type GameScreen,
  type OpeningTheme,
  type SurveyAnswer,
  type TeamSide,
  type TeamState,
} from '../game/types';

interface LedBoardCanvasProps {
  screen: GameScreen;
  leftTeam: TeamState;
  rightTeam: TeamState;
  activeTeam: TeamSide;
  // Gameplay props
  answers: SurveyAnswer[];
  revealed: boolean[];
  roundBank: number;
  revealTimestamps: number[];
  strikeFlash: { side: TeamSide; at: number } | null;
  onRowClick?: (index: number) => void;
  // Fast Money props
  fmLeft: FastMoneyEntry[];
  fmRight: FastMoneyEntry[];
  fmTimer: number;
  fmTotal: number;
  fmCenterDisplay: string;
  fmWinnerScore: number;
  fmActiveRow?: number;
  fmActivePlayer?: 1 | 2;
  fmCelebrationAt?: number;
  // Visual props
  screenEnteredAt: number;
  openingTheme?: OpeningTheme;
  fontSettings?: CustomFontSettings;
}

const TOP_TOTAL_COLS = 35; // Full team names row width (matches reference 1/2/3)
const BOARD_COLS = 29; // Central LED matrix columns
const BOARD_ROWS = 10; // Central LED matrix rows
const BOARD_OFFSET_X = (TOP_TOTAL_COLS - BOARD_COLS) / 2; // 3 modules inset on each side

function hexToRgb(hex: string): { r: number; g: number; b: number } {
  const clean = hex.replace('#', '').trim();
  const full = clean.length === 3 ? clean.split('').map((c) => c + c).join('') : clean;
  const num = Number.parseInt(full, 16);
  if (!Number.isFinite(num)) return { r: 238, g: 238, b: 54 };
  return { r: (num >> 16) & 255, g: (num >> 8) & 255, b: num & 255 };
}

function mixWithWhite(hex: string, amount: number): string {
  const { r, g, b } = hexToRgb(hex);
  const mr = Math.round(r + (255 - r) * amount);
  const mg = Math.round(g + (255 - g) * amount);
  const mb = Math.round(b + (255 - b) * amount);
  return `rgb(${mr}, ${mg}, ${mb})`;
}

function hexToRgba(hex: string, alpha: number): string {
  const { r, g, b } = hexToRgb(hex);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

export function LedBoardCanvas({
  screen,
  leftTeam,
  rightTeam,
  activeTeam,
  answers,
  revealed,
  roundBank,
  revealTimestamps,
  strikeFlash,
  onRowClick,
  fmLeft,
  fmRight,
  fmTimer,
  fmTotal,
  fmCenterDisplay,
  fmWinnerScore,
  fmActiveRow = -1,
  fmActivePlayer = 1,
  fmCelebrationAt = 0,
  screenEnteredAt,
  openingTheme = DEFAULT_OPENING_THEME,
  fontSettings = DEFAULT_FONT_SETTINGS,
}: LedBoardCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [hoveredRow, setHoveredRow] = useState<number>(-1);
  const layoutRef = useRef<{
    boardX: number;
    boardY: number;
    cellPitchX: number;
    cellPitchY: number;
    moduleW: number;
    moduleH: number;
  } | null>(null);

  // Use a ref so the RAF loop reads latest props smoothly without restarting
  const stateRef = useRef({
    screen,
    leftTeam,
    rightTeam,
    activeTeam,
    answers,
    revealed,
    roundBank,
    revealTimestamps,
    strikeFlash,
    fmLeft,
    fmRight,
    fmTimer,
    fmTotal,
    fmCenterDisplay,
    fmWinnerScore,
    fmActiveRow,
    fmActivePlayer,
    fmCelebrationAt,
    screenEnteredAt,
    openingTheme,
    fontSettings,
    hoveredRow,
  });

  stateRef.current = {
    screen,
    leftTeam,
    rightTeam,
    activeTeam,
    answers,
    revealed,
    roundBank,
    revealTimestamps,
    strikeFlash,
    fmLeft,
    fmRight,
    fmTimer,
    fmTotal,
    fmCenterDisplay,
    fmWinnerScore,
    fmActiveRow,
    fmActivePlayer,
    fmCelebrationAt,
    screenEnteredAt,
    openingTheme,
    fontSettings,
    hoveredRow,
  };

  useEffect(() => {
    const canvas = canvasRef.current;
    const container = containerRef.current;
    if (!canvas || !container) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let rafId = 0;

    const resize = () => {
      const rect = container.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = Math.max(320, Math.floor(rect.width));
      const h = Math.max(180, Math.floor(rect.height));
      const pw = Math.round(w * dpr);
      const ph = Math.round(h * dpr);
      if (canvas.width !== pw || canvas.height !== ph) {
        canvas.width = pw;
        canvas.height = ph;
      }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    const observer = new ResizeObserver(resize);
    observer.observe(container);
    resize();

    // Active theme palette updated each frame inside render()
    let COLOR_DOT_OFF = '#262621';
    let COLOR_DOT_ON = '#eeee36';
    let COLOR_DOT_ON_HOT = '#ffff6a';
    let COLOR_DOT_GLOW = 'rgba(232, 232, 42, 0.52)';
    let COLOR_DOT_FLASH = '#ffff9e';

    const drawModule = (
      x: number,
      y: number,
      mw: number,
      mh: number,
      isLit: (dx: number, dy: number) => boolean,
      onColor: string = COLOR_DOT_ON,
      glow: boolean = true,
      alphaOverride?: number,
    ) => {
      const stepX = mw / MODULE_COLS;
      const stepY = mh / MODULE_ROWS;
      const r = Math.min(stepX, stepY) * 0.39;

      // First pass: dim inactive dots (fast crisp batch)
      ctx.fillStyle = COLOR_DOT_OFF;
      ctx.beginPath();
      for (let dy = 0; dy < MODULE_ROWS; dy++) {
        const cy = y + (dy + 0.5) * stepY;
        for (let dx = 0; dx < MODULE_COLS; dx++) {
          if (!isLit(dx, dy)) {
            const cx = x + (dx + 0.5) * stepX;
            ctx.moveTo(cx + r, cy);
            ctx.arc(cx, cy, r, 0, Math.PI * 2);
          }
        }
      }
      ctx.fill();

      // Second pass: glowing active LED dots
      ctx.save();
      if (glow) {
        ctx.shadowColor = COLOR_DOT_GLOW;
        ctx.shadowBlur = Math.max(3, r * 2.1);
      }
      if (alphaOverride !== undefined) {
        ctx.globalAlpha = alphaOverride;
      }
      ctx.fillStyle = onColor;
      ctx.beginPath();
      for (let dy = 0; dy < MODULE_ROWS; dy++) {
        const cy = y + (dy + 0.5) * stepY;
        for (let dx = 0; dx < MODULE_COLS; dx++) {
          if (isLit(dx, dy)) {
            const cx = x + (dx + 0.5) * stepX;
            ctx.moveTo(cx + r, cy);
            ctx.arc(cx, cy, r, 0, Math.PI * 2);
          }
        }
      }
      ctx.fill();

      // Subtle hot phosphor inner core for authentic glass LED bulb look
      ctx.shadowBlur = 0;
      ctx.fillStyle = COLOR_DOT_ON_HOT;
      ctx.beginPath();
      const innerR = r * 0.48;
      for (let dy = 0; dy < MODULE_ROWS; dy++) {
        const cy = y + (dy + 0.5) * stepY;
        for (let dx = 0; dx < MODULE_COLS; dx++) {
          if (isLit(dx, dy)) {
            const cx = x + (dx + 0.5) * stepX;
            ctx.moveTo(cx + innerR, cy);
            ctx.arc(cx, cy, innerR, 0, Math.PI * 2);
          }
        }
      }
      ctx.fill();
      ctx.restore();
    };

    const drawCharModule = (
      x: number,
      y: number,
      mw: number,
      mh: number,
      ch: string,
      glow: boolean,
      onColor: string = COLOR_DOT_ON,
      alphaOverride?: number,
    ) => {
      const fs = stateRef.current.fontSettings;
      const customFamily =
        fs.font && fs.ledMode !== 'bitmap' && isFontFamilyLoaded(fs.font.family)
          ? fs.font.family
          : null;
      const isStructuralGlyph = ch === ' ' || ch === '=' || ch === '░';

      if (customFamily && fs.ledMode === 'uploaded-smooth' && !isStructuralGlyph) {
        // Keep physical dim dot-matrix panel texture behind smooth uploaded text
        drawModule(x, y, mw, mh, () => false, onColor, false);
        ctx.save();
        if (alphaOverride !== undefined) ctx.globalAlpha = alphaOverride;
        ctx.fillStyle = onColor;
        if (glow) {
          ctx.shadowColor = COLOR_DOT_GLOW;
          ctx.shadowBlur = Math.max(4, mh * 0.24);
        }
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.font = `700 ${Math.round(mh * 0.92)}px "${customFamily}", sans-serif`;
        ctx.fillText(ch, x + mw / 2, y + mh * 0.54, mw * 0.98);
        ctx.restore();
        return;
      }

      const glyph =
        customFamily && fs.ledMode === 'uploaded-dots' && !isStructuralGlyph
          ? getCustomGlyph(ch, customFamily, fs.threshold)
          : getGlyph(ch);
      drawModule(
        x,
        y,
        mw,
        mh,
        (dx, dy) => glyph[dy]?.[dx] === '#',
        onColor,
        glow,
        alphaOverride,
      );
    };

    const render = (now: number) => {
      const s = stateRef.current;
      const theme = s.openingTheme;
      COLOR_DOT_ON = theme.ledColor || '#eeee36';
      COLOR_DOT_OFF = theme.offDotColor || '#262621';
      COLOR_DOT_ON_HOT = mixWithWhite(COLOR_DOT_ON, 0.42);
      COLOR_DOT_FLASH = mixWithWhite(COLOR_DOT_ON, 0.65);
      COLOR_DOT_GLOW = hexToRgba(COLOR_DOT_ON, 0.52);

      const rect = container.getBoundingClientRect();
      const W = Math.max(320, rect.width);
      const H = Math.max(180, rect.height);

      // LED display bezel background
      ctx.fillStyle = theme.bgColor || '#000000';
      ctx.fillRect(0, 0, W, H);

      // Compute exact aspect-preserving grid geometry matching reference screenshots (~16:8.3)
      const padX = W * 0.018;
      const padY = H * 0.025;
      const availW = W - padX * 2;
      const availH = H - padY * 2;

      // Vertical rhythm (in module-height units):
      // Top score row: 1.25 | gap 0.42 | Team row: 1.0 | gap 0.42 | Central board: 10 * 1.15
      const modGapRatioX = 0.14;
      const modGapRatioY = 0.14;

      // Total horizontal module pitches across 35 cols
      const pitchXFromW = availW / TOP_TOTAL_COLS;
      // Total vertical ratio relative to pitchX (each module aspect ~ 5:7 => height ~ 1.4*width)
      // Reference board has slightly squarer overall modules (~1.16 aspect) so it fits 16:9 beautifully
      const pitchYRatio = 1.26;
      const totalVerticalPitches = 1.28 + 0.34 + 1.0 + 0.36 + BOARD_ROWS;
      const pitchXFromH = availH / (totalVerticalPitches * pitchYRatio);

      const cellPitchX = Math.min(pitchXFromW, pitchXFromH);
      const cellPitchY = cellPitchX * pitchYRatio;
      const moduleW = cellPitchX * (1 - modGapRatioX);
      const moduleH = cellPitchY * (1 - modGapRatioY);

      const gridW = TOP_TOTAL_COLS * cellPitchX;
      const totalGridH = totalVerticalPitches * cellPitchY;
      const originX = (W - gridW) / 2;
      const originY = (H - totalGridH) / 2;

      const scoreRowY = originY;
      const scoreModH = moduleH * 1.18;
      const teamRowY = scoreRowY + cellPitchY * (1.28 + 0.34);
      const boardY = teamRowY + cellPitchY * (1.0 + 0.36);
      const boardX = originX + BOARD_OFFSET_X * cellPitchX;

      layoutRef.current = {
        boardX,
        boardY,
        cellPitchX,
        cellPitchY,
        moduleW,
        moduleH,
      };

      const glow = theme.glowEnabled;

      // ─────────────────────────────────────────
      // ROW 0: TOP SCORE DISPLAY (Left 3, Center 3 BIG, Right 3)
      // ─────────────────────────────────────────
      const leftScoreStr =
        s.screen === 'OPENING'
          ? '   '
          : s.screen === 'FAST_MONEY'
            ? String(Math.max(0, Math.min(999, Math.ceil(s.fmTimer)))).padStart(3, ' ')
            : String(Math.max(0, Math.min(999, s.leftTeam.score))).padStart(3, ' ');

      const centerScoreStr =
        s.screen === 'OPENING'
          ? '   '
          : s.screen === 'FAST_MONEY'
            ? s.fmCenterDisplay.padStart(3, '0').slice(-3)
            : String(Math.max(0, Math.min(999, s.roundBank))).padStart(3, ' ');

      const rightScoreStr =
        s.screen === 'OPENING'
          ? '   '
          : s.screen === 'FAST_MONEY'
            ? String(Math.max(0, Math.min(999, s.fmWinnerScore))).padStart(3, ' ')
            : String(Math.max(0, Math.min(999, s.rightTeam.score))).padStart(3, ' ');

      // Draw Left score (cols 0..2)
      for (let i = 0; i < 3; i++) {
        const ch = leftScoreStr[i] || ' ';
        const mx = originX + i * cellPitchX;
        const isUrgentTimer =
          s.screen === 'FAST_MONEY' && s.fmTimer > 0 && s.fmTimer <= 5 && Math.floor(now / 220) % 2 === 0;
        drawCharModule(
          mx,
          scoreRowY,
          moduleW,
          scoreModH,
          ch,
          glow,
          isUrgentTimer ? COLOR_DOT_FLASH : COLOR_DOT_ON,
        );
      }

      // Draw Center score (slightly larger & wider, centered!)
      const centerPitchX = cellPitchX * 1.18;
      const centerModW = moduleW * 1.18;
      const centerModH = scoreModH * 1.1;
      const centerStartX = originX + (gridW - centerPitchX * 3) / 2;
      const centerY = scoreRowY - (centerModH - scoreModH) * 0.25;
      for (let i = 0; i < 3; i++) {
        const ch = centerScoreStr[i] || ' ';
        drawCharModule(
          centerStartX + i * centerPitchX,
          centerY,
          centerModW,
          centerModH,
          ch,
          glow,
        );
      }

      // Draw Right score (cols 32..34)
      for (let i = 0; i < 3; i++) {
        const ch = rightScoreStr[i] || ' ';
        const mx = originX + (TOP_TOTAL_COLS - 3 + i) * cellPitchX;
        drawCharModule(mx, scoreRowY, moduleW, scoreModH, ch, glow);
      }

      // ─────────────────────────────────────────
      // ROW 1: TEAM NAMES (Full 35 modules across)
      // ─────────────────────────────────────────
      const leftName = s.leftTeam.name.toUpperCase().slice(0, 15);
      const rightName = s.rightTeam.name.toUpperCase().slice(0, 15);
      const teamRowChars = new Array<string>(TOP_TOTAL_COLS).fill(' ');

      for (let i = 0; i < leftName.length; i++) {
        teamRowChars[i] = leftName[i];
      }
      for (let i = 0; i < rightName.length; i++) {
        teamRowChars[TOP_TOTAL_COLS - rightName.length + i] = rightName[i];
      }

      // Subtle pulse on active team during Gameplay
      const activeBlink =
        s.screen === 'GAMEPLAY' ? 0.88 + 0.12 * Math.sin(now * 0.0065) : 1;

      for (let c = 0; c < TOP_TOTAL_COLS; c++) {
        const isLeftName = c < leftName.length;
        const isRightName = c >= TOP_TOTAL_COLS - rightName.length;
        const isActiveCell =
          s.screen === 'GAMEPLAY' &&
          ((s.activeTeam === 'left' && isLeftName) ||
            (s.activeTeam === 'right' && isRightName));

        drawCharModule(
          originX + c * cellPitchX,
          teamRowY,
          moduleW,
          moduleH,
          teamRowChars[c],
          glow,
          isActiveCell ? COLOR_DOT_FLASH : COLOR_DOT_ON,
          isActiveCell ? activeBlink : 1,
        );
      }

      // Crisp subtle LED underline bar directly beneath active team name in Gameplay
      if (s.screen === 'GAMEPLAY') {
        const underlineLen = s.activeTeam === 'left' ? Math.max(4, leftName.length) : Math.max(4, rightName.length);
        const underlineStart =
          s.activeTeam === 'left' ? 0 : TOP_TOTAL_COLS - underlineLen;
        ctx.save();
        ctx.fillStyle = COLOR_DOT_ON;
        if (glow) {
          ctx.shadowColor = COLOR_DOT_GLOW;
          ctx.shadowBlur = 4;
        }
        ctx.globalAlpha = 0.65;
        ctx.fillRect(
          originX + underlineStart * cellPitchX,
          teamRowY + moduleH + cellPitchY * 0.07,
          underlineLen * cellPitchX - cellPitchX * modGapRatioX,
          Math.max(1.5, cellPitchY * 0.06),
        );
        ctx.restore();
      }

      // ─────────────────────────────────────────
      // CENTER MATRIX: 29 COLS x 10 ROWS
      // ─────────────────────────────────────────
      if (s.screen === 'OPENING') {
        const elapsed = Math.max(0, (now - s.screenEnteredAt) / 1000);
        const anim = theme.animation;
        // Sweep reveals left-to-right on sweep/shimmer modes
        const sweepCol =
          anim === 'sweep' || anim === 'shimmer'
            ? Math.min(BOARD_COLS + 4, elapsed * 36)
            : BOARD_COLS + 4;
        const pulseAlpha =
          anim === 'pulse' ? 0.72 + 0.28 * (0.5 + 0.5 * Math.sin(now * 0.004)) : 1;

        const titleClean = (theme.title || 'FAMILIADA').toUpperCase().trim() || 'FAMILIADA';
        const customFamily =
          s.fontSettings.font &&
          s.fontSettings.ledMode !== 'bitmap' &&
          isFontFamilyLoaded(s.fontSettings.font.family)
            ? s.fontSettings.font.family
            : null;
        const useClassicLogo = !customFamily && titleClean === 'FAMILIADA';
        const subtitleClean = (theme.subtitle || '').toUpperCase().trim().slice(0, BOARD_COLS);
        const subtitlePad = Math.floor((BOARD_COLS - subtitleClean.length) / 2);

        // Scaled giant dot-matrix helper for custom Opening titles across 29x5 modules (145x35 dots)
        const totalDotsW = BOARD_COLS * MODULE_COLS; // 145
        const totalDotsH = 5 * MODULE_ROWS; // 35
        const customTitleBits =
          customFamily && s.fontSettings.ledMode === 'uploaded-dots'
            ? getCustomTitleBitmap(
                titleClean,
                customFamily,
                totalDotsW,
                totalDotsH,
                s.fontSettings.threshold,
              )
            : null;

        const logicalW = Math.max(1, titleClean.length * 6 - 1);
        const scale = Math.min(totalDotsW / logicalW, totalDotsH / 7);
        const drawnW = logicalW * scale;
        const drawnH = 7 * scale;
        const offsetX = (totalDotsW - drawnW) / 2;
        const offsetY = (totalDotsH - drawnH) / 2;

        const isCustomTitleDotLit = (modCol: number, logoRow: number, dx: number, dy: number): boolean => {
          const px = modCol * MODULE_COLS + dx;
          const py = logoRow * MODULE_ROWS + dy;
          if (customTitleBits) {
            return customTitleBits[py * totalDotsW + px] === 1;
          }
          const lx = (px - offsetX) / scale;
          const ly = (py - offsetY) / scale;
          if (lx < 0 || ly < 0 || lx >= logicalW || ly >= 7) return false;
          const charIdx = Math.floor(lx / 6);
          const colInChar = Math.floor(lx % 6);
          if (colInChar >= 5 || charIdx < 0 || charIdx >= titleClean.length) return false;
          const rowInChar = Math.floor(ly);
          return getGlyph(titleClean[charIdx])[rowInChar]?.[colInChar] === '#';
        };

        const useSmoothTitle = Boolean(customFamily && s.fontSettings.ledMode === 'uploaded-smooth');

        for (let r = 0; r < BOARD_ROWS; r++) {
          const my = boardY + r * cellPitchY;
          for (let c = 0; c < BOARD_COLS; c++) {
            const mx = boardX + c * cellPitchX;
            if (!useSmoothTitle && r >= 2 && r <= 6) {
              const logoRow = r - 2;
              const litBeforeSweep = c <= sweepCol;
              const isShimmerBand =
                anim === 'shimmer' &&
                elapsed > 1.2 &&
                Math.abs(c - ((elapsed * 9) % (BOARD_COLS + 16) - 8)) < 1.8;

              drawModule(
                mx,
                my,
                moduleW,
                moduleH,
                (dx, dy) =>
                  litBeforeSweep &&
                  (useClassicLogo
                    ? isFamiliadaLogoDotLit(c, logoRow, dx, dy)
                    : isCustomTitleDotLit(c, logoRow, dx, dy)),
                isShimmerBand ? COLOR_DOT_FLASH : COLOR_DOT_ON,
                glow,
                pulseAlpha,
              );
            } else if (r === 8 && subtitleClean.length > 0) {
              const subIdx = c - subtitlePad;
              const ch = subIdx >= 0 && subIdx < subtitleClean.length ? subtitleClean[subIdx] : ' ';
              drawCharModule(mx, my, moduleW, moduleH, ch, glow && ch !== ' ', COLOR_DOT_ON, pulseAlpha);
            } else {
              // Empty dim modules above/below the giant title
              drawCharModule(mx, my, moduleW, moduleH, ' ', false);
            }
          }
        }

        if (useSmoothTitle && customFamily) {
          const titleBoxX = boardX;
          const titleBoxY = boardY + 2 * cellPitchY;
          const titleBoxW = BOARD_COLS * cellPitchX - cellPitchX * modGapRatioX;
          const titleBoxH = 5 * cellPitchY - cellPitchY * modGapRatioY;
          const revealFrac = Math.max(0, Math.min(1, sweepCol / BOARD_COLS));

          ctx.save();
          ctx.beginPath();
          ctx.rect(titleBoxX, titleBoxY - titleBoxH * 0.15, titleBoxW * revealFrac, titleBoxH * 1.3);
          ctx.clip();

          let fontSize = Math.round(titleBoxH * 0.88);
          ctx.font = `700 ${fontSize}px "${customFamily}", sans-serif`;
          const maxW = titleBoxW * 0.96;
          const measured = ctx.measureText(titleClean).width;
          if (measured > maxW && measured > 0) {
            fontSize = Math.max(16, Math.floor(fontSize * (maxW / measured)));
            ctx.font = `700 ${fontSize}px "${customFamily}", sans-serif`;
          }

          ctx.globalAlpha = pulseAlpha;
          ctx.fillStyle = COLOR_DOT_ON;
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          if (glow) {
            ctx.shadowColor = COLOR_DOT_GLOW;
            ctx.shadowBlur = Math.max(10, titleBoxH * 0.18);
          }
          ctx.fillText(titleClean, titleBoxX + titleBoxW / 2, titleBoxY + titleBoxH * 0.52, maxW);
          ctx.restore();
        }
      } else if (s.screen === 'GAMEPLAY') {
        // Build grid of characters for Gameplay board
        const chars: string[][] = Array.from({ length: BOARD_ROWS }, () =>
          Array<string>(BOARD_COLS).fill(' '),
        );
        const alphas: number[][] = Array.from({ length: BOARD_ROWS }, () =>
          Array<number>(BOARD_COLS).fill(1),
        );

        // Answer rows (3..8 answers): exact 1-row gap before SUBTOTAL
        // 8 answers -> rows 0..7 (baris 1..8), 3..7 answers -> start at row 1 (baris 2)
        const visibleCount = Math.min(8, s.answers.length);
        const startRow = visibleCount >= 8 ? 0 : 1;
        for (let i = 0; i < visibleCount; i++) {
          const row = startRow + i;
          const ans = s.answers[i];
          const isRev = Boolean(s.revealed[i]);
          const revElapsed = isRev ? Math.max(0, (now - (s.revealTimestamps[i] || 0)) / 1000) : 0;

          // Rank number always visible at col 4
          chars[row][4] = String(i + 1);

          if (isRev) {
            const txt = ans.text.toUpperCase().slice(0, 16);
            const ptsStr = String(ans.points).padStart(2, ' ');
            // Left-to-right LED flip wipe animation (0.38s)
            const revealProgress = Math.min(1, revElapsed / 0.38);
            const visibleCols = Math.floor(revealProgress * 19);

            for (let k = 0; k < 16; k++) {
              if (k <= visibleCols && k < txt.length) {
                chars[row][6 + k] = txt[k];
              }
            }
            if (revealProgress >= 0.85) {
              chars[row][23] = ptsStr[0];
              chars[row][24] = ptsStr[1];
            }
          } else {
            // Unrevealed row: subtle dim dash line (classic Familiada vibe)
            for (let k = 0; k < 13; k++) {
              chars[row][6 + k] = '-';
              alphas[row][6 + k] = s.hoveredRow === i ? 0.65 : 0.25;
            }
            chars[row][23] = '-';
            chars[row][24] = '-';
            alphas[row][23] = s.hoveredRow === i ? 0.65 : 0.25;
            alphas[row][24] = s.hoveredRow === i ? 0.65 : 0.25;
          }
        }

        // Exact 0-indexed row for SUBTOTAL + round bank total (1-indexed baris):
        // 3 -> 5 (baris 6), 4 -> 6 (baris 7), 5 -> 7 (baris 8), 6 -> 8 (baris 9), 7 & 8 -> 9 (baris 10)
        const subtotalRow = Math.min(9, visibleCount + 2);
        const subtotalWord = 'SUBTOTAL';
        for (let i = 0; i < subtotalWord.length; i++) {
          chars[subtotalRow][13 + i] = subtotalWord[i];
        }
        const bankStr = String(Math.max(0, Math.min(999, s.roundBank))).padStart(3, ' ');
        for (let i = 0; i < 3; i++) {
          chars[subtotalRow][22 + i] = bankStr[i];
        }

        // Helper to map strike count -> starting rows of 3x3-module X's
        const getXRows = (strikes: number): number[] => {
          if (strikes <= 0) return [];
          if (strikes === 1) return [3]; // Centered vertically like left side of Image 2!
          if (strikes === 2) return [1, 5];
          return [1, 4, 7]; // Stacked cleanly 1..3, 4..6, 7..9 like right side of Image 2!
        };

        const leftXStarts = getXRows(s.leftTeam.strikes);
        const rightXStarts = getXRows(s.rightTeam.strikes);

        const isStrikeFlashing = (side: TeamSide) => {
          if (!s.strikeFlash || s.strikeFlash.side !== side) return false;
          const dt = now - s.strikeFlash.at;
          return dt < 780 && Math.floor(dt / 120) % 2 === 0;
        };

        const flashLeft = isStrikeFlashing('left');
        const flashRight = isStrikeFlashing('right');

        // Draw all 29x10 modules
        for (let r = 0; r < BOARD_ROWS; r++) {
          const my = boardY + r * cellPitchY;
          for (let c = 0; c < BOARD_COLS; c++) {
            const mx = boardX + c * cellPitchX;

            // Check Left 3x3-module X zone (cols 0..2)
            let drewBigX = false;
            if (c <= 2) {
              for (const xr of leftXStarts) {
                if (r >= xr && r < xr + 3) {
                  drawModule(
                    mx,
                    my,
                    moduleW,
                    moduleH,
                    (dx, dy) => isBigXDotLit(c, r - xr, dx, dy),
                    flashLeft ? COLOR_DOT_FLASH : COLOR_DOT_ON,
                    glow,
                  );
                  drewBigX = true;
                  break;
                }
              }
            }
            if (drewBigX) continue;

            // Check Right 3x3-module X zone (cols 26..28)
            if (c >= 26) {
              for (const xr of rightXStarts) {
                if (r >= xr && r < xr + 3) {
                  drawModule(
                    mx,
                    my,
                    moduleW,
                    moduleH,
                    (dx, dy) => isBigXDotLit(c - 26, r - xr, dx, dy),
                    flashRight ? COLOR_DOT_FLASH : COLOR_DOT_ON,
                    glow,
                  );
                  drewBigX = true;
                  break;
                }
              }
            }
            if (drewBigX) continue;

            // Subtle hover highlight indicator on unrevealed clickable row
            const isHoverRow =
              r >= startRow &&
              r < startRow + visibleCount &&
              s.hoveredRow === r - startRow;
            const ch = chars[r][c];
            drawCharModule(
              mx,
              my,
              moduleW,
              moduleH,
              ch,
              glow && alphas[r][c] > 0.5,
              isHoverRow && ch !== ' ' && alphas[r][c] < 1 ? COLOR_DOT_FLASH : COLOR_DOT_ON,
              alphas[r][c],
            );
          }
        }
      } else {
        // ─────────────────────────────────────────
        // FAST MONEY (Matches Reference Image 3!)
        // ─────────────────────────────────────────
        const chars: string[][] = Array.from({ length: BOARD_ROWS }, () =>
          Array<string>(BOARD_COLS).fill(' '),
        );
        const alphas: number[][] = Array.from({ length: BOARD_ROWS }, () =>
          Array<number>(BOARD_COLS).fill(1),
        );

        const isCelebrating = s.fmCelebrationAt > 0 && now - s.fmCelebrationAt < 4500;

        for (let i = 0; i < 5; i++) {
          const row = 2 + i;
          const leftEntry = s.fmLeft[i];
          const rightEntry = s.fmRight[i];

          // Left Answer text (cols 0..10, 11 modules)
          if (leftEntry?.revealedText && leftEntry.answerText) {
            const txt = leftEntry.answerText.toUpperCase().slice(0, 11);
            for (let k = 0; k < 11; k++) {
              chars[row][k] = k < txt.length ? txt[k] : ' ';
            }
          } else {
            for (let k = 0; k < 11; k++) {
              chars[row][k] = '=';
              if (s.fmActiveRow === i && s.fmActivePlayer === 1) {
                alphas[row][k] = 0.72 + 0.28 * Math.sin(now * 0.009);
              }
            }
          }

          // Left Score (cols 12..13, 2 modules) — checkerboard '░' until revealed!
          if (leftEntry?.revealedScore) {
            const sc = String(Math.max(0, Math.min(99, leftEntry.points))).padStart(2, ' ');
            chars[row][12] = sc[0];
            chars[row][13] = sc[1];
          } else {
            chars[row][12] = '░';
            chars[row][13] = '░';
          }

          // Right Score (cols 15..16, 2 modules) — checkerboard '░' until revealed!
          if (rightEntry?.revealedScore) {
            const sc = String(Math.max(0, Math.min(99, rightEntry.points))).padStart(2, ' ');
            chars[row][15] = sc[0];
            chars[row][16] = sc[1];
          } else {
            chars[row][15] = '░';
            chars[row][16] = '░';
          }

          // Right Answer text (cols 18..28, 11 modules)
          if (rightEntry?.revealedText && rightEntry.answerText) {
            const txt = rightEntry.answerText.toUpperCase().slice(0, 11);
            const pad = 11 - txt.length;
            for (let k = 0; k < 11; k++) {
              chars[row][18 + k] = k >= pad ? txt[k - pad] : ' ';
            }
          } else {
            for (let k = 0; k < 11; k++) {
              chars[row][18 + k] = '=';
              if (s.fmActiveRow === i && s.fmActivePlayer === 2) {
                alphas[row][k + 18] = 0.72 + 0.28 * Math.sin(now * 0.009);
              }
            }
          }
        }

        // Row 9 (bottom row): SUBTOTAL on left-center, total score centered directly below score columns!
        const subtotalWord = 'SUBTOTAL';
        for (let i = 0; i < subtotalWord.length; i++) {
          chars[9][3 + i] = subtotalWord[i];
        }
        const totalStr = String(Math.max(0, Math.min(999, s.fmTotal))).padStart(3, ' ');
        for (let i = 0; i < 3; i++) {
          chars[9][13 + i] = totalStr[i];
        }

        for (let r = 0; r < BOARD_ROWS; r++) {
          const my = boardY + r * cellPitchY;
          for (let c = 0; c < BOARD_COLS; c++) {
            const mx = boardX + c * cellPitchX;
            const ch = chars[r][c];
            const sparkle =
              isCelebrating &&
              ch !== ' ' &&
              Math.sin(now * 0.015 + c * 0.4 + r * 0.6) > 0.35;
            drawCharModule(
              mx,
              my,
              moduleW,
              moduleH,
              ch,
              glow,
              sparkle ? COLOR_DOT_FLASH : COLOR_DOT_ON,
              alphas[r][c],
            );
          }
        }
      }

      rafId = requestAnimationFrame(render);
    };

    rafId = requestAnimationFrame(render);

    return () => {
      cancelAnimationFrame(rafId);
      observer.disconnect();
    };
  }, []);

  const getRowAtPoint = (clientX: number, clientY: number): number => {
    const layout = layoutRef.current;
    const canvas = canvasRef.current;
    if (!layout || !canvas || screen !== 'GAMEPLAY') return -1;
    const rect = canvas.getBoundingClientRect();
    const x = clientX - rect.left;
    const y = clientY - rect.top;
    const col = Math.floor((x - layout.boardX) / layout.cellPitchX);
    const row = Math.floor((y - layout.boardY) / layout.cellPitchY);
    const visibleCount = Math.min(8, answers.length);
    const startRow = visibleCount >= 8 ? 0 : 1;
    if (col >= 3 && col <= 25 && row >= startRow && row < startRow + visibleCount) {
      return row - startRow;
    }
    return -1;
  };

  return (
    <div
      ref={containerRef}
      className="relative w-full aspect-[16/8.6] max-h-[68vh] bg-black select-none overflow-hidden rounded-sm border border-[#1d1d17]"
    >
      <canvas
        ref={canvasRef}
        className={`w-full h-full block ${hoveredRow >= 0 && screen === 'GAMEPLAY' ? 'cursor-pointer' : 'cursor-default'}`}
        onMouseMove={(e) => {
          const r = getRowAtPoint(e.clientX, e.clientY);
          if (r !== hoveredRow) setHoveredRow(r);
        }}
        onMouseLeave={() => setHoveredRow(-1)}
        onClick={(e) => {
          if (screen !== 'GAMEPLAY' || !onRowClick) return;
          const r = getRowAtPoint(e.clientX, e.clientY);
          if (r >= 0) onRowClick(r);
        }}
      />
    </div>
  );
}
