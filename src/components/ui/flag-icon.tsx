import type { FC } from 'react';
import { Path, Rect, Svg } from 'react-native-svg';

import { FLAG_COLORS, SVG_COLORS } from './svg-colors';

/** Страна флага, а не язык: русский флаг у `ru`, американский у `en`. */
export type FlagCountry = 'ru' | 'us';

type FlagIconProps = {
  country: FlagCountry;
  width?: number;
};

// Полотнище 3:2 — общая пропорция обоих флагов, поэтому размер один.
const VIEW_BOX_WIDTH = 26;
const VIEW_BOX_HEIGHT = 18;
const ASPECT = VIEW_BOX_HEIGHT / VIEW_BOX_WIDTH;
const FRAME = { x: 1, y: 1, width: 24, height: 16, rx: 3 };
const BORDER_WIDTH = 2;

/**
 * Российский триколор: три равные полосы по 16/3, верхняя белая — её даёт
 * подложка. `y` — **центр** полосы, а не верхний край: линия рисуется стороной
 * в обе стороны от пути. Центры при высоте 16 от y=1: 3.67 / 9 / 14.33.
 */
const RU_STRIPES = [
  { d: 'M1 9 H25', color: FLAG_COLORS.blue },
  { d: 'M1 14.33 H25', color: FLAG_COLORS.red },
];
const RU_STRIPE_WIDTH = 5.33;

/**
 * Американский — упрощённо: пять полос вместо тринадцати и крыж без звёзд.
 * В 26px звёзды превращаются в кашу, а тринадцать полос — в серый градиент;
 * узнаваемость держится на крыже и ритме, не на счёте.
 *
 * Полосы по 16/5 = 3.2, центры красных — 2.6 / 9 / 15.4: крайние прижаты к
 * краям полотнища, и оба белых просвета выходят одинаковыми.
 */
const US_STRIPES = ['M1 2.6 H25', 'M1 9 H25', 'M1 15.4 H25'];
const US_STRIPE_WIDTH = 3.2;
/** Крыж накрывает ровно две верхние полосы: 1 + 2 × 3.2. */
const US_CANTON = { x: 1, y: 1, width: 10, height: 6.4 };

type FlagBodyProps = { country: FlagCountry };

const FlagBody: FC<FlagBodyProps> = ({ country }) => {
  if (country === 'ru') {
    return (
      <>
        {RU_STRIPES.map((stripe) => (
          <Path d={stripe.d} key={stripe.d} stroke={stripe.color} strokeWidth={RU_STRIPE_WIDTH} />
        ))}
      </>
    );
  }

  return (
    <>
      {US_STRIPES.map((stripe) => (
        <Path d={stripe} key={stripe} stroke={FLAG_COLORS.red} strokeWidth={US_STRIPE_WIDTH} />
      ))}
      <Rect
        fill={FLAG_COLORS.blue}
        height={US_CANTON.height}
        width={US_CANTON.width}
        x={US_CANTON.x}
        y={US_CANTON.y}
      />
    </>
  );
};

/**
 * Флажок для списка языков: то же полотнище с чернильной обводкой, что и у
 * остальных «наклеек», — без неё белые полосы растворяются в карточке.
 */
export const FlagIcon: FC<FlagIconProps> = ({ country, width = VIEW_BOX_WIDTH }) => (
  <Svg height={width * ASPECT} viewBox={`0 0 ${VIEW_BOX_WIDTH} ${VIEW_BOX_HEIGHT}`} width={width}>
    <Rect
      fill={FLAG_COLORS.white}
      height={FRAME.height}
      rx={FRAME.rx}
      width={FRAME.width}
      x={FRAME.x}
      y={FRAME.y}
    />
    <FlagBody country={country} />
    {/* Обводка рисуется последней: она обрезает полосы по скруглению. */}
    <Rect
      fill="none"
      height={FRAME.height}
      rx={FRAME.rx}
      stroke={SVG_COLORS.ink}
      strokeWidth={BORDER_WIDTH}
      width={FRAME.width}
      x={FRAME.x}
      y={FRAME.y}
    />
  </Svg>
);
