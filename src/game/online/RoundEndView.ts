// Maç ekranında Tur Sonu: Turu alan Takım bantta, altında son Etabı bitiren Oyuncu, en altta sırada ne
// olduğu. Kazanılan Sayı soldaki Skor Tablosuna eklenir (MatchBoard). Maç Hedef Sayıyla bittiyse aynı ekran Final
// Turu olarak Maç sonundan önce gösterilir.

import { ROUND_END_MS, ROUND_INTRO_MS, type MatchSnapshot } from './MatchState.ts';
import type { BreakSpec } from './BreakBar.ts';
import { roundTitle, type StageCanvas, type StageView } from './StageView.ts';
import { AREA_MID, AREA_W, AREA_X } from './matchLayout.ts';
import { playerById, playerName, teamName, teamOf } from './roomLookup.ts';
import { seconds } from '../ui/format.ts';
import { hex, MUTED, teamColor } from '../ui/palette.ts';
import { avatar, box, label, ORIGIN } from '../ui/widgets.ts';

const NEXT = { y: 420, size: 26 } as const;
// Bantta Turu alan Takım: büyükten küçülerek gelir.
const WINNER = { size: 40, popFromScale: 1.5, popMs: 350 } as const;
// Son Etabı bitirenin kutusu; x'ler AREA_X'ten.
const FINISHER = {
    top: 110,
    h: 240,
    titleX: 24,
    titleY: 140,
    titleSize: 20,
    avatarX: 110,
    avatarY: 246,
    avatarSize: 132,
    avatarBob: 10,
    avatarBobMs: 360,
    textX: 210,
    nameY: 226,
    nameSize: 44,
    timeY: 276,
    timeSize: 30
} as const;

export class RoundOverView implements StageView {
    readonly redrawsOnChange = false;
    readonly addsRoundPoints = true;

    constructor(private readonly canvas: StageCanvas) {}

    title(match: MatchSnapshot) {
        return roundTitle(match);
    }

    breakBar(match: MatchSnapshot): BreakSpec {
        return {
            label: match.finalNext ? 'Final Turu' : `Sıradaki Tur: ${match.round + 1}`,
            total: ROUND_END_MS + ROUND_INTRO_MS
        };
    }

    draw(match: MatchSnapshot) {
        drawRoundWinner(this.canvas, match);
        const next = match.finalNext ? 'Final Turu' : `Tur ${match.round + 1}`;
        drawNext(
            this.canvas,
            `Sırada ${next}: ${match.finalNext ? 'yalnızca berabere kalan Takımlar oynar' : 'Etap sırası birazdan burada'}`
        );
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
        size: WINNER.size
    });
    canvas.scene.tweens.add({
        targets: title,
        scale: { from: WINNER.popFromScale, to: 1 },
        duration: WINNER.popMs,
        ease: 'Back.easeOut'
    });
    drawFinisher(canvas, match, color);
}

function drawFinisher(canvas: StageCanvas, match: MatchSnapshot, color: number) {
    const { scene } = canvas;
    const last = [...match.legs].reverse().find(l => l.teamId === match.roundWinner);
    const finisher = playerById(canvas.session.room, last?.player);
    canvas.keep(box(scene, AREA_X, FINISHER.top, AREA_W, FINISHER.h));
    canvas.keep(
        label(scene, AREA_X + FINISHER.titleX, FINISHER.titleY, 'Son Etabı bitiren', FINISHER.titleSize, {
            head: true,
            origin: ORIGIN.leftMiddle,
            color: hex(MUTED)
        })
    );
    const ax = AREA_X + FINISHER.avatarX;
    const face = canvas.keep(avatar(scene, ax, FINISHER.avatarY, finisher?.avatar ?? 0, FINISHER.avatarSize, color));
    const bobY = FINISHER.avatarY - FINISHER.avatarBob;
    scene.tweens.add({
        targets: face,
        y: bobY,
        duration: FINISHER.avatarBobMs,
        yoyo: true,
        repeat: -1,
        ease: 'Sine.easeInOut'
    });
    if (finisher) canvas.spots.set(finisher.id, { x: ax, y: FINISHER.avatarY - FINISHER.avatarSize / 2 });
    const textX = AREA_X + FINISHER.textX;
    const name = playerName(canvas.session.room, last?.player);
    canvas.keep(
        label(scene, textX, FINISHER.nameY, name, FINISHER.nameSize, { head: true, origin: ORIGIN.leftMiddle })
    );
    if (last?.ms != null)
        canvas.keep(
            label(scene, textX, FINISHER.timeY, seconds(last.ms), FINISHER.timeSize, {
                origin: ORIGIN.leftMiddle,
                color: hex(MUTED)
            })
        );
}

// Sırada ne var: Etap sırası ya da Maç sonu aynı ekranda, birazdan burada.
function drawNext(canvas: StageCanvas, text: string) {
    canvas.keep(label(canvas.scene, AREA_MID, NEXT.y, text, NEXT.size, { color: hex(MUTED) }));
}
