// PROTOTİP: Yarış şeridi. Oyuncu Mini Oyun oynarken ekranın üstünde duran ince şerit:
// her Takım bir kulvar, her nokta bir Etap, Takımın konum işareti o Etabı oynayan Oyuncunun Avatarı.
// Oynayan Oyuncu göz ucuyla önde mi geride mi olduğunu görür; gelen Tepkiler şeridin sağında küçük uçuşur.
// "Bitiş"in sağında izlenme sayacı (👁 N): Canlı Yayınını şu an kaç kişinin aldığı. Kimse izlemiyorsa görünmez.
//
// Bu ayrı bir sahne ve Mini Oyun sahnesiyle AYNI ANDA çalışır (Phaser birden fazla sahneyi üst üste çizebilir).
// Böylece hiçbir Mini Oyunun şeritten haberi olması gerekmez.

import { GameObjects, Scene } from 'phaser';
import { RoomSession } from './Room.ts';
import { playerById, teamName } from './roomLookup.ts';
import { prepareArt } from '../../ui/art.ts';
import { ACCENT, hex, INK, MUTED, PANEL, teamColor, TRACK } from '../../ui/palette.ts';
import { enterScene } from '../../ui/transitions.ts';
import { avatar, floatReaction, label, soundButton } from '../../ui/widgets.ts';

/** Mini Oyun bunun altına sığdırılır. */
export const STRIP_HEIGHT = 88;
const TRACK_LEFT = 300;
const TRACK_RIGHT = 770;
const MID_Y = STRIP_HEIGHT / 2 - 2; // "Bitiş" ve izlenme sayacının dikey ortası
const FINISH_X = TRACK_RIGHT + 14; // "Bitiş" yazısının solu
const VIEWERS_X = 840; // izlenme sayacının solu: "Bitiş"ten sonra; iki haneli sayıyla da ~894'te biter
const REACTIONS_X = 910; // gelen Tepkiler bu x'ten başlayıp REACTIONS_SPREAD kadar sağa dağılır (sayacın sağı)
const REACTIONS_SPREAD = 50;

export class RaceStrip extends Scene {
    private session!: RoomSession;
    private drawn: GameObjects.GameObject[] = [];
    private drawnStateKey = '';
    private viewers!: GameObjects.Container; // izlenme sayacı (Takım arkadaşları + İzleyiciler); yarış durumu değişince yeniden çizilmez
    private viewerCount!: GameObjects.Text;

    constructor() {
        super('RaceStrip');
    }

    init(data: { session: RoomSession }) {
        this.session = data.session;
        this.drawn = [];
        this.drawnStateKey = '';
    }

    create() {
        enterScene(this);
        prepareArt(this);
        // Mini Oyun küçültülünce iki yanında boşluk kalır; onları koyu, şeridin zeminini krem renkle kapatıyoruz.
        // +1: yuvarlama yüzünden oyunla yan dolgu arasında ince bir çizgi kalmasın.
        const side = Math.ceil((1024 - 1024 * ((768 - STRIP_HEIGHT) / 768)) / 2) + 1;
        this.add.rectangle(0, 0, 1024, STRIP_HEIGHT, PANEL).setOrigin(0);
        this.add.rectangle(0, STRIP_HEIGHT, side, 768, INK).setOrigin(0);
        this.add.rectangle(1024 - side, STRIP_HEIGHT, side, 768, INK).setOrigin(0);
        this.add.rectangle(0, STRIP_HEIGHT - 4, 1024, 4, INK).setOrigin(0);
        soundButton(this, 1012, 10, [1, 0]);
        // Oynayan Oyuncu Tepki gönderemez ama gelenleri burada küçük görür; oyunun alanına girmez.
        this.session.onReaction = (_from, reaction) => {
            if (this.sys.isActive())
                floatReaction(this, REACTIONS_X + Math.random() * REACTIONS_SPREAD, STRIP_HEIGHT - 14, reaction, 2);
        };
        // İzlenme sayacı: sayı değişince yalnızca yazı değişir; ses ve animasyon yok.
        this.viewerCount = label(this, 26, 0, '', 20, { head: true, origin: [0, 0.5] });
        this.viewers = this.add.container(VIEWERS_X, MID_Y, [
            this.add.image(0, 0, 'eye').setOrigin(0, 0.5).setScale(2.5),
            this.viewerCount
        ]);
        const feed = this.session.feed;
        const showViewers = () => {
            this.viewerCount.setText(String(feed.viewers));
            this.viewers.setVisible(feed.viewers > 0);
        };
        feed.onViewers = showViewers;
        showViewers();
        this.events.once('shutdown', () => {
            feed.onViewers = () => {};
        });
    }

    update() {
        const match = this.session.room.match;
        if (!match) return;
        const seen = JSON.stringify([
            match.round,
            match.phase,
            match.scores,
            match.races.map(r => [r.leg, r.runner, r.out, Math.round(r.progress * 100)])
        ]);
        if (seen === this.drawnStateKey) return;
        this.drawnStateKey = seen;
        this.render();
    }

    private keep<T extends GameObjects.GameObject>(obj: T): T {
        this.drawn.push(obj);
        return obj;
    }

    private render() {
        this.drawn.forEach(obj => obj.destroy());
        this.drawn = [];

        const room = this.session.room;
        const match = room.match;
        if (!match) return;
        this.keep(label(this, 18, 28, `Tur ${match.round}`, 26, { head: true, origin: [0, 0.5] }));
        this.keep(label(this, 18, 60, `Hedef ${match.targetScore} Sayı`, 22, { color: hex(MUTED), origin: [0, 0.5] }));

        // Kulvarlar: en fazla 4 Takım şeride eşit aralıkla sığar.
        const laneHeight = (STRIP_HEIGHT - 10) / match.races.length;
        const legs = match.games.length;
        const at = (step: number) => TRACK_LEFT + ((TRACK_RIGHT - TRACK_LEFT) * step) / legs;
        const icon = Math.min(28, Math.floor(laneHeight) - 2);
        match.races.forEach((race, row) => {
            const y = 3 + laneHeight * (row + 0.5);
            const color = teamColor(race.teamId);
            const mine = race.order.includes(this.session.myId);
            const name = teamName(room, race.teamId);
            const alpha = race.out ? 0.35 : 1;

            // Kendi Takımı ▶ ile ve altın renkle; Sayı Takımın renginde.
            this.keep(
                label(this, 160, y + 1, `${mine ? '▶ ' : ''}${name}`, Math.min(22, laneHeight), {
                    origin: [0, 0.5],
                    color: hex(race.out ? MUTED : mine ? ACCENT : INK)
                })
            );
            this.keep(
                label(this, 268, y, String(match.scores[race.teamId]), Math.min(22, laneHeight), {
                    head: true,
                    color: hex(color)
                }).setAlpha(alpha)
            );

            // Çizgi ve Etap noktaları. Çizginin sonu Turun bitişidir.
            this.keep(this.add.rectangle(TRACK_LEFT, y, TRACK_RIGHT - TRACK_LEFT, 4, TRACK).setOrigin(0, 0.5));
            const position = at(Math.min(legs, race.leg + race.progress));
            this.keep(
                this.add
                    .rectangle(TRACK_LEFT, y, position - TRACK_LEFT, 4, color)
                    .setOrigin(0, 0.5)
                    .setAlpha(alpha)
            );
            for (let step = 1; step <= legs; step++) {
                this.keep(
                    this.add
                        .rectangle(at(step), y, 8, 8, step <= race.leg ? color : TRACK)
                        .setStrokeStyle(2, INK)
                        .setAlpha(alpha)
                );
            }
            // Takımın yeri: o Etabı oynayan Oyuncunun Avatarı.
            const runner = playerById(room, race.runner);
            this.keep(avatar(this, position, y, runner?.avatar ?? 0, icon, color).setAlpha(alpha));
        });
        this.keep(label(this, FINISH_X, MID_Y, 'Bitiş', 20, { head: true, color: hex(MUTED), origin: [0, 0.5] }));
    }
}
