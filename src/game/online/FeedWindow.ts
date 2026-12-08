// Maç ekranındaki Canlı Yayın penceresi (.scratch/canli-yayin/issues/03).
//
// Yarış sırasında, oynamayan Oyuncuya Takımının (İzleyiciye seçtiği Takımın) o an oynayan Oyuncusunun Mini Oyununu
// gösterir. Kimin izlendiğine ve görüntüye session.feedViewer karar verir; bu sınıf yalnızca çizer.
//  - Başlık: Takım renginde şerit, görüntüsü gösterilen Oyuncunun Avatarı, adı ve Mini Oyunu.
//    İzleyici için Takım düğmeleri; herkes için kapatma düğmesi.
//  - Görüntü yoksa (bot oynuyor, bağlantı kuruluyor ya da kurulamadı) yedek görünüm: Avatar, Mini Oyun ve
//    ilerleme çubuğu. Hata mesajı yok.
//  - Canlı Yayın kapalıyken pencere yok; yerine küçük bir "Canlı Yayını aç" düğmesi.
// Pencere kalıcıdır: Maç ekranının yarış panosu her değişiklikte yeniden çizilir ama video her seferinde baştan
// açılmasın diye bu sınıf yalnızca kendi durumu değişince yeniden çizer.

import { GameObjects, Scene } from 'phaser';
import { gameName } from '../minigames/games.ts';
import { feedView, type FeedView } from './feed.ts';
import { isRunning } from './legs.ts';
import { FEED_WIDTH } from './FeedBroadcaster.ts';
import { STRIP_HEIGHT } from './RaceStrip.ts';
import type { RoomSession } from './Room.ts';
import type { Player } from './RoomState.ts';
import { isTeamOut, playerById, teamOf } from './roomLookup.ts';
import { up } from '../ui/format.ts';
import { hex, INK, MUTED, PANEL, teamColor, TRACK } from '../ui/palette.ts';
import { avatar, button, drawBox, label, ORIGIN } from '../ui/widgets.ts';
import { HEIGHT, WIDTH } from '../screen.ts';
import { BOX, SCREEN_BG } from '../minigames/colors.ts';

export type Rect = { x: number; y: number; w: number; h: number };

const FEED_HEAD = 40; // başlık şeridinin yüksekliği
const PAD = 8;
const RATIO = (HEIGHT - STRIP_HEIGHT) / WIDTH; // görüntünün en-boy oranı: yarış şeridi kırpılmış oyun ekranı
const FEED_MIN_VIDEO_H = 200; // görüntü bundan küçük olmasın
const FEED_MAX_VIDEO_W = FEED_WIDTH; // görüntü kendi boyutundan büyütülmez
const FEED_MIN_H = FEED_HEAD + FEED_MIN_VIDEO_H + 2 * PAD; // başlık + görüntü + kenarlar
const FEED_OPEN_H = 38; // Canlı Yayın kapalıyken yerinde duran "aç" düğmesinin yüksekliği
const OPEN_BUTTON_DEPTH = 5;
const REACTION_INSET = { x: 30, top: 60 } as const; // Tepkilerin uçtuğu yer, görüntünün kenarlarından
const HEAD_INSET = 4; // pencere çerçevesinin kalınlığı
const HEAD_AVATAR_MARGIN = 10;
// Başlık yazısı, düğmelerin soluna sığdığı kadar. charWidth: bu fontta harf başına yaklaşık piksel.
const TITLE = { gap: 6, size: 20, minChars: 6, charWidth: 11 } as const;
// İzleyicinin Takım düğmeleri: seçili olanın dışında açık renk bir halka, içinde siyah halka ve Takım rengi.
const TEAM_BUTTON = { top: 9, size: 24, step: 30, ring: 2 } as const;
// Sağ üstteki kapatma düğmesi; x'ler pencerenin sağından.
const CLOSE = { area: 40, labelRight: 22, size: 24, zoneRight: 38, zoneW: 32, zoneTop: 6, zoneBottom: 2 } as const;
// Yedek görünüm; oranlar görüntü alanının yüksekliğine (çubuğun genişliği genişliğine) göre.
const FALLBACK = {
    avatarY: 0.36,
    avatarH: 0.4,
    avatarMax: 84,
    gameY: 0.66,
    gameSize: 24,
    barY: 0.8,
    barW: 0.7,
    barH: 12,
    waitBottom: 14,
    waitSize: 16
} as const;

// Pencereye verilen alanın içinde görüntünün oranını koruyarak sığan pencere (ortalanmış).
function fitFeed(area: Rect): Rect {
    const videoH = Math.min(
        area.h - FEED_HEAD - 2 * PAD,
        (Math.min(area.w, FEED_MAX_VIDEO_W + 2 * PAD) - 2 * PAD) * RATIO
    );
    const w = Math.round(videoH / RATIO + 2 * PAD);
    const h = Math.round(videoH + FEED_HEAD + 2 * PAD);
    return { x: Math.round(area.x + (area.w - w) / 2), y: area.y, w, h };
}

type Keep = <T extends GameObjects.GameObject>(obj: T) => T;

export class FeedWindow {
    private rect: Rect | null = null;
    private key = '';
    private parts: GameObjects.GameObject[] = []; // çerçeve, başlık, düğmeler, yedek görünüm
    private bar: { fill: GameObjects.Rectangle; width: number } | null = null;
    private video: GameObjects.Video | null = null;
    private shownStream: MediaStream | null = null;
    private openButton: GameObjects.Container;

    /** @param openAt Canlı Yayın kapalıyken görünen "aç" düğmesinin ortası (x), üstü ve genişliği. */
    constructor(
        private readonly scene: Scene,
        private readonly session: RoomSession,
        openAt: { x: number; top: number; w: number }
    ) {
        this.openButton = button(
            scene,
            openAt.x,
            openAt.top + FEED_OPEN_H / 2,
            openAt.w,
            FEED_OPEN_H,
            up('▶ Canlı Yayını aç'),
            () => session.feedViewer.setOff(false),
            { size: 20 }
        )
            .setVisible(false)
            .setDepth(OPEN_BUTTON_DEPTH);
    }

    /**
     * Yarış panosunun sütunların üstünde pencereye ayırması gereken en az yükseklik: biri izleniyorsa pencere, Canlı
     * Yayın kapalıysa ve açılabilirse "aç" düğmesi, yoksa 0. Sütunlar yalnızca bu yer kalmıyorsa kısalır.
     */
    minHeight(): number {
        if (this.session.feedViewer.target !== null) return FEED_MIN_H;
        return this.offersOpen() ? FEED_OPEN_H : 0;
    }

    /**
     * Yarış panosu her çizildiğinde, sütunların üstünde kalan alanla çağrılır. Biri izleniyorsa pencere bu alana,
     * görüntünün oranını koruyarak ortalanır. Pencere yalnızca yarışta görünür (feedView); başka aşamada alan
     * yok sayılır.
     */
    layout(area: Rect) {
        this.rect = this.session.feedViewer.target !== null ? fitFeed(area) : null;
    }

    /** Görüntünün ortası ve genişliği: Tepkiler pencerenin üstünde de uçuşsun diye. Pencere yoksa null. */
    reactionSpot(): { x: number; y: number } | null {
        if (!this.rect || !this.session.feedViewer.target) return null;
        return {
            x: this.rect.x + PAD + REACTION_INSET.x + Math.random() * (this.rect.w - 2 * PAD - 2 * REACTION_INSET.x),
            y: this.rect.y + FEED_HEAD + REACTION_INSET.top
        };
    }

    // Canlı Yayın kapalı ve açılsa bir şey gösterecek mi (yarış sürüyor, bu Oyuncu oynamıyor, Takımı elenmemiş)?
    // Öyleyse pencere yerine "aç" düğmesi durur.
    private offersOpen(): boolean {
        const { feedViewer, room, myId } = this.session;
        const me = playerById(room, myId);
        const myTeamOut = isTeamOut(room.match, teamOf(room, myId));
        return room.match?.phase === 'racing' && feedViewer.off && !isRunning(room.match, myId) && !myTeamOut && !!me;
    }

    /** Her karede çağrılır. Ucuzdur: yalnızca durum değişince yeniden çizer. */
    update() {
        const { feedViewer, room, myId } = this.session;
        const view = this.rect ? feedView(room, myId, feedViewer) : null;

        this.openButton.setVisible(this.offersOpen());

        const key = JSON.stringify([
            this.rect,
            view?.teamId,
            view?.runner,
            view?.live,
            view?.gameKey,
            view?.stream,
            view?.teams
        ]);
        if (key !== this.key) {
            this.key = key;
            this.redraw(view);
        }
        this.showStream(view ? feedViewer.stream : null);
        if (this.bar && view) this.bar.fill.setSize(Math.max(0, this.bar.width * view.progress), this.bar.fill.height);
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
        const player = playerById(this.session.room, view.runner);

        add(drawBox(scene.add.graphics(), x, y, w, h, { fill: INK, shadow: 6 }));
        const headMidY = y + (HEAD_INSET + FEED_HEAD) / 2;
        add(
            scene.add
                .rectangle(x + HEAD_INSET, y + HEAD_INSET, w - 2 * HEAD_INSET, FEED_HEAD - HEAD_INSET, color)
                .setOrigin(0)
        );
        const avatarSize = FEED_HEAD - HEAD_AVATAR_MARGIN;
        add(avatar(scene, x + HEAD_INSET + FEED_HEAD / 2, headMidY, player?.avatar ?? 0, avatarSize, INK));
        const buttons = view.teams.length * TEAM_BUTTON.step + CLOSE.area;
        // Uzun başlık düğmelerin altına taşmasın. Sığmazsa önce "CANLI ·" düşer, o da yetmezse sondan kısaltılır.
        const fits = Math.max(TITLE.minChars, Math.floor((w - FEED_HEAD - 2 * TITLE.gap - buttons) / TITLE.charWidth));
        const runner = `${player?.name ?? '?'} · ${gameName(view.gameKey)}`;
        const full = `CANLI · ${runner}`;
        const title = full.length <= fits ? full : runner.length <= fits ? runner : `${runner.slice(0, fits - 1)}…`;
        add(
            label(scene, x + FEED_HEAD + TITLE.gap, headMidY, up(title), TITLE.size, {
                head: true,
                color: hex(PANEL),
                origin: ORIGIN.leftMiddle
            })
        );

        // İzleyici: Takım düğmeleri. Seçili olanın dışında açık renk bir çerçeve var (başlık da onun renginde).
        const firstButtonX = x + w - CLOSE.area - view.teams.length * TEAM_BUTTON.step;
        const buttonY = y + TEAM_BUTTON.top;
        const { size } = TEAM_BUTTON;
        view.teams.forEach((teamId, i) => {
            const bx = firstButtonX + i * TEAM_BUTTON.step;
            const g = add(scene.add.graphics());
            const square = (fill: number, inset: number) =>
                g.fillStyle(fill).fillRect(bx + inset, buttonY + inset, size - 2 * inset, size - 2 * inset);
            if (teamId === view.teamId) square(PANEL, 0);
            square(INK, TEAM_BUTTON.ring);
            square(teamColor(teamId), 2 * TEAM_BUTTON.ring);
            const zone = add(
                scene.add.zone(bx, buttonY, size, size).setOrigin(0).setInteractive({ useHandCursor: true })
            );
            zone.on('pointerdown', () => this.session.feedViewer.chooseTeam(teamId));
        });
        const close = add(
            label(scene, x + w - CLOSE.labelRight, headMidY, '✕', CLOSE.size, { head: true, color: hex(PANEL) })
        );
        const closeZone = add(
            scene.add
                .zone(
                    x + w - CLOSE.zoneRight,
                    y + CLOSE.zoneTop,
                    CLOSE.zoneW,
                    FEED_HEAD - CLOSE.zoneTop - CLOSE.zoneBottom
                )
                .setOrigin(0)
                .setInteractive({ useHandCursor: true })
        );
        closeZone.on('pointerover', () => close.setColor(hex(TRACK)));
        closeZone.on('pointerout', () => close.setColor(hex(PANEL)));
        closeZone.on('pointerdown', () => this.session.feedViewer.setOff(true));

        if (view.stream) return;
        this.drawFallback(add, view, player, color);
    }

    // Görüntü yokken: bot oynuyor, bağlantı kuruluyor ya da kurulamadı.
    private drawFallback(add: Keep, view: FeedView, player: Player | undefined, color: number) {
        const scene = this.scene;
        const body = this.videoArea();
        const yAt = (share: number) => body.y + body.h * share;
        add(scene.add.rectangle(body.x, body.y, body.w, body.h, SCREEN_BG).setOrigin(0));
        const cx = body.x + body.w / 2;
        const avatarSize = Math.min(FALLBACK.avatarMax, body.h * FALLBACK.avatarH);
        add(avatar(scene, cx, yAt(FALLBACK.avatarY), player?.avatar ?? 0, avatarSize, color));
        const game = up(gameName(view.gameKey));
        add(label(scene, cx, yAt(FALLBACK.gameY), game, FALLBACK.gameSize, { head: true, color: hex(PANEL) }));
        const width = body.w * FALLBACK.barW;
        const barX = cx - width / 2;
        add(scene.add.rectangle(barX, yAt(FALLBACK.barY), width, FALLBACK.barH, BOX).setOrigin(0));
        const fill = add(scene.add.rectangle(barX, yAt(FALLBACK.barY), 0, FALLBACK.barH, color).setOrigin(0));
        this.bar = { fill, width };
        // Bot oynuyorsa görüntü hiç gelmeyecek; beklendiği yazılmaz.
        if (view.live) {
            const waitY = body.y + body.h - FALLBACK.waitBottom;
            add(label(scene, cx, waitY, 'Görüntü bekleniyor…', FALLBACK.waitSize, { color: hex(MUTED) }));
        }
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
