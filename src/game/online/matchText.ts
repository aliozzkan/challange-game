// Maç ekranının sağ üstteki bandında yazanlar: yarışta Oyuncunun durumu ve Maç sonucu. Çizimi aşama görünümleri
// (StageView) yapar. Ağ ya da ekran kodu yok (ADR 0001).

import type { RoomSnapshot } from './RoomState.ts';
import type { PlayerId, TeamId } from './domain.ts';
import { playerById, teamName, teamOf } from './roomLookup.ts';
import { ACCENT, ALERT, MUTED, teamColor } from '../ui/palette.ts';

export const SPECTATOR_TEXT = 'İzleyicisin: yarışı izle, Tepki gönder';

/** Mini Oyunun sahne anahtarından adı (games.ts gameName; o modül Phaser sahnelerini yüklediği için verilir). */
export type GameName = (key: string | undefined) => string;

/** teamId: bant bu Takımın renginde; null ise nötr (İzleyici ya da elenmiş Takım). */
export type StatusBand = { text: string; teamId: TeamId | null };

/** Yarışta bu Oyuncunun durumu: sırası mı, kim oynuyor, sırası kaç Etap sonra. */
export function statusBand(room: RoomSnapshot, myId: PlayerId, gameName: GameName): StatusBand {
    const match = room.match!;
    const race = match.races.find(r => r.order.includes(myId));
    if (!race) return { text: SPECTATOR_TEXT, teamId: null };
    if (race.out) return { text: 'Takımın elendi', teamId: null };

    const game = gameName(match.games[race.leg]);
    if (race.runner === myId) return { text: `Sıra sende: ${game}`, teamId: race.teamId };
    const runner = playerById(room, race.runner)?.name ?? '?';
    const legsUntilMine = race.order.indexOf(myId) - race.leg;
    const myTurn = legsUntilMine > 0 ? `Sıran ${legsUntilMine} Etap sonra` : 'Etabını bitirdin';
    return { text: `${runner} oynuyor: ${game}  ·  ${myTurn}`, teamId: race.teamId };
}

/** headline: bantta; detail: bandın altında; color: bandın rengi. */
export type MatchOverSummary = { headline: string; detail: string; color: number };

/** Maç sonu: Takımdaki Oyuncuya ZAFER ya da MAĞLUBİYET, İzleyiciye kazanan; altında Maçın neden bittiği. */
export function matchOverSummary(room: RoomSnapshot, myId: PlayerId): MatchOverSummary {
    const match = room.match!;
    const winner = match.winner;
    const myTeam = teamOf(room, myId);
    const won = myTeam !== null && myTeam === winner;
    const winnerName = teamName(room, winner);

    let detail = 'Bütün Takımlar Odadan ayrıldı.';
    if (match.endReason === 'target_reached') detail = `${winnerName} Takımı ${match.targetScore} Sayıya ilk ulaştı.`;
    else if (match.endReason === 'final_round') detail = `${winnerName} Takımı Final Turunu ilk bitirdi.`;
    else if (match.endReason === 'time_up')
        detail = winner === null ? 'Maç Süresi doldu.' : `Maç Süresi doldu: ${winnerName} Takımı en çok Sayıda.`;
    else if (match.endReason === 'last_team')
        detail = won ? 'Diğer Takımlar ayrıldı: Maç sizin!' : `Diğer Takımlar ayrıldı: Maçı ${winnerName} aldı.`;

    if (winner === null) return { headline: 'Maç bitti', detail, color: MUTED };
    if (myTeam === null) return { headline: `Kazanan: ${winnerName}`, detail, color: teamColor(winner) };
    return won ? { headline: 'ZAFER!', detail, color: ACCENT } : { headline: 'MAĞLUBİYET', detail, color: ALERT };
}
