import type { FC } from 'react';
import { Circle, Path, Svg } from 'react-native-svg';

import { CAT_COLORS, SVG_COLORS } from './svg-colors';

/**
 * Эмоции кота — слоты из DESIGN.md «Кот-маскот»: подмигивает (логотип),
 * закрыл глаза лапами (заслонка — «не подглядываю»), смотрит в оба (демка),
 * испугался (демка, момент, когда слово прошло впритирку) и стреляет глазами
 * влево-вправо (демка, пауза на изломе тропы), радуется (итог «угадали»)
 * и опоздал (итог «время вышло»).
 */
export type CatMood =
  'wink' | 'covered' | 'open' | 'scared' | 'look-left' | 'look-right' | 'happy' | 'late';
/** Заливка морды: на медовой заслонке белый кот выглядит вырезанным из другого экрана. */
type CatFill = 'card' | 'butter';

type CatProps = {
  size?: number;
  mood?: CatMood;
  fill?: CatFill;
};

// Геометрия — из макетов Main и Handover канваса (DESIGN.md «Кот-маскот»).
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
// Радость: зажмурены оба глаза — правый зеркалит дугу подмигивания, — а рот
// шире и глубже обычного. Одним вторым глазом от логотипа не отличиться.
const EYE_HAPPY_RIGHT = 'M38 35 q3 3 6 0';
const MOUTH_HAPPY = 'M27 43 q5 4 10 0';
// Испуг: глаза остаются открытыми, а рот становится закрашенным кружком «о».
const MOUTH_SCARED = { cx: '32', cy: '45', r: '2.6' };
// Опоздание: глаза открыты, брови встали домиком (внутренние концы выше —
// это тревога, а не злость), рот дрожит волной, у виска капля пота.
const BROW_LEFT = 'M22.5 29.5 L28.5 27.5';
const BROW_RIGHT = 'M44.5 29.5 L38.5 27.5';
const MOUTH_LATE = 'M27 45 q1.25 -1.6 2.5 0 t2.5 0 t2.5 0 t2.5 0';
const SWEAT_DROP = 'M51 23 q-2.4 3.6 0 5.2 q2.4 -1.6 0 -5.2 Z';
const WHISKER_LEFT = 'M10 38 L20 40';
const WHISKER_RIGHT = 'M54 38 L44 40';

// Лапы поверх глаз: два круга с парой штрихов-пальцев на каждом.
const PAW_LEFT = { cx: '24', cy: '35', r: '6.5' };
const PAW_RIGHT = { cx: '40', cy: '35', r: '6.5' };
const PAW_TOES = ['M22 33 v4', 'M24.5 33 v4', 'M38 33 v4', 'M40.5 33 v4'];
// Рот ниже и мельче: лапы занимают место, где у подмигивающего усы.
const MOUTH_COVERED = 'M30 45 q2 2 4 0';

const EYE_SHIFT: Record<CatMood, number> = {
  wink: 0,
  covered: 0,
  open: 0,
  scared: 0,
  happy: 0,
  late: 0,
  'look-left': -EYE_DART,
  'look-right': EYE_DART,
};

export const Cat: FC<CatProps> = ({ size = VIEW_BOX_SIZE, mood = 'wink', fill = 'card' }) => {
  const fillColor = SVG_COLORS[fill];
  const isHappy = mood === 'happy';
  const isLate = mood === 'late';
  // Зрачки рисуются всем, кроме двух «зажмуренных» настроений: у логотипа
  // закрыт один глаз, у радости — оба; у остальных разница лишь в смещении.
  const bothEyesOpen = mood !== 'wink' && !isHappy;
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
      <Circle cx={HEAD.cx} cy={HEAD.cy} fill={fillColor} r={HEAD.r} />
      {mood === 'covered' ? (
        <>
          <Circle cx={PAW_LEFT.cx} cy={PAW_LEFT.cy} fill={fillColor} r={PAW_LEFT.r} />
          <Circle cx={PAW_RIGHT.cx} cy={PAW_RIGHT.cy} fill={fillColor} r={PAW_RIGHT.r} />
          {PAW_TOES.map((toe) => (
            <Path d={toe} key={toe} />
          ))}
          <Path d={MOUTH_COVERED} />
        </>
      ) : (
        <>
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
          {isHappy ? (
            <Path d={EYE_HAPPY_RIGHT} />
          ) : (
            <Circle
              cx={EYE_OPEN.cx + eyeShift}
              cy={EYE_OPEN.cy}
              fill={SVG_COLORS.ink}
              r={EYE_OPEN.r}
            />
          )}
          {mood === 'scared' ? (
            <Circle
              cx={MOUTH_SCARED.cx}
              cy={MOUTH_SCARED.cy}
              fill={SVG_COLORS.ink}
              r={MOUTH_SCARED.r}
            />
          ) : (
            <Path d={isHappy ? MOUTH_HAPPY : isLate ? MOUTH_LATE : MOUTH_WINK} />
          )}
          {isLate && (
            <>
              <Path d={BROW_LEFT} />
              <Path d={BROW_RIGHT} />
              <Path d={SWEAT_DROP} fill={SVG_COLORS.card} />
            </>
          )}
          <Path d={WHISKER_LEFT} />
          <Path d={WHISKER_RIGHT} />
        </>
      )}
    </Svg>
  );
};
