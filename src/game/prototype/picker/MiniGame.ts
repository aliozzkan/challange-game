// PROTOTİP: Bütün deneme Mini Oyunlarının ortak iskeleti.
// Her oyunda aynı olan şeyler burada: hazır ekranı, süre, ilerleme, yanlışta kilit, bitiş ekranı, klavye.
// Tek tek oyunlar yalnızca begin() içinde kendi ekranını kurar ve bitince win() çağırır.
//
// Not: Stroop ve Hızlı Yazma'da kuralları ayrı bir "beyin" sınıfına koymuştuk. Burada 24 oyunu
// hızlıca deneyip eleyeceğimiz için kural ve ekran aynı dosyada. Seçilen oyunlar sonra o düzene ayrılır.

import { GameObjects, Scene } from 'phaser';
import { RESOLUTION } from '../../display.ts';
import { frameStepMs } from './frameStep.ts';
import { seconds, up } from '../../ui/format.ts';
import { ACCENT, ALERT, GOOD, hex, HOVER, INK, MUTED, PANEL } from '../../ui/palette.ts';
import { enterScene, FADE_MS, leaveScene } from '../../ui/transitions.ts';
import { box, label, timeBar } from '../../ui/widgets.ts';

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

/**
 * Oyunun üstünde gösterilen kısa kart (ör. Etap Sonucu, "Tur bitti").
 * ms kadar gösterildikten sonra sonraki sahneye geçilir.
 * color verilirse başlık o renkte bir şeridin üstünde yazılır (Turu aldınız / kaybettiniz).
 */
export type Card = { title: string; lines: string[]; ms: number; color?: number };

// card verilirse oyun bırakılmadan önce o kart gösterilir.
type NextScene = { key: string; data: object; card?: Card };

/**
 * Mini Oyun bir Maçın Etabı olarak açıldıysa Maç ekranı ona bunu verir.
 * Mini Oyun Maç hakkında başka hiçbir şey bilmez: bitince done(), her karede exit() sorar.
 */
export type MatchRun = {
    /** Ekranın üstünde oyuna bırakılmayan yükseklik (yarış şeridi). */
    topInset: number;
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

export abstract class MiniGame extends Scene {
    protected phase: Phase = 'ready';
    protected mistakes = 0;
    /** Sayı yazılan oyunlarda o ana kadar yazılan rakamlar. */
    protected buffer = '';
    /** Şu an basılı tutulan tuşlar (sürekli hareket eden oyunlar için). */
    protected held = new Set<string>();

    private startedAt = 0;
    private finishedAt = 0;
    private lastFrameAt = 0;
    private frameMs = 0;
    private items: GameObjects.GameObject[] = []; // oyunun ekrana koyduğu, temizlenecek nesneler
    private matchRun: MatchRun | null = null; // null ise oyun menüden, tek başına açılmıştır
    private countdownEndsAt = 0;
    private leaving = false; // kart gösteriliyor, birazdan sahneden çıkılacak

    private timerText!: GameObjects.Text;
    private progressText!: GameObjects.Text;
    private titleText!: GameObjects.Text;
    // Hazır, geri sayım ve bitiş anlarındaki kutu: başlık, açıklama ve büyük yazı (geri sayım).
    private card!: GameObjects.Container;
    private cardTitle!: GameObjects.Text;
    private cardStripe!: GameObjects.Rectangle;
    private cardBody!: GameObjects.Text;
    private cardBig!: GameObjects.Text;
    private notice: GameObjects.Container | null = null;
    private cardTimeBar: GameObjects.GameObject[] = [];

    /** @param gameHelp Kurallar. Maç ekranı da okur (Turun ilk Etabını oynayan kuralları Tur Açılışında görür). */
    constructor(
        key: string,
        private gameTitle: string,
        readonly gameHelp: string
    ) {
        super(key);
    }

    // ---- Her oyunun dolduracağı yerler ----
    /** Oyun başlarken: ekranı kur. */
    protected abstract begin(): void;
    /** Sahne açılırken bir kez (fare dinleme vb.). */
    protected setup(): void {}
    /** Oyun sırasında basılan her tuş. */
    protected onKey(_key: string, _event: KeyboardEvent): void {}
    /** Oyun sırasında bırakılan her tuş. */
    protected onKeyUp(_key: string): void {}
    /** Oyun sırasında her kare. */
    protected tick(): void {}

    init(data: { match?: MatchRun }) {
        this.matchRun = data.match ?? null;
    }

    create() {
        // Aynı sahne menüden tekrar açılabildiği için durumu her seferinde sıfırlıyoruz.
        this.phase = 'ready';
        this.items = [];
        this.leaving = false;
        this.notice = null;

        // Oyun alanı koyu kalır (her Mini Oyunun kendi çizimi koyu zemine göre); çerçeve ve yazılar Kartuş Kutusu dilinde.
        this.cameras.main.setBackgroundColor('#1b1f2a');
        if (this.matchRun) this.fitBelow(this.matchRun.topInset);
        enterScene(this);
        const cream = hex(PANEL);
        this.timerText = label(this, 40, 24, seconds(0), 34, { head: true, color: cream, origin: [0, 0] });
        this.progressText = label(this, 984, 24, '', 34, { head: true, color: cream, origin: [1, 0] });
        this.titleText = label(this, 512, 100, this.gameTitle, 34, { head: true, color: cream });
        this.cardTitle = label(this, 512, 262, '', 30, { head: true });
        this.cardBody = label(this, 512, 350, '', 28, { wrap: 580 });
        this.cardBig = label(this, 512, 480, '', 64, { head: true, color: hex(ALERT) });
        this.cardStripe = this.add.rectangle(196, 224, 632, 76, INK).setOrigin(0).setVisible(false);
        this.card = this.add
            .container(0, 0, [
                box(this, 192, 220, 640, 330, { shadow: 8 }),
                this.cardStripe,
                this.cardTitle,
                this.cardBody,
                this.cardBig
            ])
            .setDepth(10)
            .setVisible(false);
        this.cardTimeBar = [];
        if (!this.matchRun) label(this, 512, 752, 'ESC: menü', 20, { color: hex(MUTED), origin: [0.5, 1] });

        // Klavyeyi doğrudan tarayıcıdan dinliyoruz (Hızlı Yazma'da bulduğumuz kural).
        const handleKeyDown = (event: KeyboardEvent) => {
            if (event.key === 'Escape' && !this.matchRun) return this.scene.start('Menu');
            if (event.key === ' ' || event.key.startsWith('Arrow')) event.preventDefault(); // sayfa kaymasın
            this.held.add(event.key);
            if (this.phase === 'ready' || this.phase === 'finished') {
                if (this.matchRun) return; // Maçta oyun geri sayımla kendiliğinden başlar
                // Bitişten hemen sonraki BOŞLUK'u yok say: tuşa abanırken oyun kendiliğinden yeniden başlamasın.
                if (event.key === ' ' && !event.repeat && this.time.now - this.finishedAt > 800) this.startRun();
                return;
            }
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

        this.finishedAt = -1000;
        this.setup();
        if (this.matchRun) {
            // Geri sayımsız açılışta da oyun, ekran açılma geçişi bitince başlar.
            this.countdownEndsAt = Date.now() + (this.hasCountdown ? this.matchRun.countdownMs : FADE_MS);
            if (this.matchRun.notice) this.showNotice(this.matchRun.notice);
            return;
        }
        this.showCard(this.gameTitle, this.gameHelp, 'BOŞLUK ile başla');
    }

    // bodySize: kural metni küçük, kısa sonuç satırları (Etap Sonucu, "Tur bitti") büyük yazılır.
    // ms verilirse kartın altında kalan süre çubuğu görünür. color verilirse başlık o renkte şeridin üstünde, büyük yazılır.
    private showCard(title: string, body: string, big = '', bodySize = 28, ms = 0, color?: number) {
        this.cardStripe.setVisible(color !== undefined).setFillStyle(color ?? INK);
        this.cardTitle
            .setText(up(title))
            .setFontSize(color !== undefined ? 40 : 30)
            .setColor(hex(color !== undefined ? PANEL : INK))
            .setShadow(3, 3, hex(INK), 0, false, color !== undefined); // açık takım renginde de okunsun
        this.cardBody
            .setText(up(body))
            .setFontSize(bodySize)
            .setY(bodySize > 28 ? 384 : 350);
        this.cardBig.setText(up(big)).setFontSize(big.length > 3 ? 36 : 64);
        this.card.setVisible(true);
        if (ms > 0) {
            this.cardTimeBar.forEach(obj => obj.destroy());
            this.cardTimeBar = timeBar(this, 222, 516, 580, ms, 10);
            this.card.add(this.cardTimeBar);
        }
    }

    // Geri sayımın altında küçük bir kart: önceki Etabın Sonucu (Devir olmadığında aynı Oyuncu devam ediyor).
    private showNotice(card: Card) {
        this.notice = this.add
            .container(0, 0, [
                box(this, 302, 580, 420, 120, { fill: HOVER }),
                label(this, 512, 612, card.title, 26, { head: true, color: hex(ACCENT) }),
                label(this, 512, 662, card.lines.join('\n'), 24)
            ])
            .setDepth(10);
    }

    private get hasCountdown() {
        return (this.matchRun?.countdownMs ?? 0) > 0;
    }

    // Maçta: kural ekranda dururken saniye saniye geriye sayar (sessiz), sonra oyunu başlatır. Her kare çağrılır.
    // Turun ilk Etabında kart çıkmaz: kurallar ve 3-2-1 Tur Açılışında gösterildi.
    private countdown() {
        const left = this.countdownEndsAt - Date.now();
        if (left <= 0) return this.startRun();
        if (this.hasCountdown) this.showCard(this.gameTitle, this.gameHelp, String(Math.ceil(left / 1000)));
    }

    // Sahneden çıkmadan önce kartı gösterir (Etap Sonucu ya da "Tur bitti"); kart yoksa hemen çıkar.
    private leave(next: NextScene) {
        this.leaving = true;
        this.phase = 'finished';
        if (!next.card || next.card.ms <= 0) return leaveScene(this, next.key, next.data);
        this.clear();
        this.notice?.destroy();
        this.showCard(next.card.title, next.card.lines.join('\n'), '', 40, next.card.ms, next.card.color);
        this.time.delayedCall(next.card.ms, () => leaveScene(this, next.key, next.data));
    }

    // Maçta ekranın üstünde yarış şeridi durur. Oyunu yeniden yazmak yerine sahnenin "kamerasını" küçültüp
    // şeridin altına yerleştiriyoruz: oyun kendini hâlâ 1024×768 sanır, kamera onu daha küçük gösterir.
    private fitBelow(topInset: number) {
        // Görüntü alanı tuval pikseliyle verilir; tuval 1024×768'in RESOLUTION katı olduğu için çarpıyoruz.
        const zoom = (768 - topInset) / 768;
        const width = 1024 * zoom;
        this.cameras.main
            .setViewport(
                ((1024 - width) / 2) * RESOLUTION,
                topInset * RESOLUTION,
                width * RESOLUTION,
                (768 - topInset) * RESOLUTION
            )
            .setZoom(zoom * RESOLUTION)
            .centerOn(512, 384);
    }

    update() {
        this.frameMs = frameStepMs(this.time.now, this.lastFrameAt);
        this.lastFrameAt = this.time.now;
        if (this.leaving) return;
        const exit = this.matchRun?.exit();
        if (exit) return this.leave(exit);
        if (this.matchRun && this.phase === 'ready') this.countdown();

        if (this.phase === 'playing' || this.phase === 'locked') {
            this.timerText.setText(seconds(this.time.now - this.startedAt));
            this.tick();
        }
    }

    private startRun() {
        this.clear();
        this.mistakes = 0;
        this.buffer = '';
        this.card.setVisible(false);
        this.notice?.destroy();
        this.notice = null;
        this.titleText.setText(up(this.gameTitle));
        this.startedAt = this.time.now;
        this.phase = 'playing';
        this.begin();
        // Geri sayımsız açılış: Tur Açılışındaki BAŞLA'nın devamı olarak kısa bir BAŞLA.
        if (this.matchRun && !this.hasCountdown) {
            const go = label(this, 512, 384, 'BAŞLA!', 96, { head: true, shadow: true, color: hex(GOOD) }).setDepth(20);
            this.tweens.add({ targets: go, alpha: 0, delay: 250, duration: 350, onComplete: () => go.destroy() });
        }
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

    /** Oyunun eklediği nesneyi kaydeder; clear() çağrılınca hepsi silinir. */
    protected track<T extends GameObjects.GameObject>(obj: T): T {
        this.items.push(obj);
        return obj;
    }

    protected clear() {
        this.items.forEach(obj => obj.destroy());
        this.items = [];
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
        if (total > 0) this.matchRun?.progress(done / total);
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
     * Oyun bitti: Maçta Etabı bitirir, tek başına oynanırken sonucu gösterir.
     * Oyun aşamasında değilse yok sayılır: Etap elden gittikten sonra gelen bitiş Etabı bitirmez.
     */
    protected win() {
        if (!this.playing) return;
        this.phase = 'finished';
        this.finishedAt = this.time.now;
        if (this.matchRun) return this.leave(this.matchRun.done(Math.round(this.finishedAt - this.startedAt)));
        const time = seconds(this.finishedAt - this.startedAt);
        this.clear();
        this.timerText.setText(time);
        this.showCard('Bitti!', `Süre: ${time}   ·   Yanlış: ${this.mistakes}\n\nMenü: ESC`, 'Tekrar: BOŞLUK');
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
