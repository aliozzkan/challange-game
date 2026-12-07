import { Game as MainGame } from './scenes/Game';
import { Menu } from './prototype/picker/Menu';
import { GAMES } from './prototype/picker/games';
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
    // Listedeki İLK sahne oyun açılınca otomatik başlar: menü. Ardından denenecek bütün Mini Oyunlar.
    scene: [
        Menu,
        ...GAMES.map(game => game.scene),
        MainGame
    ]
};

const StartGame = (parent: string) => {
    const game = new Game({ ...config, parent });

    // PROTOTİP: ESC hangi Mini Oyun açıksa onu kapatıp menüye döner.
    window.addEventListener('keydown', event => {
        if (event.key === 'Escape') game.scene.getScenes(true).forEach(scene => scene.scene.start('Menu'));
    });

    return game;
}

export default StartGame;
