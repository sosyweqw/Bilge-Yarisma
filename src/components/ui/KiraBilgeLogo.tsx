import React from 'react';
import Svg, { Path, Rect } from 'react-native-svg';

interface Props {
  size?: number;
  color?: string;
  accentColor?: string;
}

export function KiraBilgeLogo({
  size = 28,
  color = '#F7F7F8',
  accentColor = '#DC2626',
}: Props) {
  return (
    <Svg width={size} height={size} viewBox="0 0 32 32" fill="none">
      <Rect
        x="2"
        y="2"
        width="28"
        height="28"
        rx="7"
        stroke={color}
        strokeWidth="1.75"
        strokeOpacity="0.22"
      />
      <Path
        d="M9 22V10M9 16L17 10M11.8 13.9L18.2 22"
        stroke={color}
        strokeWidth="2.1"
        strokeLinecap="square"
        strokeLinejoin="miter"
      />
      <Path
        d="M21.5 10V22"
        stroke={accentColor}
        strokeWidth="2.2"
        strokeLinecap="square"
      />
      <Path
        d="M19.5 10H23.5"
        stroke={accentColor}
        strokeWidth="1.75"
        strokeLinecap="square"
      />
    </Svg>
  );
}
