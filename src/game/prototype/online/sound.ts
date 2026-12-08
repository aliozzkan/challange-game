// Oyunun sesleri. Dosya yok: hepsi Web Audio ile kodla üretilir (yumuşak üçgen dalga, düşük seviye, en fazla ~0,6 sn).
// Ofis oyunu olduğu için yalnızca dört anın sesi var (.scratch/arayuz/spec.md): sıran geldi, Tur Açılışı geri sayımı
// ve BAŞLA, Tur Sonu, Maç sonu. Tıklama, Tepki, Devir, Etap Sonucu ve Mini Oyunların içi sessizdir.

const MUTE_KEY = 'challange-race-muted';
const VOLUME = 0.09;

let audio: AudioContext | null = null;
let muted = (() => { try { return localStorage.getItem(MUTE_KEY) === '1'; } catch { return false; } })();

export const isMuted = () => muted;

export function setMuted (value: boolean) {
    muted = value;
    try { localStorage.setItem(MUTE_KEY, value ? '1' : '0'); } catch { /* gizli sekme: tercih yalnızca bu oturumda */ }
}

function context () {
    audio ??= new AudioContext();
    if (audio.state === 'suspended') void audio.resume();
    return audio;
}

// MIDI nota numarasını frekansa çevirir (69 = La, 440 Hz).
const hz = (note: number) => 440 * Math.pow(2, (note - 69) / 12);

// Tek bir nota: at saniye sonra başlar, duration saniye sürer. slideTo verilirse frekans oraya kayar.
function tone (note: number, at: number, duration: number, slideTo?: number) {
    const ctx = context();
    const start = ctx.currentTime + at;
    const oscillator = ctx.createOscillator();
    const gain = ctx.createGain();
    oscillator.type = 'triangle';
    oscillator.frequency.setValueAtTime(hz(note), start);
    if (slideTo !== undefined) oscillator.frequency.exponentialRampToValueAtTime(hz(slideTo), start + duration);
    gain.gain.setValueAtTime(0, start);
    gain.gain.linearRampToValueAtTime(VOLUME, start + 0.005);
    gain.gain.setValueAtTime(VOLUME, start + duration * 0.7);
    gain.gain.linearRampToValueAtTime(0, start + duration);
    oscillator.connect(gain).connect(ctx.destination);
    oscillator.start(start);
    oscillator.stop(start + duration + 0.02);
}

const notes = (list: number[], step: number) => list.forEach((note, i) => tone(note, i * step, step * 0.9));

const SOUNDS = {
    turn: () => notes([76, 84], 0.09),                                       // sıran geldi
    countdown: () => tone(69, 0, 0.1),                                       // Tur Açılışı: 3, 2, 1
    go: () => { notes([72, 79], 0.06); tone(84, 0.12, 0.3); },              // BAŞLA!
    roundWin: () => { notes([72, 76, 79], 0.08); tone(84, 0.24, 0.32); },   // Tur Sonu: Turu aldık
    roundLose: () => { notes([67, 64], 0.12); tone(60, 0.24, 0.32, 55); },  // Tur Sonu: Turu kaçırdık
    victory: () => { notes([72, 76, 79, 84], 0.08); tone(88, 0.32, 0.28); },// Maç sonu: zafer
    defeat: () => { notes([64, 62], 0.15); tone(60, 0.3, 0.3, 52); }        // Maç sonu: mağlubiyet
};
export type SoundName = keyof typeof SOUNDS;

export function play (name: SoundName) {
    if (muted) return;
    try { SOUNDS[name](); } catch { /* ses çalınamadıysa oyun sürer */ }
}

// Sıran geldi: sekme arka plandaysa başlık Oyuncu sekmeye dönene kadar yanıp söner. Ses kapalıyken de çalışır.
let blinking = false;
export function alertTurn () {
    if (!document.hidden || blinking) return;
    blinking = true;
    const original = document.title;
    let on = false;
    const timer = setInterval(() => {
        on = !on;
        document.title = on ? '▶ SIRAN GELDİ!' : original;
    }, 600);
    const stop = () => {
        if (document.hidden) return;
        clearInterval(timer);
        document.title = original;
        blinking = false;
        document.removeEventListener('visibilitychange', stop);
    };
    document.addEventListener('visibilitychange', stop);
}
