import React from 'react';
import Svg, { Circle, Path, Rect } from 'react-native-svg';

interface BrandLogoProps {
  size?: number;
}

export function BrandLogo({ size = 32 }: BrandLogoProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 256 256">
      <Circle cx={128} cy={128} r={124} fill="#FFFFFF" stroke="#E2E8E2" strokeWidth={3} />
      <Circle cx={128} cy={128} r={102} fill="#185120" />
      <Circle cx={128} cy={128} r={78} fill="#3B7741" opacity={0.48} />
      <Circle cx={128} cy={128} r={54} fill="#568C5A" opacity={0.5} />
      <Path
        d="M 96 172 Q 128 179 160 172"
        fill="none"
        stroke="#FFFFFF"
        strokeWidth={2.25}
        strokeLinecap="round"
        opacity={0.9}
      />
      <Path
        d="M 123 136 C 101 135 87 120 84 100 C 104 100 119 115 123 136 Z"
        fill="#80C783"
      />
      <Path
        d="M 130 124 C 135 103 151 87 171 85 C 168 106 151 120 130 124 Z"
        fill="#A6D5A9"
      />
      <Rect x={120.5} y={114} width={15} height={50} rx={2} fill="#CAE7CB" />
      <Path
        d="M 128 80 C 138 96 137 115 128 126 C 119 115 118 96 128 80 Z"
        fill="#FFFFFF"
      />
      <Circle cx={81} cy={98} r={7.5} fill="#FFFFFF" />
      <Circle cx={174} cy={83} r={7.5} fill="#FFFFFF" />
      <Circle cx={128} cy={60} r={9.5} fill="#F8F8C6" />
    </Svg>
  );
}
