import { Game as MainGame } from './scenes/Game';
import { Menu } from './prototype/picker/Menu';
import { GAMES } from './prototype/picker/games';
import { Home } from './prototype/online/Home';
import { Lobby } from './prototype/online/Lobby';
import { Match } from './prototype/online/Match';
import { RaceStrip } from './prototype/online/RaceStrip';
import { HEIGHT, RESOLUTION, Sharpness, WIDTH } from './display';
import { AUTO, Game, Scale,Types } from 'phaser';

// Find out more information about the Game Config at:
// https://docs.phaser.io/api-documentation/typedef/types-core#gameconfig
const config: Types.Core.GameConfig = {
    type: AUTO,
    // Tuval ekranın piksel yoğunluğunda açılır; sahneler yine 1024×768 dünyada çalışır (display.ts).
    width: WIDTH * RESOLUTION,
    height: HEIGHT * RESOLUTION,
    parent: 'game-container',
    backgroundColor: '#f2ead3',
    // Nesneleri tam piksele oturtur: yarım piksele düşen yazı ve kenarlar bulanıklaşmasın.
    roundPixels: true,
    // Saniyede en çok 60 kare. ProMotion ekranlarda tarayıcı 120 kare ister; oyun buna gerek duymaz ama GPU iki kat
    // çalışır ve dizüstü bilgisayar ısınır (ölçüm: Ana ekranda Mac GPU kullanımı %76 → %45).
    fps: { limit: 60 },
    plugins: {
        scene: [{ key: 'Sharpness', plugin: Sharpness, mapping: 'sharpness' }]
    },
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
