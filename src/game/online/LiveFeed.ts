// PROTOTİP: Canlı Yayın (.scratch/canli-yayin/spec.md). Bir Oyuncu hem izleyen (FeedViewer) hem oynayan
// (FeedBroadcaster) olabilir; Oda ve ekranlar ikisine bu sınıftan ulaşır.
//
// Canlı Yayın Oda Sahibine uğramaz, oynayandan izleyen Oyuncuya doğrudan gider (ADR 0003). Kimin kimi izlediği ve
// kimin isteğinin kabul edildiği feed.ts'te. Akış (issue 01'deki denemede kararlaştırıldı):
//  - İzleyen Oyuncu, izleyeceği Oyuncuya bir veri bağlantısı açıp "izle" der. Canlı Yayını kapatma tercihi
//    böylece yalnızca onun cihazında kalır; Oda Sahibine bildirilmez.
//  - Oynayan, isteği kabul ederse ona PeerJS call ile görüntüsünü yollar.

import type { Peer } from 'peerjs';
import type { Game } from 'phaser';
import type { WatchTarget } from './feed.ts';
import { FeedBroadcaster } from './FeedBroadcaster.ts';
import { FeedViewer } from './FeedViewer.ts';
import type { RoomSnapshot } from './RoomState.ts';

export { isFeedConnection } from './feedLink.ts';

export class LiveFeed {
    /** target, stream ya da streamFrom değişince çağrılır. */
    onChange = () => {};
    /** viewers değişince çağrılır. */
    onViewers = () => {};

    private readonly viewer: FeedViewer;
    private readonly broadcaster: FeedBroadcaster;

    constructor(peer: Peer, me: string, room: () => RoomSnapshot) {
        const link = { peer, me, room };
        this.viewer = new FeedViewer(link, () => this.onChange());
        this.broadcaster = new FeedBroadcaster(link, () => this.onViewers());
    }

    /** Kimi izliyorum; null: kimseyi. */
    get target(): WatchTarget | null {
        return this.viewer.target;
    }

    /** Ekranda gösterilecek görüntü; yoksa ekran yedek görünümü çizer. Devirde bir süre eski oynayanınki olabilir. */
    get stream(): MediaStream | null {
        return this.viewer.stream;
    }

    /** stream kimin görüntüsü (Devirde target'tan farklı olabilir). */
    get streamFrom(): string | null {
        return this.viewer.streamFrom;
    }

    get off() {
        return this.viewer.off;
    }

    /** Tercih cihazda hatırlanır. */
    setOff(off: boolean) {
        this.viewer.setOff(off);
    }

    /** İzleyici başka bir Takımın Canlı Yayınına geçer. */
    chooseTeam(teamId: number) {
        this.viewer.chooseTeam(teamId);
    }

    /** Canlı Yayınımı şu an gerçekten alan kişi sayısı. */
    get viewers() {
        return this.broadcaster.viewers;
    }

    /** FeedBroadcaster.start: Mini Oyun açılırken çağrılır. */
    startFeed(game: Game, topInset: number) {
        this.broadcaster.start(game, topInset);
    }

    /** Oda her değiştiğinde çağrılır: kimin kimi izleyeceğini yeniden hesaplar, bağlantıları ona göre açıp kapar. */
    update() {
        this.viewer.update();
        this.broadcaster.update();
    }

    close() {
        this.viewer.close();
        this.broadcaster.close();
    }
}
