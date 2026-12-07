// PROTOTİP: Denenecek bütün Mini Oyunların listesi. Menü de oyun ayarları da buradan okur.

import { Scene } from 'phaser';
import { StroopPrototype } from '../stroop/StroopPrototype';
import { TypingPrototype } from '../typing/TypingPrototype';
import { OddOne, SameShape, Target } from './attention';
import { NumberMemory } from './memory';
import { Bigger, SortBars } from './numbers';
import { Anagram, MissingLetter, Reverse } from './wordgames';
import { Arrows, Mash, NarrowPath, Pipes, Timing } from './hands';
// Klasik arcade mekaniklerinden uyarlananlar; her biri kendi klasöründe.
import { ShooterPrototype } from '../shooter/ShooterPrototype';
import { BreakoutPrototype } from '../breakout/BreakoutPrototype';
import { CrossingPrototype } from '../crossing/CrossingPrototype';
import { SokobanPrototype } from '../sokoban/SokobanPrototype';
import { FlappyPrototype } from '../flappy/FlappyPrototype';
import { RunnerPrototype } from '../runner/RunnerPrototype';
import { JumperPrototype } from '../jumper/JumperPrototype';
import { Bridge, ColorGate, LockDot, Lumberjack, Pins, Tower } from './onetap';

// candidate: henüz oynanıp havuza alınmamış aday; menüde görünür ama Maça girmez.
export type GameEntry = { no: string; key: string; name: string; scene: new () => Scene; candidate?: true };

export const GAMES: GameEntry[] = [
    { no: '1', key: 'OddOne', name: 'Farklı Olanı Bul', scene: OddOne },
    { no: '4', key: 'Target', name: 'Hedef Vur', scene: Target },
    { no: '5', key: 'SameShape', name: 'Aynısını Seç', scene: SameShape },
    { no: '8', key: 'NumberMemory', name: 'Sayıyı Aklında Tut', scene: NumberMemory },
    { no: '11', key: 'Bigger', name: 'Hangisi Büyük?', scene: Bigger },
    { no: '13', key: 'SortBars', name: 'Sırala', scene: SortBars },
    { no: '14', key: 'Anagram', name: 'Karışık Harfler', scene: Anagram },
    { no: '15', key: 'MissingLetter', name: 'Eksik Harf', scene: MissingLetter },
    { no: '16', key: 'Reverse', name: 'Tersten Yaz', scene: Reverse },
    { no: '18', key: 'Mash', name: 'Tuşa Abanma', scene: Mash },
    { no: '19', key: 'Arrows', name: 'Ok Dizisi', scene: Arrows },
    { no: '20', key: 'Timing', name: 'Tam Zamanında', scene: Timing },
    { no: '21', key: 'NarrowPath', name: 'Dar Yol', scene: NarrowPath },
    { no: '24', key: 'Pipes', name: 'Boruları Çevir', scene: Pipes },
    { no: '25', key: 'Pins', name: 'İğne Sapla', scene: Pins, candidate: true },
    { no: '26', key: 'LockDot', name: 'Kilit Noktası', scene: LockDot, candidate: true },
    { no: '27', key: 'Tower', name: 'Kule', scene: Tower, candidate: true },
    { no: '28', key: 'Bridge', name: 'Köprü Kur', scene: Bridge, candidate: true },
    { no: '29', key: 'Lumberjack', name: 'Oduncu', scene: Lumberjack, candidate: true },
    { no: '30', key: 'ColorGate', name: 'Renk Kapısı', scene: ColorGate, candidate: true },
    { no: '31', key: 'ShooterPrototype', name: 'Uzay Nişancısı', scene: ShooterPrototype },
    { no: '32', key: 'BreakoutPrototype', name: 'Tuğla Kırma', scene: BreakoutPrototype },
    { no: '33', key: 'CrossingPrototype', name: 'Karşıya Geç', scene: CrossingPrototype },
    { no: '34', key: 'SokobanPrototype', name: 'Kutu İtme', scene: SokobanPrototype },
    { no: '35', key: 'FlappyPrototype', name: 'Kanat Çırp', scene: FlappyPrototype },
    { no: '36', key: 'RunnerPrototype', name: 'Engelli Koşu', scene: RunnerPrototype },
    { no: '37', key: 'JumperPrototype', name: 'Yukarı Zıpla', scene: JumperPrototype },
    // Daha önce seçilmiş iki oyun; karşılaştırmak için burada.
    { no: '✓', key: 'StroopPrototype', name: 'Stroop (seçildi)', scene: StroopPrototype },
    { no: '✓', key: 'TypingPrototype', name: 'Hızlı Yazma (seçildi)', scene: TypingPrototype }
];

// Maçta kullanılan Mini Oyun havuzu. Stroop ve Hızlı Yazma ortak iskeleti (MiniGame) kullanmadığı için
// henüz Maça bağlanamıyor; ikisi de iskelete taşınınca havuza girecek.
export const MATCH_GAMES = GAMES.filter(game => game.no !== '✓' && !game.candidate);
