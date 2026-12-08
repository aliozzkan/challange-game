// Maç ekranının Mini Oyunun üstünde gösterdiği kartlar: Etap Sonucu ve "Tur bitti". Kartın ne diyeceği burada
// verilir, çizimini Mini Oyun yapar. Ağ ya da ekran kodu yok (ADR 0001).

import { legResult, winsMatchWithRound, type TeamRace } from './MatchState.ts';
import type { RoomSnapshot } from './RoomState.ts';
import type { Ms, PlayerId } from './domain.ts';
import type { Card } from '../minigames/LegHost.ts';
import { legToken } from './legs.ts';
import { playerById, teamName, teamOf } from './roomLookup.ts';
import { seconds } from '../ui/format.ts';
import { INK, teamColor } from '../ui/palette.ts';

const LEG_CARD_MS = 2500; // Etap Sonucu kartı (Devir olduysa; Takım arkadaşı bu sırada oynamaya başlar)
const LAST_LEG_CARD_MS = 1500; // Turu bitiren Etabın kartı; ardından Tur Sonu
const ROUND_END_CARD_MS = 1200; // Mini Oyunun ortasındaki Oyuncuya "Tur bitti" kartı

/**
 * card: Etap Sonucu kartı. continues: Devir olmadıysa (sıradaki Takım arkadaşı bağlı değil) sonraki Etabı da bu
 * Oyuncu oynar; kart o Etabın (bu anahtarın) geri sayımında gösterilir. Devir olduysa ya da Tur bittiyse null.
 */
export type LegResultCard = { card: Card; continues: string | null };

/** Sığmayan yazıyı max karaktere kısaltıp sonuna … koyar. */
export const short = (value: string, max: number) =>
    value.length > max ? `${value.slice(0, Math.max(1, max - 1))}…` : value;

/**
 * Etabını bitiren Oyuncunun Etap Sonucu kartı. Sırayı Oda Sahibinin yaydığı Etaplardan ve bu Oyuncunun ölçtüğü
 * süreden hesaplar: haber Oda Sahibine henüz ulaşmadı. Turun son Etabını bitiren Turu (Hedef Sayıya ulaşıyorsa
 * Maçı) aldı; kart bunu Takım renginde söyler.
 * @param race Oyuncunun Takımının, Etap bitmeden önceki yarışı.
 * @param legMs Oyuncunun ölçtüğü Etap Süresi.
 */
export function legResultCard(room: RoomSnapshot, myId: PlayerId, race: TeamRace, legMs: Ms): LegResultCard {
    const match = room.match!;
    const time = seconds(legMs);
    const nextLeg = race.leg + 1;
    const isLastLeg = nextLeg >= match.games.length;
    if (isLastLeg) {
        const title = winsMatchWithRound(match, race.teamId) ? 'Maçı aldınız!' : 'Turu aldınız!';
        const color = teamColor(race.teamId);
        return { card: { title, lines: [`Son Etap: ${time}`], ms: LAST_LEG_CARD_MS, color }, continues: null };
    }
    const { rank, rivals } = legResult(match.legs, race.leg, race.teamId, legMs);
    const standing = rivals > 0 ? `Şimdilik ${rank}.` : 'Şimdilik 1.';
    const nextId = race.order[nextLeg];
    const next = playerById(room, nextId);
    if (next && nextId !== myId)
        return { card: { title: time, lines: [standing, `Devir → ${next.name}`], ms: LEG_CARD_MS }, continues: null };
    return {
        card: { title: `Önceki Etap: ${time}`, lines: [`${standing} Sıradaki Etap da sende`], ms: 0 },
        continues: legToken(match, { teamId: race.teamId, leg: nextLeg })
    };
}

/**
 * Mini Oyunun ortasındaki Oyuncuya: Turu (ya da Maçı) başka bir Takım bitirdi ya da diğer Takımlar Odadan ayrıldı.
 * Kaybettiğini renkli şeritte söyler.
 */
export function roundEndCard(room: RoomSnapshot, myId: PlayerId): Card {
    const match = room.match!;
    const over = match.phase === 'matchOver';
    const myTeam = teamOf(room, myId);
    const card = (title: string, lines: string[], color?: number): Card => ({
        title,
        lines,
        ms: ROUND_END_CARD_MS,
        color
    });
    const othersLeft = over && match.endReason !== 'target_reached';
    if (othersLeft) {
        const left = ['Diğer Takımlar Odadan ayrıldı'];
        if (myTeam !== null && match.winner === myTeam) return card('Maçı aldınız!', left, teamColor(myTeam));
        return card('Maç bitti!', left);
    }
    const winner = match.roundWinner;
    if (winner === myTeam) return card(over ? 'Maçı aldınız!' : 'Turu aldınız!', [], teamColor(myTeam));
    return card(
        over ? 'Maçı kaybettiniz' : 'Turu kaybettiniz',
        [`${over ? 'Maçı' : 'Turu'} ${teamName(room, winner)} aldı`],
        INK
    );
}
