import startGame from './game/main.ts';
import { BODY, HEAD } from './game/ui/palette.ts';

const FONT_WAIT_MS = 3000;

// Phaser yazıyı ilk çizdiği anda font hazır değilse yedek fonta düşer ve öyle kalır.
// Bu yüzden oyun piksel fontlar yüklenince açılır. İnternet yavaşsa en fazla 3 sn beklenir.
async function fontsReady() {
    const load = Promise.all([HEAD, BODY].map(font => document.fonts.load(`24px ${font}`, 'ĞŞİğşıÜÖÇ')));
    await Promise.race([load, new Promise(resolve => setTimeout(resolve, FONT_WAIT_MS))]).catch(() => {});
}

document.addEventListener('DOMContentLoaded', async () => {
    await fontsReady();
    startGame('game-container');
});
