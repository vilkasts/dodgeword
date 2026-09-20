import { usePackLanguage } from './use-pack-language';

import { wordPacksFor } from '@/game';
import type { WordPack } from '@/game';

/**
 * Наборы слов текущего языка (§4 п.3). Идентификатор набора общий для языков,
 * поэтому выбранная тематика переживает переключение языка — меняются слова,
 * а не выбор игрока.
 */
export const useWordPacks = (): readonly WordPack[] => wordPacksFor(usePackLanguage());
