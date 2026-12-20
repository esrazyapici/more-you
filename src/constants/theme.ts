/** More You renk paleti ve ölçüleri: sakin, sıcak ve sade. */
export const colors = {
  bg: '#FBF6F2',
  card: '#FFFFFF',
  cardMuted: '#F5EDE7',
  border: '#EADFD7',
  text: '#3D2F2B',
  textSoft: '#7C6A64',
  primary: '#B5675C',
  primarySoft: '#F3DEDA',
  sage: '#7E9A7F',
  period: '#D98C80',
  periodSoft: '#F6D9D3',
  fertile: '#A9C4AA',
  warnBg: '#FFF4E5',
  white: '#FFFFFF',
} as const;

export const space = { xs: 4, sm: 8, md: 12, lg: 16, xl: 24, xxl: 32 } as const;

export const radius = { sm: 10, md: 14, lg: 20, pill: 999 } as const;

export const type = {
  title: { fontSize: 26, fontWeight: '700' as const, color: colors.text, letterSpacing: -0.3 },
  heading: { fontSize: 18, fontWeight: '600' as const, color: colors.text },
  body: { fontSize: 16, lineHeight: 22, color: colors.text },
  small: { fontSize: 14, lineHeight: 20, color: colors.textSoft },
  tiny: { fontSize: 12, lineHeight: 16, color: colors.textSoft },
};

export const MAX_WIDTH = 560;
