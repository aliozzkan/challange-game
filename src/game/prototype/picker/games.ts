// PROTOTİP: Denenecek bütün Mini Oyunların listesi. Menü de oyun ayarları da buradan okur.

import { Scene } from 'phaser';
import { StroopPrototype } from '../stroop/StroopPrototype.ts';
import { TypingPrototype } from '../typing/TypingPrototype.ts';
import { OddOne, SameShape, Target } from './attention.ts';
import { NumberMemory } from './memory.ts';
import { Bigger, SortBars } from './numbers.ts';
import { Anagram, MissingLetter, Reverse } from './wordgames.ts';
import { Arrows, Mash, NarrowPath, Pipes, Timing } from './hands.ts';
// Klasik arcade mekaniklerinden uyarlananlar; her biri kendi klasöründe.
import { ShooterPrototype } from '../shooter/ShooterPrototype.ts';
import { BreakoutPrototype } from '../breakout/BreakoutPrototype.ts';
import { CrossingPrototype } from '../crossing/CrossingPrototype.ts';
import { SokobanPrototype } from '../sokoban/SokobanPrototype.ts';
import { FlappyPrototype } from '../flappy/FlappyPrototype.ts';
import { RunnerPrototype } from '../runner/RunnerPrototype.ts';
import { JumperPrototype } from '../jumper/JumperPrototype.ts';
import { Bridge, ColorGate, LockDot, Lumberjack, Pins, Tower } from './onetap.ts';

export type GameEntry = { no: string; key: string; name: string; scene: new () => Scene };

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
    { no: '25', key: 'Pins', name: 'İğne Sapla', scene: Pins },
    { no: '26', key: 'LockDot', name: 'Kilit Noktası', scene: LockDot },
    { no: '27', key: 'Tower', name: 'Kule', scene: Tower },
    { no: '28', key: 'Bridge', name: 'Köprü Kur', scene: Bridge },
    { no: '29', key: 'Lumberjack', name: 'Oduncu', scene: Lumberjack },
    { no: '30', key: 'ColorGate', name: 'Renk Kapısı', scene: ColorGate },
    { no: '31', key: 'ShooterPrototype', name: 'Uzay Nişancısı', scene: ShooterPrototype },
    { no: '32', key: 'BreakoutPrototype', name: 'Tuğla Kırma', scene: BreakoutPrototype },
    { no: '33', key: 'CrossingPrototype', name: 'Karşıya Geç', scene: CrossingPrototype },
    { no: '34', key: 'SokobanPrototype', name: 'Kutu İtme', scene: SokobanPrototype },
    { no: '35', key: 'FlappyPrototype', name: 'Kanat Çırp', scene: FlappyPrototype },
    { no: '36', key: 'RunnerPrototype', name: 'Engelli Koşu', scene: RunnerPrototype },
    { no: '37', key: 'JumperPrototype', name: 'Yukarı Zıpla', scene: JumperPrototype },
    // İlk iki prototip. Kuralları kendi dosyalarında (StroopRules, TypingRules) duruyor.
    { no: '38', key: 'StroopPrototype', name: 'Stroop', scene: StroopPrototype },
    { no: '39', key: 'TypingPrototype', name: 'Hızlı Yazma', scene: TypingPrototype }
];

/** Maçta kullanılan Mini Oyun havuzu: menüde görünen her oyun Maça da girer. */
export const MATCH_GAMES = GAMES;

/** Mini Oyunun ekranda görünen adı; bilinmeyen anahtar olduğu gibi, anahtar yoksa '?' yazılır. */
export const gameName = (key: string | undefined) =>
    key === undefined ? '?' : (GAMES.find(g => g.key === key)?.name ?? key);
