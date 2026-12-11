import type { ThemeId } from '../types/grocery';

export interface NomNomTheme {
  id: ThemeId;
  name: string;
  tagline: string;
  bg: string;
  surface: string;
  primaryBg: string;
  primaryBorder: string;
  primaryInk: string;
  primarySoft: string;
  secondaryBg: string;
  secondaryBorder: string;
  secondaryInk: string;
  secondarySoft: string;
  ink: string;
  muted: string;
  border: string;
  strikeA: string;
  strikeB: string;
}

export const THEMES: Record<ThemeId, NomNomTheme> = {
  cabbage: {
    id: 'cabbage',
    name: 'Cabbage & Berry',
    tagline: 'Fresh lime & rosy pink',
    bg: '#FFFFFF',
    surface: '#FFFFFF',
    primaryBg: '#CAFA9E',
    primaryBorder: '#9CE965',
    primaryInk: '#3D7A17',
    primarySoft: '#EBFFDC',
    secondaryBg: '#F4D5DD',
    secondaryBorder: '#E59CAE',
    secondaryInk: '#9E3E5B',
    secondarySoft: '#FDF0F4',
    ink: '#222A1E',
    muted: '#6A7562',
    border: '#DCE6D3',
    strikeA: '#EE7B96',
    strikeB: '#9FE86C',
  },
  sakura: {
    id: 'sakura',
    name: 'Sakura & Butter',
    tagline: 'Blossom pink & warm honey',
    bg: '#FFFCFD',
    surface: '#FFFFFF',
    primaryBg: '#FAD9E5',
    primaryBorder: '#EC9AB7',
    primaryInk: '#8A2F52',
    primarySoft: '#FFF0F5',
    secondaryBg: '#FCEBB8',
    secondaryBorder: '#E6C25A',
    secondaryInk: '#785712',
    secondarySoft: '#FFF8E3',
    ink: '#342129',
    muted: '#745B65',
    border: '#F0DCE3',
    strikeA: '#E97C9F',
    strikeB: '#E6B948',
  },
  lavender: {
    id: 'lavender',
    name: 'Lavender & Mint',
    tagline: 'Dreamy lilac & cool mint',
    bg: '#FDFCFF',
    surface: '#FFFFFF',
    primaryBg: '#E5DCFA',
    primaryBorder: '#B79FF0',
    primaryInk: '#4B3385',
    primarySoft: '#F3EEFF',
    secondaryBg: '#CEF3E2',
    secondaryBorder: '#7CD4AC',
    secondaryInk: '#1F6A47',
    secondarySoft: '#EDFCF5',
    ink: '#262138',
    muted: '#635C7A',
    border: '#E4DDF3',
    strikeA: '#A485EC',
    strikeB: '#5CC996',
  },
  peach: {
    id: 'peach',
    name: 'Peach & Sky',
    tagline: 'Sunlit apricot & powder blue',
    bg: '#FFFDFB',
    surface: '#FFFFFF',
    primaryBg: '#FDE0CC',
    primaryBorder: '#EFA678',
    primaryInk: '#854118',
    primarySoft: '#FFF3EA',
    secondaryBg: '#D6ECFA',
    secondaryBorder: '#8BC2EB',
    secondaryInk: '#1F5883',
    secondarySoft: '#EDF7FE',
    ink: '#332720',
    muted: '#73635A',
    border: '#F0E1D6',
    strikeA: '#EB8F5B',
    strikeB: '#6EB3E6',
  },
};

export const THEME_LIST: NomNomTheme[] = [
  THEMES.cabbage,
  THEMES.sakura,
  THEMES.lavender,
  THEMES.peach,
];

export function applyThemeCssVars(themeId: ThemeId): void {
  if (typeof document === 'undefined') return;
  const theme = THEMES[themeId] ?? THEMES.cabbage;
  const root = document.documentElement;
  root.style.setProperty('--nn-bg', theme.bg);
  root.style.setProperty('--nn-surface', theme.surface);
  root.style.setProperty('--nn-primary-bg', theme.primaryBg);
  root.style.setProperty('--nn-primary-border', theme.primaryBorder);
  root.style.setProperty('--nn-primary-ink', theme.primaryInk);
  root.style.setProperty('--nn-primary-soft', theme.primarySoft);
  root.style.setProperty('--nn-secondary-bg', theme.secondaryBg);
  root.style.setProperty('--nn-secondary-border', theme.secondaryBorder);
  root.style.setProperty('--nn-secondary-ink', theme.secondaryInk);
  root.style.setProperty('--nn-secondary-soft', theme.secondarySoft);
  root.style.setProperty('--nn-ink', theme.ink);
  root.style.setProperty('--nn-muted', theme.muted);
  root.style.setProperty('--nn-border', theme.border);
  root.style.setProperty('--nn-strike-a', theme.strikeA);
  root.style.setProperty('--nn-strike-b', theme.strikeB);
}
