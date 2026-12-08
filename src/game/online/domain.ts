// PROTOTİP: Online çekirdeğin domain değerleri için tip takma adları (GLOSSARY). Yalnızca tip; ağ, ekran ve Phaser yok.
// Takma adlar yapısal olarak number/string'dir: çıplak değer kabul eder, okuyana anlamını söyler.

/** Takımın kimliği: TEAM_NAMES'teki sırası (0 Kırmızı, 1 Mavi …). */
export type TeamId = number;

/** Oyuncunun Odadaki kimliği: PeerJS peer kimliği. Ölçümdeki anonim cihaz kimliği değildir. */
export type PlayerId = string;

/** Sayı (GLOSSARY): Takımın Maçta topladığı Sayı; Hedef Sayı da bu birimdedir. */
export type Score = number;

/** Milisaniye: bir süre ya da (now, at, since gibi) epoch'tan beri geçen milisaniye olarak bir an. */
export type Ms = number;

/** Avatarın AVATARS havuzundaki sırası. */
export type AvatarIndex = number;

/** Tepkinin REACTIONS listesindeki sırası. */
export type ReactionIndex = number;
