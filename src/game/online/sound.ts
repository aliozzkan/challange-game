// Oyunun sesleri. Dosya yok: hepsi Web Audio ile kodla üretilir (yumuşak üçgen dalga, düşük seviye, en fazla ~0,6 sn).
// Ofis oyunu olduğu için yalnızca dört anın sesi var (.scratch/arayuz/spec.md): sıran geldi, Tur Açılışı geri sayımı
// ve BAŞLA, Tur Sonu, Maç sonu. Tıklama, Tepki, Devir, Etap Sonucu ve Mini Oyunların içi sessizdir.

const MUTE_KEY = 'challange-race-muted';
const VOLUME = 0.09;
// Ses zarfı: VOLUME'a ATTACK_SEC'te çıkar, sürenin SUSTAIN_PART'ı boyunca kalır, sonra sıfıra iner. Ani başlayıp
// biten ses tıkırdar.
const ATTACK_SEC = 0.005;
const SUSTAIN_PART = 0.7;
// Osilatör ses sıfıra indikten biraz sonra durur ki sesin kuyruğu kesilmesin.
const STOP_AFTER_SEC = 0.02;
// Art arda çalan notalardan her biri adımın bu kadarını sürer; aradaki boşluk notaları ayırır.
const NOTE_PART = 0.9;
const TITLE_BLINK_MS = 600;

let audio: AudioContext | null = null;
let muted = (() => {
    try {
        return localStorage.getItem(MUTE_KEY) === '1';
    } catch {
        return false;
    }
})();

export const isMuted = () => muted;

export function setMuted(value: boolean) {
    muted = value;
    try {
        localStorage.setItem(MUTE_KEY, value ? '1' : '0');
    } catch {
        /* gizli sekme: tercih yalnızca bu oturumda */
    }
}

function context() {
    audio ??= new AudioContext();
    if (audio.state === 'suspended') void audio.resume();
    return audio;
}

// MIDI nota numaraları.
const NOTE = { E3: 52, G3: 55, C4: 60, D4: 62, E4: 64, G4: 67, A4: 69, C5: 72, E5: 76, G5: 79, C6: 84, E6: 88 };
const A4_HZ = 440;
const NOTES_PER_OCTAVE = 12;
const midiToHz = (note: number) => A4_HZ * Math.pow(2, (note - NOTE.A4) / NOTES_PER_OCTAVE);

function tone(note: number, delaySec: number, durationSec: number, slideToNote?: number) {
    const ctx = context();
    const start = ctx.currentTime + delaySec;
    const oscillator = ctx.createOscillator();
    const gain = ctx.createGain();
    oscillator.type = 'triangle';
    oscillator.frequency.setValueAtTime(midiToHz(note), start);
    if (slideToNote !== undefined)
        oscillator.frequency.exponentialRampToValueAtTime(midiToHz(slideToNote), start + durationSec);
    gain.gain.setValueAtTime(0, start);
    gain.gain.linearRampToValueAtTime(VOLUME, start + ATTACK_SEC);
    gain.gain.setValueAtTime(VOLUME, start + durationSec * SUSTAIN_PART);
    gain.gain.linearRampToValueAtTime(0, start + durationSec);
    oscillator.connect(gain).connect(ctx.destination);
    oscillator.start(start);
    oscillator.stop(start + durationSec + STOP_AFTER_SEC);
}

/** Her biri stepSec süren kısa notalar, ardından isteğe bağlı uzun bir son nota (slideTo'ya kayarak). */
type Jingle = {
    notes: number[];
    stepSec: number;
    last?: { note: number; durationSec: number; slideTo?: number };
};

function playJingle({ notes, stepSec, last }: Jingle) {
    notes.forEach((note, i) => tone(note, i * stepSec, stepSec * NOTE_PART));
    if (last) tone(last.note, notes.length * stepSec, last.durationSec, last.slideTo);
}

const { E3, G3, C4, D4, E4, G4, A4, C5, E5, G5, C6, E6 } = NOTE;
const SOUNDS = {
    // sıran geldi
    turn: { notes: [E5, C6], stepSec: 0.09 },
    // Tur Açılışı: 3, 2, 1
    countdown: { notes: [], stepSec: 0, last: { note: A4, durationSec: 0.1 } },
    // BAŞLA!
    go: { notes: [C5, G5], stepSec: 0.06, last: { note: C6, durationSec: 0.3 } },
    // Tur Sonu: Turu aldık
    roundWin: { notes: [C5, E5, G5], stepSec: 0.08, last: { note: C6, durationSec: 0.32 } },
    // Tur Sonu: Turu kaçırdık
    roundLose: { notes: [G4, E4], stepSec: 0.12, last: { note: C4, durationSec: 0.32, slideTo: G3 } },
    // Maç sonu: zafer
    victory: { notes: [C5, E5, G5, C6], stepSec: 0.08, last: { note: E6, durationSec: 0.28 } },
    // Maç sonu: mağlubiyet
    defeat: { notes: [E4, D4], stepSec: 0.15, last: { note: C4, durationSec: 0.3, slideTo: E3 } }
} satisfies Record<string, Jingle>;
export type SoundName = keyof typeof SOUNDS;

export function play(name: SoundName) {
    if (muted) return;
    try {
        playJingle(SOUNDS[name]);
    } catch {
        /* ses çalınamadıysa oyun sürer */
    }
}

let blinking = false;
/** Sıran geldi: sekme arka plandaysa başlık Oyuncu sekmeye dönene kadar yanıp söner. Ses kapalıyken de çalışır. */
export function alertTurn() {
    if (!document.hidden || blinking) return;
    blinking = true;
    const original = document.title;
    let on = false;
    const timer = setInterval(() => {
        on = !on;
        document.title = on ? '▶ SIRAN GELDİ!' : original;
    }, TITLE_BLINK_MS);
    const stop = () => {
        if (document.hidden) return;
        clearInterval(timer);
        document.title = original;
        blinking = false;
        document.removeEventListener('visibilitychange', stop);
    };
    document.addEventListener('visibilitychange', stop);
}
