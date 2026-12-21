// Yarış şeridi. Oyuncu Mini Oyun oynarken ekranın üstünde duran ince şerit:
// her Takım bir kulvar, her nokta bir Etap, Takımın konum işareti o Etabı oynayan Oyuncunun Avatarı.
// Oynayan Oyuncu göz ucuyla önde mi geride mi olduğunu görür; gelen Tepkiler şeridin sağında küçük uçuşur.
// "Bitiş"in sağında izlenme sayacı (👁 N): Canlı Yayınını şu an kaç kişinin aldığı. Kimse izlemiyorsa görünmez.
//
// Bu ayrı bir sahne ve Mini Oyun sahnesiyle AYNI ANDA çalışır (Phaser birden fazla sahneyi üst üste çizebilir).
// Böylece hiçbir Mini Oyunun şeritten haberi olması gerekmez.

import { GameObjects, Scene } from 'phaser';
import { RoomSession } from './Room.ts';
import { playerById, teamName } from './roomLookup.ts';
import { matchTimeText } from './matchTime.ts';
import { up } from '../ui/format.ts';
import { prepareArt } from '../ui/art.ts';
import { ACCENT, hex, INK, MUTED, PANEL, teamColor, TRACK } from '../ui/palette.ts';
import { enterScene } from '../ui/transitions.ts';
import { avatar, floatReaction, label, soundButton, MIDDLE, ORIGIN } from '../ui/widgets.ts';
import { HEIGHT, WIDTH } from '../screen.ts';

/** Mini Oyun bunun altına sığdırılır. */
export const STRIP_HEIGHT = 88;
const TRACK_LEFT = 300;
const TRACK_RIGHT = 770;
const MID_Y = STRIP_HEIGHT / 2 - 2; // "Bitiş" ve izlenme sayacının dikey ortası
const FINISH_GAP = 14;
const FINISH_X = TRACK_RIGHT + FINISH_GAP; // "Bitiş" yazısının solu
const VIEWERS_X = 840; // izlenme sayacının solu: "Bitiş"ten sonra; iki haneli sayıyla da ~894'te biter
const REACTIONS_X = 910; // gelen Tepkiler bu x'ten başlayıp REACTIONS_SPREAD kadar sağa dağılır (sayacın sağı)
const REACTIONS_SPREAD = 50;
const REACTION_BOTTOM = 14;
const BORDER = 4; // şeridin alt çizgisi
const SOUND_AT = { right: 12, y: 10 } as const;
const VIEWER_TEXT = { x: 26, size: 20 } as const;
const EYE_SCALE = 2.5;
const PROGRESS_STEPS = 100; // ilerleme bu kadar adımda değişince şerit yeniden çizilir
const HEADER = { x: 18, roundY: 28, roundSize: 26, targetY: 60, targetSize: 22 } as const;
// Kulvarlar şeridin üstünden LANES.top aşağıda başlar; LANES.margin şerit yüksekliğinden kulvarlara kalmayan.
const TIME_TEXT = { x: 840, y: 66, size: 18 } as const; // izlenme sayacının altı
const LANES = { top: 3, margin: 10 } as const;
const TEAM_X = 160;
const SCORE_X = 268;
const TEXT_MAX = 22; // Takım adı ve Sayı; kulvar daha alçaksa onun boyunda
const ICON_MAX = 28;
const LINE_H = 4;
const STEP_DOT = 8;
const FINISH_SIZE = 20;
const OUT_ALPHA = 0.35;

export class RaceStrip extends Scene {
    private session!: RoomSession;
    private drawn: GameObjects.GameObject[] = [];
    private drawnStateKey = '';
    private viewers!: GameObjects.Container; // izlenme sayacı (Takım arkadaşları + İzleyiciler); yarış durumu değişince yeniden çizilmez
    private viewerCount!: GameObjects.Text;
    private timeText!: GameObjects.Text; // kalan Maç Süresi; her karede yenilenir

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
        const side = Math.ceil((WIDTH - WIDTH * ((HEIGHT - STRIP_HEIGHT) / HEIGHT)) / 2) + 1;
        this.add.rectangle(0, 0, WIDTH, STRIP_HEIGHT, PANEL).setOrigin(0);
        this.add.rectangle(0, STRIP_HEIGHT, side, HEIGHT, INK).setOrigin(0);
        this.add.rectangle(WIDTH - side, STRIP_HEIGHT, side, HEIGHT, INK).setOrigin(0);
        this.add.rectangle(0, STRIP_HEIGHT - BORDER, WIDTH, BORDER, INK).setOrigin(0);
        soundButton(this, WIDTH - SOUND_AT.right, SOUND_AT.y, [1, 0]);
        // Oynayan Oyuncu Tepki gönderemez ama gelenleri burada küçük görür; oyunun alanına girmez.
        this.session.onReaction = (_from, reaction) => {
            if (this.sys.isActive()) {
                const x = REACTIONS_X + Math.random() * REACTIONS_SPREAD;
                floatReaction(this, x, STRIP_HEIGHT - REACTION_BOTTOM, reaction, 2);
            }
        };
        // İzlenme sayacı: sayı değişince yalnızca yazı değişir; ses ve animasyon yok.
        this.viewerCount = label(this, VIEWER_TEXT.x, 0, '', VIEWER_TEXT.size, {
            head: true,
            origin: ORIGIN.leftMiddle
        });
        this.viewers = this.add.container(VIEWERS_X, MID_Y, [
            this.add.image(0, 0, 'eye').setOrigin(0, MIDDLE).setScale(EYE_SCALE),
            this.viewerCount
        ]);
        this.timeText = label(this, TIME_TEXT.x, TIME_TEXT.y, '', TIME_TEXT.size, {
            color: hex(MUTED),
            origin: ORIGIN.leftMiddle
        });
        const broadcaster = this.session.feedBroadcaster;
        const showViewers = () => {
            this.viewerCount.setText(String(broadcaster.viewers));
            this.viewers.setVisible(broadcaster.viewers > 0);
        };
        const stopViewerUpdates = broadcaster.subscribe(showViewers);
        showViewers();
        this.events.once('shutdown', stopViewerUpdates);
    }

    update() {
        const match = this.session.room.match;
        if (!match) return;
        this.timeText.setText(up(matchTimeText(this.session.matchEndsAt, Date.now())));
        const seen = JSON.stringify([
            match.round,
            match.phase,
            match.scores,
            match.races.map(r => [r.leg, r.runner, r.out, Math.round(r.progress * PROGRESS_STEPS)])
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
        this.keep(
            label(this, HEADER.x, HEADER.roundY, `Tur ${match.round}`, HEADER.roundSize, {
                head: true,
                origin: ORIGIN.leftMiddle
            })
        );
        this.keep(
            label(this, HEADER.x, HEADER.targetY, `Hedef ${match.targetScore} Sayı`, HEADER.targetSize, {
                color: hex(MUTED),
                origin: ORIGIN.leftMiddle
            })
        );

        // Kulvarlar: en fazla 4 Takım şeride eşit aralıkla sığar.
        const laneHeight = (STRIP_HEIGHT - LANES.margin) / match.races.length;
        const legs = match.games.length;
        const at = (step: number) => TRACK_LEFT + ((TRACK_RIGHT - TRACK_LEFT) * step) / legs;
        const icon = Math.min(ICON_MAX, Math.floor(laneHeight) - 2);
        const textSize = Math.min(TEXT_MAX, laneHeight);
        match.races.forEach((race, row) => {
            const y = LANES.top + laneHeight * row + laneHeight / 2;
            const color = teamColor(race.teamId);
            const mine = race.order.includes(this.session.myId);
            const name = teamName(room, race.teamId);
            const alpha = race.out ? OUT_ALPHA : 1;

            // Kendi Takımı ▶ ile ve altın renkle; Sayı Takımın renginde.
            this.keep(
                label(this, TEAM_X, y + 1, `${mine ? '▶ ' : ''}${name}`, textSize, {
                    origin: ORIGIN.leftMiddle,
                    color: hex(race.out ? MUTED : mine ? ACCENT : INK)
                })
            );
            this.keep(
                label(this, SCORE_X, y, String(match.scores[race.teamId]), textSize, {
                    head: true,
                    color: hex(color)
                }).setAlpha(alpha)
            );

            // Çizgi ve Etap noktaları. Çizginin sonu Turun bitişidir.
            this.keep(this.add.rectangle(TRACK_LEFT, y, TRACK_RIGHT - TRACK_LEFT, LINE_H, TRACK).setOrigin(0, MIDDLE));
            const position = at(Math.min(legs, race.leg + race.progress));
            this.keep(
                this.add
                    .rectangle(TRACK_LEFT, y, position - TRACK_LEFT, LINE_H, color)
                    .setOrigin(0, MIDDLE)
                    .setAlpha(alpha)
            );
            for (let step = 1; step <= legs; step++) {
                this.keep(
                    this.add
                        .rectangle(at(step), y, STEP_DOT, STEP_DOT, step <= race.leg ? color : TRACK)
                        .setStrokeStyle(2, INK)
                        .setAlpha(alpha)
                );
            }
            // Takımın yeri: o Etabı oynayan Oyuncunun Avatarı.
            const runner = playerById(room, race.runner);
            this.keep(avatar(this, position, y, runner?.avatar ?? 0, icon, color).setAlpha(alpha));
        });
        this.keep(
            label(this, FINISH_X, MID_Y, 'Bitiş', FINISH_SIZE, {
                head: true,
                color: hex(MUTED),
                origin: ORIGIN.leftMiddle
            })
        );
    }
}
