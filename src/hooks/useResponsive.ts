import { useWindowDimensions } from 'react-native';

export interface ResponsiveMetrics {
  width: number;
  height: number;
  /** Small phones such as iPhone SE / compact Android (< 380px) */
  isCompactMobile: boolean;
  /** Phones (< 768px) */
  isMobile: boolean;
  /** iPad / Android tablets (768px - 1023px) */
  isTablet: boolean;
  /** Desktop (>= 1024px) — renders left sidebar + orbital constellation */
  isDesktop: boolean;
  /** Wide desktop (>= 1320px) — shows right context rail */
  isWideDesktop: boolean;
  /** Short viewport height (< 720px) — tightens vertical rhythm */
  isShortHeight: boolean;
  /** Horizontal page gutter tuned for screen size */
  pagePaddingX: number;
  /** Compact mobile bottom navigation height (excluding safe area) */
  bottomNavHeight: number;
  /** Fixed desktop left sidebar width */
  sidebarWidth: number;
  /** Fixed wide-desktop right rail width */
  rightRailWidth: number;
}

export function useResponsive(): ResponsiveMetrics {
  const { width, height } = useWindowDimensions();
  const isCompactMobile = width < 380;
  const isMobile = width < 768;
  const isTablet = width >= 768 && width < 1024;
  const isDesktop = width >= 1024;
  const isWideDesktop = width >= 1300;
  const isShortHeight = height < 720;

  return {
    width,
    height,
    isCompactMobile,
    isMobile,
    isTablet,
    isDesktop,
    isWideDesktop,
    isShortHeight,
    pagePaddingX: isCompactMobile ? 14 : isMobile ? 18 : isTablet ? 28 : 32,
    bottomNavHeight: isShortHeight ? 52 : 56,
    sidebarWidth: 208,
    rightRailWidth: 0,
  };
}
