// PROTOTİP: Odanın ağ katmanı. Tarayıcılar birbirine PeerJS (WebRTC) ile doğrudan bağlanır.
//
// İki rol var:
//  - hostRoom(): Oda Sahibi. Odanın gerçek durumunu (RoomState) o tutar, değiştikçe herkese yollar.
//  - joinRoom(): diğer Oyuncular. Oda Sahibine bağlanır, yalnızca ondan gelen durumu gösterir.
// Ekranlar hangi rolde olduklarını bilmek zorunda değil: ikisi de aynı RoomSession'ı alır.

import { DataConnection, Peer } from 'peerjs';
import { Player, RoomState } from './RoomState';

// PeerJS'in ortak sunucusunda herkesin kimliği aynı havuzda; başkalarıyla çakışmasın diye önek koyuyoruz.
const ID_PREFIX = 'challange-race-';

// Ağ üzerinden giden mesajlar.
type ToOwner = { type: 'join'; name: string };
type ToPlayer = { type: 'state'; players: Player[] } | { type: 'rejected' };

export interface RoomSession {
    readonly code: string;       // Odanın kısa kodu; linkte bu geçer
    readonly myId: string;
    readonly isOwner: boolean;
    players: Player[];
    onChange: () => void;                  // Oyuncu listesi değişince çağrılır
    onClosed: (reason: string) => void;    // Oda kapanınca çağrılır
    leave (): void;
}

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
        players: [...state.players],
        onChange: () => {},
        onClosed: () => {},
        leave: () => peer.destroy()   // Oda Sahibi ayrılınca bütün bağlantılar kopar: Oda kapanır
    };

    // Durum her değiştiğinde güncel listeyi bütün Oyunculara yolla ve kendi ekranını da yenile.
    const broadcast = () => {
        const message: ToPlayer = { type: 'state', players: state.players };
        connections.forEach(connection => connection.send(message));
        session.players = [...state.players];
        session.onChange();
    };

    peer.on('connection', connection => {
        connection.on('data', raw => {
            const message = raw as ToOwner;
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
            players: [],
            onChange: () => {},
            onClosed: () => {},
            leave: () => peer.destroy()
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
            session.players = message.players;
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
