// PROTOTİP: Karşıya Geç Mini Oyununun trafiği. Phaser'sız: araçların şeritteki yerini süreden hesaplar.
// Araçların düzeni ve hızı sabit (rastgele değil): aynı Etapta bütün Takımlar aynı trafiği görür.

// Yukarıdan aşağıya şeritler. speed: piksel/saniye (eksi = sola), gap: iki araç arası, width: araç boyu.
export const LANES = [
    { speed: 170, gap: 300, width: 90 },
    { speed: -230, gap: 380, width: 120 },
    { speed: 140, gap: 250, width: 80 },
    { speed: -300, gap: 460, width: 110 },
    { speed: 200, gap: 330, width: 90 }
];

// Şerit, ekrandan biraz uzun bir halka gibi düşünülür; araçlar bir uçtan çıkıp diğerinden girer.
const MIN_TRACK_LENGTH = 1250;
const TRACK_START_X = -110; // halka ekranın iki yanından taşar; araçlar görünmeyen yerde başa sarar

/** Bir aracın şeritteki yeri: `lane` LANES sırası, `offset` başlangıçtaki konumu, `track` şerit halkasının boyu. */
export type CarSlot = { lane: number; offset: number; track: number };

/** Her şerit için, aralarında şeridin `gap`'i kadar boşlukla dizilmiş araçlar. */
export function trafficSlots(): CarSlot[] {
    return LANES.flatMap((lane, i) => {
        const count = Math.ceil(MIN_TRACK_LENGTH / lane.gap);
        return Array.from({ length: count }, (_, n) => ({ lane: i, offset: n * lane.gap, track: count * lane.gap }));
    });
}

/** Aracın `elapsed` saniye sonraki merkezinin ekrandaki x'i. */
export function carX(car: CarSlot, elapsed: number): number {
    const travelled = car.offset + LANES[car.lane].speed * elapsed;
    return (((travelled % car.track) + car.track) % car.track) + TRACK_START_X;
}
