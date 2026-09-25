import { useTranslation } from 'react-i18next';

import { eveningTitles, playerDisplayName, teamDisplayName } from '@/game';
import type { PlayerRef, Session, TeamId } from '@/game';
import { useTeamNameLists } from '@/hooks/use-team-names';

/** Стабильная часть testID и ключ значка звания. */
export type EveningTitleId = 'sapper' | 'walking-mine' | 'sprinter';

export type EveningTitleRow = {
  id: EveningTitleId;
  name: string;
  /** С разделителем в начале: « — самые точные мины» — его решает язык. */
  reason: string;
  /** Кому досталось — уже собранной строкой, равные через запятую. */
  holders: string;
};

/** Звания в порядке показа; ключ локали и часть testID. */
const TITLE_KEYS = [
  { key: 'sapper', id: 'sapper' },
  { key: 'walkingMine', id: 'walking-mine' },
  { key: 'sprinter', id: 'sprinter' },
] as const;

/**
 * EVENING-03 (правила 1.33): звания вечера строками для экрана итога — только
 * присуждённые. Имена в именительном падеже, равные через запятую (§4).
 */
export const useEveningTitleRows = (session: Session): readonly EveningTitleRow[] => {
  const { t } = useTranslation('game-end');
  const teamNames = useTeamNameLists();

  const teamLabel = (team: TeamId): string =>
    t('titles.team', { team: teamDisplayName(teamNames, session.teams[team]) });
  // Игрока могли убрать из состава между партиями — его звание не показываем.
  const playerLabel = ({ team, player }: PlayerRef): string => {
    const found = session.teams[team].players.find((entry) => entry.number === player);

    return found === undefined
      ? ''
      : playerDisplayName(teamNames, session.teams[team].nounId, found);
  };

  const titles = eveningTitles(session.eveningStats);
  const holdersByKey = {
    sapper: titles.sapper.map(teamLabel),
    walkingMine: titles.walkingMine.map(playerLabel),
    sprinter: titles.sprinter.map(playerLabel),
  };

  return TITLE_KEYS.map(({ key, id }) => ({
    id,
    name: t(`titles.${key}.name`),
    reason: t(`titles.${key}.reason`),
    holders: holdersByKey[key].filter((name) => name !== '').join(t('titles.joiner')),
  })).filter((row) => row.holders !== '');
};
