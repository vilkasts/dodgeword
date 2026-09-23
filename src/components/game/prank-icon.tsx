import type { FC } from 'react';
import { Circle, Path, Rect, Svg } from 'react-native-svg';

import { PRANK_ICON_SHAPES, PRANK_ICON_VIEW_BOX } from '@/components/game/prank-icon-shapes';
import type { PrankIconShape } from '@/components/game/prank-icon-shapes';
import { SVG_COLORS } from '@/components/ui/svg-colors';
import type { PrankId } from '@/game';

type PrankIconProps = {
  id: PrankId;
  size: number;
};

const STROKE_WIDTH = 2.5;

const renderShape = (shape: PrankIconShape, index: number) => {
  const paint = { stroke: shape.stroke, fill: shape.fill };

  if (shape.kind === 'circle') {
    return <Circle cx={shape.cx} cy={shape.cy} key={index} r={shape.r} {...paint} />;
  }

  if (shape.kind === 'rect') {
    return (
      <Rect
        height={shape.height}
        key={index}
        rx={shape.rx}
        width={shape.width}
        x={shape.x}
        y={shape.y}
        {...paint}
      />
    );
  }

  return <Path d={shape.d} key={index} {...paint} />;
};

/** Значок пакости (§9 «Вид карты»): рисунок с борда `PrankIcons`, без заливки. */
export const PrankIcon: FC<PrankIconProps> = ({ id, size }) => (
  <Svg
    fill="none"
    height={size}
    stroke={SVG_COLORS.ink}
    strokeLinecap="round"
    strokeLinejoin="round"
    strokeWidth={STROKE_WIDTH}
    viewBox={`0 0 ${PRANK_ICON_VIEW_BOX} ${PRANK_ICON_VIEW_BOX}`}
    width={size}
  >
    {PRANK_ICON_SHAPES[id].map(renderShape)}
  </Svg>
);
