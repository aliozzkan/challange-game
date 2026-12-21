// Ölçüm ve Geri Bildirim kayıtlarının sözleşmesi (ADR 0002). Oyun kayıtları bu tiplerle üretir,
// Worker (worker/src) gelen her kaydı parseRecord'dan geçirir. Kayıt biçiminin tek kaynağı burasıdır;
// worker/README.md ve worker/schema.sql buraya işaret eder. DOM, Phaser ya da ağ kodu içermez.

import {
    MATCH_DURATIONS_MIN,
    MAX_PLAYERS,
    MAX_TARGET_SCORE,
    MAX_TEAM_SIZE,
    MAX_TEAMS,
    MIN_TARGET_SCORE,
    MIN_TEAMS
} from './limits.ts';

/** Worker'ın bir istekte kabul ettiği en fazla kayıt. */
export const MAX_BATCH = 50;
/** Serbest yazıların (text, userAgent) saklanan en fazla uzunluğu. Uzun yazı reddedilmez, Worker'da kesilir. */
export const MAX_TEXT = 1000;

export const MATCH_END_REASONS = ['target_reached', 'time_up', 'final_round', 'last_team', 'no_team'] as const;
export const LEG_RESULTS = ['completed', 'round_over', 'disconnected'] as const;
export const FEEDBACK_KINDS = ['match_end', 'free'] as const;
/** Maç sonu Geri Bildiriminin puanları. */
// eslint-disable-next-line @typescript-eslint/no-magic-numbers -- puan ölçeğinin kendisi; tip de bundan türer
export const RATINGS = [1, 2, 3, 4, 5] as const;
/** Mini Oyun oyu: beğendim / beğenmedim. */
export const VOTES = [1, -1] as const;

export type MatchEndReason = (typeof MATCH_END_REASONS)[number];
export type LegResult = (typeof LEG_RESULTS)[number];
export type FeedbackKind = (typeof FEEDBACK_KINDS)[number];
export type Rating = (typeof RATINGS)[number];
export type Vote = (typeof VOTES)[number];

/** Anonim cihaz kimliği ya da Oda, Maç kimliği. */
type Id = string;
/** Epoch milisaniye; Oda Sahibinin (Geri Bildirimde Oyuncunun) saatine göre. */
type EpochMs = number;
/** Takımın id'si: Takım renginin sırası (RoomState.TEAM_NAMES). */
type TeamId = number;
/** Takım id'leri ardışık olmayabilir: silinen Takımın rengi boş kalır. */
export type TeamLineup = { team: TeamId; players: Id[] };

/**
 * Bir ölçüm kaydı. Süreler milisaniyedir; Tur ve Etap 1'den sayılır. leg_ended.progress: Etabın biten kısmı
 * (0–1). Sözleşmenin sınırları aşağıdaki FIELD_RULES'tadır.
 */
export type MeasureRecord =
    | { type: 'room_opened'; room: Id; owner: Id; at: EpochMs; version: string }
    | { type: 'room_closed'; room: Id; at: EpochMs; maxPlayers: number }
    | { type: 'player_joined'; room: Id; player: Id; at: EpochMs }
    | { type: 'player_left'; room: Id; player: Id; at: EpochMs }
    | {
          type: 'match_started';
          match: Id;
          room: Id;
          at: EpochMs;
          teams: TeamLineup[];
          targetScore: number;
          /** Maç Süresi (dakika); kapalıysa yok ya da null (D1'de NULL). */
          matchDurationMin?: number | null;
          hasBots: 0 | 1;
          version: string;
      }
    | { type: 'match_ended'; match: Id; at: EpochMs; reason: MatchEndReason; winner?: TeamId }
    | {
          type: 'round_ended';
          match: Id;
          round: number;
          startedAt: EpochMs;
          roundMs: number;
          winner: TeamId;
          points: number;
      }
    | {
          type: 'leg_ended';
          match: Id;
          round: number;
          leg: number;
          team: TeamId;
          player: Id;
          miniGame: string;
          startedAt: EpochMs;
          legMs: number;
          result: LegResult;
          progress: number;
      }
    | {
          type: 'feedback';
          kind: FeedbackKind;
          player: Id;
          room?: Id;
          match?: Id;
          rating?: Rating;
          text?: string;
          userAgent?: string;
          screen?: string;
          version: string;
      }
    | { type: 'minigame_vote'; match: Id; player: Id; miniGame: string; vote: Vote };

export type RecordType = MeasureRecord['type'];
export type RecordOf<T extends RecordType> = Extract<MeasureRecord, { type: T }>;

const MAX_ID_LENGTH = 64;
const ID = new RegExp(`^[A-Za-z0-9_-]{1,${MAX_ID_LENGTH}}$`);

/**
 * Geliştirme botlarının (src/bots) cihaz kimliği bu önekle başlar; panel bot cihazlarını buna göre ayırır. Gerçek
 * cihaz kimliği (randomId) '-' içermediği için bu önekle başlayamaz. Botlu Maçlar ise match_started.hasBots ile
 * işaretlenir.
 */
export const BOT_DEVICE_PREFIX = 'bot-';

export function isBotDevice(id: Id): boolean {
    return id.startsWith(BOT_DEVICE_PREFIX);
}

/** Ölçüm kayıtlarındaki kimlik (cihaz, Oda, Maç) biçiminde mi. Cihaz kimliği ağdan geldiği için de denetlenir. */
export function isMeasureId(value: unknown): value is Id {
    return typeof value === 'string' && ID.test(value);
}

// Bu sınırlar oyun kuralı değil, bozuk veriyi (yanlış saat, taşmış sayaç) ayıklamak için konmuş üst sınırlar.
const MIN_EPOCH_MS = 1_600_000_000_000; // 2020-09
const MAX_EPOCH_MS = 4_000_000_000_000; // 2096-10
const MAX_DURATION_MS = 86_400_000; // 24 saat
const MAX_ROUND = 1000;
const MAX_ROUND_POINTS = 100;
// Mini Oyunun sahne anahtarı ve oyunun sürümü.
const MAX_LABEL_LENGTH = 40;
// Ekran boyutu: "1920x1080".
const MAX_SCREEN_LENGTH = 20;

type Check = (value: unknown) => boolean;

const isTime: Check = value => isIntIn(value, MIN_EPOCH_MS, MAX_EPOCH_MS);
const isDuration: Check = value => isIntIn(value, 0, MAX_DURATION_MS - 1);
const isTeam: Check = value => isIntIn(value, 0, MAX_TEAMS - 1);
const isLabel: Check = value => isShortText(value, MAX_LABEL_LENGTH);
const isText: Check = value => typeof value === 'string';
const isProgress: Check = value => typeof value === 'number' && value >= 0 && value <= 1;
const intIn =
    (min: number, max: number): Check =>
    value =>
        isIntIn(value, min, max);
const oneOf =
    (values: readonly unknown[]): Check =>
    value =>
        values.includes(value);

function isIntIn(value: unknown, min: number, max: number) {
    return Number.isSafeInteger(value) && (value as number) >= min && (value as number) <= max;
}

function isShortText(value: unknown, maxLength: number) {
    return typeof value === 'string' && value.length >= 1 && value.length <= maxLength;
}

function isTeams(value: unknown) {
    if (!Array.isArray(value) || value.length < MIN_TEAMS || value.length > MAX_TEAMS) return false;
    const distinctTeams = new Set(value.map(lineup => lineup?.team)).size === value.length;
    return distinctTeams && value.every(isLineup);
}

function isLineup(value: unknown) {
    if (!isObject(value) || Object.keys(value).length !== 2 || !isTeam(value.team)) return false;
    const { players } = value;
    return (
        Array.isArray(players) && players.length >= 1 && players.length <= MAX_TEAM_SIZE && players.every(isMeasureId)
    );
}

// Her alanın denetimi ve isteğe bağlı olup olmadığı. Tip, bir türün bütün alanlarının burada olmasını ve isteğe
// bağlılığın MeasureRecord'la aynı olmasını zorlar.
type FieldRule = { check: Check; optional: boolean };
type FieldRules<R> = {
    [K in Exclude<keyof R, 'type'>]-?: { check: Check; optional: undefined extends R[K] ? true : false };
};
const required = (check: Check) => ({ check, optional: false as const });
const optional = (check: Check) => ({ check, optional: true as const });

const FIELD_RULES: { [T in RecordType]: FieldRules<RecordOf<T>> } = {
    room_opened: {
        room: required(isMeasureId),
        owner: required(isMeasureId),
        at: required(isTime),
        version: required(isLabel)
    },
    room_closed: { room: required(isMeasureId), at: required(isTime), maxPlayers: required(intIn(1, MAX_PLAYERS)) },
    player_joined: { room: required(isMeasureId), player: required(isMeasureId), at: required(isTime) },
    player_left: { room: required(isMeasureId), player: required(isMeasureId), at: required(isTime) },
    match_started: {
        match: required(isMeasureId),
        room: required(isMeasureId),
        at: required(isTime),
        teams: required(isTeams),
        targetScore: required(intIn(MIN_TARGET_SCORE, MAX_TARGET_SCORE)),
        matchDurationMin: optional(oneOf(MATCH_DURATIONS_MIN)),
        hasBots: required(oneOf([0, 1])),
        version: required(isLabel)
    },
    match_ended: {
        match: required(isMeasureId),
        at: required(isTime),
        reason: required(oneOf(MATCH_END_REASONS)),
        winner: optional(isTeam)
    },
    round_ended: {
        match: required(isMeasureId),
        round: required(intIn(1, MAX_ROUND)),
        startedAt: required(isTime),
        roundMs: required(isDuration),
        winner: required(isTeam),
        points: required(intIn(0, MAX_ROUND_POINTS))
    },
    leg_ended: {
        match: required(isMeasureId),
        round: required(intIn(1, MAX_ROUND)),
        leg: required(intIn(1, MAX_TEAM_SIZE)),
        team: required(isTeam),
        player: required(isMeasureId),
        miniGame: required(isLabel),
        startedAt: required(isTime),
        legMs: required(isDuration),
        result: required(oneOf(LEG_RESULTS)),
        progress: required(isProgress)
    },
    feedback: {
        kind: required(oneOf(FEEDBACK_KINDS)),
        player: required(isMeasureId),
        room: optional(isMeasureId),
        match: optional(isMeasureId),
        rating: optional(oneOf(RATINGS)),
        text: optional(isText),
        userAgent: optional(isText),
        screen: optional(value => isShortText(value, MAX_SCREEN_LENGTH)),
        version: required(isLabel)
    },
    minigame_vote: {
        match: required(isMeasureId),
        player: required(isMeasureId),
        miniGame: required(isLabel),
        vote: required(oneOf(VOTES))
    }
};

const RECORD_TYPES = Object.keys(FIELD_RULES) as RecordType[];

/**
 * Ağdan gelen bir değeri kayıt olarak denetler. Kayıt geçerliyse onu, değilse ilk sorunun açıklamasını döndürür.
 * İsteğe bağlı alanda null, alanın verilmemesiyle aynıdır ve dönen kayıttan çıkarılır. Tanımsız alan, eksik
 * alan ya da sınır dışı değer kaydı geçersiz kılar.
 */
export function parseRecord(value: unknown): { record: MeasureRecord } | { problem: string } {
    if (!isObject(value)) return { problem: 'kayıt bir nesne olmalı' };
    const type = RECORD_TYPES.find(recordType => recordType === value.type);
    if (!type) return { problem: `bilinmeyen tür: ${String(value.type)}` };

    const rules: Record<string, FieldRule> = FIELD_RULES[type];
    const record: Record<string, unknown> = { type };
    for (const [key, { check, optional }] of Object.entries(rules)) {
        const field = value[key];
        if (field === undefined || field === null) {
            if (!optional) return { problem: `${type}: '${key}' eksik` };
        } else if (check(field)) {
            record[key] = field;
        } else {
            return { problem: `${type}: '${key}' geçersiz` };
        }
    }
    const unknownField = Object.keys(value).find(key => key !== 'type' && !Object.keys(rules).includes(key));
    if (unknownField) return { problem: `${type}: tanımsız alan '${unknownField}'` };
    return { record: record as MeasureRecord };
}

function isObject(value: unknown): value is Record<string, unknown> {
    return typeof value === 'object' && value !== null && !Array.isArray(value);
}
