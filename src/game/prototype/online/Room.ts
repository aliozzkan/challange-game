// PROTOTİP: Odanın ağ katmanı. Tarayıcılar birbirine PeerJS (WebRTC) ile doğrudan bağlanır.
//
// İki rol var:
//  - hostRoom(): Oda Sahibi. Odanın gerçek durumunu (RoomState) o tutar, değiştikçe herkese yollar.
//  - joinRoom(): diğer Oyuncular. Oda Sahibine bağlanır, yalnızca ondan gelen durumu gösterir.
// Ekranlar hangi rolde olduklarını bilmek zorunda değil: ikisi de aynı RoomSession'ı alır.

import { DataConnection, Peer } from 'peerjs';
import { RoomSnapshot, RoomState } from './RoomState.ts';
import { COUNTDOWN_MS } from './MatchState.ts';
import { MatchClock } from './MatchClock.ts';
import { Heartbeat } from './Heartbeat.ts';
import { throttle } from './throttle.ts';
import { Recorder } from './Recorder.ts';
import { deviceId, send, VERSION } from './Measure.ts';
import { isFeedConnection, LiveFeed } from './LiveFeed.ts';
import { parseToOwner, parseToPlayer, ToOwner, ToPlayer } from './messages.ts';

// PeerJS'in ortak sunucusunda herkesin kimliği aynı havuzda; başkalarıyla çakışmasın diye önek koyuyoruz.
const ID_PREFIX = 'challange-race-';
const CODE_LENGTH = 6;
// Etap ilerlemesi en fazla bu sıklıkla yollanır: hızlı yazan bir Oyuncu ağı mesaja boğmasın.
const PROGRESS_EVERY_MS = 200;

/** Odaya katılan Oyuncunun ölçüm için kimliği. Botlar kendi kimliğini verir (aynı tarayıcıda çalıştıkları için). */
export type Identity = { device: string; bot: boolean };

export interface RoomSession {
    /** Odanın kısa kodu; linkte bu geçer. */
    readonly code: string;
    readonly myId: string;
    /** Yalnızca Oda Sahibinde var. */
    readonly owner?: OwnerControls;
    /** Odanın o anki hâli: Oyuncular ve Takımlar. */
    room: RoomSnapshot;
    onChange: () => void;
    /** Oda, Oyuncu leave() çağırmadan kapanınca çağrılır (Oda Sahibi ayrıldı, bağlantı koptu). */
    onClosed: (reason: string) => void;
    /** Biri (kendisi dahil) Tepki gönderince çağrılır. Tepki Odanın durumuna girmez; gelen anda gösterilir. */
    onReaction: (from: string, reaction: number) => void;
    /** Odadan sessizce ayrılır: onClosed çağrılmaz. Oda Sahibi ayrılırsa Oda kapanır. */
    leave(): void;
    /** Canlı Yayın: izlediğim yayın ve kendi yayınım. */
    readonly feed: LiveFeed;

    // Herkeste çalışır; istek Oda Sahibine gider, o kurallara göre uygular.
    /** Yalnızca Lobide. */
    setAvatar(avatar: number): void;
    /** Tepki; sınırın üstündekiler yayılmaz. */
    react(reaction: number): void;

    /**
     * Etabını bitiren Oyuncu bunu çağırır; haber Oda Sahibine gider.
     * @param legMs Oyuncunun ölçtüğü Etap Süresi.
     */
    completeLeg(legMs?: number): void;
    /** Etabın ne kadarının bittiğini bildirir (0 ile 1 arası); yarış şeridinde görünür. */
    reportProgress(value: number): void;
}

/** Oda Sahibinin Odayı yönettiği işlemler (GLOSSARY: Oda Sahibi). Kurala uymayan istek yok sayılır. */
export interface OwnerControls {
    addTeam(): void;
    removeTeam(teamId: number): void;
    /** teamId null ise Oyuncu İzleyici olur. */
    assign(playerId: string, teamId: number | null): void;
    setTargetScore(value: number): void;
    /** gamePool: Maçın Mini Oyun havuzu (sahne anahtarları). */
    startMatch(gamePool: string[]): void;
    /** Maçı bitirip Odayı Lobiye döndürür. */
    endMatch(): void;
}

// Karıştırılması kolay harfler (0/o, 1/l/i) bilerek yok.
function randomCode() {
    const letters = 'abcdefghjkmnpqrstuvwxyz23456789';
    return Array.from({ length: CODE_LENGTH }, () => letters[Math.floor(Math.random() * letters.length)]).join('');
}

// Tanıştırıcı sunucuya bağlanır.
function openPeer(id?: string): Promise<Peer> {
    return new Promise((resolve, reject) => {
        const peer = id ? new Peer(id) : new Peer();
        peer.once('open', () => resolve(peer));
        peer.once('error', error => reject(new Error(`Sunucuya bağlanılamadı (${error.type}).`)));
    });
}

type JoinMessage = Extract<ToOwner, { type: 'join' }>;

export async function hostRoom(ownerName: string, avatar: number): Promise<RoomSession> {
    const code = randomCode();
    const peer = await openPeer(ID_PREFIX + code);
    const state = new RoomState({ id: peer.id, name: ownerName, avatar });
    const connections = new Map<string, DataConnection>();
    const feed = new LiveFeed(peer, peer.id, () => session.room);
    // setTimeout Phaser'a bağlı değil, arka plandaki sekmede de çalışır.
    const clock = new MatchClock(state, {
        schedule: (ms, run) => void setTimeout(run, ms),
        onChange: () => broadcast()
    });
    const heartbeat = new Heartbeat({
        ping: playerId => connections.get(playerId)?.send({ type: 'ping' } satisfies ToPlayer),
        silent: playerId => drop(playerId)
    });

    // Ölçüm (ADR 0002): Odanın her yeni hâlinden kayıt çıkarıp Worker'a yollar.
    const devices = new Map<string, string>([[peer.id, deviceId()]]); // peer kimliği → anonim cihaz kimliği
    const bots = new Set<string>();
    const recorder = new Recorder({
        roomId: state.id,
        version: VERSION,
        countdownMs: COUNTDOWN_MS,
        deviceOf: id => devices.get(id) ?? id,
        isBot: id => bots.has(id)
    });
    send(recorder.opened(peer.id, state.snapshot(), Date.now()));
    let closed = false;
    const shutdown = () => {
        if (closed) return;
        closed = true;
        heartbeat.stop();
        window.removeEventListener('pagehide', shutdown);
        send(recorder.closed(Date.now()), { closing: true });
        feed.close();
        peer.destroy(); // Oda Sahibi ayrılınca bütün bağlantılar kopar: Oda kapanır
    };

    const session: RoomSession = {
        code,
        myId: peer.id,
        room: state.snapshot(),
        onChange: () => {},
        onClosed: () => {},
        onReaction: () => {},
        leave: shutdown,
        feed,
        setAvatar: value => setAvatar(peer.id, value),
        react: reaction => react(peer.id, reaction),
        owner: {
            addTeam: () => {
                state.addTeam();
                broadcast();
            },
            removeTeam: teamId => {
                state.removeTeam(teamId);
                broadcast();
            },
            assign: (playerId, teamId) => {
                state.assign(playerId, teamId);
                broadcast();
            },
            setTargetScore: value => {
                state.setTargetScore(value);
                broadcast();
            },
            startMatch: gamePool => {
                if (state.startMatch(gamePool)) broadcast();
            },
            endMatch: () => {
                state.endMatch();
                broadcast();
            }
        },
        completeLeg: legMs => legDone(peer.id, legMs), // Oda Sahibi kendi Etabını bitirdi: ağa gerek yok
        reportProgress: throttle(value => legProgress(peer.id, value), PROGRESS_EVERY_MS)
    };

    peer.on('connection', connection => {
        if (isFeedConnection(connection)) return; // Canlı Yayın isteği: LiveFeed karşılar, Odaya katılma değil
        connection.on('data', raw => {
            heartbeat.heard(connection.peer);
            const message = parseToOwner(raw);
            if (message) receive(connection, message);
        });
        connection.on('close', () => drop(connection.peer));
    });

    function receive(connection: DataConnection, message: ToOwner) {
        const playerId = connection.peer;
        switch (message.type) {
            case 'join':
                return join(connection, message);
            case 'legDone':
                return legDone(playerId, message.legMs);
            case 'progress':
                return legProgress(playerId, message.value);
            case 'avatar':
                return setAvatar(playerId, message.value);
            case 'react':
                return react(playerId, message.reaction);
            case 'ping':
                return;
        }
    }

    function join(connection: DataConnection, { name, avatar, device, bot }: JoinMessage) {
        if (!state.add(connection.peer, name, avatar, bot)) {
            connection.send({ type: 'rejected' } satisfies ToPlayer);
            return;
        }
        connections.set(connection.peer, connection);
        heartbeat.watch(connection.peer);
        if (device) devices.set(connection.peer, device);
        if (bot) bots.add(connection.peer);
        broadcast();
    }

    function setAvatar(playerId: string, value: number) {
        if (state.setAvatar(playerId, value)) broadcast();
    }

    function legProgress(playerId: string, value: number) {
        if (state.setProgress(playerId, value)) broadcast();
    }

    // Tepki Odanın durumuna ve ölçüm kaydına girmez; yalnızca yayılır.
    function react(playerId: string, reaction: number) {
        if (!state.admitReaction(playerId, reaction, Date.now())) return;
        connections.forEach(connection =>
            connection.send({ type: 'reaction', from: playerId, reaction } satisfies ToPlayer)
        );
        session.onReaction(playerId, reaction);
    }

    // Bir Oyuncu Etabını bitirdiğini bildirdi. Karar burada, Oda Sahibinin cihazında verilir.
    function legDone(playerId: string, legMs?: number) {
        if (!state.completeLeg(playerId, legMs)) return;
        // Oyuncunun ölçtüğü Etap Süresi; yalnızca geçerli bir bitişte, kayıt çıkmadan (broadcast) önce verilir.
        if (typeof legMs === 'number' && Number.isFinite(legMs) && legMs >= 0)
            recorder.legTimeReported(playerId, Math.round(legMs));
        broadcast();
    }

    // Odanın her değişikliği buradan geçer: herkese yayılır, kaydedilir ve Maçın zamanlı adımları kurulur.
    function broadcast() {
        const room = state.snapshot();
        connections.forEach(connection => connection.send({ type: 'state', room } satisfies ToPlayer));
        session.room = room;
        feed.update();
        session.onChange();
        send(recorder.observe(room, Date.now()));
        clock.sync();
    }

    // İki kez çağrılsa da sorun olmaz.
    function drop(playerId: string) {
        const connection = connections.get(playerId);
        if (!connection) return;
        connections.delete(playerId);
        heartbeat.forget(playerId);
        connection.close();
        state.remove(playerId);
        broadcast();
    }

    window.addEventListener('pagehide', shutdown); // sekme kapanırken bağlantıları düzgün kapat
    return session;
}

export async function joinRoom(
    code: string,
    name: string,
    avatar: number,
    identity: Identity = { device: deviceId(), bot: false }
): Promise<RoomSession> {
    const peer = await openPeer();

    return new Promise((resolve, reject) => {
        const connection = peer.connect(ID_PREFIX + code, { reliable: true });
        const feed = new LiveFeed(peer, peer.id, () => session.room);
        let joined = false;

        const session: RoomSession = {
            code,
            myId: peer.id,
            room: { id: '', players: [], teams: [], startProblem: null, targetScore: 0, match: null },
            onChange: () => {},
            onClosed: () => {},
            onReaction: () => {},
            leave: () => shutdown(),
            feed,
            setAvatar: value => connection.send({ type: 'avatar', value } satisfies ToOwner),
            react: reaction => connection.send({ type: 'react', reaction } satisfies ToOwner),
            completeLeg: legMs => connection.send({ type: 'legDone', legMs } satisfies ToOwner),
            reportProgress: throttle(
                value => connection.send({ type: 'progress', value } satisfies ToOwner),
                PROGRESS_EVERY_MS
            )
        };
        // Oda Sahibi Odaya katılınca izlenir.
        const heartbeat = new Heartbeat({
            ping: () => connection.send({ type: 'ping' } satisfies ToOwner),
            silent: () => close('Oda Sahibiyle bağlantı koptu.')
        });
        let closed = false;
        // peer.destroy() bağlantının close olayını hemen tetikler; closed önceden işaretlenmezse kendi
        // isteğiyle ayrılan Oyuncuya "Oda Sahibi ayrıldı" bildirilir.
        const shutdown = () => {
            if (closed) return;
            closed = true;
            heartbeat.stop();
            window.removeEventListener('pagehide', shutdown);
            feed.close();
            peer.destroy();
        };
        const close = (reason: string) => {
            if (closed) return;
            shutdown();
            if (joined) session.onClosed(reason);
        };

        const fail = (reason: string) => {
            shutdown();
            reject(new Error(reason));
        };

        peer.on('error', error => {
            if (!joined)
                fail(
                    error.type === 'peer-unavailable'
                        ? 'Böyle bir Oda yok ya da kapanmış.'
                        : `Bağlantı hatası (${error.type}).`
                );
        });
        connection.on('open', () => connection.send({ type: 'join', name, avatar, ...identity } satisfies ToOwner));
        connection.on('data', raw => {
            heartbeat.heard(connection.peer);
            const message = parseToPlayer(raw);
            if (!message || message.type === 'ping') return;
            if (message.type === 'rejected') return fail('Oda dolu.');
            if (message.type === 'reaction') return void (joined && session.onReaction(message.from, message.reaction));
            session.room = message.room;
            feed.update();
            if (joined) return session.onChange();
            joined = true;
            heartbeat.watch(connection.peer);
            resolve(session);
        });
        connection.on('close', () => close('Oda Sahibi ayrıldı, Oda kapandı.'));

        window.addEventListener('pagehide', shutdown);
    });
}
