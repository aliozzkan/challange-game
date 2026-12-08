// PROTOTİP: Canlı Yayın bağlantılarının iki tarafın (FeedViewer, FeedBroadcaster) ortak kullandığı parçaları.

import type { Peer } from 'peerjs';
import type { RoomSnapshot } from './RoomState.ts';

/** İki tarafın ihtiyacı: PeerJS, bu Oyuncunun kimliği ve Odanın o anki hâli. */
export type FeedLink = { peer: Peer; me: string; room: () => RoomSnapshot };

/** Devirde eski Canlı Yayın bu kadar daha açık kalır (Etap Sonucu kartı 2,5 sn). */
export const LINGER_MS = 3000;
/** İzleyen Oyuncunun oynayana yolladığı tek mesaj. */
export const WATCH = 'izle';
/** Oda bağlantılarından ayırmak için Canlı Yayın bağlantılarına konan işaret. */
export const FEED_MARK = { feed: true };

export const isFeedConnection = (connection: { metadata?: unknown }) =>
    (connection.metadata as { feed?: boolean } | undefined)?.feed === true;
