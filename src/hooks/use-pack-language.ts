import { useTranslation } from 'react-i18next';

import type { PackLanguage } from '@/game';

const FALLBACK_LANGUAGE: PackLanguage = 'en';
const SUPPORTED: readonly PackLanguage[] = ['ru', 'en'];

/**
 * i18next отдаёт язык строкой и с регионом («ru-RU»), а данным нужен ровно
 * один из поддерживаемых: незнакомый язык — не ошибка, а повод взять запасной.
 */
const toPackLanguage = (language: string): PackLanguage => {
  const base = language.split('-')[0] ?? '';

  return SUPPORTED.find((supported) => supported === base) ?? FALLBACK_LANGUAGE;
};

/**
 * Единственное место, где локаль интерфейса превращается в язык данных
 * (ARCHITECTURE §3.1). Ни экран, ни store этого преобразования не делают: у
 * первых нет причины знать про локали, у второго — права.
 */
export const usePackLanguage = (): PackLanguage => {
  const { i18n } = useTranslation();

  return toPackLanguage(i18n.language);
};
