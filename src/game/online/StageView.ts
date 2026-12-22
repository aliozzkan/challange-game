// Maç ekranının aşama görünümleri için ortak sözleşme ve çizim alanı. Her aşamanın (Stage) bir görünümü
// var; Match.ts görünümü aşamaya göre seçer, görünüm sağ alana (StageCanvas) çizer.

import type { GameObjects, Scene, Time } from 'phaser';
import type { RoomSession } from './Room.ts';
import type { MatchSnapshot } from './MatchState.ts';
import type { ViewKey } from './MatchScreenMemory.ts';
import type { BreakSpec } from './BreakBar.ts';
import { AREA_MID, AREA_W, AREA_X, BAND_H, BAND_Y } from './matchLayout.ts';
import { hex, HOVER, INK, PANEL } from '../ui/palette.ts';
import { killTweens } from '../ui/transitions.ts';
import { box, label, type Spot } from '../ui/widgets.ts';

const BAND_FONT_SIZE = 28;

/** Bir aşamanın Maç ekranındaki görünümü. */
export interface StageView {
    /** Sol üstteki başlık. */
    title(match: MatchSnapshot): string;
    /** Görünümü önceden temizlenmiş sağ alana çizer. */
    draw(match: MatchSnapshot): void;
    /** Oda her değiştiğinde yeniden çizilir mi; çizilmiyorsa bir kez çizilip canlandırılır. */
    readonly redrawsOnChange: boolean;
    /** Görünüm açılırken Turda kazanılan Sayı Skor Tablosuna animasyonla eklenir mi. */
    readonly addsRoundPoints: boolean;
    /** Görünüm açıldı ve çizildi. previous: önceki görünüm; sahnenin ilk görünümünde null. */
    opened?(previous: ViewKey | null): void;
    /** Tur arası çubuğu; görünümde çubuk yoksa tanımsız. previous: önceki görünüm. */
    breakBar?(match: MatchSnapshot, previous: ViewKey | null): BreakSpec;
}

/** Tur görünümlerinin başlığı. */
export const roundTitle = (match: MatchSnapshot) => (match.final ? 'Final Turu' : `Tur ${match.round}`);

export type BandOptions = { head?: boolean; size?: number };

/**
 * Maç ekranının sağ alanı: o anki aşama görünümünün nesneleri, zamanlanmış işleri ve Avatarlarının yerleri. Görünüm
 * değişince ya da yeniden çizilince clear ile boşaltılır.
 */
export class StageCanvas {
    /** Görünümdeki Avatarların ekrandaki yeri (Tepkiler için). */
    readonly spots = new Map<string, Spot>();
    readonly container: GameObjects.Container;
    private timers: Time.TimerEvent[] = [];

    constructor(
        readonly scene: Scene,
        readonly session: RoomSession
    ) {
        this.container = scene.add.container(0, 0);
    }

    /** Nesneyi görünüme ekler: görünümle birlikte kayar ve silinir. */
    keep<T extends GameObjects.GameObject>(obj: T): T {
        this.container.add(obj);
        return obj;
    }

    /** Görünüm değişirse iptal edilen zamanlanmış iş (geri sayım gibi). */
    later(ms: number, action: () => void) {
        this.timers.push(this.scene.time.delayedCall(ms, action));
    }

    /** Sağ üstteki bant: aşamanın tek cümlelik özeti. Yazıyı döner (canlandırmak için). */
    band(text: string, fill: number, options: BandOptions = {}) {
        const scene = this.scene;
        this.keep(box(scene, AREA_X, BAND_Y, AREA_W, BAND_H, { fill }));
        return this.keep(
            label(scene, AREA_MID, BAND_Y + BAND_H / 2, text, options.size ?? BAND_FONT_SIZE, {
                head: options.head,
                shadow: options.head && fill !== PANEL,
                color: hex(fill === PANEL || fill === HOVER ? INK : PANEL)
            })
        );
    }

    clear() {
        this.timers.forEach(timer => timer.remove());
        this.timers = [];
        killTweens(this.scene, [this.container]);
        this.container.removeAll(true);
        this.container.setPosition(0, 0).setAlpha(1);
        this.spots.clear();
    }
}
