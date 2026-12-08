// Oyunun görsel dili: "Kartuş Kutusu" (.scratch/arayuz/issues/01). Krem zemin, kalın siyah çerçeve, sert gölge,
// büyük harf piksel yazı. Bütün ekranlar (Phaser sahneleri ve HTML Geri Bildirim penceresi) renkleri ve fontları
// buradan alır.
//
// Fontlar index.html'de yüklenir: başlıklar Tiny5, gövde Jersey 10 (ikisi de Ğ, Ş, İ'yi doğru çizer).

/** kutu içi */
export const PANEL = 0xfffaf0;
/** üstüne gelinen düğme, vurgulu kutu */
export const HOVER = 0xfff1c2;
/** boş kulvar ve çubuk */
export const TRACK = 0xd8cfb4;
/** pasif kutu */
export const DIM = 0xe2d9bf;
/** çerçeve ve yazı */
export const INK = 0x1b1b1b;
/** ikincil yazı, İzleyici çerçevesi */
export const MUTED = 0x6b6355;
/** vurgu (sarı-altın) */
export const ACCENT = 0xc98a00;
/** uyarı (kırmızı) */
export const ALERT = 0xd7263d;
/** olumlu (yeşil) */
export const GOOD = 0x1e9e4a;
/** birincilik madalyası, seçili Geri Bildirim yıldızı */
export const GOLD = 0xe4a400;

const HEX_RADIX = 16;
const HEX_DIGITS = 6;
/** 0xd7263d → "#d7263d" (Phaser yazı rengi ve CSS için). */
export const hex = (color: number) => `#${color.toString(HEX_RADIX).padStart(HEX_DIGITS, '0')}`;

const TEAM_BLUE = 0x1b65d4;
/** Takım id'si bu listedeki sırasıdır: Kırmızı, Mavi, Yeşil, Sarı. */
const TEAM_COLORS = [ALERT, TEAM_BLUE, GOOD, GOLD];
/** Takımı olmayan (İzleyici) ya da bilinmeyen Takım için nötr renk. */
export const teamColor = (teamId: number | null | undefined) =>
    teamId == null ? MUTED : (TEAM_COLORS[teamId] ?? MUTED);

export const HEAD = 'Tiny5';
export const BODY = '"Jersey 10"';
