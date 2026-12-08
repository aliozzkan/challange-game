// Oda durumunda Oyuncu, Takım ve elenmiş Takım aramaları. Ekranlar aynı aramayı buradan yapar. Ağ ya da ekran kodu
// yok (ADR 0001).

import type { MatchSnapshot } from './MatchState.ts';
import type { PlayerId, TeamId } from './domain.ts';
import type { Player, RoomSnapshot } from './RoomState.ts';

/** Odadan ayrılan Oyuncunun kimliği için undefined. */
export const playerById = (room: Pick<RoomSnapshot, 'players'>, id: PlayerId | undefined): Player | undefined =>
    room.players.find(player => player.id === id);

/** Odadan ayrılan Oyuncu için '(ayrıldı)'. */
export const playerName = (room: Pick<RoomSnapshot, 'players'>, id: PlayerId | undefined): string =>
    playerById(room, id)?.name ?? '(ayrıldı)';

/** Bilinmeyen Takım ya da Takımsız (null) için '?'. */
export const teamName = (room: Pick<RoomSnapshot, 'teams'>, teamId: TeamId | null): string =>
    room.teams.find(team => team.id === teamId)?.name ?? '?';

/** İzleyici ve Odada olmayan için null. */
export const teamOf = (room: Pick<RoomSnapshot, 'players'>, playerId: PlayerId): TeamId | null =>
    playerById(room, playerId)?.teamId ?? null;

/** Takım Maçtan elendi mi; Maç yoksa ya da Takımsızsa (null) false. */
export const isTeamOut = (match: MatchSnapshot | null, teamId: TeamId | null): boolean =>
    match?.races.find(race => race.teamId === teamId)?.out === true;

/** Maçta yarışan Takımların id'leri, Odadaki sırayla; Lobide boş. */
export const matchTeamIds = (room: Pick<RoomSnapshot, 'teams' | 'match'>): TeamId[] =>
    room.teams.map(team => team.id).filter(teamId => room.match !== null && teamId in room.match.scores);
