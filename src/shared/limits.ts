// PROTOTİP: Odanın sınırları. Oda (RoomState) bunlarla kurulur; ölçüm sözleşmesi (measure.ts) gelen kayıtları
// bunlarla denetler. Worker da bu dosyayı okuduğu için DOM, Phaser ya da ağ kodu içermez.

export const MAX_PLAYERS = 12;
export const MIN_TEAMS = 2;
export const MAX_TEAMS = 4;
export const MIN_TARGET_SCORE = 1;
export const MAX_TARGET_SCORE = 20;
/**
 * Takımlar eşit sayıda Oyuncuyla ve en az MIN_TEAMS Takımla başlar. Bir Turdaki Etap sayısı Takımdaki Oyuncu
 * sayısıdır, yani o da en çok bu kadardır.
 */
export const MAX_TEAM_SIZE = MAX_PLAYERS / MIN_TEAMS;
