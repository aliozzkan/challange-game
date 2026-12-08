// PROTOTİP: Bütün deneme Mini Oyunlarının ortak iskeleti.
// Her oyunda aynı olan şeyler burada: hazır ekranı, süre, ilerleme, yanlışta kilit, bitiş ekranı, klavye.
// Tek tek oyunlar yalnızca begin() içinde kendi ekranını kurar ve bitince win() çağırır.
//
// Not: Stroop ve Hızlı Yazma'da kuralları ayrı bir "beyin" sınıfına koymuştuk. Burada 24 oyunu
// hızlıca deneyip eleyeceğimiz için kural ve ekran aynı dosyada. Seçilen oyunlar sonra o düzene ayrılır.

import { GameObjects, Scene } from 'phaser';
import { COUNTDOWN_MS } from '../online/MatchState';

export const rnd = (n: number) => Math.floor(Math.random() * n);          // 0 ile n-1 arası rastgele tam sayı
export const pick = <T>(list: readonly T[]): T => list[rnd(list.length)]; // listeden rastgele bir eleman

// Listenin karıştırılmış bir kopyası (Fisher–Yates).
export function shuffle<T> (list: readonly T[]): T[] {
    const out = [...list];
    for (let i = out.length - 1; i > 0; i--) {
        const j = rnd(i + 1);
        [out[i], out[j]] = [out[j], out[i]];
    }
    return out;
}

const FONT = 'Arial Black';
export const BOX = 0x3a4152;    // nötr kutu rengi
export const GREEN = 0x2e7d4f;  // doğru / tamamlandı
export const YELLOW = 0xffd166; // vurgu

type Phase = 'ready' | 'playing' | 'locked' | 'finished';

// Mini Oyun bir Maçın Etabı olarak açıldıysa Maç ekranı ona bunu verir.
// Mini Oyun Maç hakkında başka hiçbir şey bilmez: bitince done(), her karede exit() sorar.
type NextScene = { key: string; data: object };
export type MatchRun = {
    topInset: number;            // ekranın üstünde oyuna bırakılmayan yükseklik (yarış şeridi)
    progress (fraction: number): void;   // Etabın ne kadarı bitti (0–1); yarış şeridi için
    done (legMs: number): NextScene;   // Etap bitti (geri sayımdan sonra legMs sürdü): haber ver, sonra hangi sahneye gidileceğini söyle
    exit (): NextScene | null;   // null değilse oyun hemen bırakılır (ör. Turu başka Takım kazandı)
};

export abstract class MiniGame extends Scene {
    protected phase: Phase = 'ready';
    protected mistakes = 0;
    protected buffer = '';   // sayı yazılan oyunlarda o ana kadar yazılan rakamlar
    protected held = new Set<string>();   // şu an basılı tutulan tuşlar (sürekli hareket eden oyunlar için)

    private startedAt = 0;
    private finishedAt = 0;
    private items: GameObjects.GameObject[] = [];   // oyunun ekrana koyduğu, temizlenecek nesneler
    private matchRun: MatchRun | null = null;       // null ise oyun menüden, tek başına açılmıştır
    private countdownEndsAt = 0;

    private timerText!: GameObjects.Text;
    private progressText!: GameObjects.Text;
    private titleText!: GameObjects.Text;
    private messageText!: GameObjects.Text;

    constructor (key: string, private gameTitle: string, private gameHelp: string) {
        super(key);
    }

    // ---- Her oyunun dolduracağı yerler ----
    protected abstract begin (): void;                         // oyun başlarken: ekranı kur
    protected setup (): void {}                                // sahne açılırken bir kez (fare dinleme vb.)
    protected onKey (_key: string, _event: KeyboardEvent): void {} // oyun sırasında basılan her tuş
    protected tick (): void {}                                 // oyun sırasında her kare

    // init(): create()'ten önce çalışır; sahne açılırken yollanan veri buraya gelir.
    init (data: { match?: MatchRun }) {
        this.matchRun = data.match ?? null;
    }

    create () {
        // Aynı sahne menüden tekrar açılabildiği için durumu her seferinde sıfırlıyoruz.
        this.phase = 'ready';
        this.items = [];

        this.cameras.main.setBackgroundColor('#1b1f2a');
        if (this.matchRun) this.fitBelow(this.matchRun.topInset);
        const style = { fontFamily: FONT, color: '#ffffff' };
        this.timerText = this.add.text(40, 24, '0.0 sn', { ...style, fontSize: 28 });
        this.progressText = this.add.text(984, 24, '', { ...style, fontSize: 28 }).setOrigin(1, 0);
        this.titleText = this.add.text(512, 100, this.gameTitle, { ...style, fontSize: 34 }).setOrigin(0.5);
        this.messageText = this.add.text(512, 400, '', { ...style, fontSize: 26, align: 'center', lineSpacing: 8 })
            .setOrigin(0.5).setDepth(10);
        if (!this.matchRun) this.add.text(512, 752, 'ESC: menü', { fontFamily: 'Arial', fontSize: 16, color: '#778899' }).setOrigin(0.5, 1);

        // Klavyeyi doğrudan tarayıcıdan dinliyoruz (Hızlı Yazma'da bulduğumuz kural).
        const onKeyDown = (event: KeyboardEvent) => {
            if (event.key === ' ' || event.key.startsWith('Arrow')) event.preventDefault();   // sayfa kaymasın
            this.held.add(event.key);
            if (this.phase === 'ready' || this.phase === 'finished') {
                if (this.matchRun) return;   // Maçta oyun geri sayımla kendiliğinden başlar
                // Bitişten hemen sonraki BOŞLUK'u yok say: tuşa abanırken oyun kendiliğinden yeniden başlamasın.
                if (event.key === ' ' && !event.repeat && this.time.now - this.finishedAt > 800) this.startRun();
                return;
            }
            if (this.phase === 'playing') this.onKey(event.key, event);
        };
        const onKeyUp = (event: KeyboardEvent) => this.held.delete(event.key);
        const onBlur = () => this.held.clear();   // pencere odağı kaybederse tuş "basılı" kalmasın
        this.held.clear();
        window.addEventListener('keydown', onKeyDown);
        window.addEventListener('keyup', onKeyUp);
        window.addEventListener('blur', onBlur);
        this.events.once('shutdown', () => {
            window.removeEventListener('keydown', onKeyDown);
            window.removeEventListener('keyup', onKeyUp);
            window.removeEventListener('blur', onBlur);
        });

        this.finishedAt = -1000;
        this.setup();
        if (this.matchRun) {
            this.countdownEndsAt = Date.now() + COUNTDOWN_MS;
            return;
        }
        this.messageText.setText(`${this.gameHelp}\n\nBaşlamak için BOŞLUK`);
    }

    // Maçta: kural ekranda dururken 3'ten geriye sayar, sonra oyunu başlatır. Her kare çağrılır.
    private countdown () {
        const secondsLeft = Math.ceil((this.countdownEndsAt - Date.now()) / 1000);
        if (secondsLeft <= 0) return this.startRun();
        this.messageText.setText(`${this.gameHelp}\n\n${secondsLeft}`);
    }

    // Maçta ekranın üstünde yarış şeridi durur. Oyunu yeniden yazmak yerine sahnenin "kamerasını" küçültüp
    // şeridin altına yerleştiriyoruz: oyun kendini hâlâ 1024×768 sanır, kamera onu daha küçük gösterir.
    private fitBelow (topInset: number) {
        const zoom = (768 - topInset) / 768;
        const width = 1024 * zoom;
        this.cameras.main
            .setViewport((1024 - width) / 2, topInset, width, 768 - topInset)
            .setZoom(zoom)
            .centerOn(512, 384);
    }

    update () {
        // Maçta her kare sor: bu Etabı hâlâ oynamalı mıyım?
        const exit = this.matchRun?.exit();
        if (exit) return void this.scene.start(exit.key, exit.data);
        if (this.matchRun && this.phase === 'ready') this.countdown();

        if (this.phase === 'playing' || this.phase === 'locked') {
            this.timerText.setText(`${((this.time.now - this.startedAt) / 1000).toFixed(1)} sn`);
            this.tick();
        }
    }

    private startRun () {
        this.clear();
        this.mistakes = 0;
        this.buffer = '';
        this.messageText.setText('');
        this.titleText.setText(this.gameTitle);
        this.startedAt = this.time.now;
        this.phase = 'playing';
        this.begin();
    }

    // ---- Oyunların kullandığı yardımcılar ----

    protected get playing () { return this.phase === 'playing'; }

    // Son kareden bu yana geçen süre (saniye). Hareketi kare hızından bağımsız yapmak için: konum += hız * dt.
    // rawDelta: Phaser'ın yumuşatmadığı gerçek süre; kare hızı düşen bilgisayarda oyun ağır çekime girmesin.
    // Sekme arka planda kalınca dev bir sıçrama olmasın diye üstten sınırlı.
    protected get dt () { return Math.min(this.game.loop.rawDelta, 50) / 1000; }

    // Oyunun eklediği nesneyi kaydeder; clear() çağrılınca hepsi silinir.
    protected track<T extends GameObjects.GameObject> (obj: T): T {
        this.items.push(obj);
        return obj;
    }

    protected clear () {
        this.items.forEach(obj => obj.destroy());
        this.items = [];
    }

    protected text (x: number, y: number, value: string, size: number, color = '#ffffff') {
        return this.track(this.add.text(x, y, value, { fontFamily: FONT, fontSize: size, color }).setOrigin(0.5));
    }

    protected rect (x: number, y: number, w: number, h: number, color: number) {
        return this.track(this.add.rectangle(x, y, w, h, color).setStrokeStyle(2, 0xffffff, 0.5));
    }

    protected circle (x: number, y: number, radius: number, color: number) {
        return this.track(this.add.circle(x, y, radius, color));
    }

    // Nesneyi tıklanabilir yapar. Oyun kilitliyken ya da bitmişken tıklamalar yok sayılır.
    protected click (obj: GameObjects.GameObject, action: () => void) {
        obj.setInteractive({ useHandCursor: true });
        obj.on('pointerdown', () => { if (this.playing) action(); });
    }

    protected progress (done: number, total: number) {
        this.progressText.setText(`${done}/${total}`);
        if (total > 0) this.matchRun?.progress(done / total);   // Maçta ilerlemeyi yarış şeridine de bildir
    }

    protected hint (value: string) {
        this.titleText.setText(value);
    }

    // Yanlış: başarısızlık yok, ama ekran sarsılır ve oyun kısa süre kilitlenir.
    protected miss (lockMs = 700) {
        this.mistakes++;
        this.cameras.main.shake(120, 0.008);
        this.phase = 'locked';
        this.time.delayedCall(lockMs, () => { if (this.phase === 'locked') this.phase = 'playing'; });
    }

    protected win () {
        this.phase = 'finished';
        this.finishedAt = this.time.now;
        if (this.matchRun) {
            const next = this.matchRun.done(Math.round(this.finishedAt - this.startedAt));
            return void this.scene.start(next.key, next.data);
        }
        const seconds = ((this.finishedAt - this.startedAt) / 1000).toFixed(2);
        this.clear();
        this.timerText.setText(`${seconds} sn`);
        this.titleText.setText('BİTTİ!');
        this.messageText.setText(`Süre: ${seconds} sn   ·   Yanlış: ${this.mistakes}\n\nTekrar: BOŞLUK   ·   Menü: ESC`);
    }

    // Rakam yazılan oyunlar için: cevap kadar rakam yazılınca kendiliğinden kontrol eder (ENTER gerekmez).
    protected typeDigits (key: string, answer: string, shown: GameObjects.Text, right: () => void, wrong?: () => void) {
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
