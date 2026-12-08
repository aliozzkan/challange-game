// PROTOTİP: Maç ekranında Maç sonu: kişiye özel sonuç bantta, podyum ve Etap Kralı. Nihai Sayılar soldaki Skor
// Tablosunda. Geri Bildirim düğmesi yalnızca burada görünür; yarış sırasında dikkat dağıtmasın.

import type { MatchSnapshot } from './MatchState.ts';
import { gameName } from '../picker/games.ts';
import { feedbackButton, openMatchFeedback } from './Feedback.ts';
import type { MatchScreenMemory } from './MatchScreenMemory.ts';
import type { StageCanvas, StageView } from './StageView.ts';
import { short } from './matchCards.ts';
import { matchOverSummary } from './matchText.ts';
import { AREA_MID } from './matchLayout.ts';
import { matchTeamIds, playerById, teamName } from './roomLookup.ts';
import { podium } from './standings.ts';
import { GOOD, hex, HOVER, MUTED, PANEL, teamColor } from '../../ui/palette.ts';
import { avatar, box, button, drawBox, label } from '../../ui/widgets.ts';

const FEEDBACK_AFTER_MS = 4000; // Maç sonu Geri Bildirimi kutlamanın üstüne binmesin
// Sağ üst bandın üstüne binmesin diye sol altta, ses düğmesinin üstünde.
const FEEDBACK_AT = { x: 110, y: 700 };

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
        const title = this.canvas.band(headline, color, { head: true, size: 48 });
        scene.tweens.add({ targets: title, scale: { from: 2, to: 1 }, duration: 450, ease: 'Back.easeOut' });
        this.canvas.keep(label(scene, AREA_MID, 108, detail, 26));

        this.drawPodium(match);
        this.drawLegKing(match, AREA_MID - 214, 512);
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
                button(scene, AREA_MID, 672, 280, 48, 'Lobiye dön', () => owner.endMatch(), {
                    fill: GOOD,
                    color: hex(PANEL),
                    size: 24
                })
            );
        } else {
            this.canvas.keep(
                label(scene, AREA_MID, 672, 'Oda Sahibi Lobiye dönünce yeni Maç kurulabilir.', 24, {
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
            { x: AREA_MID - 170, h: 105 },
            { x: AREA_MID + 170, h: 72 }
        ];
        const base = 448;
        const ids = podium(match, matchTeamIds(room)).slice(0, places.length);
        ids.forEach((teamId, place) => {
            const { x, h } = places[place];
            const color = teamColor(teamId);
            canvas.keep(drawBox(scene.add.graphics(), x - 66, base - h, 132, h, { fill: color }));
            canvas.keep(
                label(scene, x, base - h / 2, String(place + 1), 56, { head: true, shadow: true, color: hex(PANEL) })
            );
            canvas.keep(
                label(scene, x, base + 26, `${teamName(room, teamId)}  ${match.scores[teamId]}`, 22, { head: true })
            );
            const members = room.players.filter(p => p.teamId === teamId);
            members.forEach((player, i) => {
                const ax = x - 44 + (i % 3) * 44;
                const ay = base - h - 26 - Math.floor(i / 3) * 44;
                const face = canvas.keep(avatar(scene, ax, ay, player.avatar, 40, color));
                canvas.spots.set(player.id, { x: ax, y: ay - 20 });
                if (teamId === match.winner)
                    scene.tweens.add({
                        targets: face,
                        y: ay - 10,
                        duration: 300,
                        delay: i * 90,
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
        canvas.keep(box(scene, x, y, 428, 112, { fill: HOVER }));
        canvas.keep(scene.add.image(x + 44, y + 56, 'crown').setScale(3));
        canvas.keep(label(scene, x + 88, y + 26, 'Etap Kralı', 22, { head: true, origin: [0, 0.5] }));
        canvas.keep(
            label(scene, x + 414, y + 26, `${king.firsts} birincilik`, 22, { origin: [1, 0.5], color: hex(MUTED) })
        );
        // Berabere kalanların hepsi Etap Kralıdır. Üçten fazlaysa adlar sığmaz, yalnızca Avatarlar gösterilir.
        const withNames = king.players.length <= 3;
        king.players.forEach((id, i) => {
            const player = playerById(canvas.session.room, id);
            const px = x + 88 + i * (withNames ? 112 : 42);
            canvas.keep(avatar(scene, px + 18, y + 74, player?.avatar ?? 0, 36, teamColor(player?.teamId)));
            if (withNames)
                canvas.keep(
                    label(scene, px + 42, y + 74, short(player?.name ?? '(ayrıldı)', 7), 22, { origin: [0, 0.5] })
                );
            if (player) canvas.spots.set(id, { x: px + 18, y: y + 56 });
        });
    }
}
