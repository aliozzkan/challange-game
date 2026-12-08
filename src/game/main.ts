import { Menu } from './prototype/picker/Menu.ts';
import { GAMES } from './prototype/picker/games.ts';
import { Home } from './prototype/online/Home.ts';
import { Lobby } from './prototype/online/Lobby.ts';
import { Match } from './prototype/online/Match.ts';
import { RaceStrip } from './prototype/online/RaceStrip.ts';
import { HEIGHT, RESOLUTION, Sharpness, WIDTH } from './display.ts';
import { AUTO, Game, Scale, Types } from 'phaser';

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
        // Mini Oyunlar kimliklerini (anahtar, ad, kurallar) kurucularında kayıttan alır: Phaser'a sınıf değil nesne.
        ...GAMES.map(game => new game.scene(game)),
        RaceStrip // listede en sonda: diğer sahnelerin üstüne çizilir
    ]
};

const startGame = (parent: string) => {
    return new Game({ ...config, parent });
};

export default startGame;
