// GELİŞTİRME ARACI: Bot sayfası (bots.html). Oda kodunu ve bot sayısını alır, botları başlatır, durumlarını gösterir.
// Adres parametreleri: ?oda=KOD&n=3&min=3&max=12&kop=0.1  (hepsi sayfadaki forma da yazılabilir)

import { Bot } from './Bot';
import { MAX_PLAYERS } from '../game/prototype/online/RoomState';

const MAX_BOTS = MAX_PLAYERS - 1;   // bir yer Oda Sahibinin
const JOIN_STAGGER_MS = 400;

const params = new URLSearchParams(window.location.search);
const $ = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;

const codeInput = $<HTMLInputElement>('code');
const countInput = $<HTMLInputElement>('count');
const minInput = $<HTMLInputElement>('min');
const maxInput = $<HTMLInputElement>('max');
const flakyInput = $<HTMLInputElement>('flaky');

codeInput.value = params.get('oda') ?? '';
countInput.value = params.get('n') ?? '3';
minInput.value = params.get('min') ?? '3';
maxInput.value = params.get('max') ?? '12';
flakyInput.value = params.get('kop') ?? '0';

let bots: Bot[] = [];

function render () {
    $('bots').innerHTML = bots.map(bot =>
        `<tr><td>${bot.name}</td><td>${bot.status}</td><td>${bot.detail}</td></tr>`).join('');
}

function log (text: string) {
    const line = document.createElement('div');
    line.textContent = `${new Date().toLocaleTimeString('tr-TR')}  ${text}`;
    $('log').prepend(line);
}

function stopAll () {
    bots.forEach(bot => bot.stop());
    bots = [];
    render();
}

function start () {
    stopAll();
    const code = codeInput.value.trim().toLowerCase();
    if (!code) return log('Oda kodunu yaz (Lobideki "ODA xxxxxx" yazısı).');

    const options = {
        minSeconds: Number(minInput.value) || 1,
        maxSeconds: Number(maxInput.value) || 1,
        flakiness: Math.max(0, Math.min(1, Number(flakyInput.value) || 0))
    };
    const count = Math.max(1, Math.min(MAX_BOTS, Number(countInput.value) || 1));
    bots = Array.from({ length: count }, (_, i) => new Bot(`Bot ${i + 1}`, options, render, log));
    render();
    // Aynı anda değil, azıcık arayla katıl: ortak eşleştirme sunucusunu yormasın.
    bots.forEach((bot, i) => setTimeout(() => void bot.join(code), i * JOIN_STAGGER_MS));
}

$('start').addEventListener('click', start);
$('stop').addEventListener('click', stopAll);
window.addEventListener('pagehide', stopAll);
if (params.get('oda')) start();
