// Bütün Mini Oyunların ortak iskeleti.
// Her oyunda aynı olan şeyler burada: süre, ilerleme, yanlışta kilit, klavye. Kartlar, geri sayım ve sahneden çıkış
// oyunu açan tarafın (LegHost: tek başına ya da Maç Etabı) işi.
// Tek tek oyunlar yalnızca begin() içinde kendi ekranını kurar ve bitince win() çağırır.

import { GameObjects, Scene } from 'phaser';
import { WIDTH } from '../screen.ts';
import { frameStepMs } from './frameStep.ts';
import { randomBelow, seededRandom, seedFrom, type Random, type Seed, UINT32_RANGE } from '../random.ts';
import { MS_PER_SECOND } from '../time.ts';
import { seconds, up } from '../ui/format.ts';
import { avatarArtTexture } from '../ui/art.ts';
import { GUISES, guiseOf } from './guises.ts';
import { hex, PANEL } from '../ui/palette.ts';
import { enterScene } from '../ui/transitions.ts';
import { label, MIDDLE } from '../ui/widgets.ts';
import type { LegControls, LegHost, MatchRun } from './LegHost.ts';
import { guideOf, type Guide } from './guides.ts';
import { GUIDE_ON_GAME, guideLine } from './GuideView.ts';
import { MatchLegHost } from './MatchLegHost.ts';
import { StandaloneHost } from './StandaloneHost.ts';
import { PlayerAvatar } from './PlayerAvatar.ts';
import { SCREEN_BG, WHITE } from './colors.ts';

const FONT = 'Arial Black';
const OUTLINE = { width: 2, alpha: 0.5 } as const;
const HEADER = { margin: 40, y: 24, titleY: 100, size: 34 } as const;
const REMAINING = { y: 12, size: 64, pulseScale: 1.35, pulseMs: 180 } as const;
const GUIDE_CORNER_Y = HEADER.y + GUIDE_ON_GAME.keyH / 2;
/** Aradaki boşluğa Kalanın iki basamağı sığar. */
const AVATAR_GAP_FROM_CENTER = 90;
const AVATAR_HOME = { x: WIDTH / 2 - AVATAR_GAP_FROM_CENTER, y: REMAINING.y + REMAINING.size / 2 };

/**
 * Yanlıştan sonra oyunun kilitli kaldığı süreler (ms). Hızla tekrarlanan hamlelerde (ok tuşu, zamanlama) kısa,
 * düşünülerek verilen cevaplarda uzun: yanlışın bedeli, tahminle hızlı denemeyi kârsız kılacak kadar olmalı.
 */
export const LOCK_MS = { brief: 300, short: 400, medium: 500, long: 700 } as const;
const MISS_SHAKE = { ms: 120, intensity: 0.008 };
/** Kilitsiz yanlışta ekranın sarsılması; her oyun kendi hissine göre seçer ya da hiç sarsmaz. */
export const SLIP_SHAKE = { light: { ms: 80, intensity: 0.004 }, medium: { ms: 100, intensity: 0.006 } } as const;
type Shake = (typeof SLIP_SHAKE)[keyof typeof SLIP_SHAKE];

type Phase = 'ready' | 'playing' | 'locked' | 'finished';

/** Mini Oyunun oyun kaydındaki (games.ts) kimliği; sahne kurulurken verilir. */
export type MiniGameInfo = {
    /** Sahne anahtarı. Eşler arasında gider ve D1'de saklanır (ADR 0002): değiştirilmez. */
    key: string;
    /** Görünen ad; oyunun başlığında büyük harfle yazılır. */
    name: string;
    /** Kılavuzu (guides.ts) henüz yazılmamış Mini Oyunun kural cümlesi; Kılavuzu olanda yok. */
    help?: string;
};

/** Bir koşunun durumu: başlangıçtan (BOŞLUK ya da geri sayım) bitişe. Her koşu yeni bir Run ile başlar. */
class Run {
    private objects: GameObjects.GameObject[] = [];
    private mistakeCount = 0;

    constructor(readonly startedAt: number) {}

    track<T extends GameObjects.GameObject>(obj: T): T {
        this.objects.push(obj);
        return obj;
    }

    destroyObjects() {
        this.objects.forEach(obj => obj.destroy());
        this.objects = [];
    }

    countMistake() {
        this.mistakeCount++;
    }

    get mistakes() {
        return this.mistakeCount;
    }
}

export abstract class MiniGame extends Scene {
    private phase: Phase = 'ready';

    private held = new Set<string>();

    private run: Run | null = null;
    private lastFrameAt = 0;
    private frameMs = 0;
    private host!: LegHost;
    /** Maçta Etabın tohumu; tek başına açılan Mini Oyunda null (her koşu yeni bir tohumla başlar). */
    private legSeed: Seed | null = null;
    private runSeed: Seed = 0;

    /**
     * Koşunun soru ve engel dizisinin kaynağı; Mini Oyun bütün rastgeleliğini buradan alır. Kaç kez çağrıldığı
     * yalnızca ilerlemeye bağlı olmalı (yanlış cevaplara değil); yoksa dizi Takımlar arasında kayar.
     */
    protected random: Random = Math.random;

    private timerText!: GameObjects.Text;
    private remainingText!: GameObjects.Text;
    private titleText!: GameObjects.Text;

    private readonly gameKey: string;
    private readonly gameName: string;
    private readonly gameHelp: string;
    private readonly guide: Guide | null;
    private avatar: PlayerAvatar | null = null;

    constructor(info: MiniGameInfo) {
        super(info.key);
        this.gameKey = info.key;
        this.gameName = info.name;
        this.gameHelp = info.help ?? '';
        this.guide = guideOf(info.key);
    }

    // ---- Her oyunun dolduracağı yerler ----
    /**
     * Koşu başlarken: oyunun kendi alanlarını sıfırla ve ekranı kur. Sahne yeniden kullanılır (tek başına oynarken
     * yeniden başlatma, Maçta sonraki Etap), yani önceki koşudan kalan her alan burada sıfırlanmalı. Ekrana konan her
     * nesne track() ya da text/rect/circle ile eklenmeli; yoksa koşu bitince ekranda kalır.
     */
    protected abstract begin(): void;
    /** Sahne açılırken bir kez (fare dinleme vb.). */
    protected setup(): void {}
    /** Oyun sırasında basılan her tuş. */
    protected onKey(_key: string, _event: KeyboardEvent): void {}
    /** Oyun sırasında bırakılan her tuş. */
    protected onKeyUp(_key: string): void {}
    /** Oyun sırasında her kare; yanlıştan sonraki kilitte çalışmaz, oyun durur. */
    protected tick(): void {}
    /** Koşu sürerken her kare, kilitliyken de (ör. kilitte de dönmeye devam eden çark); tick'ten önce. */
    protected animate(): void {}

    /** @param data.match verilirse Mini Oyun bir Maçın Etabıdır; yoksa menüden tek başına açılmıştır. */
    init(data: { match?: MatchRun }) {
        const controls: LegControls = {
            title: this.gameName,
            help: this.gameHelp,
            guide: this.guide,
            startRun: () => this.startRun(),
            stopRun: () => {
                this.phase = 'finished';
            },
            clearRun: () => this.clear()
        };
        this.legSeed = data.match?.seed ?? null;
        this.host = data.match ? new MatchLegHost(this, controls, data.match) : new StandaloneHost(this, controls);
    }

    create() {
        // Aynı sahne menüden tekrar açılabildiği için durumu her seferinde sıfırlıyoruz.
        this.phase = 'ready';
        this.run = null;

        // Oyun alanı koyu kalır (her Mini Oyunun kendi çizimi koyu zemine göre); çerçeve ve yazılar Kartuş Kutusu
        // dilinde.
        this.cameras.main.setBackgroundColor(hex(SCREEN_BG));
        const header = { head: true, color: hex(PANEL) };
        this.timerText = label(this, HEADER.margin, HEADER.y, seconds(0), HEADER.size, { ...header, origin: [0, 0] });
        this.remainingText = label(this, WIDTH / 2, REMAINING.y, '', REMAINING.size, {
            ...header,
            origin: [MIDDLE, 0]
        });
        this.titleText = label(this, WIDTH / 2, HEADER.titleY, '', HEADER.size, header);
        this.avatar = this.gameKey in GUISES ? null : new PlayerAvatar(this, AVATAR_HOME, this.host.avatar);
        if (this.guide) {
            const corner = guideLine(this, this.guide, GUIDE_ON_GAME);
            corner.setPosition(WIDTH - HEADER.margin - corner.width, GUIDE_CORNER_Y);
        }
        this.listenToKeyboard();
        this.setup();
        this.host.onCreate();
        enterScene(this);
    }

    // Klavyeyi doğrudan tarayıcıdan dinliyoruz (Hızlı Yazma'da bulduğumuz kural).
    private listenToKeyboard() {
        const handleKeyDown = (event: KeyboardEvent) => {
            if (event.key === ' ' || event.key.startsWith('Arrow')) event.preventDefault(); // sayfa kaymasın
            this.held.add(event.key);
            if (this.phase === 'playing') this.onKey(event.key, event);
        };
        const handleKeyUp = (event: KeyboardEvent) => {
            this.held.delete(event.key);
            if (this.phase === 'playing') this.onKeyUp(event.key);
        };
        const handleBlur = () => this.held.clear(); // pencere odağı kaybederse tuş "basılı" kalmasın
        this.held.clear();
        window.addEventListener('keydown', handleKeyDown);
        window.addEventListener('keyup', handleKeyUp);
        window.addEventListener('blur', handleBlur);
        this.events.once('shutdown', () => {
            window.removeEventListener('keydown', handleKeyDown);
            window.removeEventListener('keyup', handleKeyUp);
            window.removeEventListener('blur', handleBlur);
        });
    }

    update() {
        this.frameMs = frameStepMs(this.time.now, this.lastFrameAt);
        this.lastFrameAt = this.time.now;
        this.host.onUpdate();
        const run = this.runningRun;
        if (!run) return;
        this.timerText.setText(seconds(this.elapsedMs(run)));
        this.animate();
        if (this.playing) this.tick();
    }

    private startRun() {
        this.clear();
        this.run = new Run(this.time.now);
        this.runSeed = this.legSeed ?? randomBelow(UINT32_RANGE, Math.random);
        this.random = this.randomFor('run');
        this.titleText.setText('');
        this.remainingText.setText('');
        this.phase = 'playing';
        this.begin();
    }

    private elapsedMs(run: Run) {
        return this.time.now - run.startedAt;
    }

    // ---- Oyunların kullandığı yardımcılar ----

    /** Koşunun tohumundan türetilen ayrı bir dizi; aynı part her Takımda aynı diziyi verir. */
    protected randomFor(part: string): Random {
        return seededRandom(seedFrom(`${this.runSeed}:${part}`));
    }

    protected get playing() {
        return this.phase === 'playing';
    }

    /** Tuş şu an basılı tutuluyor mu (sürekli hareket eden oyunlar için)? */
    protected isHeld(key: string) {
        return this.held.has(key);
    }

    /** Basılı ok tuşlarından yatay yön: sağ 1, sol -1; ikisi birden ya da hiçbiri basılıysa 0. */
    protected horizontalInput() {
        return (this.isHeld('ArrowRight') ? 1 : 0) - (this.isHeld('ArrowLeft') ? 1 : 0);
    }

    /**
     * Son güncellemeden bu yana geçen süre (saniye). Hareketi kare hızından bağımsız yapmak için: konum += hız * dt.
     * Nasıl ölçüldüğü ve neden üstten sınırlı olduğu: frameStepMs.
     */
    protected get dt() {
        return this.frameMs / MS_PER_SECOND;
    }

    /**
     * Oyunun eklediği nesneyi koşuya kaydeder; clear() çağrılınca, host kartı göstermeden önce ya da yeni koşu
     * başlayınca silinir. Koşu begin()'den hemen önce kurulur; setup()'ta nesne eklenemez.
     */
    protected track<T extends GameObjects.GameObject>(obj: T): T {
        if (!this.run) throw new Error("Mini Oyun nesnesi koşu başlamadan eklenemez (begin()'den önce).");
        return this.run.track(obj);
    }

    /** Koşunun ekrana koyduğu nesneleri siler. */
    protected clear() {
        this.run?.destroyObjects();
    }

    protected text(x: number, y: number, value: string, size: number, color = WHITE) {
        return this.track(
            this.add.text(x, y, value, { fontFamily: FONT, fontSize: size, color: hex(color) }).setOrigin(MIDDLE)
        );
    }

    /** Oyuncunun Kılığı, width genişliğinde ve çizimin oranında; Mini Oyun guises.ts'te yoksa hata. */
    protected guise(x: number, y: number, width: number) {
        const { gameKey, host } = this;
        const art = guiseOf(gameKey, host.avatar);
        if (!art) throw new Error(`${gameKey} için guises.ts'te Kılık yok.`);
        const key = `guise-${gameKey}-${host.avatar}`;
        avatarArtTexture(this, key, art);
        const image = this.add.image(x, y, key);
        return this.track(image.setDisplaySize(width, (width * image.height) / image.width));
    }

    protected rect(x: number, y: number, w: number, h: number, color: number) {
        return this.track(this.add.rectangle(x, y, w, h, color).setStrokeStyle(OUTLINE.width, WHITE, OUTLINE.alpha));
    }

    protected circle(x: number, y: number, radius: number, color: number) {
        return this.track(this.add.circle(x, y, radius, color));
    }

    /** Nesneyi tıklanabilir yapar. Oyun kilitliyken ya da bitmişken tıklamalar yok sayılır. */
    protected click(obj: GameObjects.GameObject, action: () => void) {
        obj.setInteractive({ useHandCursor: true });
        obj.on('pointerdown', () => {
            if (this.playing) action();
        });
    }

    /** Kalanı (GLOSSARY: Kalan) yazar ve Etabın ne kadarının bittiğini yarış şeridine bildirir. */
    protected progress(done: number, total: number) {
        this.showRemaining(total - done);
        if (total > 0) this.host.onProgress(done / total);
    }

    private showRemaining(remaining: number) {
        const shown = this.remainingText.text;
        const decreased = shown !== '' && remaining < Number(shown);
        this.remainingText.setText(String(remaining));
        if (decreased) {
            this.avatar?.jump();
            this.tweens.killTweensOf(this.remainingText);
            this.tweens.add({
                targets: this.remainingText,
                scale: { from: REMAINING.pulseScale, to: 1 },
                duration: REMAINING.pulseMs
            });
        }
    }

    protected hint(value: string) {
        this.titleText.setText(up(value));
    }

    /**
     * Yanlış: başarısızlık yok, ama ekran sarsılır ve oyun lockMs kadar kilitlenir (tick, tuş ve tıklama durur).
     * Oyun aşamasında değilse (kilitliyken ya da bittikten sonra) yok sayılır.
     * @param onUnlock kilit bitip oyun sürerken çağrılır (ör. yanlış hamlenin izini kaldırmak için); Etap kilitteyken
     *   elden gittiyse çağrılmaz.
     */
    protected miss(lockMs: number = LOCK_MS.long, onUnlock?: () => void) {
        const run = this.playingRun;
        if (!run) return;
        run.countMistake();
        this.avatar?.shake();
        this.cameras.main.shake(MISS_SHAKE.ms, MISS_SHAKE.intensity);
        this.phase = 'locked';
        this.time.delayedCall(lockMs, () => {
            if (this.phase !== 'locked') return;
            this.phase = 'playing';
            onUnlock?.();
        });
    }

    /**
     * Kilitsiz yanlış: sayılır, oyun durmaz (bedeli kendiliğinden kaybedilen zaman).
     * @param shake verilirse ekran bu kadar sarsılır
     */
    protected slip(shake?: Shake) {
        const run = this.playingRun;
        if (!run) return;
        run.countMistake();
        this.avatar?.shake();
        if (shake) this.cameras.main.shake(shake.ms, shake.intensity);
    }

    /**
     * Oyun bitti: host'a haber verir (Maçta Etabı bitirir, tek başına oynanırken sonucu gösterir).
     * Oyun aşamasında değilse yok sayılır: Etap elden gittikten sonra gelen bitiş Etabı bitirmez.
     */
    protected win() {
        const run = this.playingRun;
        if (!run) return;
        this.phase = 'finished';
        const ms = this.elapsedMs(run);
        this.timerText.setText(seconds(ms));
        if (this.remainingText.text !== '') this.showRemaining(0); // son başarıyı progress'e bildirmeden bitiren oyunlar
        this.host.onFinish({ ms, mistakes: run.mistakes });
    }

    /** Oyun aşamasındaki koşu; kilitliyken, başlamadan önce ve bittikten sonra null. */
    private get playingRun() {
        return this.phase === 'playing' ? this.run : null;
    }

    /** Süren koşu (oyun aşamasında ya da kilitli); başlamadan önce ve bittikten sonra null. */
    private get runningRun() {
        return this.phase === 'playing' || this.phase === 'locked' ? this.run : null;
    }
}
