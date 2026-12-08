// PROTOTİP: Odadaki ekranların (Lobi, Maç) ortak kontrolleri: ses düğmesi, ESC ile Odadan ayrılma, Tepki çubuğu ve
// 1–6 Tepki tuşları. Oda kapanınca Giriş ekranına dönülür.

import { GameObjects, Scene } from 'phaser';
import type { RoomSession } from './Room.ts';
import type { PlayerId, ReactionIndex } from './domain.ts';
import { canReact, REACTIONS } from './reactions.ts';
import { hex, MUTED } from '../../ui/palette.ts';
import { leaveScene } from '../../ui/transitions.ts';
import { label, REACTION_BAR_WIDTH, reactionBar, soundButton } from '../../ui/widgets.ts';

const MID_X = 512;
const BOTTOM = 752;
const SOUND_X = 20;
const REACTION_BAR_RIGHT = 1004;
const REACTION_BAR_Y = 718;
const REACTION_BAR_DEPTH = 20; // Maç ekranında aşama görünümlerinin üstünde

/**
 * Lobi ve Maç ekranının ortak kontrollerini kurar; session'ın onClosed ve onReaction geri çağrılarını bu sahneye
 * bağlar. Tepki (çubuktan ya da 1–6 tuşlarıyla) yalnızca Oyuncu o an Tepki gönderebiliyorsa (canReact) gider.
 * @param showReaction biri (kendisi dahil) Tepki gönderince, sahne açıksa çağrılır.
 * @returns Tepki çubuğu; ortası Tepkinin Avatarı olmayan gönderenler için de bir yer.
 */
export function roomControls(
    scene: Scene,
    session: RoomSession,
    showReaction: (from: PlayerId, reaction: ReactionIndex) => void
): GameObjects.Container {
    const react = (reaction: ReactionIndex) => {
        if (canReact(session.room.match, session.myId)) session.react(reaction);
    };
    const leave = () => {
        session.leave();
        leaveScene(scene, 'Home', {});
    };

    soundButton(scene, SOUND_X, BOTTOM);
    label(scene, MID_X, BOTTOM, session.owner ? 'ESC: Odadan ayrıl (Oda kapanır)' : 'ESC: Odadan ayrıl', 20, {
        color: hex(MUTED),
        origin: [0.5, 1]
    });
    const bar = reactionBar(scene, REACTION_BAR_RIGHT - REACTION_BAR_WIDTH / 2, REACTION_BAR_Y, react).setDepth(
        REACTION_BAR_DEPTH
    );

    session.onClosed = reason => leaveScene(scene, 'Home', { message: reason });
    // Ekranlar sırayla bu dinleyicileri kendine bağlar; kapanmış bir sahne çizmeye çalışmasın.
    session.onReaction = (from, reaction) => {
        if (scene.sys.isActive()) showReaction(from, reaction);
    };

    const onKeyDown = (event: KeyboardEvent) => {
        const reaction = Number(event.key) - 1;
        if (reaction >= 0 && reaction < REACTIONS.length && !event.repeat) return react(reaction);
        if (event.key === 'Escape') leave();
    };
    window.addEventListener('keydown', onKeyDown);
    scene.events.once('shutdown', () => window.removeEventListener('keydown', onKeyDown));
    return bar;
}
