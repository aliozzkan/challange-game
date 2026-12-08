// Maç ekranında Maç sonu: kişiye özel sonuç bantta, podyum ve Etap Kralı. Nihai Sayılar soldaki Skor
// Tablosunda. Geri Bildirim düğmesi yalnızca burada görünür; yarış sırasında dikkat dağıtmasın.

import type { MatchSnapshot } from './MatchState.ts';
import { gameName } from '../minigames/games.ts';
import { feedbackButton, openMatchFeedback } from './Feedback.ts';
import type { MatchScreenMemory } from './MatchScreenMemory.ts';
import type { StageCanvas, StageView } from './StageView.ts';
import { matchOverSummary } from './matchText.ts';
import { AREA_MID } from './matchLayout.ts';
import { matchTeamIds, playerById, playerName, teamName } from './roomLookup.ts';
import { podium } from './standings.ts';
import { truncate } from '../ui/format.ts';
import { GOOD, hex, HOVER, MUTED, PANEL, teamColor } from '../ui/palette.ts';
import { avatar, box, button, drawBox, label, ORIGIN } from '../ui/widgets.ts';

const FEEDBACK_AFTER_MS = 4000; // Maç sonu Geri Bildirimi kutlamanın üstüne binmesin
// Sağ üst bandın üstüne binmesin diye sol altta, ses düğmesinin üstünde.
const FEEDBACK_AT = { x: 110, y: 700 };
// Bantta ZAFER / MAĞLUBİYET: büyükten küçülerek gelir.
const HEADLINE = { size: 48, popFromScale: 2, popMs: 450 } as const;
const DETAIL = { y: 108, size: 26 } as const;
const NEXT = { y: 672, w: 280, h: 48, size: 24 } as const;
// Podyum; base: basamakların alt kenarı.
const PODIUM = {
    spacing: 170,
    base: 448,
    w: 132,
    numberSize: 56,
    nameGap: 26,
    nameSize: 22,
    perRow: 3,
    avatarGap: 44,
    avatarAbove: 26,
    avatarSize: 40,
    cheerJump: 10,
    cheerMs: 300,
    cheerStaggerMs: 90
} as const;
// Etap Kralı kutusu; x'ler ve y'ler kutunun sol üst köşesinden.
const KING = {
    y: 512,
    w: 428,
    h: 112,
    crownX: 44,
    crownScale: 3,
    textX: 88,
    titleY: 26,
    rightPad: 14,
    textSize: 22,
    maxNamed: 3,
    namedGap: 112,
    avatarGap: 42,
    avatarX: 18,
    avatarY: 74,
    avatarSize: 36,
    nameX: 42,
    nameChars: 7
} as const;

export class MatchOverView implements StageView {
    readonly redrawsOnChange = false;
    readonly addsRoundPoints = false;

    constructor(
        private readonly canvas: StageCanvas,
        private readonly memory: MatchScreenMemory
    ) {}

    title() {
        return 'Maç sonu';
    }

    draw(match: MatchSnapshot) {
        const { scene, session } = this.canvas;
        const { headline, detail, color } = matchOverSummary(session.room, session.myId);
        const title = this.canvas.band(headline, color, { head: true, size: HEADLINE.size });
        scene.tweens.add({
            targets: title,
            scale: { from: HEADLINE.popFromScale, to: 1 },
            duration: HEADLINE.popMs,
            ease: 'Back.easeOut'
        });
        this.canvas.keep(label(scene, AREA_MID, DETAIL.y, detail, DETAIL.size));

        this.drawPodium(match);
        this.drawLegKing(match, AREA_MID - KING.w / 2, KING.y);
        this.drawNext();
        feedbackButton(scene, () => ({ room: session.room.id, match: session.room.match?.id })).setPosition(
            FEEDBACK_AT.x,
            FEEDBACK_AT.y
        );
        this.askFeedback(match);
    }

    private drawNext() {
        const { scene, session } = this.canvas;
        const owner = session.owner;
        if (owner) {
            this.canvas.keep(
                button(scene, AREA_MID, NEXT.y, NEXT.w, NEXT.h, 'Lobiye dön', () => owner.endMatch(), {
                    fill: GOOD,
                    color: hex(PANEL),
                    size: NEXT.size
                })
            );
        } else {
            this.canvas.keep(
                label(scene, AREA_MID, NEXT.y, 'Oda Sahibi Lobiye dönünce yeni Maç kurulabilir.', NEXT.size, {
                    color: hex(MUTED)
                })
            );
        }
    }

    // Geri Bildirim penceresi kutlamanın üstüne hemen binmesin. Oda Sahibi bu arada Lobiye dönse de sorulur;
    // Oyuncu bu arada Odadan ayrıldıysa (Giriş ekranı) sorulmaz.
    private askFeedback(match: MatchSnapshot) {
        const games = this.memory.takeFeedbackGames(match.id);
        if (!games) return;
        const { session } = this.canvas;
        const scenes = this.canvas.scene.game.scene;
        setTimeout(() => {
            const newMatchStarted = session.room.match && session.room.match.id !== match.id;
            if (newMatchStarted) return;
            if (scenes.isActive('Home')) return;
            openMatchFeedback(
                { room: session.room.id, match: match.id },
                games.map(key => ({ key, name: gameName(key) }))
            );
        }, FEEDBACK_AFTER_MS);
    }

    // Podyum: ilk üç Takım, üstlerinde üyelerinin Avatarları. Birinci ortada ve en yüksekte.
    private drawPodium(match: MatchSnapshot) {
        const { canvas } = this;
        const { scene } = canvas;
        const room = canvas.session.room;
        const places = [
            { x: AREA_MID, h: 150 },
            { x: AREA_MID - PODIUM.spacing, h: 105 },
            { x: AREA_MID + PODIUM.spacing, h: 72 }
        ];
        const base = PODIUM.base;
        const ids = podium(match, matchTeamIds(room)).slice(0, places.length);
        ids.forEach((teamId, place) => {
            const { x, h } = places[place];
            const color = teamColor(teamId);
            canvas.keep(drawBox(scene.add.graphics(), x - PODIUM.w / 2, base - h, PODIUM.w, h, { fill: color }));
            canvas.keep(
                label(scene, x, base - h / 2, String(place + 1), PODIUM.numberSize, {
                    head: true,
                    shadow: true,
                    color: hex(PANEL)
                })
            );
            const name = `${teamName(room, teamId)}  ${match.scores[teamId]}`;
            canvas.keep(label(scene, x, base + PODIUM.nameGap, name, PODIUM.nameSize, { head: true }));
            const members = room.players.filter(p => p.teamId === teamId);
            members.forEach((player, i) => {
                const { perRow, avatarGap: gap, avatarSize: size } = PODIUM;
                const ax = x - gap + (i % perRow) * gap;
                const ay = base - h - PODIUM.avatarAbove - Math.floor(i / perRow) * gap;
                const face = canvas.keep(avatar(scene, ax, ay, player.avatar, size, color));
                canvas.spots.set(player.id, { x: ax, y: ay - size / 2 });
                if (teamId === match.winner)
                    scene.tweens.add({
                        targets: face,
                        y: ay - PODIUM.cheerJump,
                        duration: PODIUM.cheerMs,
                        delay: i * PODIUM.cheerStaggerMs,
                        yoyo: true,
                        repeat: -1,
                        ease: 'Quad.easeOut'
                    });
            });
        });
    }

    // Etap Kralı: Maçta en çok Etap Sonucu birinciliği alan Oyuncu(lar). Birincilik yoksa gösterilmez. x, y sol üst
    // köşe.
    private drawLegKing(match: MatchSnapshot, x: number, y: number) {
        const king = match.legKing;
        if (!king) return;
        const { canvas } = this;
        const { scene } = canvas;
        canvas.keep(box(scene, x, y, KING.w, KING.h, { fill: HOVER }));
        canvas.keep(scene.add.image(x + KING.crownX, y + KING.h / 2, 'crown').setScale(KING.crownScale));
        const titleY = y + KING.titleY;
        canvas.keep(
            label(scene, x + KING.textX, titleY, 'Etap Kralı', KING.textSize, { head: true, origin: ORIGIN.leftMiddle })
        );
        canvas.keep(
            label(scene, x + KING.w - KING.rightPad, titleY, `${king.firsts} birincilik`, KING.textSize, {
                origin: ORIGIN.rightMiddle,
                color: hex(MUTED)
            })
        );
        // Berabere kalanların hepsi Etap Kralıdır. Üçten fazlaysa adlar sığmaz, yalnızca Avatarlar gösterilir.
        const withNames = king.players.length <= KING.maxNamed;
        const avatarY = y + KING.avatarY;
        king.players.forEach((id, i) => {
            const player = playerById(canvas.session.room, id);
            const px = x + KING.textX + i * (withNames ? KING.namedGap : KING.avatarGap);
            const ax = px + KING.avatarX;
            canvas.keep(avatar(scene, ax, avatarY, player?.avatar ?? 0, KING.avatarSize, teamColor(player?.teamId)));
            if (withNames) {
                const name = truncate(playerName(canvas.session.room, id), KING.nameChars);
                canvas.keep(label(scene, px + KING.nameX, avatarY, name, KING.textSize, { origin: ORIGIN.leftMiddle }));
            }
            if (player) canvas.spots.set(id, { x: ax, y: avatarY - KING.avatarSize / 2 });
        });
    }
}
