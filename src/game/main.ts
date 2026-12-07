import { Game as MainGame } from './scenes/Game';
import { Menu } from './prototype/picker/Menu';
import { GAMES } from './prototype/picker/games';
import { Home } from './prototype/online/Home';
import { Lobby } from './prototype/online/Lobby';
import { Match } from './prototype/online/Match';
import { RaceStrip } from './prototype/online/RaceStrip';
import { AUTO, Game, Scale,Types } from 'phaser';

// Find out more information about the Game Config at:
// https://docs.phaser.io/api-documentation/typedef/types-core#gameconfig
const config: Types.Core.GameConfig = {
    type: AUTO,
    width: 1024,
    height: 768,
    parent: 'game-container',
    backgroundColor: '#028af8',
    scale: {
        mode: Scale.FIT,
        autoCenter: Scale.CENTER_BOTH
    },
    // Listedeki İLK sahne oyun açılınca otomatik başlar: giriş ekranı.
    scene: [
        Home,
        Lobby,
        Match,
        Menu,
        ...GAMES.map(game => game.scene),
        MainGame,
        RaceStrip   // listede en sonda: diğer sahnelerin üstüne çizilir
    ]
};

const StartGame = (parent: string) => {
    const game = new Game({ ...config, parent });

    // PROTOTİP: ESC bir Mini Oyundan menüye, menüden giriş ekranına döner.
    // Giriş ve Lobi ESC'yi kendileri yönetir.
    window.addEventListener('keydown', event => {
        if (event.key !== 'Escape') return;
        game.scene.getScenes(true).forEach(scene => {
            const key = scene.sys.settings.key;
            if (key === 'Home' || key === 'Lobby' || key === 'Match') return;
            if (game.registry.get('inMatch')) return;   // Maçtaki Mini Oyundan ESC ile çıkılmaz
            scene.scene.start(key === 'Menu' ? 'Home' : 'Menu');
        });
    });

    return game;
}

export default StartGame;
