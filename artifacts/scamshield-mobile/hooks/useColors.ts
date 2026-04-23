import colors from "@/constants/colors";
import { useScheme } from "@/contexts/ThemeContext";

export function useColors() {
  const scheme = useScheme();
  const palette = scheme === "dark" ? colors.dark : colors.light;
  return { ...palette, radius: colors.radius };
}
