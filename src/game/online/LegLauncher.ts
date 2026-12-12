// Sıra bu Oyuncuya gelince Maç ekranından Etabın Mini Oyununu açar ve ona Maçla konuşması için gereken
// fonksiyonları (MatchRun) verir. Etap bitince ya da Etap bu Oyuncunun elinden çıkınca Maç ekranına dönülür.

import type { Scene } from 'phaser';
import type { RoomSession } from './Room.ts';
import type { MatchSnapshot } from './MatchState.ts';
import type { MatchRun } from '../minigames/LegHost.ts';
import { STRIP_HEIGHT } from './RaceStrip.ts';
import { playerById } from './roomLookup.ts';
import { currentLeg, type LegToPlay } from './legs.ts';
import { legResultCard, roundEndCard } from './matchCards.ts';
import type { MatchScreenMemory } from './MatchScreenMemory.ts';
import { leaveScene } from '../ui/transitions.ts';

export class LegLauncher {
    constructor(
        private readonly scene: Scene,
        private readonly session: RoomSession,
        private readonly memory: MatchScreenMemory
    ) {}

    /**
     * Maç ekranından çıkıp Etabın Mini Oyununu açar. Mini Oyun açıkken Odanın değişiklikleri Maç ekranını çizmez;
     * Oda kapanırsa Mini Oyundan çıkınca Giriş ekranına dönülür.
     */
    play(match: MatchSnapshot, leg: LegToPlay) {
        const { session, memory } = this;
        const round = match.round;
        let closedReason: string | null = null;
        session.onChange = () => {};
        session.onClosed = reason => {
            closedReason = reason;
        };
        const back = () => ({ key: 'Match', data: { session } });

        const start = memory.startLeg(match, leg);
        const run: MatchRun = {
            topInset: STRIP_HEIGHT,
            seed: leg.seed,
            avatar: playerById(session.room, session.myId)?.avatar ?? 0,
            countdownMs: start.countdownMs,
            notice: start.notice,
            progress: fraction => session.reportProgress(fraction),
            done: legMs => {
                const card = memory.finishLeg(leg.token, legResultCard(session.room, session.myId, leg.race, legMs));
                session.completeLeg(legMs);
                return { ...back(), card };
            },
            exit: () => {
                if (closedReason !== null) return { key: 'Home', data: { message: closedReason } };
                const current = session.room.match;
                const stillMine = currentLeg(current, session.myId)?.token === leg.token;
                if (stillMine) return null;
                // Turu başka bir Takım bitirdi: önce kısa bir "Turu kaybettiniz" kartı, sonra Tur Sonu.
                const raceEnded = current?.phase === 'roundOver' || current?.phase === 'matchOver';
                if (current?.round === round && raceEnded)
                    return { ...back(), card: roundEndCard(session.room, session.myId) };
                return back();
            }
        };
        // Canlı Yayın Mini Oyun açılırken başlar; Etap bitip sıra başkasına geçince FeedBroadcaster onu (Etap Sonucu
        // kartından sonra) kendisi kapatır.
        leaveScene(this.scene, leg.gameKey, { match: run }, () => {
            this.scene.scene.launch('RaceStrip', { session });
            session.feedBroadcaster.start(this.scene.game, STRIP_HEIGHT);
        });
    }
}
