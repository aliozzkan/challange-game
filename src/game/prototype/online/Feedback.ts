// PROTOTİP: Geri Bildirim (GLOSSARY): Oyuncunun isteğe bağlı görüşü. İki yolla verilir:
//  - Maç sonunda: 1–5 puan, kısa yazı ve o Maçta oynadığı her Mini Oyun için beğendim/beğenmedim.
//  - "Geri Bildirim" düğmesiyle, yarış dışındaki herhangi bir anda serbest yazı.
// Geri Bildirimi her Oyuncu kendi cihazından yollar (Oda Sahibi o sırada ayrılmış olabilir). İsim ya da e-posta sorulmaz.
//
// Pencere Phaser'ın değil sayfanın (HTML) parçasıdır: yazı alanında Türkçe karakter, yapıştırma ve
// mobil klavye kendiliğinden çalışsın diye. Açıkken basılan tuşlar oyuna gitmez.

import { GameObjects, Scene } from 'phaser';
import { deviceId, sendNow, VERSION } from './Measure';
import type { MeasureRecord } from './Recorder';

export type FeedbackPlace = { room?: string; match?: string };   // Geri Bildirimin verildiği Oda ve Maç (varsa)
type PlayedGame = { key: string; name: string };

const MAX_TEXT = 1000;
type Kind = 'match_end' | 'free';
let open: { overlay: HTMLElement; kind: Kind } | null = null;

const STYLE = `
.fb-overlay { position: fixed; inset: 0; background: rgba(10, 12, 18, .72); display: flex; align-items: center;
    justify-content: center; padding: 16px; z-index: 10; font: 16px/1.45 system-ui, -apple-system, 'Segoe UI', sans-serif; }
.fb-panel { background: #242938; color: #e8ecf5; border-radius: 12px; padding: 22px 22px 18px; width: 100%; max-width: 440px;
    max-height: calc(100vh - 32px); overflow: auto; box-shadow: 0 12px 40px rgba(0, 0, 0, .45); }
.fb-panel h2 { margin: 0 0 4px; font-size: 21px; }
.fb-panel p { margin: 0 0 14px; color: #aab3c5; font-size: 14px; }
.fb-label { display: block; margin: 14px 0 6px; font-size: 14px; color: #aab3c5; }
.fb-stars { display: flex; gap: 6px; }
.fb-stars button, .fb-vote button { background: #3a4152; color: #e8ecf5; border: 0; border-radius: 8px; cursor: pointer; }
.fb-stars button { width: 44px; height: 40px; font-size: 18px; }
.fb-stars button.on { background: #ffd166; color: #1b1f2a; }
.fb-panel textarea { width: 100%; box-sizing: border-box; min-height: 88px; resize: vertical; background: #1b1f2a; color: #e8ecf5;
    border: 1px solid #3a4152; border-radius: 8px; padding: 8px 10px; font: inherit; }
.fb-panel textarea:focus { outline: 2px solid #ffd166; outline-offset: -1px; }
.fb-vote { display: flex; align-items: center; justify-content: space-between; padding: 4px 0; }
.fb-vote span { font-size: 15px; }
.fb-vote button { width: 40px; height: 32px; font-size: 16px; margin-left: 6px; opacity: .55; }
.fb-vote button.on { opacity: 1; background: #2e7d4f; }
.fb-vote button.on.down { background: #b23b3b; }
.fb-actions { display: flex; justify-content: flex-end; gap: 10px; margin-top: 18px; }
.fb-actions button { border: 0; border-radius: 8px; padding: 9px 18px; font: inherit; font-weight: 600; cursor: pointer; }
.fb-send { background: #2e7d4f; color: #fff; }
.fb-skip { background: transparent; color: #aab3c5; }
.fb-status { min-height: 20px; margin-top: 10px; font-size: 14px; color: #ffb86b; }
.fb-status.ok { color: #6bd36b; }
`;

// Küçük bir yardımcı: etiket, özellikler (className, textContent…) ve çocuklarla HTML öğesi kurar.
function element<K extends keyof HTMLElementTagNameMap> (tag: K, props: Record<string, unknown> = {}, ...children: (Node | string)[]): HTMLElementTagNameMap[K] {
    const node = Object.assign(document.createElement(tag), props);
    node.append(...children);
    return node;
}

// Pencereyi açar. Açık bir pencere varsa önce onu kapatır.
function dialog (kind: Kind, title: string, intro: string, body: HTMLElement[], sendLabel: string, skipLabel: string,
    collect: () => MeasureRecord[] | string | null) {
    close();
    if (!document.getElementById('fb-style')) document.head.append(element('style', { id: 'fb-style', textContent: STYLE }));

    const status = element('div', { className: 'fb-status' });
    const send = element('button', { className: 'fb-send', type: 'button', textContent: sendLabel });
    const skip = element('button', { className: 'fb-skip', type: 'button', textContent: skipLabel });
    const panel = element('div', { className: 'fb-panel' },
        element('h2', { textContent: title }), element('p', { textContent: intro }), ...body,
        element('div', { className: 'fb-actions' }, skip, send), status);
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
    overlay.addEventListener('pointerdown', event => { if (event.target === overlay) close(); });

    skip.addEventListener('click', () => close());
    send.addEventListener('click', async () => {
        const records = collect();
        if (records === null) return close();   // doldurulan bir şey yok: Geç gibi
        if (typeof records === 'string') return void (status.textContent = records);
        send.disabled = true;
        status.className = 'fb-status';
        status.textContent = 'Gönderiliyor…';
        if (await sendNow(records)) {
            status.className = 'fb-status ok';
            status.textContent = 'Teşekkürler!';
            setTimeout(() => { if (open?.overlay === overlay) close(); }, 1200);
        } else {
            send.disabled = false;
            status.textContent = 'Gönderilemedi. Bağlantını kontrol edip tekrar dene.';
        }
    });

    document.body.append(overlay);
    open = { overlay, kind };
    panel.querySelector('textarea')?.focus();
}

// Açık pencereyi kapatır. kind verilirse yalnızca o türdeyse kapatır.
export function close (kind?: Kind) {
    if (!open || (kind && open.kind !== kind)) return;
    open.overlay.remove();
    open = null;
}

function textArea (placeholder: string) {
    return element('textarea', { maxLength: MAX_TEXT, placeholder });
}

// Her Geri Bildirimle otomatik giden bağlam: anonim cihaz kimliği, Oda ve Maç, tarayıcı bilgisi, sürüm.
function feedbackRecord (kind: 'match_end' | 'free', place: FeedbackPlace, extra: { rating?: number; text?: string }): MeasureRecord {
    return {
        type: 'feedback', kind, player: deviceId(), room: place.room || undefined, match: place.match || undefined, ...extra,
        userAgent: navigator.userAgent, screen: `${screen.width}x${screen.height}`, version: VERSION
    };
}

// Maç sonu: puan, yazı ve oynanan Mini Oyunlar. Hepsi isteğe bağlı.
export function openMatchFeedback (place: { room: string; match: string }, games: PlayedGame[]) {
    let rating = 0;
    const votes = new Map<string, 1 | -1>();

    const stars = element('div', { className: 'fb-stars' });
    const starButtons = [1, 2, 3, 4, 5].map(value => {
        const button = element('button', { type: 'button', textContent: '★' });
        button.setAttribute('aria-label', `${value} puan`);
        button.addEventListener('click', () => {
            rating = rating === value ? 0 : value;   // aynı yıldıza tekrar basmak puanı kaldırır
            starButtons.forEach((b, i) => b.classList.toggle('on', i < rating));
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
            const set = (vote: 1 | -1) => {
                if (votes.get(game.key) === vote) votes.delete(game.key); else votes.set(game.key, vote);
                up.classList.toggle('on', votes.get(game.key) === 1);
                down.classList.toggle('on', votes.get(game.key) === -1);
                down.classList.toggle('down', votes.get(game.key) === -1);
            };
            up.addEventListener('click', () => set(1));
            down.addEventListener('click', () => set(-1));
            body.push(element('div', { className: 'fb-vote' }, element('span', { textContent: game.name }), element('div', {}, up, down)));
        });
    }
    const text = textArea('Eklemek istediğin bir şey var mı? (isteğe bağlı)');
    body.push(element('label', { className: 'fb-label', textContent: 'Eklemek istediklerin' }), text);

    dialog('match_end', 'Maç bitti!', 'Oyunu geliştirmemize yardım et. Hepsi isteğe bağlı; isim sorulmaz.', body, 'Gönder', 'Geç', () => {
        const comment = text.value.trim();
        const records: MeasureRecord[] = [];
        if (rating || comment) records.push(feedbackRecord('match_end', place, { rating: rating || undefined, text: comment || undefined }));
        votes.forEach((vote, miniGame) => records.push({ type: 'minigame_vote', match: place.match, player: deviceId(), miniGame, vote }));
        return records.length > 0 ? records : null;
    });
}

// Her an: serbest yazı (öneri, hata bildirimi).
export function openFreeFeedback (place: FeedbackPlace) {
    const text = textArea('Öneri, beğendiğin ya da beğenmediğin bir şey, karşılaştığın bir hata…');
    dialog('free', 'Geri Bildirim', 'Yazdıkların oyunu geliştirmek için okunur. İsim ya da e-posta sorulmaz.', [text], 'Gönder', 'Vazgeç', () => {
        const comment = text.value.trim();
        if (!comment) return 'Önce bir şey yaz.';
        return [feedbackRecord('free', place, { text: comment })];
    });
}

// Ekranın sağ üst köşesine "Geri Bildirim" düğmesi koyar. place: tıklandığı andaki Oda ve Maç.
export function feedbackButton (scene: Scene, place: () => FeedbackPlace): GameObjects.Text {
    const button = scene.add.text(1004, 16, 'Geri Bildirim', {
        fontFamily: 'Arial', fontSize: 16, color: '#aabbcc', backgroundColor: '#2d3346', padding: { x: 10, y: 6 }
    }).setOrigin(1, 0).setInteractive({ useHandCursor: true });
    button.on('pointerover', () => button.setColor('#ffffff'));
    button.on('pointerout', () => button.setColor('#aabbcc'));
    button.on('pointerdown', () => openFreeFeedback(place()));
    // Ekran değişince (ör. Maç başladı) serbest Geri Bildirim kapanır; Maç sonu penceresi Lobiye dönünce de açık kalır.
    scene.events.once('shutdown', () => close('free'));
    return button;
}
