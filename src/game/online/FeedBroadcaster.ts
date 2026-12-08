// Canlı Yayının oynayan tarafı. İzleyen Oyuncuların isteklerini toplar; sıra bu Oyuncudayken izin
// verilenlere görüntüsünü yollar (kimin izin aldığı feed.ts'te). PeerJS'te arayanın bir akış vermesi gerektiği için
// görüntüyü oynayan arar; izleyenin verecek akışı yok.
//
// Görüntü, oyun tuvalinin yarış şeridi kırpılmış ve 512 piksel genişliğe indirilmiş bir kopyasıdır. Kopya saniyede
// 15 kez alınır; oynayanın oyunu yavaşlarsa 8'e iner (oynayanın akıcılığı Canlı Yayından önce gelir, ADR 0003).

import type { DataConnection, MediaConnection } from 'peerjs';
import type { Game } from 'phaser';
import { HEIGHT, WIDTH } from '../screen.ts';
import { mayAsk, mayWatch } from './feed.ts';
import { FEED_MARK, isFeedConnection, LINGER_MS, WATCH, type FeedLink } from './feedLink.ts';
import { isRunning } from './legs.ts';
import { MS_PER_SECOND } from '../time.ts';

/** Görüntünün genişliği (piksel): oyun alanının yarısı. */
export const FEED_WIDTH = WIDTH / 2;
const FPS = 15;
const SLOW_FPS = 8; // oynayanın oyunu SLOW_GAME_FPS'in altına düşerse görüntü seyrekleşir
const SLOW_GAME_FPS = 40;
const MAX_BITRATE = 600_000; // izleyen Oyuncu başına; denemede ~250 kbps yetti

type FeedSource = { stream: MediaStream; stop: () => void };

export class FeedBroadcaster {
    private source: FeedSource | null = null;
    private stopTimer: ReturnType<typeof setTimeout> | undefined;
    private asked = new Map<string, DataConnection>(); // izleyen Oyuncu → isteğinin geldiği bağlantı
    private calls = new Map<string, MediaConnection>(); // izleyen Oyuncu → ona giden görüntü
    private watching = 0;
    private closed = false;
    private readonly listeners = new Set<() => void>();

    constructor(private readonly link: FeedLink) {
        link.peer.on('connection', conn => {
            if (isFeedConnection(conn)) this.incoming(conn);
        });
    }

    /** listener, viewers değişince çağrılır. Dönen fonksiyon aboneliği bitirir. */
    subscribe(listener: () => void): () => void {
        this.listeners.add(listener);
        return () => this.listeners.delete(listener);
    }

    /** Canlı Yayınımı şu an gerçekten alan kişi sayısı. */
    get viewers() {
        return this.watching;
    }

    /**
     * Mini Oyun açılırken çağrılır: tuvalin kopyasını Canlı Yayına hazırlar ve bekleyen isteklere yollar.
     * Etap bitip sıra başkasına geçince update() Canlı Yayını biraz sonra kendiliğinden kapatır.
     * @param topInset Tuvalin üstünden kırpılacak yarış şeridinin yüksekliği (oyun pikseli).
     */
    start(game: Game, topInset: number) {
        if (this.closed) return;
        if (!this.source) this.source = captureCanvas(game, topInset);
        this.update();
    }

    /**
     * Oda her değiştiğinde çağrılır; Canlı Yayını Odaya uydurur. Oynamıyorsam biraz sonra kapatır (Etap Sonucu kartı
     * görünsün); oynuyorsam izin verilen her istekçiye yollar, artık izin verilmeyenleri keser.
     */
    update() {
        const room = this.link.room();
        if (!isRunning(room.match, this.link.me)) {
            if (this.source && this.stopTimer === undefined) this.stopTimer = setTimeout(() => this.stop(), LINGER_MS);
            return;
        }
        clearTimeout(this.stopTimer);
        this.stopTimer = undefined;
        if (!this.source) return;
        this.asked.forEach((_, viewer) => {
            const allowed = mayWatch(room, viewer, this.link.me);
            if (allowed && !this.calls.has(viewer)) this.call(viewer);
            if (!allowed) this.hangUp(viewer);
        });
    }

    close() {
        if (this.closed) return;
        this.closed = true;
        this.stop();
        const asked = [...this.asked.values()];
        this.asked.clear();
        asked.forEach(conn => conn.close());
    }

    private incoming(conn: DataConnection) {
        conn.on('data', data => {
            // Rakip Takımdan gelen istek hiç kabul edilmez. Diğerleri, sıra gelip Canlı Yayın açılınca karşılanır.
            if (data !== WATCH) return;
            if (!mayAsk(this.link.room(), conn.peer, this.link.me)) return conn.close();
            const old = this.asked.get(conn.peer);
            this.asked.set(conn.peer, conn);
            old?.close();
            this.update();
        });
        const gone = () => {
            if (this.asked.get(conn.peer) !== conn) return;
            this.asked.delete(conn.peer);
            this.hangUp(conn.peer);
        };
        conn.on('close', gone);
        conn.on('error', gone);
    }

    private call(viewer: string) {
        const call = this.link.peer.call(viewer, this.source!.stream, { metadata: FEED_MARK });
        this.calls.set(viewer, call);
        call.on('close', () => this.callEnded(viewer, call));
        const pc = call.peerConnection;
        pc?.addEventListener('connectionstatechange', () => {
            if (pc.connectionState === 'connected') void tuneSender(pc);
            if (pc.connectionState === 'failed' || pc.connectionState === 'closed') this.callEnded(viewer, call);
            this.countViewers();
        });
    }

    // Yerine yenisi açılmış eski bir görüntünün kapanması yenisini kesmesin.
    private callEnded(viewer: string, call: MediaConnection) {
        if (this.calls.get(viewer) === call) this.hangUp(viewer);
    }

    private hangUp(viewer: string) {
        const call = this.calls.get(viewer);
        if (!call) return;
        this.calls.delete(viewer);
        call.close();
        this.countViewers();
    }

    private stop() {
        clearTimeout(this.stopTimer);
        this.stopTimer = undefined;
        if (!this.source) return;
        this.source.stop();
        this.source = null;
        [...this.calls.keys()].forEach(viewer => this.hangUp(viewer));
    }

    private countViewers() {
        const count = [...this.calls.values()].filter(c => c.peerConnection?.connectionState === 'connected').length;
        if (count === this.watching) return;
        this.watching = count;
        this.listeners.forEach(listener => listener());
    }
}

// Tarayıcı tuvalden akış alamıyorsa null: Canlı Yayın olmaz, izleyen yedek görünümü görür.
function captureCanvas(game: Game, topInset: number): FeedSource | null {
    const copy = document.createElement('canvas');
    copy.width = FEED_WIDTH;
    copy.height = Math.round(((HEIGHT - topInset) * FEED_WIDTH) / WIDTH);
    const ctx = copy.getContext('2d');
    if (!ctx || !copy.captureStream) return null;
    let last = 0;
    // Çizimden hemen sonra kopyala: WebGL tuvali başka bir anda boş görünebilir.
    const take = () => {
        const now = performance.now();
        if (now - last < MS_PER_SECOND / (game.loop.actualFps < SLOW_GAME_FPS ? SLOW_FPS : FPS)) return;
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
    return {
        stream,
        stop: () => {
            game.events.off('postrender', take);
            stream.getTracks().forEach(track => track.stop());
        }
    };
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
