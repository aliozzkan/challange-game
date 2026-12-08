// GELİŞTİRME ARACI: Bot sayfası (bots.html). Oda kodunu ve bot sayısını alır, botları başlatır, durumlarını gösterir.
// Adres parametreleri: ?oda=KOD&n=3&min=3&max=12&kop=0.1  (hepsi sayfadaki forma da yazılabilir)

import { Bot } from './Bot.ts';
import { MAX_PLAYERS } from '../game/prototype/online/RoomState.ts';

const MAX_BOTS = MAX_PLAYERS - 1; // bir yer Oda Sahibinin
const MIN_BOTS = 1;
const JOIN_STAGGER_MS = 400;
const DEFAULT = { count: 3, minSeconds: 3, maxSeconds: 12, flakiness: 0 };
// Süre alanı boş ya da 0 ise yerine bu kullanılır.
const FALLBACK_SECONDS = 1;

const params = new URLSearchParams(window.location.search);
const $ = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;

const codeInput = $<HTMLInputElement>('code');
const countInput = $<HTMLInputElement>('count');
const minInput = $<HTMLInputElement>('min');
const maxInput = $<HTMLInputElement>('max');
const flakyInput = $<HTMLInputElement>('flaky');

codeInput.value = params.get('oda') ?? '';
countInput.value = params.get('n') ?? String(DEFAULT.count);
countInput.max = String(MAX_BOTS);
minInput.value = params.get('min') ?? String(DEFAULT.minSeconds);
maxInput.value = params.get('max') ?? String(DEFAULT.maxSeconds);
flakyInput.value = params.get('kop') ?? String(DEFAULT.flakiness);

let bots: Bot[] = [];

function render() {
    $('bots').replaceChildren(...bots.map(botRow));
}

// Etap metni Oda Sahibinden gelen Mini Oyun adını içerir: HTML olarak değil, düz metin olarak yazılır.
function botRow(bot: Bot): HTMLTableRowElement {
    const row = document.createElement('tr');
    row.append(
        ...[bot.name, bot.status, bot.detail].map(text => {
            const cell = document.createElement('td');
            cell.textContent = text;
            return cell;
        })
    );
    return row;
}

function log(text: string) {
    const line = document.createElement('div');
    line.textContent = `${new Date().toLocaleTimeString('tr-TR')}  ${text}`;
    $('log').prepend(line);
}

function stopAll() {
    bots.forEach(bot => bot.stop());
    bots = [];
    render();
}

function start() {
    stopAll();
    const code = codeInput.value.trim().toLowerCase();
    if (!code) return log('Oda kodunu yaz (Lobideki "ODA xxxxxx" yazısı).');

    const options = {
        minSeconds: Number(minInput.value) || FALLBACK_SECONDS,
        maxSeconds: Number(maxInput.value) || FALLBACK_SECONDS,
        flakiness: Math.max(0, Math.min(1, Number(flakyInput.value) || 0))
    };
    const count = Math.max(MIN_BOTS, Math.min(MAX_BOTS, Number(countInput.value) || MIN_BOTS));
    bots = Array.from({ length: count }, (_, i) => new Bot(`Bot ${i + 1}`, options, render, log));
    render();
    // Aynı anda değil, azıcık arayla katıl: ortak eşleştirme sunucusunu yormasın.
    bots.forEach((bot, i) => setTimeout(() => void bot.join(code), i * JOIN_STAGGER_MS));
}

$('start').addEventListener('click', start);
$('stop').addEventListener('click', stopAll);
window.addEventListener('pagehide', stopAll);
if (params.get('oda')) start();
