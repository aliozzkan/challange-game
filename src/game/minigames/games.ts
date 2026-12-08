// Bütün Mini Oyunların kaydı. Menü, Lobi, Maç ekranı ve oyunun açılışı (main.ts) Mini Oyunları buradan okur.

import { MS_PER_SECOND } from '../time.ts';
import type { MiniGame, MiniGameInfo } from './MiniGame.ts';
import { STROOP_COLORS, STROOP_TARGET_CORRECT } from './stroop/StroopRules.ts';
import { Stroop } from './stroop/Stroop.ts';
import { Typing } from './typing/Typing.ts';
import { ODD_ONE_ROUNDS, OddOne, SAME_SHAPE_ROUNDS, SameShape, Target, TARGET_HITS } from './attention/attention.ts';
import { DIGIT_COUNT, NUMBER_MEMORY_ROUNDS, NumberMemory, SHOW_MS } from './memory/memory.ts';
import { Bigger, BIGGER_ROUNDS, SORT_BARS_ROUNDS, SortBars } from './numbers/numbers.ts';
import {
    Anagram,
    ANAGRAM_WORDS,
    HINT_AFTER_MS,
    MISSING_LETTER_WORDS,
    MissingLetter,
    Reverse,
    REVERSE_WORDS
} from './wordgames/wordgames.ts';
import {
    ARROW_COUNT,
    Arrows,
    Mash,
    MASH_PRESSES,
    NarrowPath,
    Pipes,
    PIPES_ROUNDS,
    Timing,
    TIMING_HITS
} from './hands/hands.ts';
// Klasik arcade mekaniklerinden uyarlananlar.
import { Shooter, TARGETS_TO_HIT } from './shooter/Shooter.ts';
import { Breakout, BRICKS_TO_BREAK } from './breakout/Breakout.ts';
import { CROSSINGS_TO_WIN, Crossing } from './crossing/Crossing.ts';
import { Sokoban } from './sokoban/Sokoban.ts';
import { Flappy, GATES_TO_PASS } from './flappy/Flappy.ts';
import { OBSTACLES_TO_PASS, Runner } from './runner/Runner.ts';
import { Jumper } from './jumper/Jumper.ts';
import {
    Bridge,
    BRIDGE_PLATFORMS,
    CHOPS,
    COLOR_GATE_RINGS,
    ColorGate,
    LOCK_HITS,
    LockDot,
    Lumberjack,
    PIN_TOTAL,
    Pins,
    Tower,
    TOWER_BLOCKS
} from './onetap/onetap.ts';

/**
 * Bir Mini Oyunun kaydı: menüdeki numarası, kimliği ve kimliğini kurulurken alan sahnesi. `key` sahnenin anahtarıdır;
 * eşler arasında `match.games` ile gider ve D1'de saklanır (ADR 0002), bu yüzden değiştirilmez. Bazı anahtarlardaki
 * `Prototype` eki sınıfların eski adlarından kalma.
 */
export type GameEntry = MiniGameInfo & { no: string; scene: new (info: MiniGameInfo) => MiniGame };

export const GAMES: GameEntry[] = [
    {
        no: '1',
        key: 'OddOne',
        name: 'Farklı Olanı Bul',
        help: `Izgaradaki karakterlerden biri farklı.\nOnu tıkla. ${ODD_ONE_ROUNDS} kez.`,
        scene: OddOne
    },
    { no: '4', key: 'Target', name: 'Hedef Vur', help: `Çıkan hedefi tıkla.\n${TARGET_HITS} hedef.`, scene: Target },
    {
        no: '5',
        key: 'SameShape',
        name: 'Aynısını Seç',
        help: `Üstteki şeklin döndürülmüş hâlini seç.\nDiğerleri ayna görüntüsü. ${SAME_SHAPE_ROUNDS} kez.`,
        scene: SameShape
    },
    {
        no: '8',
        key: 'NumberMemory',
        name: 'Sayıyı Aklında Tut',
        help:
            `${DIGIT_COUNT} haneli sayı ${SHOW_MS / MS_PER_SECOND} saniye görünür.\n` +
            `Kaybolunca yaz. Yanlışsa yeni sayı gelir.\n${NUMBER_MEMORY_ROUNDS} kez.`,
        scene: NumberMemory
    },
    {
        no: '11',
        key: 'Bigger',
        name: 'Hangisi Büyük?',
        help: `Sonucu büyük olan işlemi seç.\nTıkla ya da ← → tuşlarına bas. ${BIGGER_ROUNDS} kez.`,
        scene: Bigger
    },
    {
        no: '13',
        key: 'SortBars',
        name: 'Sırala',
        help: `Çubukları en kısadan en uzuna doğru tıkla.\n${SORT_BARS_ROUNDS} kez.`,
        scene: SortBars
    },
    {
        no: '14',
        key: 'Anagram',
        name: 'Karışık Harfler',
        help:
            'Harfleri karışık kelimeyi doğru sırayla yaz.\n' +
            `${HINT_AFTER_MS / MS_PER_SECOND} saniye takılırsan bir harf açılır.\n${ANAGRAM_WORDS} kelime.`,
        scene: Anagram
    },
    {
        no: '15',
        key: 'MissingLetter',
        name: 'Eksik Harf',
        help: `Kelimedeki eksik harfe bas.\n${MISSING_LETTER_WORDS} kelime.`,
        scene: MissingLetter
    },
    {
        no: '16',
        key: 'Reverse',
        name: 'Tersten Yaz',
        help: `Kelimeyi son harfinden başlayarak yaz.\n${REVERSE_WORDS} kelime.`,
        scene: Reverse
    },
    {
        no: '18',
        key: 'Mash',
        name: 'Tuşa Abanma',
        help: `BOŞLUK tuşuna ${MASH_PRESSES} kez bas.\nBasılı tutmak sayılmaz.`,
        scene: Mash
    },
    {
        no: '19',
        key: 'Arrows',
        name: 'Ok Dizisi',
        help: `Okları soldan sağa sırayla,\nklavyenin ok tuşlarıyla bas. ${ARROW_COUNT} ok.`,
        scene: Arrows
    },
    {
        no: '20',
        key: 'Timing',
        name: 'Tam Zamanında',
        help: `İbre yeşil bölgenin üstündeyken BOŞLUK'a bas.\n${TIMING_HITS} isabet.`,
        scene: Timing
    },
    {
        no: '21',
        key: 'NarrowPath',
        name: 'Dar Yol',
        help:
            'Fareyi sarı noktaya getir, sonra koridordan çıkmadan\n' +
            'sıradaki noktaya götür. Çıkarsan son yeşil noktaya dönersin.',
        scene: NarrowPath
    },
    {
        no: '24',
        key: 'Pipes',
        name: 'Boruları Çevir',
        help: `Parçaları tıklayarak döndür.\nSol üstteki giriş ile sağ alttaki çıkış birleşsin.\n${PIPES_ROUNDS} kez.`,
        scene: Pipes
    },
    {
        no: '25',
        key: 'Pins',
        name: 'İğne Sapla',
        help: `BOŞLUK ile dönen daireye iğne sapla.\nBaşka bir iğneye çarpan iğne sayılmaz. ${PIN_TOTAL} iğne.`,
        scene: Pins
    },
    {
        no: '26',
        key: 'LockDot',
        name: 'Kilit Noktası',
        help: `Dönen çizgi sarı noktanın üstündeyken BOŞLUK'a bas.\nHer isabette yön değişir. ${LOCK_HITS} isabet.`,
        scene: LockDot
    },
    {
        no: '27',
        key: 'Tower',
        name: 'Kule',
        help: `Kayan blok alttakinin üstündeyken BOŞLUK'a bas.\nTaşan kısım kesilir. ${TOWER_BLOCKS} blok.`,
        scene: Tower
    },
    {
        no: '28',
        key: 'Bridge',
        name: 'Köprü Kur',
        help:
            "BOŞLUK'u basılı tut: çubuk uzar. Bırak: köprü olur.\n" +
            `Ucu karşı platforma denk gelmeli. ${BRIDGE_PLATFORMS} platform.`,
        scene: Bridge
    },
    {
        no: '29',
        key: 'Lumberjack',
        name: 'Oduncu',
        help:
            'SOL ve SAĞ ok tuşlarıyla o tarafa geçip ağacı kes.\n' +
            `Her kesimde ağaç bir kat iner: dalın altında kalma. ${CHOPS} kesim.`,
        scene: Lumberjack
    },
    {
        no: '30',
        key: 'ColorGate',
        name: 'Renk Kapısı',
        help: `BOŞLUK ile topu zıplat.\nHalkanın yalnızca topla aynı renkteki yerinden geç. ${COLOR_GATE_RINGS} halka.`,
        scene: ColorGate
    },
    {
        no: '31',
        key: 'ShooterPrototype',
        name: 'Uzay Nişancısı',
        help:
            '← → ile gemiyi kaydır, BOŞLUK ile ateş et.\n' +
            `${TARGETS_TO_HIT} hedefi vur. Iskalarsan mermin dönene kadar beklersin.`,
        scene: Shooter
    },
    {
        no: '32',
        key: 'BreakoutPrototype',
        name: 'Tuğla Kırma',
        help:
            '← → ile raketi kaydır, topu düşürme.\n' +
            `${BRICKS_TO_BREAK} tuğla kır. Top raketin kenarına çarparsa yana doğru gider.`,
        scene: Breakout
    },
    {
        no: '33',
        key: 'CrossingPrototype',
        name: 'Karşıya Geç',
        help:
            'Ok tuşlarıyla kare kare ilerle, araçlara çarpmadan\n' +
            `karşıya ${CROSSINGS_TO_WIN} kez geç. Çarparsan yolun başına dönersin.`,
        scene: Crossing
    },
    {
        no: '34',
        key: 'SokobanPrototype',
        name: 'Kutu İtme',
        help:
            'Ok tuşlarıyla yürü, kutuları iterek sarı noktalara koy.\n' +
            'Kutu yalnızca itilir, çekilmez. Sıkışırsan R: bölümü baştan al.',
        scene: Sokoban
    },
    {
        no: '35',
        key: 'FlappyPrototype',
        name: 'Kanat Çırp',
        help:
            'BOŞLUK ile kanat çırp, kapıların boşluğundan geç.\n' +
            `${GATES_TO_PASS} kapı. Çarparsan o kapının biraz gerisine dönersin.`,
        scene: Flappy
    },
    {
        no: '36',
        key: 'RunnerPrototype',
        name: 'Engelli Koşu',
        help: `Kırmızı engelde zıpla (BOŞLUK ya da ↑),\nmavi engelde eğil (↓ basılı tut). ${OBSTACLES_TO_PASS} engel.`,
        scene: Runner
    },
    {
        no: '37',
        key: 'JumperPrototype',
        name: 'Yukarı Zıpla',
        help:
            '← → ile yönlendir, platformlara basarak yeşile çık.\n' +
            'Kenardan çıkınca öbür kenardan girersin. Düşersen son platformuna dönersin.',
        scene: Jumper
    },
    {
        no: '38',
        key: 'StroopPrototype',
        name: 'Stroop',
        help:
            'Üstte yazan talimata göre\nYAZININ anlamını ya da RENGİNİ seç.\n' +
            `Tıkla ya da 1–${STROOP_COLORS.length} tuşlarına bas. ${STROOP_TARGET_CORRECT} soru.`,
        scene: Stroop
    },
    {
        no: '39',
        key: 'TypingPrototype',
        name: 'Hızlı Yazma',
        help: 'Ekrandaki kelimeleri aynen yaz.\nYanlış harf seni ilerletmez.',
        scene: Typing
    }
];

/** Maçta kullanılan Mini Oyun havuzu: menüde görünen her oyun Maça da girer. */
export const MATCH_GAMES = GAMES;

/** Mini Oyunun ekranda görünen adı; bilinmeyen anahtar olduğu gibi, anahtar yoksa '?' yazılır. */
export const gameName = (key: string | undefined) =>
    key === undefined ? '?' : (GAMES.find(g => g.key === key)?.name ?? key);

/** Mini Oyunun kuralları; anahtar yoksa ya da bilinmiyorsa boş. */
export const gameHelp = (key: string | undefined) => GAMES.find(g => g.key === key)?.help ?? '';
