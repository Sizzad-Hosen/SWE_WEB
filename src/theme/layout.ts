import { useWindowDimensions } from "../web/dom";

export const BREAKPOINTS = {
  phone: 600,
  tablet: 768,
  laptop: 1024,
  desktop: 1280,
} as const;

export function useAppLayout() {
  const { width, height } = useWindowDimensions();

  const isPhone = width < BREAKPOINTS.tablet;
  const isTablet = width >= BREAKPOINTS.tablet && width < BREAKPOINTS.laptop;
  const isLaptop = width >= BREAKPOINTS.laptop && width < BREAKPOINTS.desktop;
  const isDesktop = width >= BREAKPOINTS.laptop;
  const isWide = width >= BREAKPOINTS.desktop;
  const isShort = height < 720;
  const isCompact = width < 380;

  return {
    width,
    height,
    isPhone,
    isTablet,
    isLaptop,
    isDesktop,
    isWide,
    isShort,
    isCompact,
    contentMaxWidth: isWide ? 1180 : isDesktop ? 1080 : 920,
    pagePadding: isCompact ? 12 : isPhone ? 14 : isTablet ? 22 : 28,
  };
}
