// PROTOTİP: Odanın ağ katmanı. Tarayıcılar birbirine PeerJS (WebRTC) ile doğrudan bağlanır.
//
// İki rol var:
//  - hostRoom(): Oda Sahibi. Odanın gerçek durumunu (RoomState) o tutar, değiştikçe herkese yollar.
//  - joinRoom(): diğer Oyuncular. Oda Sahibine bağlanır, yalnızca ondan gelen durumu gösterir.
// Ekranlar hangi rolde olduklarını bilmek zorunda değil: ikisi de aynı RoomSession'ı alır.

import { DataConnection, Peer } from 'peerjs';
import { RoomSnapshot, RoomState } from './RoomState';

// PeerJS'in ortak sunucusunda herkesin kimliği aynı havuzda; başkalarıyla çakışmasın diye önek koyuyoruz.
const ID_PREFIX = 'challange-race-';

// Ağ üzerinden giden mesajlar.
type ToOwner = { type: 'join'; name: string } | { type: 'legDone' };
type ToPlayer = { type: 'state'; room: RoomSnapshot } | { type: 'rejected' };

export interface RoomSession {
    readonly code: string;       // Odanın kısa kodu; linkte bu geçer
    readonly myId: string;
    readonly isOwner: boolean;
    room: RoomSnapshot;                    // Odanın o anki hâli: Oyuncular ve Takımlar
    onChange: () => void;                  // Oda değişince çağrılır
    onClosed: (reason: string) => void;    // Oda kapanınca çağrılır
    leave (): void;

    // Yalnızca Oda Sahibinde işe yarar; diğer Oyuncularda hiçbir şey yapmaz.
    addTeam (): void;
    removeTeam (teamId: number): void;
    assign (playerId: string, teamId: number | null): void;
    setTargetScore (value: number): void;
    startMatch (gamePool: string[]): void;
    endMatch (): void;

    // Etabını bitiren Oyuncu bunu çağırır; haber Oda Sahibine gider.
    completeLeg (): void;
}

const ROUND_PAUSE_MS = 4000;   // Tur bitince sonraki Tur başlamadan önceki bekleme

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

export async function hostRoom (ownerName: string): Promise<RoomSession> {
    const code = randomCode();
    const peer = await openPeer(ID_PREFIX + code);
    const state = new RoomState(peer.id, ownerName.trim() || 'Oda Sahibi');
    const connections = new Map<string, DataConnection>();

    const session: RoomSession = {
        code,
        myId: peer.id,
        isOwner: true,
        room: state.snapshot(),
        onChange: () => {},
        onClosed: () => {},
        leave: () => peer.destroy(),   // Oda Sahibi ayrılınca bütün bağlantılar kopar: Oda kapanır
        // Her işlem önce gerçek durumu değiştirir, sonra yeni hâli herkese duyurur.
        addTeam: () => { state.addTeam(); broadcast(); },
        removeTeam: teamId => { state.removeTeam(teamId); broadcast(); },
        assign: (playerId, teamId) => { state.assign(playerId, teamId); broadcast(); },
        setTargetScore: value => { state.setTargetScore(value); broadcast(); },
        startMatch: gamePool => { if (state.startMatch(gamePool)) broadcast(); },
        endMatch: () => { state.endMatch(); broadcast(); },
        completeLeg: () => legDone(peer.id)   // Oda Sahibi kendi Etabını bitirdi: ağa gerek yok
    };

    // Bir Oyuncu Etabını bitirdiğini bildirdi. Karar burada, Oda Sahibinin cihazında verilir.
    function legDone (playerId: string) {
        const match = state.match;
        if (!match || !match.completeLeg(playerId)) return;
        broadcast();
        if (match.phase !== 'roundOver') return;
        // Tur bitti: birkaç saniye sonra yeni Tur. setTimeout Phaser'a bağlı değil, arka plandaki sekmede de çalışır.
        setTimeout(() => {
            if (state.match !== match || match.phase !== 'roundOver') return;
            match.startRound();
            broadcast();
        }, ROUND_PAUSE_MS);
    }

    // Durum her değiştiğinde Odanın güncel hâlini bütün Oyunculara yolla ve kendi ekranını da yenile.
    function broadcast () {
        const room = state.snapshot();
        connections.forEach(connection => connection.send({ type: 'state', room } satisfies ToPlayer));
        session.room = room;
        session.onChange();
    }

    peer.on('connection', connection => {
        connection.on('data', raw => {
            const message = raw as ToOwner;
            if (message.type === 'legDone') return legDone(connection.peer);
            if (message.type !== 'join') return;
            if (!state.add(connection.peer, message.name)) {
                connection.send({ type: 'rejected' } satisfies ToPlayer);
                return;
            }
            connections.set(connection.peer, connection);
            broadcast();
        });
        connection.on('close', () => {
            connections.delete(connection.peer);
            state.remove(connection.peer);
            broadcast();
        });
    });

    window.addEventListener('pagehide', () => peer.destroy());   // sekme kapanırken bağlantıları düzgün kapat
    return session;
}

export async function joinRoom (code: string, name: string): Promise<RoomSession> {
    const peer = await openPeer();

    return new Promise((resolve, reject) => {
        const connection = peer.connect(ID_PREFIX + code, { reliable: true });
        let joined = false;

        const session: RoomSession = {
            code,
            myId: peer.id,
            isOwner: false,
            room: { players: [], teams: [], startProblem: null, targetScore: 0, match: null },
            onChange: () => {},
            onClosed: () => {},
            leave: () => peer.destroy(),
            addTeam: () => {},
            removeTeam: () => {},
            assign: () => {},
            setTargetScore: () => {},
            startMatch: () => {},
            endMatch: () => {},
            completeLeg: () => connection.send({ type: 'legDone' } satisfies ToOwner)
        };
        const fail = (reason: string) => {
            peer.destroy();
            reject(new Error(reason));
        };

        peer.on('error', error => {
            if (!joined) fail(error.type === 'peer-unavailable' ? 'Böyle bir Oda yok ya da kapanmış.' : `Bağlantı hatası (${error.type}).`);
        });
        connection.on('open', () => connection.send({ type: 'join', name } satisfies ToOwner));
        connection.on('data', raw => {
            const message = raw as ToPlayer;
            if (message.type === 'rejected') return fail('Oda dolu.');
            session.room = message.room;
            if (joined) return session.onChange();
            joined = true;
            resolve(session);
        });
        connection.on('close', () => {
            if (joined) session.onClosed('Oda Sahibi ayrıldı, Oda kapandı.');
        });

        window.addEventListener('pagehide', () => peer.destroy());
    });
}
