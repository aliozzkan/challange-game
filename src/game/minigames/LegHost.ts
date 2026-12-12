// Mini Oyunu açan taraf (tek başına menü ya da Maç) ile Mini Oyun arasındaki sözleşme.
// Mini Oyun yalnızca oyundur: kartlar, geri sayım, yeniden başlatma ve sahneden çıkış host'un işidir.

import type { AvatarIndex } from '../online/domain.ts';
import type { Seed } from '../random.ts';
import type { Guide } from './guides.ts';

/**
 * Oyunun üstünde gösterilen kısa kart (ör. Etap Sonucu, "Tur bitti").
 * ms kadar gösterildikten sonra sonraki sahneye geçilir.
 * color verilirse başlık o renkte bir şeridin üstünde yazılır (Turu aldınız / kaybettiniz).
 */
export type Card = { title: string; lines: string[]; ms: number; color?: number };

/** card verilirse oyun bırakılmadan önce o kart gösterilir. */
export type NextScene = { key: string; data: object; card?: Card };

/**
 * Mini Oyun bir Maçın Etabı olarak açıldıysa Maç ekranı ona bunu verir.
 * Mini Oyun Maç hakkında başka hiçbir şey bilmez: bitince done(), her karede exit() sorar.
 */
export type MatchRun = {
    /** Ekranın üstünde oyuna bırakılmayan yükseklik (yarış şeridi). */
    topInset: number;
    /** Etabın tohumu (legSeed). */
    seed: Seed;
    avatar: AvatarIndex;
    /**
     * Oyun başlamadan önceki geri sayım (ms).
     * 0: Turun ilk Etabı; geri sayımı Tur Açılışında yapıldı, oyun hemen başlar.
     */
    countdownMs: number;
    /** Geri sayım sırasında gösterilecek not (ör. Devir olmadıysa önceki Etabın Sonucu). */
    notice?: Card;
    /** Etabın ne kadarı bitti (0–1); yarış şeridi için. */
    progress(fraction: number): void;
    /** Etap bitti (geri sayımdan sonra legMs sürdü): haber ver, sonra hangi sahneye gidileceğini söyle. */
    done(legMs: number): NextScene;
    /** null değilse oyun bırakılır (ör. Turu başka Takım kazandı). */
    exit(): NextScene | null;
};

/** Bitmiş bir koşu: kaç ms sürdü, kaç yanlış yapıldı. */
export type RunResult = { ms: number; mistakes: number };

/** Mini Oyunun, onu açan host'a verdiği denetimler. */
export type LegControls = {
    readonly title: string;
    readonly help: string;
    /** Mini Oyunun Kılavuzu; henüz yazılmadıysa null ve yerine help gösterilir. */
    readonly guide: Guide | null;
    /** Yeni koşu başlatır: önceki koşunun nesneleri silinir, oyun kendi ekranını kurar. */
    startRun(): void;
    /** Koşuyu durdurur (Etap elden gitti); oyunun nesneleri ekranda kalır. */
    stopRun(): void;
    /** Koşunun ekrana koyduğu nesneleri siler (yerine kart gelecek). */
    clearRun(): void;
};

/** Mini Oyunun kim için açıldığı: tek başına (StandaloneHost) ya da Maç Etabı (MatchLegHost). */
export interface LegHost {
    /** Oyuncunun Avatarı: Maçta Odadaki, tek başına oynarken cihazda seçili olan. */
    readonly avatar: AvatarIndex;
    /** Sahne açılırken bir kez, oyunun kendi arayüzü kurulduktan sonra. */
    onCreate(): void;
    /** Her kare, oyunun tick'inden önce. */
    onUpdate(): void;
    /** Etabın ne kadarı bitti (0–1). */
    onProgress(fraction: number): void;
    /** Oyun kazanıldı; koşu durmuştur. */
    onFinish(result: RunResult): void;
}
