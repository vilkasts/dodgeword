import { usePackLanguage } from './use-pack-language';

import { teamAdjectiveTexts, teamNameLists, teamNounTexts } from '@/game';
import type { TeamNameLists } from '@/game';

/**
 * Слова названий команд на текущем языке (§4, ARCHITECTURE §3.1).
 *
 * Экраны не выбирают язык сами: он один на приложение. Команда хранит
 * идентификаторы, поэтому переключение языка переименовывает уже собранные
 * команды, ничего не пересобирая.
 */
export const useTeamNameLists = (): TeamNameLists => teamNameLists(usePackLanguage());

/** SETUP-05: подписи барабанов — те же слова во множественном числе. */
export const useTeamNameTexts = (): {
  adjectives: readonly string[];
  nouns: readonly string[];
} => {
  const language = usePackLanguage();

  return { adjectives: teamAdjectiveTexts(language), nouns: teamNounTexts(language) };
};
