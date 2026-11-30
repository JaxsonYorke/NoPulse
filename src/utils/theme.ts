// Design tokens copied from the TOKENS block at the top of docs/design/index.html.
// accent is a FILL (buttons, selected chips, badges) with accentText on top. accentInk is the accent used as
// text or an icon on a surface, because plain gold is too light on white.
export type ThemeColors = {
  background: string;
  surface: string;
  surfaceRaised: string;
  text: string;
  muted: string;
  line: string;
  accent: string;
  accentText: string;
  accentInk: string;
  due: string;
  grade: string;
  news: string;
  danger: string;
  overlay: string;
};

export const lightColors: ThemeColors = {
  background: '#f4f3ef',
  surface: '#ffffff',
  surfaceRaised: '#eceae4',
  text: '#242424',
  muted: '#66635c',
  line: '#dedbd3',
  accent: '#ffd400',
  accentText: '#242424',
  accentInk: '#7a5c00',
  due: '#c2410c',
  grade: '#15803d',
  news: '#6d28d9',
  danger: '#b42318',
  overlay: 'rgba(0, 0, 0, 0.5)',
};

export const darkColors: ThemeColors = {
  background: '#232323',
  surface: '#2d2d2d',
  surfaceRaised: '#383838',
  text: '#f1efe9',
  muted: '#aaa79f',
  line: '#484848',
  accent: '#ffd400',
  accentText: '#242424',
  accentInk: '#ffd400',
  due: '#fb923c',
  grade: '#4ade80',
  news: '#c4b5fd',
  danger: '#f87171',
  overlay: 'rgba(0, 0, 0, 0.5)',
};

export const textSizes = { small: 12, medium: 14, large: 16, title: 20 };

export const radius = { small: 8, medium: 14, large: 28, pill: 999 };

export const spacing = { tiny: 4, small: 8, medium: 12, large: 16, xlarge: 24 };

// Course colours are a hue chosen by the owner. The design uses lightness 38 for banners and tiles
// (white text on top) and 45 for small dots.
export function courseColour(hue: number, lightness: 38 | 45 | 40 = 38): string {
  return `hsl(${hue}, 48%, ${lightness}%)`;
}

export const courseColourHues = [0, 25, 45, 90, 150, 185, 215, 260, 300, 335];
