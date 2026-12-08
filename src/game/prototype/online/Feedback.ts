// PROTOTİP: Geri Bildirim (GLOSSARY): Oyuncunun isteğe bağlı görüşü. İki yolla verilir:
//  - Maç sonunda: 1–5 puan, kısa yazı ve o Maçta oynadığı her Mini Oyun için beğendim/beğenmedim.
//  - "Geri Bildirim" düğmesiyle, yarış dışındaki herhangi bir anda serbest yazı.
// Geri Bildirimi her Oyuncu kendi cihazından yollar (Oda Sahibi o sırada ayrılmış olabilir). İsim ya da e-posta sorulmaz.
//
// Pencere Phaser'ın değil sayfanın (HTML) parçasıdır: yazı alanında Türkçe karakter, yapıştırma ve
// mobil klavye kendiliğinden çalışsın diye. Açıkken basılan tuşlar oyuna gitmez.

import { GameObjects, Scene } from 'phaser';
import {
    MAX_TEXT,
    RATINGS,
    type FeedbackKind,
    type MeasureRecord,
    type Rating,
    type Vote
} from '../../../shared/measure.ts';
import { feedbackRecord, type FeedbackPlace, type FeedbackSender } from './feedbackRecords.ts';
import { deviceId, sendNow, VERSION } from './Measure.ts';
import { ACCENT, ALERT, BODY, GOLD, GOOD, HEAD, hex, INK, MUTED, PANEL } from '../../ui/palette.ts';
import { CORNER_DEPTH, button as uiButton } from '../../ui/widgets.ts';
import { MARGIN, WIDTH } from '../../display.ts';

const THANKS_LINGER_MS = 1200;
const FEEDBACK_BUTTON = { y: 34, w: 180, h: 40, textSize: 17 };

type PlayedGame = { key: string; name: string };

let open: { overlay: HTMLElement; kind: FeedbackKind } | null = null;

// Görsel dil oyunla aynı (palette.ts): krem kutu, kalın siyah çerçeve, sert gölge, piksel fontlar.
const [ink, panel, muted, gold, accent, good, alert] = [INK, PANEL, MUTED, GOLD, ACCENT, GOOD, ALERT].map(hex);
const STYLE = `
.fb-overlay { position: fixed; inset: 0; background: rgba(27, 27, 27, .6); display: flex; align-items: center;
    justify-content: center; padding: 16px; z-index: 10; font: 22px/1.2 ${BODY}, system-ui, sans-serif; color: ${ink}; }
.fb-panel { background: ${panel}; border: 4px solid ${ink}; box-shadow: 8px 8px 0 ${ink}; padding: 20px 22px 16px;
    width: 100%; max-width: 460px; max-height: calc(100vh - 40px); overflow: auto; box-sizing: border-box; }
.fb-panel h2 { margin: 0 0 6px; font: 26px/1.2 ${HEAD}, system-ui, sans-serif; text-transform: uppercase; }
.fb-panel p { margin: 0 0 12px; color: ${muted}; font-size: 20px; }
.fb-label { display: block; margin: 14px 0 6px; font: 17px/1.2 ${HEAD}, system-ui, sans-serif;
    text-transform: uppercase; }
.fb-stars { display: flex; gap: 8px; }
.fb-stars button, .fb-vote button { background: ${panel}; color: ${ink}; border: 3px solid ${ink};
    box-shadow: 3px 3px 0 ${ink}; cursor: pointer; font-family: inherit; }
.fb-stars button { width: 46px; height: 42px; font-size: 22px; color: ${muted}; }
.fb-stars button.on { background: ${gold}; color: ${ink}; }
.fb-panel textarea { width: 100%; box-sizing: border-box; min-height: 88px; resize: vertical; background: ${panel};
    color: ${ink}; border: 3px solid ${ink}; padding: 6px 10px; font: inherit; }
.fb-panel textarea:focus { outline: 3px solid ${accent}; outline-offset: 0; }
.fb-vote { display: flex; align-items: center; justify-content: space-between; padding: 4px 0; }
.fb-vote span { font-size: 22px; text-transform: uppercase; }
.fb-vote button { width: 42px; height: 34px; font-size: 16px; margin-left: 8px; opacity: .6; }
.fb-vote button.on { opacity: 1; background: ${good}; }
.fb-vote button.on.down { background: ${alert}; }
.fb-actions { display: flex; justify-content: flex-end; gap: 12px; margin-top: 18px; }
.fb-actions button { border: 3px solid ${ink}; padding: 6px 18px; font: 18px/1.2 ${HEAD}, system-ui, sans-serif;
    text-transform: uppercase; cursor: pointer; }
.fb-send { background: ${good}; color: ${panel}; box-shadow: 4px 4px 0 ${ink}; }
.fb-send:disabled { opacity: .6; }
.fb-skip { background: ${panel}; color: ${ink}; }
.fb-status { min-height: 22px; margin-top: 10px; font-size: 20px; color: ${alert}; }
.fb-status.ok { color: ${good}; }
`;

function element<K extends keyof HTMLElementTagNameMap>(
    tag: K,
    props: Record<string, unknown> = {},
    ...children: (Node | string)[]
): HTMLElementTagNameMap[K] {
    const node = Object.assign(document.createElement(tag), props);
    node.append(...children);
    return node;
}

function openDialog(
    kind: FeedbackKind,
    title: string,
    intro: string,
    body: HTMLElement[],
    sendLabel: string,
    skipLabel: string,
    collect: () => MeasureRecord[] | string | null
) {
    close();
    if (!document.getElementById('fb-style'))
        document.head.append(element('style', { id: 'fb-style', textContent: STYLE }));

    const status = element('div', { className: 'fb-status' });
    const send = element('button', { className: 'fb-send', type: 'button', textContent: sendLabel });
    const skip = element('button', { className: 'fb-skip', type: 'button', textContent: skipLabel });
    const panel = element(
        'div',
        { className: 'fb-panel' },
        element('h2', { textContent: title }),
        element('p', { textContent: intro }),
        ...body,
        element('div', { className: 'fb-actions' }, skip, send),
        status
    );
    panel.setAttribute('role', 'dialog');
    panel.setAttribute('aria-modal', 'true');
    panel.setAttribute('aria-label', title);
    const overlay = element('div', { className: 'fb-overlay' }, panel);

    // Pencere açıkken tuşlar oyuna (Phaser'a ve sahnelerin pencere dinleyicilerine) ulaşmasın.
    const keep = (event: KeyboardEvent) => {
        event.stopPropagation();
        if (event.type === 'keydown' && event.key === 'Escape') close();
    };
    overlay.addEventListener('keydown', keep);
    overlay.addEventListener('keyup', keep);
    overlay.addEventListener('pointerdown', event => {
        if (event.target === overlay) close();
    });

    skip.addEventListener('click', () => close());
    send.addEventListener('click', async () => {
        const records = collect();
        if (records === null) return close(); // doldurulan bir şey yok: Geç gibi
        if (typeof records === 'string') return void (status.textContent = records);
        send.disabled = true;
        status.className = 'fb-status';
        status.textContent = 'Gönderiliyor…';
        if (await sendNow(records)) {
            status.className = 'fb-status ok';
            status.textContent = 'Teşekkürler!';
            setTimeout(() => {
                if (open?.overlay === overlay) close();
            }, THANKS_LINGER_MS);
        } else {
            send.disabled = false;
            status.textContent = 'Gönderilemedi. Bağlantını kontrol edip tekrar dene.';
        }
    });

    document.body.append(overlay);
    open = { overlay, kind };
    panel.querySelector('textarea')?.focus();
}

/**
 * Açık pencereyi kapatır.
 * @param kind verilirse yalnızca o türdeyse kapatır.
 */
export function close(kind?: FeedbackKind) {
    if (!open || (kind && open.kind !== kind)) return;
    open.overlay.remove();
    open = null;
}

function textArea(placeholder: string) {
    return element('textarea', { maxLength: MAX_TEXT, placeholder });
}

function sender(): FeedbackSender {
    return {
        player: deviceId(),
        userAgent: navigator.userAgent,
        screen: `${screen.width}x${screen.height}`,
        version: VERSION
    };
}

/** Maç sonu: puan, yazı ve oynanan Mini Oyunlar. Hepsi isteğe bağlı. */
export function openMatchFeedback(place: { room: string; match: string }, games: PlayedGame[]) {
    let rating: Rating | null = null;
    const votes = new Map<string, Vote>();

    const stars = element('div', { className: 'fb-stars' });
    const starButtons = RATINGS.map(value => {
        const button = element('button', { type: 'button', textContent: '★' });
        button.setAttribute('aria-label', `${value} puan`);
        button.addEventListener('click', () => {
            rating = rating === value ? null : value; // aynı yıldıza tekrar basmak puanı kaldırır
            starButtons.forEach((b, i) => b.classList.toggle('on', i < (rating ?? 0)));
        });
        return button;
    });
    stars.append(...starButtons);

    const body: HTMLElement[] = [element('label', { className: 'fb-label', textContent: 'Maç nasıldı?' }), stars];
    if (games.length > 0) {
        body.push(element('label', { className: 'fb-label', textContent: 'Oynadığın Mini Oyunlar' }));
        games.forEach(game => {
            const up = element('button', { type: 'button', textContent: '👍' });
            const down = element('button', { type: 'button', textContent: '👎' });
            up.setAttribute('aria-label', `${game.name}: beğendim`);
            down.setAttribute('aria-label', `${game.name}: beğenmedim`);
            const set = (vote: Vote) => {
                if (votes.get(game.key) === vote) votes.delete(game.key);
                else votes.set(game.key, vote);
                up.classList.toggle('on', votes.get(game.key) === 1);
                down.classList.toggle('on', votes.get(game.key) === -1);
                down.classList.toggle('down', votes.get(game.key) === -1);
            };
            up.addEventListener('click', () => set(1));
            down.addEventListener('click', () => set(-1));
            body.push(
                element(
                    'div',
                    { className: 'fb-vote' },
                    element('span', { textContent: game.name }),
                    element('div', {}, up, down)
                )
            );
        });
    }
    const text = textArea('Eklemek istediğin bir şey var mı? (isteğe bağlı)');
    body.push(element('label', { className: 'fb-label', textContent: 'Eklemek istediklerin' }), text);

    openDialog(
        'match_end',
        'Maç bitti!',
        'Oyunu geliştirmemize yardım et. Hepsi isteğe bağlı; isim sorulmaz.',
        body,
        'Gönder',
        'Geç',
        () => {
            const comment = text.value.trim();
            const records: MeasureRecord[] = [];
            if (rating || comment) {
                records.push(
                    feedbackRecord(sender(), place, {
                        kind: 'match_end',
                        rating: rating ?? undefined,
                        text: comment || undefined
                    })
                );
            }
            votes.forEach((vote, miniGame) =>
                records.push({
                    type: 'minigame_vote',
                    match: place.match,
                    player: deviceId(),
                    miniGame,
                    vote
                } satisfies MeasureRecord)
            );
            return records.length > 0 ? records : null;
        }
    );
}

/** Her an: serbest yazı (öneri, hata bildirimi). */
export function openFreeFeedback(place: FeedbackPlace) {
    const text = textArea('Öneri, beğendiğin ya da beğenmediğin bir şey, karşılaştığın bir hata…');
    openDialog(
        'free',
        'Geri Bildirim',
        'Yazdıkların oyunu geliştirmek için okunur. İsim ya da e-posta sorulmaz.',
        [text],
        'Gönder',
        'Vazgeç',
        () => {
            const comment = text.value.trim();
            if (!comment) return 'Önce bir şey yaz.';
            return [feedbackRecord(sender(), place, { kind: 'free', text: comment })];
        }
    );
}

/**
 * Ekranın sağ üst köşesine "Geri Bildirim" düğmesi koyar.
 * @param place tıklandığı andaki Oda ve Maç.
 */
export function feedbackButton(scene: Scene, place: () => FeedbackPlace): GameObjects.Container {
    const { y, w, h, textSize } = FEEDBACK_BUTTON;
    const x = WIDTH - MARGIN - w / 2;
    const button = uiButton(scene, x, y, w, h, 'Geri Bildirim', () => openFreeFeedback(place()), {
        size: textSize
    }).setDepth(CORNER_DEPTH);
    // Ekran değişince (ör. Maç başladı) serbest Geri Bildirim kapanır; Maç sonu penceresi Lobiye dönünce de açık kalır.
    scene.events.once('shutdown', () => close('free'));
    return button;
}
