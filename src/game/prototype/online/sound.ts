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

// 69 = La, 440 Hz.
const midiToHz = (note: number) => 440 * Math.pow(2, (note - 69) / 12);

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

const notes = (list: number[], step: number) => list.forEach((note, i) => tone(note, i * step, step * NOTE_PART));

const SOUNDS = {
    // sıran geldi
    turn: () => notes([76, 84], 0.09),
    // Tur Açılışı: 3, 2, 1
    countdown: () => tone(69, 0, 0.1),
    // BAŞLA!
    go: () => {
        notes([72, 79], 0.06);
        tone(84, 0.12, 0.3);
    },
    // Tur Sonu: Turu aldık
    roundWin: () => {
        notes([72, 76, 79], 0.08);
        tone(84, 0.24, 0.32);
    },
    // Tur Sonu: Turu kaçırdık
    roundLose: () => {
        notes([67, 64], 0.12);
        tone(60, 0.24, 0.32, 55);
    },
    // Maç sonu: zafer
    victory: () => {
        notes([72, 76, 79, 84], 0.08);
        tone(88, 0.32, 0.28);
    },
    // Maç sonu: mağlubiyet
    defeat: () => {
        notes([64, 62], 0.15);
        tone(60, 0.3, 0.3, 52);
    }
};
export type SoundName = keyof typeof SOUNDS;

export function play(name: SoundName) {
    if (muted) return;
    try {
        SOUNDS[name]();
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
