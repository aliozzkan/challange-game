// Odanın ağ katmanı. Tarayıcılar birbirine PeerJS (WebRTC) ile doğrudan bağlanır.
//
// İki rol var:
//  - hostRoom(): Oda Sahibi. Odanın gerçek durumunu (RoomState) o tutar, değiştikçe herkese yollar.
//  - joinRoom(): diğer Oyuncular. Oda Sahibine bağlanır, yalnızca ondan gelen durumu gösterir.
// Ekranlar hangi rolde olduklarını bilmek zorunda değil: ikisi de aynı RoomSession'ı alır.

import { DataConnection, Peer } from 'peerjs';
import { randomBelow } from '../random.ts';
import { RoomSnapshot, RoomState } from './RoomState.ts';
import { COUNTDOWN_MS } from './MatchState.ts';
import { MatchClock } from './MatchClock.ts';
import { Heartbeat, type HeartbeatOptions } from './Heartbeat.ts';
import { throttle } from './throttle.ts';
import { Recorder } from './Recorder.ts';
import { deviceId, send, sendOnClose, VERSION } from './Measure.ts';
import { FeedBroadcaster } from './FeedBroadcaster.ts';
import { isFeedConnection } from './feedLink.ts';
import { FeedViewer } from './FeedViewer.ts';
import { parseToOwner, parseToPlayer, ToOwner, ToPlayer } from './messages.ts';
import type { AvatarIndex, Ms, PlayerId, ReactionIndex, Score, TeamId } from './domain.ts';

// PeerJS'in ortak sunucusunda herkesin kimliği aynı havuzda; başkalarıyla çakışmasın diye önek koyuyoruz.
const ID_PREFIX = 'challange-race-';
const CODE_LENGTH = 6;
// Etap ilerlemesi en fazla bu sıklıkla yollanır: hızlı yazan bir Oyuncu ağı mesaja boğmasın.
const PROGRESS_EVERY_MS: Ms = 200;

// setInterval Phaser'a bağlı değil, arka plandaki sekmede de çalışır.
const REAL_TIME: Pick<HeartbeatOptions, 'repeat' | 'now'> = {
    repeat: (ms, run) => {
        const pulse = setInterval(run, ms);
        return () => clearInterval(pulse);
    },
    now: () => Date.now()
};

/** Odaya katılan Oyuncunun ölçüm için kimliği. Botlar kendi kimliğini verir (aynı tarayıcıda çalıştıkları için). */
export type Identity = { device: string; bot: boolean };

export interface RoomSession {
    /** Odanın kısa kodu; linkte bu geçer. */
    readonly code: string;
    readonly myId: PlayerId;
    /** Yalnızca Oda Sahibinde var. */
    readonly owner?: OwnerControls;
    /** Odanın o anki hâli: Oyuncular ve Takımlar. */
    room: RoomSnapshot;
    /**
     * Süren Tur Açılışının ya da Tur Sonunun bu cihazın saatiyle bittiği an (epoch ms); başka aşamada null. Süreyi
     * Oda Sahibi sayar (MatchClock); ekranın ara çubuğu ve 3-2-1'i buna göre zamanlanır.
     */
    phaseEndsAt: Ms | null;
    /** Maç Süresinin bu cihazın saatiyle bittiği an (epoch ms); Maç Süresi kapalıysa ya da Maç yoksa null. */
    matchEndsAt: Ms | null;
    onChange: () => void;
    /** Oda, Oyuncu leave() çağırmadan kapanınca çağrılır (Oda Sahibi ayrıldı, bağlantı koptu). */
    onClosed: (reason: string) => void;
    /** Biri (kendisi dahil) Tepki gönderince çağrılır. Tepki Odanın durumuna girmez; gelen anda gösterilir. */
    onReaction: (from: PlayerId, reaction: ReactionIndex) => void;
    /** Odadan sessizce ayrılır: onClosed çağrılmaz. Oda Sahibi ayrılırsa Oda kapanır. */
    leave(): void;
    /** Canlı Yayının izleyen tarafı: izlediğim yayın. */
    readonly feedViewer: FeedViewer;
    /** Canlı Yayının oynayan tarafı: kendi yayınım. */
    readonly feedBroadcaster: FeedBroadcaster;

    // Herkeste çalışır; istek Oda Sahibine gider, o kurallara göre uygular.
    /** Yalnızca Lobide. */
    setAvatar(avatar: AvatarIndex): void;
    /** Tepki; sınırın üstündekiler yayılmaz. */
    react(reaction: ReactionIndex): void;

    /**
     * Etabını bitiren Oyuncu bunu çağırır; haber Oda Sahibine gider.
     * @param legMs Oyuncunun ölçtüğü Etap Süresi.
     */
    completeLeg(legMs?: Ms): void;
    /** Etabın ne kadarının bittiğini bildirir (0 ile 1 arası); yarış şeridinde görünür. */
    reportProgress(value: number): void;
}

/** Oda Sahibinin Odayı yönettiği işlemler (GLOSSARY: Oda Sahibi). Kurala uymayan istek yok sayılır. */
export interface OwnerControls {
    addTeam(): void;
    removeTeam(teamId: TeamId): void;
    /** teamId null ise Oyuncu İzleyici olur. */
    assign(playerId: PlayerId, teamId: TeamId | null): void;
    setTargetScore(value: Score): void;
    /** Maç Süresi (dakika); null kapatır. */
    setMatchDuration(value: number | null): void;
    /** gamePool: Maçın Mini Oyun havuzu (sahne anahtarları). */
    startMatch(gamePool: string[]): void;
    /** Maçı bitirip Odayı Lobiye döndürür. */
    endMatch(): void;
}

// Karıştırılması kolay harfler (0/o, 1/l/i) bilerek yok.
function randomCode() {
    const letters = 'abcdefghjkmnpqrstuvwxyz23456789';
    return Array.from({ length: CODE_LENGTH }, () => letters[randomBelow(letters.length, Math.random)]).join('');
}

// Oda Sahibinin saydığı kalan süreyi bu cihazın saatine çevirir; mesajın yoldaki süresi kadar geç biter.
function phaseEndsAt(phaseMsLeft: Ms | null, now: Ms): Ms | null {
    return phaseMsLeft === null ? null : now + phaseMsLeft;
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

export async function hostRoom(ownerName: string, avatar: AvatarIndex): Promise<RoomSession> {
    const code = randomCode();
    const peer = await openPeer(ID_PREFIX + code);
    const state = new RoomState({ id: peer.id, name: ownerName, avatar });
    const connections = new Map<PlayerId, DataConnection>();
    const feedLink = { peer, me: peer.id, room: () => session.room };
    const feedViewer = new FeedViewer(feedLink);
    const feedBroadcaster = new FeedBroadcaster(feedLink);
    // setTimeout Phaser'a bağlı değil, arka plandaki sekmede de çalışır.
    const clock = new MatchClock(state, {
        schedule: (ms, run) => void setTimeout(run, ms),
        onChange: () => broadcast()
    });
    const heartbeat = new Heartbeat({
        ...REAL_TIME,
        ping: playerId => connections.get(playerId)?.send({ type: 'ping' } satisfies ToPlayer),
        silent: playerId => drop(playerId)
    });

    // Ölçüm (ADR 0002): Odanın her yeni hâlinden kayıt çıkarıp Worker'a yollar.
    const devices = new Map<PlayerId, string>([[peer.id, deviceId()]]); // Oyuncu → anonim cihaz kimliği
    const recorder = new Recorder({
        roomId: state.id,
        version: VERSION,
        countdownMs: COUNTDOWN_MS,
        deviceOf: id => devices.get(id) ?? id
    });
    send(recorder.opened(peer.id, state.snapshot(), Date.now()));
    let closed = false;
    const shutdown = () => {
        if (closed) return;
        closed = true;
        heartbeat.stop();
        window.removeEventListener('pagehide', shutdown);
        sendOnClose(recorder.closed(Date.now()));
        feedViewer.close();
        feedBroadcaster.close();
        peer.destroy(); // Oda Sahibi ayrılınca bütün bağlantılar kopar: Oda kapanır
    };

    const session: RoomSession = {
        code,
        myId: peer.id,
        room: state.snapshot(),
        phaseEndsAt: null,
        matchEndsAt: null,
        onChange: () => {},
        onClosed: () => {},
        onReaction: () => {},
        leave: shutdown,
        feedViewer,
        feedBroadcaster,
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
            setMatchDuration: value => {
                state.setMatchDuration(value);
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
        if (isFeedConnection(connection)) return; // Canlı Yayın isteği: FeedBroadcaster karşılar, Odaya katılma değil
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
        if (!state.add({ id: connection.peer, name, avatar, bot })) {
            connection.send({ type: 'rejected' } satisfies ToPlayer);
            return;
        }
        connections.set(connection.peer, connection);
        heartbeat.watch(connection.peer);
        if (device) devices.set(connection.peer, device);
        broadcast();
    }

    function setAvatar(playerId: PlayerId, value: number) {
        if (state.setAvatar(playerId, value)) broadcast();
    }

    function legProgress(playerId: PlayerId, value: number) {
        if (state.setProgress(playerId, value)) broadcast();
    }

    // Tepki Odanın durumuna ve ölçüm kaydına girmez; yalnızca yayılır.
    function react(playerId: PlayerId, reaction: number) {
        if (!state.admitReaction(playerId, reaction, Date.now())) return;
        connections.forEach(connection =>
            connection.send({ type: 'reaction', from: playerId, reaction } satisfies ToPlayer)
        );
        session.onReaction(playerId, reaction);
    }

    // Bir Oyuncu Etabını bitirdiğini bildirdi. Karar burada, Oda Sahibinin cihazında verilir.
    function legDone(playerId: PlayerId, legMs?: Ms) {
        if (state.completeLeg(playerId, legMs)) broadcast();
    }

    // Odanın her değişikliği buradan geçer: Maçın zamanlı adımları kurulur, herkese yayılır ve kaydedilir.
    function broadcast() {
        const now = Date.now();
        const room = state.snapshot();
        const phaseMsLeft = clock.sync(now);
        const matchMsLeft = clock.matchMsLeft(now);
        connections.forEach(connection =>
            connection.send({ type: 'state', room, phaseMsLeft, matchMsLeft } satisfies ToPlayer)
        );
        session.room = room;
        session.phaseEndsAt = phaseEndsAt(phaseMsLeft, now);
        session.matchEndsAt = phaseEndsAt(matchMsLeft, now);
        feedViewer.update();
        feedBroadcaster.update();
        session.onChange();
        send(recorder.observe(room, now));
    }

    // İki kez çağrılsa da sorun olmaz.
    function drop(playerId: PlayerId) {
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
    avatar: AvatarIndex,
    identity: Identity = { device: deviceId(), bot: false }
): Promise<RoomSession> {
    const peer = await openPeer();

    return new Promise((resolve, reject) => {
        const connection = peer.connect(ID_PREFIX + code, { reliable: true });
        const feedLink = { peer, me: peer.id, room: () => session.room };
        const feedViewer = new FeedViewer(feedLink);
        const feedBroadcaster = new FeedBroadcaster(feedLink);
        let joined = false;

        const session: RoomSession = {
            code,
            myId: peer.id,
            room: {
                id: '',
                players: [],
                teams: [],
                startProblem: null,
                targetScore: 0,
                matchDurationMin: null,
                match: null
            },
            phaseEndsAt: null,
            matchEndsAt: null,
            onChange: () => {},
            onClosed: () => {},
            onReaction: () => {},
            leave: () => shutdown(),
            feedViewer,
            feedBroadcaster,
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
            ...REAL_TIME,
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
            feedViewer.close();
            feedBroadcaster.close();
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
            session.phaseEndsAt = phaseEndsAt(message.phaseMsLeft, Date.now());
            session.matchEndsAt = phaseEndsAt(message.matchMsLeft, Date.now());
            feedViewer.update();
            feedBroadcaster.update();
            if (joined) return session.onChange();
            joined = true;
            heartbeat.watch(connection.peer);
            resolve(session);
        });
        connection.on('close', () => close('Oda Sahibi ayrıldı, Oda kapandı.'));

        window.addEventListener('pagehide', shutdown);
    });
}
