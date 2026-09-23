import type { FC } from 'react';
import { Circle, Path, Svg } from 'react-native-svg';

import { CAT_COLORS, SVG_COLORS } from './svg-colors';

/**
 * Простой кот — логотип и демка главного экрана: подмигивает (логотип),
 * смотрит в оба, стреляет глазами влево-вправо (пауза на изломе тропы) и
 * пугается (слово прошло впритирку). Демка подогнана под эту геометрию, поэтому
 * она живёт отдельно от кота 2.0 (`mascot-cat.tsx`), у которого реакции на
 * игру: заслонка, пауза, итоги хода и остальное.
 */
export type CatMood = 'wink' | 'open' | 'scared' | 'look-left' | 'look-right';

type CatProps = {
  size?: number;
  mood?: CatMood;
};

// Геометрия — из макета Main канваса (DESIGN.md «Кот-маскот»).
const VIEW_BOX_SIZE = 64;
const STROKE_WIDTH = 2.5;
const EAR_LEFT = 'M17 27 L13 10 L27 20';
const EAR_RIGHT = 'M47 27 L51 10 L37 20';
// Внутренние уши — те же треугольники, стянутые к своему центру: у живого
// кота розовеет не всё ухо, а его серединка.
const EAR_INNER_LEFT = 'M17.8 23.8 L15.4 13.6 L23.8 19.6 Z';
const EAR_INNER_RIGHT = 'M46.2 23.8 L48.6 13.6 L40.2 19.6 Z';
const HEAD = { cx: '32', cy: '37', r: '18' };
const EYE_WINK = 'M24 35 q3 3 6 0';
const EYE_OPEN = { cx: 41, cy: '34', r: '1.8' };
const MOUTH_WINK = 'M29 43 q3 3 6 0';
// Второй глаз для «смотрит в оба»: зеркало открытого.
const EYE_OPEN_LEFT = { cx: 26, cy: '34', r: '1.8' };
// Насколько зрачки уезжают в сторону, когда кот озирается.
const EYE_DART = 0.7;
// Испуг: глаза остаются открытыми, а рот становится закрашенным кружком «о».
const MOUTH_SCARED = { cx: '32', cy: '45', r: '2.6' };
const WHISKER_LEFT = 'M10 38 L20 40';
const WHISKER_RIGHT = 'M54 38 L44 40';

const EYE_SHIFT: Record<CatMood, number> = {
  wink: 0,
  open: 0,
  scared: 0,
  'look-left': -EYE_DART,
  'look-right': EYE_DART,
};

export const Cat: FC<CatProps> = ({ size = VIEW_BOX_SIZE, mood = 'wink' }) => {
  // Зрачки рисуются всем, кроме логотипа: у него один глаз закрыт.
  const bothEyesOpen = mood !== 'wink';
  const eyeShift = EYE_SHIFT[mood];

  return (
    <Svg
      fill="none"
      height={size}
      stroke={SVG_COLORS.ink}
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeWidth={STROKE_WIDTH}
      viewBox={`0 0 ${VIEW_BOX_SIZE} ${VIEW_BOX_SIZE}`}
      width={size}
    >
      <Path d={EAR_LEFT} />
      <Path d={EAR_RIGHT} />
      {/* Розовое рисуется до головы: её круг подрезает уши снизу, и граница
          получается сама, без подгонки треугольников под окружность. */}
      <Path d={EAR_INNER_LEFT} fill={CAT_COLORS.ear} stroke="none" />
      <Path d={EAR_INNER_RIGHT} fill={CAT_COLORS.ear} stroke="none" />
      <Circle cx={HEAD.cx} cy={HEAD.cy} fill={SVG_COLORS.card} r={HEAD.r} />
      {bothEyesOpen ? (
        <Circle
          cx={EYE_OPEN_LEFT.cx + eyeShift}
          cy={EYE_OPEN_LEFT.cy}
          fill={SVG_COLORS.ink}
          r={EYE_OPEN_LEFT.r}
        />
      ) : (
        <Path d={EYE_WINK} />
      )}
      <Circle cx={EYE_OPEN.cx + eyeShift} cy={EYE_OPEN.cy} fill={SVG_COLORS.ink} r={EYE_OPEN.r} />
      {mood === 'scared' ? (
        <Circle
          cx={MOUTH_SCARED.cx}
          cy={MOUTH_SCARED.cy}
          fill={SVG_COLORS.ink}
          r={MOUTH_SCARED.r}
        />
      ) : (
        <Path d={MOUTH_WINK} />
      )}
      <Path d={WHISKER_LEFT} />
      <Path d={WHISKER_RIGHT} />
    </Svg>
  );
};
