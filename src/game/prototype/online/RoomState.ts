// PROTOTİP: Odanın "beyni". İçinde ağ ya da ekran kodu yok; yalnızca Odada kimlerin olduğunu bilir.
// Bu sınıf sadece Oda Sahibinin cihazında çalışır (ADR 0001: Maçı Oda Sahibinin cihazı yönetir).

export type Player = { id: string; name: string; isOwner: boolean };

export const MAX_PLAYERS = 12;

export class RoomState {
    readonly players: Player[] = [];

    constructor (ownerId: string, ownerName: string) {
        this.players.push({ id: ownerId, name: ownerName, isOwner: true });
    }

    get isFull () {
        return this.players.length >= MAX_PLAYERS;
    }

    // Oyuncuyu Odaya ekler. Oda doluysa eklemez ve false döner.
    add (id: string, name: string): boolean {
        if (this.isFull) return false;
        if (this.players.some(p => p.id === id)) return true;   // aynı Oyuncu iki kez eklenmez
        this.players.push({ id, name: name.trim().slice(0, 12) || 'Oyuncu', isOwner: false });
        return true;
    }

    remove (id: string) {
        const index = this.players.findIndex(p => p.id === id);
        if (index >= 0) this.players.splice(index, 1);
    }
}
