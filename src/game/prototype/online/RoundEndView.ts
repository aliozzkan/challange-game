// PROTOTİP: Maç ekranında Tur Sonu: Turu alan Takım bantta, altında son Etabı bitiren Oyuncu, en altta sırada ne
// olduğu. Kazanılan Sayı soldaki Skor Tablosuna eklenir (MatchBoard). Maç Hedef Sayıyla bittiyse aynı ekran Final
// Turu olarak Maç sonundan önce gösterilir.

import { ROUND_END_MS, ROUND_INTRO_MS, type MatchSnapshot } from './MatchState.ts';
import type { BreakSpec } from './BreakBar.ts';
import { roundTitle, type StageCanvas, type StageView } from './StageView.ts';
import { AREA_MID, AREA_W, AREA_X } from './matchLayout.ts';
import { playerById, teamName, teamOf } from './roomLookup.ts';
import { seconds } from '../../ui/format.ts';
import { hex, MUTED, teamColor } from '../../ui/palette.ts';
import { avatar, box, label } from '../../ui/widgets.ts';

const NEXT_Y = 420;

export class RoundOverView implements StageView {
    readonly redrawsOnChange = false;
    readonly addsRoundPoints = true;

    constructor(private readonly canvas: StageCanvas) {}

    title(match: MatchSnapshot) {
        return roundTitle(match);
    }

    breakBar(match: MatchSnapshot): BreakSpec {
        return { label: `Sıradaki Tur: ${match.round + 1}`, total: ROUND_END_MS + ROUND_INTRO_MS };
    }

    draw(match: MatchSnapshot) {
        drawRoundWinner(this.canvas, match);
        drawNext(this.canvas, `Sırada Tur ${match.round + 1}: Etap sırası birazdan burada`);
    }
}

/** Maçın son Turunun Tur Sonu; süre dolunca Maç sonu açılır. */
export class FinalRoundView implements StageView {
    readonly redrawsOnChange = false;
    readonly addsRoundPoints = true;

    constructor(private readonly canvas: StageCanvas) {}

    title(match: MatchSnapshot) {
        return roundTitle(match);
    }

    breakBar(): BreakSpec {
        return { label: 'Maç sonucu', total: ROUND_END_MS };
    }

    draw(match: MatchSnapshot) {
        drawRoundWinner(this.canvas, match);
        const winner = teamName(this.canvas.session.room, match.roundWinner);
        drawNext(this.canvas, `${winner} ${match.targetScore} Sayıya ulaştı: Maç bitti`);
    }
}

function drawRoundWinner(canvas: StageCanvas, match: MatchSnapshot) {
    const { room, myId } = canvas.session;
    const winner = match.roundWinner;
    const color = teamColor(winner);
    const myTeam = teamOf(room, myId);
    const won = myTeam !== null && myTeam === winner;

    const title = canvas.band(won ? 'Turu aldınız!' : `Turu ${teamName(room, winner)} aldı`, color, {
        head: true,
        size: 40
    });
    canvas.scene.tweens.add({ targets: title, scale: { from: 1.5, to: 1 }, duration: 350, ease: 'Back.easeOut' });
    drawFinisher(canvas, match, color);
}

function drawFinisher(canvas: StageCanvas, match: MatchSnapshot, color: number) {
    const { scene } = canvas;
    const last = [...match.legs].reverse().find(l => l.teamId === match.roundWinner);
    const finisher = playerById(canvas.session.room, last?.player);
    canvas.keep(box(scene, AREA_X, 110, AREA_W, 240));
    canvas.keep(
        label(scene, AREA_X + 24, 140, 'Son Etabı bitiren', 20, { head: true, origin: [0, 0.5], color: hex(MUTED) })
    );
    const face = canvas.keep(avatar(scene, AREA_X + 110, 246, finisher?.avatar ?? 0, 132, color));
    scene.tweens.add({ targets: face, y: 236, duration: 360, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
    if (finisher) canvas.spots.set(finisher.id, { x: AREA_X + 110, y: 180 });
    canvas.keep(label(scene, AREA_X + 210, 226, finisher?.name ?? '(ayrıldı)', 44, { head: true, origin: [0, 0.5] }));
    if (last?.ms != null)
        canvas.keep(label(scene, AREA_X + 210, 276, seconds(last.ms), 30, { origin: [0, 0.5], color: hex(MUTED) }));
}

// Sırada ne var: Etap sırası ya da Maç sonu aynı ekranda, birazdan burada.
function drawNext(canvas: StageCanvas, text: string) {
    canvas.keep(label(canvas.scene, AREA_MID, NEXT_Y, text, 26, { color: hex(MUTED) }));
}
