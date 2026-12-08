// PROTOTİP: Odanın ağ katmanı. Tarayıcılar birbirine PeerJS (WebRTC) ile doğrudan bağlanır.
//
// İki rol var:
//  - hostRoom(): Oda Sahibi. Odanın gerçek durumunu (RoomState) o tutar, değiştikçe herkese yollar.
//  - joinRoom(): diğer Oyuncular. Oda Sahibine bağlanır, yalnızca ondan gelen durumu gösterir.
// Ekranlar hangi rolde olduklarını bilmek zorunda değil: ikisi de aynı RoomSession'ı alır.

import { DataConnection, Peer } from 'peerjs';
import { RoomSnapshot, RoomState } from './RoomState';
import { COUNTDOWN_MS, ROUND_INTRO_MS, MatchState, ROUND_END_MS } from './MatchState';
import { canReact, isReaction, ReactionGate } from './reactions';
import { Recorder } from './Recorder';
import { deviceId, send, VERSION } from './Measure';
import { isFeedConnection, LiveFeed } from './LiveFeed';

// PeerJS'in ortak sunucusunda herkesin kimliği aynı havuzda; başkalarıyla çakışmasın diye önek koyuyoruz.
const ID_PREFIX = 'challange-race-';

// Ağ üzerinden giden mesajlar.
// join: device Oyuncunun anonim cihaz kimliği, bot geliştirme botu mu (ölçüm için), avatar seçtiği Avatar.
// legDone: legMs Oyuncunun ölçtüğü Etap Süresi. avatar: Lobide Avatar değiştirme. react: Tepki gönderme.
type ToOwner = { type: 'join'; name: string; avatar?: number; device?: string; bot?: boolean } | { type: 'legDone'; legMs?: number }
    | { type: 'progress'; value: number } | { type: 'avatar'; value: number } | { type: 'react'; reaction: number } | { type: 'ping' };

// Odaya katılan Oyuncunun ölçüm için kimliği. Botlar kendi kimliğini verir (aynı tarayıcıda çalıştıkları için).
export type Identity = { device: string; bot: boolean };
// reaction: Oda Sahibinin süzüp yaydığı Tepki. Odanın durumuna girmez; gelen anda gösterilir ve unutulur.
type ToPlayer = { type: 'state'; room: RoomSnapshot } | { type: 'reaction'; from: string; reaction: number } | { type: 'rejected' } | { type: 'ping' };

export interface RoomSession {
    readonly code: string;       // Odanın kısa kodu; linkte bu geçer
    readonly myId: string;
    readonly isOwner: boolean;
    room: RoomSnapshot;                    // Odanın o anki hâli: Oyuncular ve Takımlar
    onChange: () => void;                  // Oda değişince çağrılır
    onClosed: (reason: string) => void;    // Oda kapanınca çağrılır
    onReaction: (from: string, reaction: number) => void;   // biri (kendisi dahil) Tepki gönderince çağrılır
    leave (): void;
    readonly feed: LiveFeed;   // Canlı Yayın: izlediğim yayın ve kendi yayınım

    // Herkeste çalışır; istek Oda Sahibine gider, o kurallara göre uygular.
    setAvatar (avatar: number): void;   // yalnızca Lobide
    react (reaction: number): void;     // Tepki; sınırın üstündekiler yayılmaz

    // Yalnızca Oda Sahibinde işe yarar; diğer Oyuncularda hiçbir şey yapmaz.
    addTeam (): void;
    removeTeam (teamId: number): void;
    assign (playerId: string, teamId: number | null): void;
    setTargetScore (value: number): void;
    startMatch (gamePool: string[]): void;
    endMatch (): void;

    // Etabını bitiren Oyuncu bunu çağırır; haber Oda Sahibine gider. legMs: Oyuncunun ölçtüğü Etap Süresi.
    completeLeg (legMs?: number): void;
    // Etabın ne kadarının bittiğini bildirir (0 ile 1 arası); yarış şeridinde görünür.
    reportProgress (value: number): void;
}

// Bir fonksiyonun çok sık çağrılmasını engeller: en fazla 200 milisaniyede bir çalışır, aradaki
// çağrılardan yalnızca sonuncusu gecikmeyle yollanır. Hızlı yazan bir Oyuncu ağı mesaja boğmasın diye.
function throttle (send: (value: number) => void, everyMs = 200) {
    let lastSent = 0;
    let waiting: number | null = null;
    let timer: ReturnType<typeof setTimeout> | null = null;
    return (value: number) => {
        const sinceLast = Date.now() - lastSent;
        if (sinceLast >= everyMs && !timer) {
            lastSent = Date.now();
            return send(value);
        }
        waiting = value;
        timer ??= setTimeout(() => {
            timer = null;
            lastSent = Date.now();
            if (waiting !== null) send(waiting);
            waiting = null;
        }, Math.max(0, everyMs - sinceLast));
    };
}

// Nabız: iki taraf da birbirine düzenli olarak "buradayım" der. Sekmesi kapanan ya da interneti kesilen
// bir Oyuncu veda edemez; ondan bir süre nabız gelmezse kopmuş sayılır.
const PING_EVERY_MS = 2000;
const SILENT_AFTER_MS = 8000;

// Karıştırılması kolay harfler (0/o, 1/l/i) bilerek yok.
function randomCode () {
    const letters = 'abcdefghjkmnpqrstuvwxyz23456789';
    return Array.from({ length: 6 }, () => letters[Math.floor(Math.random() * letters.length)]).join('');
}

// Tanıştırıcı sunucuya bağlanır. Promise: "sonucu sonra gelecek iş"; await ile beklenir.
function openPeer (id?: string): Promise<Peer> {
    return new Promise((resolve, reject) => {
        const peer = id ? new Peer(id) : new Peer();
        peer.once('open', () => resolve(peer));
        peer.once('error', error => reject(new Error(`Sunucuya bağlanılamadı (${error.type}).`)));
    });
}

export async function hostRoom (ownerName: string, avatar: number): Promise<RoomSession> {
    const code = randomCode();
    const peer = await openPeer(ID_PREFIX + code);
    const state = new RoomState(peer.id, ownerName.trim() || 'Oda Sahibi', avatar);
    const reactions = new ReactionGate();
    const connections = new Map<string, DataConnection>();
    const feed = new LiveFeed(peer, peer.id, () => session.room);

    // Ölçüm (ADR 0002): Odanın her yeni hâlinden kayıt çıkarıp Worker'a yollar.
    const devices = new Map<string, string>([[peer.id, deviceId()]]);   // peer kimliği → anonim cihaz kimliği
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
    const close = () => {
        if (closed) return;
        closed = true;
        clearInterval(pulse);
        send(recorder.closed(Date.now()), { closing: true });
        feed.close();
        peer.destroy();   // Oda Sahibi ayrılınca bütün bağlantılar kopar: Oda kapanır
    };

    const session: RoomSession = {
        code,
        myId: peer.id,
        isOwner: true,
        room: state.snapshot(),
        onChange: () => {},
        onClosed: () => {},
        onReaction: () => {},
        leave: close,
        feed,
        setAvatar: value => { state.setAvatar(peer.id, value); broadcast(); },
        react: reaction => react(peer.id, reaction),
        // Her işlem önce gerçek durumu değiştirir, sonra yeni hâli herkese duyurur.
        addTeam: () => { state.addTeam(); broadcast(); },
        removeTeam: teamId => { state.removeTeam(teamId); broadcast(); },
        assign: (playerId, teamId) => { state.assign(playerId, teamId); broadcast(); },
        setTargetScore: value => { state.setTargetScore(value); broadcast(); },
        startMatch: gamePool => {
            if (!state.startMatch(gamePool)) return;
            broadcast();
            scheduleRace();
        },
        endMatch: () => { state.endMatch(); broadcast(); },
        completeLeg: legMs => legDone(peer.id, legMs),   // Oda Sahibi kendi Etabını bitirdi: ağa gerek yok
        reportProgress: throttle(value => legProgress(peer.id, value))
    };

    function legProgress (playerId: string, value: number) {
        if (state.match?.setProgress(playerId, value)) broadcast();
    }

    // Tur Açılışı bitince yarışı başlatır. setTimeout Phaser'a bağlı değil, arka plandaki sekmede de çalışır.
    function scheduleRace () {
        const match = state.match;
        const round = match?.round;
        setTimeout(() => {
            if (state.match !== match || match?.round !== round || !match?.beginRace()) return;
            broadcast();
        }, ROUND_INTRO_MS);
    }

    // Tepki: Oda Sahibi kurala uyanı (izinli an, 1,5 sn sınırı) herkese yayar. Ölçüm kaydına girmez.
    function react (playerId: string, reaction: unknown) {
        if (!isReaction(reaction) || !state.players.some(p => p.id === playerId)) return;
        if (!canReact(state.match?.snapshot() ?? null, playerId) || !reactions.allow(playerId, Date.now())) return;
        connections.forEach(connection => connection.send({ type: 'reaction', from: playerId, reaction } satisfies ToPlayer));
        session.onReaction(playerId, reaction);
    }

    // Bir Oyuncu Etabını bitirdiğini bildirdi. Karar burada, Oda Sahibinin cihazında verilir.
    function legDone (playerId: string, legMs?: number) {
        const match: MatchState | null = state.match;
        if (!match || !match.completeLeg(playerId, legMs)) return;
        // Oyuncunun ölçtüğü Etap Süresi; yalnızca geçerli bir bitişte, kayıt çıkmadan (broadcast) önce verilir.
        if (typeof legMs === 'number' && Number.isFinite(legMs) && legMs >= 0) recorder.legTime(playerId, Math.round(legMs));
        broadcast();
        if (match.phase !== 'roundOver') return;
        // Tur Sonu: birkaç saniye sonra yeni Turun Tur Açılışı, o da bitince yarış.
        setTimeout(() => {
            if (state.match !== match || match.phase !== 'roundOver') return;
            match.startRound();
            broadcast();
            scheduleRace();
        }, ROUND_END_MS);
    }

    // Durum her değiştiğinde Odanın güncel hâlini bütün Oyunculara yolla ve kendi ekranını da yenile.
    function broadcast () {
        const room = state.snapshot();
        connections.forEach(connection => connection.send({ type: 'state', room } satisfies ToPlayer));
        session.room = room;
        feed.update();
        session.onChange();
        send(recorder.observe(room, Date.now()));
    }

    // Oyuncuyu Odadan düşürür. İki kez çağrılsa da sorun olmaz.
    function drop (playerId: string) {
        const connection = connections.get(playerId);
        if (!connection) return;
        connections.delete(playerId);
        lastHeard.delete(playerId);
        connection.close();
        state.remove(playerId);
        broadcast();
    }

    // Her 2 saniyede herkese nabız yolla ve uzun süredir sesi çıkmayanları düşür.
    const lastHeard = new Map<string, number>();
    const pulse = setInterval(() => {
        connections.forEach(connection => connection.send({ type: 'ping' } satisfies ToPlayer));
        lastHeard.forEach((time, playerId) => {
            if (Date.now() - time > SILENT_AFTER_MS) drop(playerId);
        });
    }, PING_EVERY_MS);

    peer.on('connection', connection => {
        if (isFeedConnection(connection)) return;   // Canlı Yayın isteği: LiveFeed karşılar, Odaya katılma değil
        connection.on('data', raw => {
            const message = raw as ToOwner;
            if (connections.has(connection.peer)) lastHeard.set(connection.peer, Date.now());
            if (message.type === 'ping') return;
            if (message.type === 'legDone') return legDone(connection.peer, message.legMs);
            if (message.type === 'progress') return legProgress(connection.peer, message.value);
            if (message.type === 'react') return react(connection.peer, message.reaction);
            if (message.type === 'avatar') {
                if (!connections.has(connection.peer)) return;
                state.setAvatar(connection.peer, message.value);
                return broadcast();
            }
            if (message.type !== 'join') return;
            if (!state.add(connection.peer, String(message.name ?? ''), message.avatar, message.bot === true)) {
                connection.send({ type: 'rejected' } satisfies ToPlayer);
                return;
            }
            connections.set(connection.peer, connection);
            lastHeard.set(connection.peer, Date.now());
            if (typeof message.device === 'string' && /^[A-Za-z0-9_-]{1,64}$/.test(message.device)) devices.set(connection.peer, message.device);
            if (message.bot === true) bots.add(connection.peer);
            broadcast();
        });
        connection.on('close', () => drop(connection.peer));
    });

    window.addEventListener('pagehide', close);   // sekme kapanırken bağlantıları düzgün kapat
    return session;
}

export async function joinRoom (code: string, name: string, avatar: number, identity: Identity = { device: deviceId(), bot: false }): Promise<RoomSession> {
    const peer = await openPeer();

    return new Promise((resolve, reject) => {
        const connection = peer.connect(ID_PREFIX + code, { reliable: true });
        const feed = new LiveFeed(peer, peer.id, () => session.room);
        let joined = false;

        const session: RoomSession = {
            code,
            myId: peer.id,
            isOwner: false,
            room: { id: '', players: [], teams: [], startProblem: null, targetScore: 0, match: null },
            onChange: () => {},
            onClosed: () => {},
            onReaction: () => {},
            leave: () => { clearInterval(pulse); feed.close(); peer.destroy(); },
            feed,
            setAvatar: value => connection.send({ type: 'avatar', value } satisfies ToOwner),
            react: reaction => connection.send({ type: 'react', reaction } satisfies ToOwner),
            addTeam: () => {},
            removeTeam: () => {},
            assign: () => {},
            setTargetScore: () => {},
            startMatch: () => {},
            endMatch: () => {},
            completeLeg: legMs => connection.send({ type: 'legDone', legMs } satisfies ToOwner),
            reportProgress: throttle(value => connection.send({ type: 'progress', value } satisfies ToOwner))
        };
        // Oda Sahibine nabız yolla; ondan uzun süre ses gelmezse Oda kapanmış say.
        let lastHeard = Date.now();
        let closed = false;
        const close = (reason: string) => {
            if (closed) return;
            closed = true;
            clearInterval(pulse);
            feed.close();
            peer.destroy();
            if (joined) session.onClosed(reason);
        };
        const pulse = setInterval(() => {
            if (!joined) return;
            if (Date.now() - lastHeard > SILENT_AFTER_MS) return close('Oda Sahibiyle bağlantı koptu.');
            connection.send({ type: 'ping' } satisfies ToOwner);
        }, PING_EVERY_MS);

        const fail = (reason: string) => {
            clearInterval(pulse);
            peer.destroy();
            reject(new Error(reason));
        };

        peer.on('error', error => {
            if (!joined) fail(error.type === 'peer-unavailable' ? 'Böyle bir Oda yok ya da kapanmış.' : `Bağlantı hatası (${error.type}).`);
        });
        connection.on('open', () => connection.send({ type: 'join', name, avatar, ...identity } satisfies ToOwner));
        connection.on('data', raw => {
            const message = raw as ToPlayer;
            lastHeard = Date.now();
            if (message.type === 'ping') return;
            if (message.type === 'rejected') return fail('Oda dolu.');
            if (message.type === 'reaction') return void (joined && session.onReaction(message.from, message.reaction));
            session.room = message.room;
            feed.update();
            if (joined) return session.onChange();
            joined = true;
            resolve(session);
        });
        connection.on('close', () => close('Oda Sahibi ayrıldı, Oda kapandı.'));

        window.addEventListener('pagehide', () => peer.destroy());
    });
}
