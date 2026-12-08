// PROTOTİP: Bütün deneme Mini Oyunlarının ortak iskeleti.
// Her oyunda aynı olan şeyler burada: süre, ilerleme, yanlışta kilit, klavye. Kartlar, geri sayım ve sahneden çıkış
// oyunu açan tarafın (LegHost: tek başına ya da Maç Etabı) işi.
// Tek tek oyunlar yalnızca begin() içinde kendi ekranını kurar ve bitince win() çağırır.
//
// Not: Stroop ve Hızlı Yazma'da kuralları ayrı bir "beyin" sınıfına koymuştuk. Burada 24 oyunu
// hızlıca deneyip eleyeceğimiz için kural ve ekran aynı dosyada. Seçilen oyunlar sonra o düzene ayrılır.

import { GameObjects, Scene } from 'phaser';
import { frameStepMs } from './frameStep.ts';
import { seconds, up } from '../../ui/format.ts';
import { hex, PANEL } from '../../ui/palette.ts';
import { enterScene } from '../../ui/transitions.ts';
import { label } from '../../ui/widgets.ts';
import type { LegControls, LegHost, MatchRun } from './LegHost.ts';
import { MatchLegHost } from './MatchLegHost.ts';
import { StandaloneHost } from './StandaloneHost.ts';

// Maç ekranı bu tipleri buradan okur.
export type { Card, MatchRun } from './LegHost.ts';

export const randomBelow = (n: number) => Math.floor(Math.random() * n);
export const pick = <T>(list: readonly T[]): T => list[randomBelow(list.length)];

/** Listenin karıştırılmış bir kopyası (Fisher–Yates). */
export function shuffle<T>(list: readonly T[]): T[] {
    const out = [...list];
    for (let i = out.length - 1; i > 0; i--) {
        const j = randomBelow(i + 1);
        [out[i], out[j]] = [out[j], out[i]];
    }
    return out;
}

const FONT = 'Arial Black';
/** Nötr kutu rengi. */
export const BOX = 0x3a4152;
/** Doğru / tamamlandı. */
export const GREEN = 0x2e7d4f;
/** Vurgu. */
export const YELLOW = 0xffd166;

type Phase = 'ready' | 'playing' | 'locked' | 'finished';

/** Bir koşunun durumu: başlangıçtan (BOŞLUK ya da geri sayım) bitişe. Her koşu yeni bir Run ile başlar. */
class Run {
    private objects: GameObjects.GameObject[] = [];

    constructor(readonly startedAt: number) {}

    track<T extends GameObjects.GameObject>(obj: T): T {
        this.objects.push(obj);
        return obj;
    }

    destroyObjects() {
        this.objects.forEach(obj => obj.destroy());
        this.objects = [];
    }
}

export abstract class MiniGame extends Scene {
    protected phase: Phase = 'ready';
    protected mistakes = 0;
    /** Sayı yazılan oyunlarda o ana kadar yazılan rakamlar. */
    protected buffer = '';
    /** Şu an basılı tutulan tuşlar (sürekli hareket eden oyunlar için). */
    protected held = new Set<string>();

    private run: Run | null = null;
    private lastFrameAt = 0;
    private frameMs = 0;
    private host!: LegHost;

    private timerText!: GameObjects.Text;
    private progressText!: GameObjects.Text;
    private titleText!: GameObjects.Text;

    /** @param gameHelp Kurallar. Maç ekranı da okur (Turun ilk Etabını oynayan kuralları Tur Açılışında görür). */
    constructor(
        key: string,
        private gameTitle: string,
        readonly gameHelp: string
    ) {
        super(key);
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
            title: this.gameTitle,
            help: this.gameHelp,
            startRun: () => this.startRun(),
            stopRun: () => {
                this.phase = 'finished';
            },
            clearRun: () => this.clear()
        };
        this.host = data.match ? new MatchLegHost(this, controls, data.match) : new StandaloneHost(this, controls);
    }

    create() {
        // Aynı sahne menüden tekrar açılabildiği için durumu her seferinde sıfırlıyoruz.
        this.phase = 'ready';
        this.run = null;

        // Oyun alanı koyu kalır (her Mini Oyunun kendi çizimi koyu zemine göre); çerçeve ve yazılar Kartuş Kutusu
        // dilinde.
        this.cameras.main.setBackgroundColor('#1b1f2a');
        const cream = hex(PANEL);
        this.timerText = label(this, 40, 24, seconds(0), 34, { head: true, color: cream, origin: [0, 0] });
        this.progressText = label(this, 984, 24, '', 34, { head: true, color: cream, origin: [1, 0] });
        this.titleText = label(this, 512, 100, this.gameTitle, 34, { head: true, color: cream });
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
        if (!this.run || this.phase === 'ready' || this.phase === 'finished') return;
        this.timerText.setText(seconds(this.elapsedMs(this.run)));
        this.animate();
        if (this.playing) this.tick();
    }

    private startRun() {
        this.clear();
        this.run = new Run(this.time.now);
        this.mistakes = 0;
        this.buffer = '';
        this.titleText.setText(up(this.gameTitle));
        this.phase = 'playing';
        this.begin();
    }

    private elapsedMs(run: Run) {
        return this.time.now - run.startedAt;
    }

    // ---- Oyunların kullandığı yardımcılar ----

    protected get playing() {
        return this.phase === 'playing';
    }

    /**
     * Son güncellemeden bu yana geçen süre (saniye). Hareketi kare hızından bağımsız yapmak için: konum += hız * dt.
     * Nasıl ölçüldüğü ve neden üstten sınırlı olduğu: frameStepMs.
     */
    protected get dt() {
        return this.frameMs / 1000;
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

    protected text(x: number, y: number, value: string, size: number, color = '#ffffff') {
        return this.track(this.add.text(x, y, value, { fontFamily: FONT, fontSize: size, color }).setOrigin(0.5));
    }

    protected rect(x: number, y: number, w: number, h: number, color: number) {
        return this.track(this.add.rectangle(x, y, w, h, color).setStrokeStyle(2, 0xffffff, 0.5));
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

    protected progress(done: number, total: number) {
        this.progressText.setText(`${done}/${total}`);
        if (total > 0) this.host.onProgress(done / total);
    }

    protected hint(value: string) {
        this.titleText.setText(up(value));
    }

    /**
     * Yanlış: başarısızlık yok, ama ekran sarsılır ve oyun kısa süre kilitlenir.
     * Oyun aşamasında değilse (kilitliyken ya da bittikten sonra) yok sayılır.
     */
    protected miss(lockMs = 700) {
        if (!this.playing) return;
        this.mistakes++;
        this.cameras.main.shake(120, 0.008);
        this.phase = 'locked';
        this.time.delayedCall(lockMs, () => {
            if (this.phase === 'locked') this.phase = 'playing';
        });
    }

    /**
     * Oyun bitti: host'a haber verir (Maçta Etabı bitirir, tek başına oynanırken sonucu gösterir).
     * Oyun aşamasında değilse yok sayılır: Etap elden gittikten sonra gelen bitiş Etabı bitirmez.
     */
    protected win() {
        if (!this.run || !this.playing) return;
        this.phase = 'finished';
        const ms = this.elapsedMs(this.run);
        this.timerText.setText(seconds(ms));
        this.host.onFinish({ ms, mistakes: this.mistakes });
    }

    /** Rakam yazılan oyunlar için: cevap kadar rakam yazılınca kendiliğinden kontrol eder (ENTER gerekmez). */
    protected typeDigits(key: string, answer: string, shown: GameObjects.Text, right: () => void, wrong?: () => void) {
        if (key === 'Backspace') this.buffer = this.buffer.slice(0, -1);
        else if (/^[0-9]$/.test(key)) this.buffer += key;
        else return;

        shown.setText(this.buffer || '_');
        if (this.buffer.length < answer.length) return;

        const ok = this.buffer === answer;
        this.buffer = '';
        if (ok) return right();
        shown.setText('_');
        this.miss();
        wrong?.();
    }
}
