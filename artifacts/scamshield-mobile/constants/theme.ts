export const spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  xxl: 24,
  xxxl: 32,
};

export const radius = {
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  xxl: 28,
  pill: 999,
};

export const fonts = {
  regular: "Inter_400Regular",
  medium: "Inter_500Medium",
  semibold: "Inter_600SemiBold",
  bold: "Inter_700Bold",
};

export const type = {
  largeTitle: { fontFamily: fonts.bold, fontSize: 34, letterSpacing: -0.8, lineHeight: 41 },
  title1: { fontFamily: fonts.bold, fontSize: 28, letterSpacing: -0.5, lineHeight: 34 },
  title2: { fontFamily: fonts.bold, fontSize: 22, letterSpacing: -0.3, lineHeight: 28 },
  title3: { fontFamily: fonts.semibold, fontSize: 20, letterSpacing: -0.2, lineHeight: 25 },
  headline: { fontFamily: fonts.semibold, fontSize: 17, letterSpacing: -0.2, lineHeight: 22 },
  body: { fontFamily: fonts.regular, fontSize: 17, lineHeight: 22 },
  callout: { fontFamily: fonts.regular, fontSize: 16, lineHeight: 21 },
  subhead: { fontFamily: fonts.regular, fontSize: 15, lineHeight: 20 },
  footnote: { fontFamily: fonts.regular, fontSize: 13, lineHeight: 18 },
  caption1: { fontFamily: fonts.regular, fontSize: 12, lineHeight: 16 },
  caption2: { fontFamily: fonts.medium, fontSize: 11, lineHeight: 13 },
  // section header in iOS-style grouped lists
  sectionHeader: {
    fontFamily: fonts.regular,
    fontSize: 13,
    letterSpacing: 0.4,
    lineHeight: 18,
    textTransform: "uppercase" as const,
  },
};

export const shadow = {
  card: {
    shadowColor: "#000",
    shadowOpacity: 0.04,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 1 },
    elevation: 1,
  },
  raised: {
    shadowColor: "#000",
    shadowOpacity: 0.08,
    shadowRadius: 18,
    shadowOffset: { width: 0, height: 6 },
    elevation: 4,
  },
};
