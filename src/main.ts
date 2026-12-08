import startGame from './game/main.ts';

// Phaser yazıyı ilk çizdiği anda font hazır değilse yedek fonta düşer ve öyle kalır.
// Bu yüzden oyun piksel fontlar yüklenince açılır. İnternet yavaşsa en fazla 3 sn beklenir.
async function fontsReady () {
    const load = Promise.all(['Tiny5', '"Jersey 10"'].map(font => document.fonts.load(`24px ${font}`, 'ĞŞİğşıÜÖÇ')));
    await Promise.race([load, new Promise(resolve => setTimeout(resolve, 3000))]).catch(() => {});
}

document.addEventListener('DOMContentLoaded', async () => {
    await fontsReady();
    startGame('game-container');
});
