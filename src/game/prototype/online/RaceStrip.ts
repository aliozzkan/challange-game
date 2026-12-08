// PROTOTİP: Yarış şeridi. Oyuncu Mini Oyun oynarken ekranın üstünde duran ince şerit:
// her Takım bir kulvar, her nokta bir Etap. Oynayan Oyuncu göz ucuyla önde mi geride mi olduğunu görür.
//
// Bu ayrı bir sahne ve Mini Oyun sahnesiyle AYNI ANDA çalışır (Phaser birden fazla sahneyi üst üste çizebilir).
// Böylece hiçbir Mini Oyunun şeritten haberi olması gerekmez.

import { GameObjects, Scene } from 'phaser';
import { RoomSession } from './Room';
import { TEAM_COLORS } from './Lobby';

export const STRIP_HEIGHT = 88;   // şeridin yüksekliği; Mini Oyun bunun altına sığdırılır
const BACKGROUND = 0x12151d;
const TRACK_LEFT = 330;
const TRACK_RIGHT = 880;

export class RaceStrip extends Scene {
    private session!: RoomSession;
    private drawn: GameObjects.GameObject[] = [];
    private lastSeen = '';   // en son çizilen durumun özeti; değişmediyse yeniden çizmeyiz

    constructor () {
        super('RaceStrip');
    }

    init (data: { session: RoomSession }) {
        this.session = data.session;
        this.drawn = [];
        this.lastSeen = '';
    }

    create () {
        // Mini Oyun küçültülünce iki yanında boşluk kalır; onları ve şeridin zeminini koyu renkle kapatıyoruz.
        // +1: yuvarlama yüzünden oyunla yan dolgu arasında ince bir çizgi kalmasın.
        const side = Math.ceil((1024 - 1024 * ((768 - STRIP_HEIGHT) / 768)) / 2) + 1;
        this.add.rectangle(0, 0, 1024, STRIP_HEIGHT, BACKGROUND).setOrigin(0);
        this.add.rectangle(0, STRIP_HEIGHT, side, 768, BACKGROUND).setOrigin(0);
        this.add.rectangle(1024 - side, STRIP_HEIGHT, side, 768, BACKGROUND).setOrigin(0);
        this.add.rectangle(0, STRIP_HEIGHT - 2, 1024, 2, 0x3a4152).setOrigin(0);
    }

    update () {
        const match = this.session.room.match;
        if (!match) return;
        // Durumu kısa bir yazıya çevirip öncekiyle karşılaştırıyoruz: yalnızca değiştiyse yeniden çiz.
        const seen = JSON.stringify([match.round, match.phase, match.scores, match.races.map(r => [r.leg, r.runner, r.out, Math.round(r.progress * 100)])]);
        if (seen === this.lastSeen) return;
        this.lastSeen = seen;
        this.render();
    }

    private keep<T extends GameObjects.GameObject> (obj: T): T {
        this.drawn.push(obj);
        return obj;
    }

    private render () {
        this.drawn.forEach(obj => obj.destroy());
        this.drawn = [];

        const { match, teams } = this.session.room;
        if (!match) return;
        const label = (x: number, y: number, value: string, size: number, color = '#ffffff', font = 'Arial Black') =>
            this.keep(this.add.text(x, y, value, { fontFamily: font, fontSize: size, color }).setOrigin(0, 0.5));

        label(20, 30, `TUR ${match.round}`, 26);
        label(20, 60, `Hedef Sayı: ${match.targetScore}`, 15, '#aabbcc', 'Arial');

        // Kulvarlar: en fazla 4 Takım şeride eşit aralıkla sığar.
        const laneHeight = (STRIP_HEIGHT - 12) / match.races.length;
        const legs = match.games.length;
        match.races.forEach((race, row) => {
            const y = 6 + laneHeight * (row + 0.5);
            const color = TEAM_COLORS[race.teamId];
            const mine = race.order.includes(this.session.myId);
            const name = teams.find(t => t.id === race.teamId)?.name ?? '?';

            // Kendi Takımının kulvarı parlak, diğerleri soluk.
            label(170, y, `${mine ? '▶ ' : '   '}${name}`, 15, mine && !race.out ? '#ffffff' : '#8a93a6');
            label(280, y, String(match.scores[race.teamId]), 16, '#ffd166');

            // Çizgi ve Etap noktaları. Çizginin sonu Turun bitişidir.
            const at = (step: number) => TRACK_LEFT + ((TRACK_RIGHT - TRACK_LEFT) * step) / legs;
            this.keep(this.add.rectangle(TRACK_LEFT, y, TRACK_RIGHT - TRACK_LEFT, 4, 0x3a4152).setOrigin(0, 0.5));
            // Takımın yeri: biten Etaplar + oynanan Etabın içindeki ilerleme.
            const position = at(Math.min(legs, race.leg + race.progress));
            this.keep(this.add.rectangle(TRACK_LEFT, y, position - TRACK_LEFT, 4, color).setOrigin(0, 0.5).setAlpha(race.out ? 0.25 : mine ? 1 : 0.6));
            for (let step = 1; step <= legs; step++) {
                this.keep(this.add.circle(at(step), y, 6, step <= race.leg ? color : 0x3a4152).setAlpha(mine || step > race.leg ? 1 : 0.6));
            }
            this.keep(this.add.circle(position, y, 8, color).setStrokeStyle(2, 0xffffff).setAlpha(race.out ? 0.35 : 1));
        });
        label(TRACK_RIGHT + 16, STRIP_HEIGHT / 2 - 2, 'BİTİŞ', 14, '#aabbcc', 'Arial');
    }
}
