import type { FC } from 'react';
import { Ellipse, Path, Svg } from 'react-native-svg';

import { SVG_COLORS } from './svg-colors';

type AnswerPawIconProps = {
  /** Попытка сгорела: лапка тускнеет, поверх — красный крест. */
  isSpent: boolean;
  size: number;
};

const VIEW_BOX = 24;
const OUTLINE = 1.8;
const CROSS = 3;

/** Подушечка — округлый треугольник снизу. */
const PAD =
  'M12 11.5 C15.6 11.5 18.6 15.2 18.6 17.8 C18.6 20 16.6 21 15 21 C13.9 21 13 20.4 12 20.4 C11 20.4 10.1 21 9 21 C7.4 21 5.4 20 5.4 17.8 C5.4 15.2 8.4 11.5 12 11.5 Z';
/** Четыре пальчика дугой над подушечкой: крайние ниже и наклонены наружу. */
const TOES = [
  { cx: 4.6, cy: 10.2, rotation: -25 },
  { cx: 9, cy: 5.6, rotation: -8 },
  { cx: 15, cy: 5.6, rotation: 8 },
  { cx: 19.4, cy: 10.2, rotation: 25 },
] as const;
const TOE_RX = 2.3;
const TOE_RY = 2.9;
/** Крест шире лапки: читается как «сгорело», а не как узор на подушечке. */
const CROSS_LINES = ['M2 2 L22 22', 'M22 2 L2 22'];

/**
 * Попытка ответа в HARDCORE (правила 1.25–1.26): кошачья лапка — маскот игры,
 * и заодно «жизни» («у кошки их девять, у вас пять»). Живая — медовая, как всё,
 * что ещё можно потратить; сгоревшая — тусклая под жирным красным крестом.
 * Красный здесь по назначению: сгоревшая попытка — провал, а не узор
 * (DESIGN.md «Попытки в хардкоре»).
 */
export const AnswerPawIcon: FC<AnswerPawIconProps> = ({ isSpent, size }) => {
  const fill = isSpent ? SVG_COLORS.butter : SVG_COLORS.honey;
  const stroke = isSpent ? SVG_COLORS.sand : SVG_COLORS.ink;

  return (
    <Svg height={size} viewBox={`0 0 ${VIEW_BOX} ${VIEW_BOX}`} width={size}>
      <Path d={PAD} fill={fill} stroke={stroke} strokeWidth={OUTLINE} />
      {TOES.map((toe) => (
        <Ellipse
          cx={toe.cx}
          cy={toe.cy}
          fill={fill}
          key={toe.cx}
          originX={toe.cx}
          originY={toe.cy}
          rotation={toe.rotation}
          rx={TOE_RX}
          ry={TOE_RY}
          stroke={stroke}
          strokeWidth={OUTLINE}
        />
      ))}
      {isSpent &&
        CROSS_LINES.map((d) => (
          <Path
            d={d}
            key={d}
            stroke={SVG_COLORS.tomato}
            strokeLinecap="round"
            strokeWidth={CROSS}
          />
        ))}
    </Svg>
  );
};
