export type GameScreen = 'OPENING' | 'GAMEPLAY' | 'FAST_MONEY';

export type TeamSide = 'left' | 'right';

export type ControlTab = 'guess' | 'host' | 'questions';

export interface SurveyAnswer {
  text: string; // Uppercase max ~14 chars for crisp LED board fit
  points: number;
  aliases?: string[]; // Alternative Indonesian words accepted for fuzzy matching
}

export interface SurveyQuestion {
  id: string;
  category: string;
  question: string;
  answers: SurveyAnswer[]; // Up to 6 answers for main board
  isCustom?: boolean;
}

export interface FastMoneyQuestion {
  id: string;
  question: string;
  answers: SurveyAnswer[]; // Ranked survey pool for auto-scoring
}

export interface FastMoneySet {
  id: string;
  title: string;
  questions: FastMoneyQuestion[]; // Exactly 5 questions
}

export interface FastMoneyEntry {
  answerText: string;
  points: number;
  revealedText: boolean;
  revealedScore: boolean;
  isDuplicate: boolean;
}

export interface TeamState {
  name: string;
  score: number;
  strikes: number; // 0..3 in current round
}

export interface LastFeedback {
  type: 'correct' | 'wrong' | 'steal' | 'award' | 'duplicate' | 'info';
  message: string;
  timestamp: number;
}

export type OpeningAnimation = 'sweep' | 'shimmer' | 'pulse' | 'static';

export interface OpeningTheme {
  title: string; // "FAMILIADA" renders exact iconic Image 1 logo; any other text renders giant LED dots
  subtitle: string; // Optional short line below title (row 9)
  ledColor: string; // Hex color of lit LEDs (default #eeee36)
  bgColor: string; // Hex background bezel color (default #000000)
  offDotColor: string; // Hex color of unlit dim LED dots
  animation: OpeningAnimation;
  glowEnabled: boolean;
}

export const DEFAULT_OPENING_THEME: OpeningTheme = {
  title: 'FAMILIADA',
  subtitle: '',
  ledColor: '#eeee36',
  bgColor: '#000000',
  offDotColor: '#000000',
  animation: 'shimmer',
  glowEnabled: true,
};
