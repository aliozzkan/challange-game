// PROTOTİP: Maç ekranındaki Canlı Yayın penceresi (.scratch/canli-yayin/issues/03).
//
// Yarış sırasında, oynamayan Oyuncuya Takımının (İzleyiciye seçtiği Takımın) o an oynayan Oyuncusunun Mini Oyununu
// gösterir. Kimin izlendiğine ve görüntüye session.feed (LiveFeed) karar verir; bu sınıf yalnızca çizer.
//  - Başlık: Takım renginde şerit, görüntüsü gösterilen Oyuncunun Avatarı, adı ve Mini Oyunu.
//    İzleyici için Takım düğmeleri; herkes için kapatma düğmesi.
//  - Görüntü yoksa (bot oynuyor, bağlantı kuruluyor ya da kurulamadı) yedek görünüm: Avatar, Mini Oyun ve
//    ilerleme çubuğu. Hata mesajı yok.
//  - Canlı Yayın kapalıyken pencere yok; yerine küçük bir "Canlı Yayını aç" düğmesi.
// Pencere kalıcıdır: Maç ekranının yarış panosu her değişiklikte yeniden çizilir ama video her seferinde baştan
// açılmasın diye bu sınıf yalnızca kendi durumu değişince yeniden çizer.

import { GameObjects, Scene } from 'phaser';
import { gameName } from '../picker/games.ts';
import { isRunning } from './legs.ts';
import type { RoomSession } from './Room.ts';
import type { Player } from './RoomState.ts';
import { up } from '../../ui/format.ts';
import { hex, INK, MUTED, PANEL, teamColor, TRACK } from '../../ui/palette.ts';
import { avatar, button, drawBox, label } from '../../ui/widgets.ts';

export type Rect = { x: number; y: number; w: number; h: number };

const FEED_HEAD = 40; // başlık şeridinin yüksekliği
const PAD = 8;
const RATIO = 340 / 512; // görüntünün en-boy oranı (LiveFeed: 512 piksel genişlik, şerit kırpılmış)
const FEED_MIN_VIDEO_H = 200; // görüntü bundan küçük olmasın
const FEED_MAX_VIDEO_W = 512; // görüntü kendi boyutundan büyütülmez
/** Başlık + görüntü + kenarlar. */
export const FEED_MIN_H = FEED_HEAD + FEED_MIN_VIDEO_H + 2 * PAD;
/** Canlı Yayın kapalıyken yerinde duran "aç" düğmesinin yüksekliği */
export const FEED_OPEN_H = 38;

/** Pencereye verilen alanın içinde görüntünün oranını koruyarak sığan pencere (ortalanmış). */
export function fitFeed(area: Rect): Rect {
    const videoH = Math.min(
        area.h - FEED_HEAD - 2 * PAD,
        (Math.min(area.w, FEED_MAX_VIDEO_W + 2 * PAD) - 2 * PAD) * RATIO
    );
    const w = Math.round(videoH / RATIO + 2 * PAD);
    const h = Math.round(videoH + FEED_HEAD + 2 * PAD);
    return { x: Math.round(area.x + (area.w - w) / 2), y: area.y, w, h };
}

type FeedView = { teamId: number; runner: string; game: string; live: boolean; stream: boolean; teams: number[] };
type Keep = <T extends GameObjects.GameObject>(obj: T) => T;

const SCREEN = 0x1b1f2a; // yedek görünümün zemini: Mini Oyun ekranının rengi
const BAR_EMPTY = 0x3a4152; // yedek görünümdeki ilerleme çubuğunun boş kısmı

export class FeedWindow {
    private rect: Rect | null = null;
    private key = '';
    private parts: GameObjects.GameObject[] = []; // çerçeve, başlık, düğmeler, yedek görünüm
    private bar: { fill: GameObjects.Rectangle; width: number } | null = null;
    private video: GameObjects.Video | null = null;
    private shownStream: MediaStream | null = null;
    private openButton: GameObjects.Container;

    /** @param openAt Canlı Yayın kapalıyken görünen "aç" düğmesinin ortası ve genişliği. */
    constructor(
        private readonly scene: Scene,
        private readonly session: RoomSession,
        openAt: { x: number; y: number; w: number }
    ) {
        this.openButton = button(
            scene,
            openAt.x,
            openAt.y,
            openAt.w,
            FEED_OPEN_H,
            up('▶ Canlı Yayını aç'),
            () => session.feed.setOff(false),
            { size: 20 }
        )
            .setVisible(false)
            .setDepth(5);
    }

    /**
     * Yarış panosu her çizildiğinde çağrılır.
     * @param rect Pencerenin yeri; null ise pencere yok.
     */
    place(rect: Rect | null) {
        this.rect = rect;
    }

    /** Görüntünün ortası ve genişliği: Tepkiler pencerenin üstünde de uçuşsun diye. Pencere yoksa null. */
    reactionSpot(): { x: number; y: number } | null {
        if (!this.rect || !this.session.feed.target) return null;
        return {
            x: this.rect.x + PAD + 30 + Math.random() * (this.rect.w - 2 * PAD - 60),
            y: this.rect.y + FEED_HEAD + 60
        };
    }

    /**
     * Canlı Yayın kapalı ve açılsa bir şey gösterecek mi (yarış sürüyor, bu Oyuncu oynamıyor, Takımı elenmemiş)?
     * Öyleyse pencere yerine "aç" düğmesi durur.
     */
    offersOpen(): boolean {
        const { feed, room, myId } = this.session;
        const me = room.players.find(p => p.id === myId);
        const myTeamOut = room.match?.races.find(r => r.teamId === me?.teamId)?.out === true;
        return room.match?.phase === 'racing' && feed.off && !isRunning(room.match, myId) && !myTeamOut && !!me;
    }

    /** Her karede çağrılır. Ucuzdur: yalnızca durum değişince yeniden çizer. */
    update() {
        const { feed, room, myId } = this.session;
        const match = room.match;
        const target = this.rect && match?.phase === 'racing' ? feed.target : null;
        const me = room.players.find(p => p.id === myId);
        const race = match?.races.find(r => r.teamId === target?.teamId);
        // Devirde, yenisi gelene kadar eski oynayanın görüntüsü (Etap Sonucu kartı) gösterilir; başlık da onu yazar.
        const shown = feed.streamFrom ?? target?.runner;
        const leg = race ? race.leg - (shown !== target?.runner ? 1 : 0) : 0;
        const stream = target ? feed.stream : null;
        const spectator = me?.teamId === null;
        const teams = spectator ? (match?.races.filter(r => !r.out).map(r => r.teamId) ?? []) : [];

        this.openButton.setVisible(this.offersOpen());

        const key = JSON.stringify([
            this.rect,
            target?.teamId,
            shown,
            target?.live,
            match?.games[leg],
            !!stream,
            teams
        ]);
        if (key !== this.key) {
            this.key = key;
            this.redraw(
                target
                    ? {
                          teamId: target.teamId,
                          runner: shown!,
                          game: gameName(match?.games[leg]),
                          live: target.live,
                          stream: !!stream,
                          teams
                      }
                    : null
            );
        }
        this.showStream(stream);
        if (this.bar && race)
            this.bar.fill.setSize(
                Math.max(0, this.bar.width * (shown === target?.runner ? race.progress : 1)),
                this.bar.fill.height
            );
    }

    private redraw(view: FeedView | null) {
        this.parts.forEach(obj => obj.destroy());
        this.parts = [];
        this.bar = null;
        if (!view || !this.rect) return;
        const { x, y, w, h } = this.rect;
        const scene = this.scene;
        const add = <T extends GameObjects.GameObject>(obj: T): T => {
            this.parts.push(obj);
            (obj as unknown as GameObjects.Components.Depth).setDepth?.(1);
            return obj;
        };
        const color = teamColor(view.teamId);
        const player = this.session.room.players.find(p => p.id === view.runner);

        add(drawBox(scene.add.graphics(), x, y, w, h, { fill: INK, shadow: 6 }));
        add(scene.add.rectangle(x + 4, y + 4, w - 8, FEED_HEAD - 4, color).setOrigin(0));
        add(avatar(scene, x + 4 + FEED_HEAD / 2, y + 2 + FEED_HEAD / 2, player?.avatar ?? 0, FEED_HEAD - 10, INK));
        const buttons = view.teams.length * 30 + 40;
        // Uzun başlık düğmelerin altına taşmasın (bu fontta harf başına ~11 piksel). Sığmazsa önce "CANLI ·" düşer,
        // o da yetmezse sondan kısaltılır.
        const fits = Math.max(6, Math.floor((w - FEED_HEAD - 12 - buttons) / 11));
        const runner = `${player?.name ?? '?'} · ${view.game}`;
        const full = `CANLI · ${runner}`;
        const title = full.length <= fits ? full : runner.length <= fits ? runner : `${runner.slice(0, fits - 1)}…`;
        add(
            label(scene, x + FEED_HEAD + 6, y + 2 + FEED_HEAD / 2, up(title), 20, {
                head: true,
                color: hex(PANEL),
                origin: [0, 0.5]
            })
        );

        // İzleyici: Takım düğmeleri. Seçili olanın dışında açık renk bir çerçeve var (başlık da onun renginde).
        let bx = x + w - 40 - view.teams.length * 30;
        view.teams.forEach(teamId => {
            const g = add(scene.add.graphics());
            if (teamId === view.teamId) g.fillStyle(PANEL).fillRect(bx, y + 9, 24, 24);
            g.fillStyle(INK).fillRect(bx + 2, y + 11, 20, 20);
            g.fillStyle(teamColor(teamId)).fillRect(bx + 4, y + 13, 16, 16);
            const zone = add(
                scene.add
                    .zone(bx, y + 9, 24, 24)
                    .setOrigin(0)
                    .setInteractive({ useHandCursor: true })
            );
            zone.on('pointerdown', () => this.session.feed.chooseTeam(teamId));
            bx += 30;
        });
        const close = add(label(scene, x + w - 22, y + 2 + FEED_HEAD / 2, '✕', 24, { head: true, color: hex(PANEL) }));
        const closeZone = add(
            scene.add
                .zone(x + w - 38, y + 6, 32, FEED_HEAD - 8)
                .setOrigin(0)
                .setInteractive({ useHandCursor: true })
        );
        closeZone.on('pointerover', () => close.setColor(hex(TRACK)));
        closeZone.on('pointerout', () => close.setColor(hex(PANEL)));
        closeZone.on('pointerdown', () => this.session.feed.setOff(true));

        if (view.stream) return;
        this.drawFallback(add, view, player, color);
    }

    // Görüntü yokken: bot oynuyor, bağlantı kuruluyor ya da kurulamadı.
    private drawFallback(add: Keep, view: FeedView, player: Player | undefined, color: number) {
        const scene = this.scene;
        const body = this.videoArea();
        add(scene.add.rectangle(body.x, body.y, body.w, body.h, SCREEN).setOrigin(0));
        const cx = body.x + body.w / 2;
        add(avatar(scene, cx, body.y + body.h * 0.36, player?.avatar ?? 0, Math.min(84, body.h * 0.4), color));
        add(label(scene, cx, body.y + body.h * 0.66, up(view.game), 24, { head: true, color: hex(PANEL) }));
        const width = body.w * 0.7;
        add(scene.add.rectangle(cx - width / 2, body.y + body.h * 0.8, width, 12, BAR_EMPTY).setOrigin(0));
        const fill = add(scene.add.rectangle(cx - width / 2, body.y + body.h * 0.8, 0, 12, color).setOrigin(0));
        this.bar = { fill, width };
        // Bot oynuyorsa görüntü hiç gelmeyecek; beklendiği yazılmaz.
        if (view.live) add(label(scene, cx, body.y + body.h - 14, 'Görüntü bekleniyor…', 16, { color: hex(MUTED) }));
    }

    private videoArea(): Rect {
        const { x, y, w, h } = this.rect!;
        return { x: x + PAD, y: y + FEED_HEAD + PAD, w: w - 2 * PAD, h: h - FEED_HEAD - 2 * PAD };
    }

    private showStream(stream: MediaStream | null) {
        if (stream !== this.shownStream) {
            this.shownStream = stream;
            if (stream) {
                this.video ??= this.scene.add.video(0, 0).setDepth(2);
                this.video.loadMediaStream(stream, true);
                this.video.play();
            } else {
                this.video?.stop();
            }
        }
        if (!this.video) return;
        const visible = !!stream && !!this.rect && this.video.width > 1;
        this.video.setVisible(visible);
        if (!visible) return;
        const body = this.videoArea();
        this.video.setPosition(body.x + body.w / 2, body.y + body.h / 2).setDisplaySize(body.w, body.h);
    }

    destroy() {
        this.parts.forEach(obj => obj.destroy());
        this.parts = [];
        this.video?.destroy();
        this.video = null;
        this.openButton.destroy();
    }
}
