// PROTOTİP: Denenecek bütün Mini Oyunların listesi. Menü de oyun ayarları da buradan okur.

import { Scene } from 'phaser';
import { StroopPrototype } from '../stroop/StroopPrototype';
import { TypingPrototype } from '../typing/TypingPrototype';
import { OddOne, SameShape, SeqClick, CountDots, Target } from './attention';
import { NumberMemory, Pairs, WhatChanged } from './memory';
import { Bigger, NextInSeries, SortBars } from './numbers';
import { Anagram, MissingLetter, RealOrFake, Reverse } from './wordgames';
import { Arrows, ConnectDots, DragToShadow, Mash, NarrowPath, Pipes, Timing } from './hands';

export type GameEntry = { no: string; key: string; name: string; scene: new () => Scene };

export const GAMES: GameEntry[] = [
    { no: '1', key: 'OddOne', name: 'Farklı Olanı Bul', scene: OddOne },
    { no: '2', key: 'SeqClick', name: 'Sırayla Tıkla', scene: SeqClick },
    { no: '3', key: 'CountDots', name: 'Kaç Tane?', scene: CountDots },
    { no: '4', key: 'Target', name: 'Hedef Vur', scene: Target },
    { no: '5', key: 'SameShape', name: 'Aynısını Seç', scene: SameShape },
    { no: '7', key: 'Pairs', name: 'Kart Eşleştirme', scene: Pairs },
    { no: '8', key: 'NumberMemory', name: 'Sayıyı Aklında Tut', scene: NumberMemory },
    { no: '9', key: 'WhatChanged', name: 'Ne Değişti?', scene: WhatChanged },
    { no: '11', key: 'Bigger', name: 'Hangisi Büyük?', scene: Bigger },
    { no: '12', key: 'NextInSeries', name: 'Sıradaki Hangisi?', scene: NextInSeries },
    { no: '13', key: 'SortBars', name: 'Sırala', scene: SortBars },
    { no: '14', key: 'Anagram', name: 'Karışık Harfler', scene: Anagram },
    { no: '15', key: 'MissingLetter', name: 'Eksik Harf', scene: MissingLetter },
    { no: '16', key: 'Reverse', name: 'Tersten Yaz', scene: Reverse },
    { no: '17', key: 'RealOrFake', name: 'Kelime mi, Değil mi?', scene: RealOrFake },
    { no: '18', key: 'Mash', name: 'Tuşa Abanma', scene: Mash },
    { no: '19', key: 'Arrows', name: 'Ok Dizisi', scene: Arrows },
    { no: '20', key: 'Timing', name: 'Tam Zamanında', scene: Timing },
    { no: '21', key: 'NarrowPath', name: 'Dar Yol', scene: NarrowPath },
    { no: '22', key: 'DragToShadow', name: 'Yerine Sürükle', scene: DragToShadow },
    { no: '23', key: 'ConnectDots', name: 'Noktaları Birleştir', scene: ConnectDots },
    { no: '24', key: 'Pipes', name: 'Boruları Çevir', scene: Pipes },
    // Daha önce seçilmiş iki oyun; karşılaştırmak için burada.
    { no: '✓', key: 'StroopPrototype', name: 'Stroop (seçildi)', scene: StroopPrototype },
    { no: '✓', key: 'TypingPrototype', name: 'Hızlı Yazma (seçildi)', scene: TypingPrototype }
];

// Maçta kullanılan Mini Oyun havuzu. Stroop ve Hızlı Yazma ortak iskeleti (MiniGame) kullanmadığı için
// henüz Maça bağlanamıyor; ikisi de iskelete taşınınca havuza girecek.
export const MATCH_GAMES = GAMES.filter(game => game.no !== '✓');
