// PROTOTİP: Canlı Yayının ağ tarafı (.scratch/canli-yayin/spec.md, issue 02).
//
// Canlı Yayın Oda Sahibine uğramaz, oynayandan izleyen Oyuncuya doğrudan gider (ADR 0003). Kimin kimi
// izlediği ve kimin isteğinin kabul edildiği feed.ts'te. Akış (issue 01'deki denemede kararlaştırıldı):
//  - İzleyen Oyuncu, izleyeceği Oyuncuya bir veri bağlantısı açıp "izle" der. Canlı Yayını kapatma tercihi
//    böylece yalnızca onun cihazında kalır; Oda Sahibine bildirilmez.
//  - Oynayan, isteği kabul ederse ona PeerJS call ile görüntüsünü yollar (PeerJS'te arayanın bir akış vermesi
//    gerekiyor, izleyenin verecek akışı yok).
// Görüntü, oyun tuvalinin yarış şeridi kırpılmış ve 512 piksel genişliğe indirilmiş bir kopyasıdır. Kopya
// saniyede 15 kez alınır; oynayanın oyunu yavaşlarsa 8'e iner (oynayanın akıcılığı Canlı Yayından önce gelir).
//
// Devir: Etabını bitiren Oyuncu, Etap Sonucu kartı görünsün diye Canlı Yayınını birkaç saniye daha açık tutar;
// izleyen Oyuncu da yeni oynayanın görüntüsü gelene kadar eskisini göstermeye devam eder. Böylece geçiş kesintisiz olur.

import type { DataConnection, MediaConnection, Peer } from 'peerjs';
import type { Game } from 'phaser';
import { HEIGHT, WIDTH } from '../../display.ts';
import { mayAsk, mayWatch, watchTarget, type FeedPrefs, type WatchTarget } from './feed.ts';
import { isRunning } from './legs.ts';
import type { RoomSnapshot } from './RoomState.ts';

const FEED_WIDTH = 512; // görüntünün genişliği: oyun alanının yarısı
const FPS = 15;
const SLOW_FPS = 8; // oynayanın oyunu SLOW_GAME_FPS'in altına düşerse görüntü seyrekleşir
const SLOW_GAME_FPS = 40;
const MAX_BITRATE = 600_000; // izleyen Oyuncu başına; denemede ~250 kbps yetti
const LINGER_MS = 3000; // Devirde eski Canlı Yayın bu kadar daha açık kalır (Etap Sonucu kartı 2,5 sn)
const NO_PICTURE_MS = 6000; // istekten bu kadar sonra görüntü yoksa yeniden dene
const RETRY_MS = [2000, 4000, 8000, 15000]; // art arda denemeler arası bekleme; bitince hedef değişene kadar vazgeçilir
const OFF_KEY = 'challange-race-feed-off';
const WATCH = 'izle'; // izleyen Oyuncunun oynayana yolladığı tek mesaj
// Oda bağlantılarından ayırmak için Canlı Yayın bağlantılarına konan işaret.
const FEED_MARK = { feed: true };

export const isFeedConnection = (connection: { metadata?: unknown }) =>
    (connection.metadata as { feed?: boolean } | undefined)?.feed === true;

// İzleyen Oyuncunun bir oynayandan isteği. conn null: bir sonraki denemeyi bekliyor.
type FeedRequest = {
    runner: string;
    conn: DataConnection | null;
    call?: MediaConnection;
    stream?: MediaStream;
    timer?: ReturnType<typeof setTimeout>;
    tries: number;
};

export class LiveFeed {
    // ---- İzleyen taraf: Maç ekranı (issue 03) bunları okur ----
    /** Kimi izliyorum; null: kimseyi. */
    target: WatchTarget | null = null;
    /** target, stream ya da streamFrom değişince çağrılır. */
    onChange = () => {};

    // ---- Oynayan taraf: yarış şeridi (issue 04) bunları okur ----
    /** Canlı Yayınımı şu an gerçekten alan kişi sayısı. */
    viewers = 0;
    onViewers = () => {};

    private prefs: FeedPrefs = { off: loadOff(), teamId: null };
    private prefsMatch = ''; // İzleyicinin Takım seçimi hangi Maç için yapıldı
    private request: FeedRequest | null = null; // şu anki hedeften istek
    private previous: FeedRequest | null = null; // Devirde: yenisi gelene kadar gösterilen eski Canlı Yayın

    private source: { stream: MediaStream; stop: () => void } | null = null;
    private stopTimer: ReturnType<typeof setTimeout> | undefined;
    private asked = new Map<string, DataConnection>(); // izleyen Oyuncu → isteğinin geldiği bağlantı
    private calls = new Map<string, MediaConnection>(); // izleyen Oyuncu → ona giden görüntü
    private closed = false;

    constructor(
        private readonly peer: Peer,
        private readonly me: string,
        private readonly room: () => RoomSnapshot
    ) {
        peer.on('connection', conn => {
            if (isFeedConnection(conn)) this.incoming(conn);
        });
        peer.on('call', call => {
            if (isFeedConnection(call)) this.answer(call);
        });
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
        return this.prefs.off;
    }

    /** Tercih cihazda hatırlanır. */
    setOff(off: boolean) {
        this.prefs.off = off;
        try {
            localStorage.setItem(OFF_KEY, off ? '1' : '0');
        } catch {
            /* gizli sekme: yalnızca bu oturumda */
        }
        this.update();
    }

    /** İzleyici başka bir Takımın Canlı Yayınına geçer. */
    chooseTeam(teamId: number) {
        this.prefs.teamId = teamId;
        this.update();
    }

    /** Oda her değiştiğinde çağrılır: kimin kimi izleyeceğini yeniden hesaplar, bağlantıları ona göre açıp kapar. */
    update() {
        if (this.closed) return;
        const room = this.room();
        const matchId = room.match?.id ?? '';
        if (matchId !== this.prefsMatch) {
            this.prefsMatch = matchId;
            this.prefs.teamId = null;
        }
        const target = watchTarget(room, this.me, this.prefs);
        // İzleyici başta lideri izler; lider sonra değişse de seçimi değişmez.
        if (target && this.prefs.teamId === null && room.players.find(p => p.id === this.me)?.teamId === null)
            this.prefs.teamId = target.teamId;
        if (!sameTarget(target, this.target)) this.watch(target);
        this.serve();
    }

    // ---- İzleyen taraf ----

    private watch(target: WatchTarget | null) {
        const devir = target?.live && this.target?.teamId === target.teamId && this.request?.stream;
        this.target = target;
        this.dropPrevious();
        if (devir) {
            // Eski görüntü, yenisi gelene ya da eski oynayan kapatana kadar kalır.
            const previous = this.request!;
            this.request = null;
            clearTimeout(previous.timer);
            previous.timer = setTimeout(() => {
                if (this.previous === previous) {
                    this.dropPrevious();
                    this.onChange();
                }
            }, LINGER_MS + 1000);
            this.previous = previous;
        } else {
            this.stopWatching();
        }
        if (target?.live) this.ask(target.runner, 0);
        this.onChange();
    }

    private ask(runner: string, tries: number) {
        const conn = this.peer.connect(runner, { metadata: FEED_MARK, reliable: true });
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
            this.onChange();
        });
        call.on('close', () => this.lost(request));
    }

    private lost(request: FeedRequest) {
        if (request === this.previous) {
            this.dropPrevious();
            return this.onChange();
        }
        if (request !== this.request) return;
        const hadPicture = !!request.stream;
        this.retry(request);
        if (hadPicture) this.onChange();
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

    // ---- Oynayan taraf ----

    /**
     * Mini Oyun açılırken çağrılır: tuvalin kopyasını Canlı Yayına hazırlar ve bekleyen isteklere yollar.
     * Etap bitip sıra başkasına geçince update() Canlı Yayını biraz sonra kendiliğinden kapatır.
     */
    startFeed(game: Game, topInset: number) {
        if (this.closed) return;
        if (this.source) return this.serve();
        const copy = document.createElement('canvas');
        copy.width = FEED_WIDTH;
        copy.height = Math.round(((HEIGHT - topInset) * FEED_WIDTH) / WIDTH);
        const ctx = copy.getContext('2d');
        if (!ctx || !copy.captureStream) return;
        let last = 0;
        // Çizimden hemen sonra kopyala: WebGL tuvali başka bir anda boş görünebilir.
        const take = () => {
            const now = performance.now();
            if (now - last < 1000 / (game.loop.actualFps < SLOW_GAME_FPS ? SLOW_FPS : FPS)) return;
            last = now;
            const scale = game.canvas.width / WIDTH;
            ctx.drawImage(
                game.canvas,
                0,
                topInset * scale,
                game.canvas.width,
                game.canvas.height - topInset * scale,
                0,
                0,
                copy.width,
                copy.height
            );
        };
        game.events.on('postrender', take);
        const stream = copy.captureStream(FPS);
        this.source = {
            stream,
            stop: () => {
                game.events.off('postrender', take);
                stream.getTracks().forEach(track => track.stop());
            }
        };
        this.serve();
    }

    private incoming(conn: DataConnection) {
        conn.on('data', data => {
            // Rakip Takımdan gelen istek hiç kabul edilmez. Diğerleri, sıra gelip Canlı Yayın açılınca karşılanır.
            if (data !== WATCH) return;
            if (!mayAsk(this.room(), conn.peer, this.me)) return conn.close();
            const old = this.asked.get(conn.peer);
            this.asked.set(conn.peer, conn);
            old?.close();
            this.serve();
        });
        const gone = () => {
            if (this.asked.get(conn.peer) !== conn) return;
            this.asked.delete(conn.peer);
            this.hangUp(conn.peer);
        };
        conn.on('close', gone);
        conn.on('error', gone);
    }

    // Canlı Yayını Odaya uydur: oynamıyorsam biraz sonra kapat (Etap Sonucu kartı görünsün); oynuyorsam izin
    // verilen her istekçiye yolla, artık izin verilmeyenleri kes.
    private serve() {
        if (!isRunning(this.room().match, this.me)) {
            if (this.source && this.stopTimer === undefined)
                this.stopTimer = setTimeout(() => this.stopFeed(), LINGER_MS);
            return;
        }
        clearTimeout(this.stopTimer);
        this.stopTimer = undefined;
        if (!this.source) return;
        const room = this.room();
        this.asked.forEach((_, viewer) => {
            const allowed = mayWatch(room, viewer, this.me);
            if (allowed && !this.calls.has(viewer)) this.call(viewer);
            if (!allowed) this.hangUp(viewer);
        });
    }

    private call(viewer: string) {
        const call = this.peer.call(viewer, this.source!.stream, { metadata: FEED_MARK });
        this.calls.set(viewer, call);
        call.on('close', () => this.hangUp(viewer, call));
        const pc = call.peerConnection;
        pc?.addEventListener('connectionstatechange', () => {
            if (pc.connectionState === 'connected') void tuneSender(pc);
            if (pc.connectionState === 'failed' || pc.connectionState === 'closed') this.hangUp(viewer, call);
            this.countViewers();
        });
    }

    private hangUp(viewer: string, only?: MediaConnection) {
        const call = this.calls.get(viewer);
        if (!call || (only && call !== only)) return;
        this.calls.delete(viewer);
        call.close();
        this.countViewers();
    }

    private stopFeed() {
        clearTimeout(this.stopTimer);
        this.stopTimer = undefined;
        if (!this.source) return;
        this.source.stop();
        this.source = null;
        [...this.calls.keys()].forEach(viewer => this.hangUp(viewer));
    }

    private countViewers() {
        const count = [...this.calls.values()].filter(c => c.peerConnection?.connectionState === 'connected').length;
        if (count === this.viewers) return;
        this.viewers = count;
        this.onViewers();
    }

    close() {
        if (this.closed) return;
        this.closed = true;
        this.stopWatching();
        this.stopFeed();
        const asked = [...this.asked.values()];
        this.asked.clear();
        asked.forEach(conn => conn.close());
    }
}

function closeRequest(request: FeedRequest) {
    clearTimeout(request.timer);
    request.stream = undefined;
    request.call?.close();
    request.conn?.close();
}

function loadOff() {
    try {
        return localStorage.getItem(OFF_KEY) === '1';
    } catch {
        return false;
    }
}

function sameTarget(a: WatchTarget | null, b: WatchTarget | null) {
    return a?.teamId === b?.teamId && a?.runner === b?.runner && a?.live === b?.live;
}

// Kalite sınırları: izleyen Oyuncu başına bit hızı ve kare hızı. Kodlayıcı zorlanırsa kare hızını korur,
// çözünürlüğü düşürür.
async function tuneSender(pc: RTCPeerConnection) {
    try {
        const sender = pc.getSenders().find(s => s.track?.kind === 'video');
        if (!sender) return;
        const parameters = sender.getParameters();
        if (!parameters.encodings?.length) return;
        parameters.encodings[0].maxBitrate = MAX_BITRATE;
        parameters.encodings[0].maxFramerate = FPS;
        parameters.degradationPreference = 'maintain-framerate';
        await sender.setParameters(parameters);
    } catch {
        /* ayarlanamazsa tarayıcının varsayılanıyla gider */
    }
}
