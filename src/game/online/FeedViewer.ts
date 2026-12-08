// Canlı Yayının izleyen tarafı. Kimi izleyeceğini feed.ts'teki FeedChoice söyler; bu sınıf oynayana
// bağlanıp görüntüsünü ister ve gelen görüntüyü tutar. Görüntü gelmezse ya da bağlantı koparsa yeniden dener.
//
// Devir: yeni oynayanın görüntüsü gelene kadar eskisi gösterilmeye devam eder; eski oynayan da Etap Sonucu kartı
// görünsün diye Canlı Yayınını birkaç saniye daha açık tutar. Böylece geçiş kesintisiz olur.

import type { DataConnection, MediaConnection } from 'peerjs';
import { FeedChoice, type WatchTarget } from './feed.ts';
import { FEED_MARK, isFeedConnection, LINGER_MS, WATCH, type FeedLink } from './feedLink.ts';

const NO_PICTURE_MS = 6000; // istekten bu kadar sonra görüntü yoksa yeniden dene
// Art arda denemeler arası bekleme: her seferinde iki katı, en çok `maxMs` (2, 4, 8, 15 sn). Denemeler bitince hedef
// değişene kadar vazgeçilir.
const RETRY = { firstMs: 2000, maxMs: 15000, tries: 4 } as const;
const RETRY_MS = Array.from({ length: RETRY.tries }, (_, i) => Math.min(RETRY.firstMs * 2 ** i, RETRY.maxMs));
// Devirde eski görüntü, eski oynayan kapatmasa da en geç bu kadar sonra bırakılır.
const LINGER_SLACK_MS = 1000;
const PREVIOUS_KEPT_MS = LINGER_MS + LINGER_SLACK_MS;
const OFF_KEY = 'challange-race-feed-off';

// Bir oynayandan istek. conn null: bir sonraki denemeyi bekliyor.
type FeedRequest = {
    runner: string;
    conn: DataConnection | null;
    call?: MediaConnection;
    stream?: MediaStream;
    timer?: ReturnType<typeof setTimeout>;
    tries: number;
};

export class FeedViewer {
    private readonly choice = new FeedChoice(loadOff());
    private watched: WatchTarget | null = null;
    private request: FeedRequest | null = null; // şu anki hedeften istek
    private previous: FeedRequest | null = null; // Devirde: yenisi gelene kadar gösterilen eski Canlı Yayın
    private closed = false;
    private readonly listeners = new Set<() => void>();

    constructor(private readonly link: FeedLink) {
        link.peer.on('call', call => {
            if (isFeedConnection(call)) this.answer(call);
        });
    }

    /** listener, target, stream ya da streamFrom değişince çağrılır. Dönen fonksiyon aboneliği bitirir. */
    subscribe(listener: () => void): () => void {
        this.listeners.add(listener);
        return () => this.listeners.delete(listener);
    }

    /** Kimi izliyorum; null: kimseyi. */
    get target(): WatchTarget | null {
        return this.watched;
    }

    /** Ekranda gösterilecek görüntü; yoksa ekran yedek görünümü çizer. Devirde bir süre eski oynayanınki olabilir. */
    get stream(): MediaStream | null {
        return this.request?.stream ?? this.previous?.stream ?? null;
    }

    /** stream kimin görüntüsü (Devirde target'tan farklı olabilir). */
    get streamFrom(): string | null {
        if (this.request?.stream) return this.request.runner;
        return this.previous?.stream ? this.previous.runner : null;
    }

    get off() {
        return this.choice.isOff;
    }

    /** Tercih cihazda hatırlanır. */
    setOff(off: boolean) {
        this.choice.setOff(off);
        saveOff(off);
        this.update();
    }

    /** İzleyici başka bir Takımın Canlı Yayınına geçer. */
    chooseTeam(teamId: number) {
        this.choice.chooseTeam(teamId);
        this.update();
    }

    /** Oda her değiştiğinde çağrılır: kimi izleyeceğini yeniden hesaplar, bağlantıları ona göre açıp kapar. */
    update() {
        if (this.closed) return;
        const target = this.choice.follow(this.link.room(), this.link.me);
        if (!sameTarget(target, this.watched)) this.watch(target);
    }

    close() {
        if (this.closed) return;
        this.closed = true;
        this.stopWatching();
    }

    private watch(target: WatchTarget | null) {
        const handover = target?.live && this.watched?.teamId === target.teamId && this.request?.stream;
        this.watched = target;
        this.dropPrevious();
        if (handover) this.keepUntilReplaced(this.request!);
        else this.stopWatching();
        if (target?.live) this.ask(target.runner, 0);
        this.changed();
    }

    private changed() {
        this.listeners.forEach(listener => listener());
    }

    // Eski görüntü, yenisi gelene ya da eski oynayan kapatana kadar kalır.
    private keepUntilReplaced(previous: FeedRequest) {
        this.request = null;
        clearTimeout(previous.timer);
        previous.timer = setTimeout(() => {
            if (this.previous === previous) {
                this.dropPrevious();
                this.changed();
            }
        }, PREVIOUS_KEPT_MS);
        this.previous = previous;
    }

    private ask(runner: string, tries: number) {
        const conn = this.link.peer.connect(runner, { metadata: FEED_MARK, reliable: true });
        const request: FeedRequest = { runner, conn, tries };
        request.timer = setTimeout(() => this.retry(request), NO_PICTURE_MS);
        this.request = request;
        conn.on('open', () => conn.send(WATCH));
        // Oynayan bağlantıyı kapattı ya da koptu. Etabı bittiyse Odanın yeni hâli birazdan hedefi zaten değiştirir.
        conn.on('close', () => this.lost(request));
        conn.on('error', () => this.lost(request));
    }

    private answer(call: MediaConnection) {
        const request = this.request;
        if (!request?.conn || call.peer !== request.runner) return call.close();
        request.call?.close();
        request.call = call;
        call.answer(); // izleyen Oyuncu görüntü göndermez
        call.on('stream', stream => {
            if (this.request !== request) return;
            clearTimeout(request.timer);
            request.tries = 0;
            request.stream = stream;
            this.dropPrevious(); // Devir tamamlandı: eski görüntü artık gerekmez
            this.changed();
        });
        call.on('close', () => this.lost(request));
    }

    private lost(request: FeedRequest) {
        if (request === this.previous) {
            this.dropPrevious();
            return this.changed();
        }
        if (request !== this.request) return;
        const hadPicture = !!request.stream;
        this.retry(request);
        if (hadPicture) this.changed();
    }

    // Kopan ya da kurulamayan bağlantıyı bir süre sonra yeniden dene. Bekleme her denemede uzar; denemeler
    // bitince hedef değişene kadar vazgeçilir, böylece ulaşılamayan bir oynayan sürekli istekle yorulmaz.
    private retry(request: FeedRequest) {
        if (this.request !== request) return;
        if (request.tries >= RETRY_MS.length) {
            this.request = null;
            return closeRequest(request);
        }
        const next: FeedRequest = { runner: request.runner, conn: null, tries: request.tries + 1 };
        next.timer = setTimeout(() => {
            if (this.request === next && !this.closed) this.ask(next.runner, next.tries);
        }, RETRY_MS[request.tries]);
        this.request = next;
        closeRequest(request);
    }

    private stopWatching() {
        const request = this.request;
        this.request = null;
        if (request) closeRequest(request);
        this.dropPrevious();
    }

    private dropPrevious() {
        const previous = this.previous;
        this.previous = null;
        if (previous) closeRequest(previous);
    }
}

function closeRequest(request: FeedRequest) {
    clearTimeout(request.timer);
    request.stream = undefined;
    request.call?.close();
    request.conn?.close();
}

function sameTarget(a: WatchTarget | null, b: WatchTarget | null) {
    return a?.teamId === b?.teamId && a?.runner === b?.runner && a?.live === b?.live;
}

function loadOff() {
    try {
        return localStorage.getItem(OFF_KEY) === '1';
    } catch {
        return false;
    }
}

function saveOff(off: boolean) {
    try {
        localStorage.setItem(OFF_KEY, off ? '1' : '0');
    } catch {
        /* gizli sekme: yalnızca bu oturumda */
    }
}
