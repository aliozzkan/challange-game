-- Ölçüm ve Geri Bildirim tabloları (bkz. ADR 0002, .scratch/olcumleme/spec.md).
-- Sütunlara giden kayıtların alanları, izinli değerleri ve sınırları sözleşmededir: src/shared/measure.ts.
-- Zamanlar epoch milisaniyedir ve Oda Sahibinin (Geri Bildirimde Oyuncunun) saatine göredir;
-- received_at ise Worker'ın kendi saatidir.
-- Oyuncular yalnızca anonim cihaz kimliğiyle (player_id) tutulur; isim tutulmaz.

CREATE TABLE IF NOT EXISTS rooms (
    room_id      TEXT PRIMARY KEY,
    owner_id     TEXT NOT NULL,
    opened_at    INTEGER NOT NULL,
    closed_at    INTEGER,
    max_players  INTEGER,
    version      TEXT NOT NULL,
    received_at  INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS room_players (
    id           INTEGER PRIMARY KEY AUTOINCREMENT,
    room_id      TEXT NOT NULL,
    player_id    TEXT NOT NULL,
    joined_at    INTEGER NOT NULL,
    left_at      INTEGER
);
CREATE INDEX IF NOT EXISTS room_players_room ON room_players (room_id, player_id);

-- Bitişi (ended_at) olmayan Maç panelde 3 saatten eskiyse "yarım kaldı", daha yeniyse "sürüyor" sayılır
-- (worker/src/summary.ts, ONGOING_MS).
CREATE TABLE IF NOT EXISTS matches (
    match_id         TEXT PRIMARY KEY,
    room_id          TEXT NOT NULL,
    started_at       INTEGER NOT NULL,
    ended_at         INTEGER,
    -- MATCH_END_REASONS
    end_reason       TEXT,
    winner_team      INTEGER,
    team_count       INTEGER NOT NULL,
    players_per_team INTEGER NOT NULL,
    target_score     INTEGER NOT NULL,
    -- Maç Süresi dakika; kapalıysa NULL (eski kayıtlarda da NULL)
    match_duration_min INTEGER,
    has_bots         INTEGER NOT NULL,
    version          TEXT NOT NULL,
    received_at      INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS matches_room ON matches (room_id);

CREATE TABLE IF NOT EXISTS match_players (
    match_id   TEXT NOT NULL,
    player_id  TEXT NOT NULL,
    team       INTEGER NOT NULL,
    PRIMARY KEY (match_id, player_id)
);

CREATE TABLE IF NOT EXISTS rounds (
    match_id     TEXT NOT NULL,
    round_no     INTEGER NOT NULL,
    started_at   INTEGER NOT NULL,
    round_ms     INTEGER NOT NULL,   -- Tur Süresi
    winner_team  INTEGER NOT NULL,
    points       INTEGER NOT NULL,
    received_at  INTEGER NOT NULL,
    PRIMARY KEY (match_id, round_no)
);

-- Aynı Etap birden çok satır olabilir: Oyuncu kopunca (disconnected) Takım arkadaşı baştan oynar.
CREATE TABLE IF NOT EXISTS legs (
    id           INTEGER PRIMARY KEY AUTOINCREMENT,
    match_id     TEXT NOT NULL,
    round_no     INTEGER NOT NULL,
    leg_no       INTEGER NOT NULL,
    team         INTEGER NOT NULL,
    player_id    TEXT NOT NULL,
    mini_game    TEXT NOT NULL,
    started_at   INTEGER NOT NULL,
    leg_ms       INTEGER NOT NULL,   -- Etap Süresi (geri sayım hariç)
    -- LEG_RESULTS
    result       TEXT NOT NULL,
    progress     REAL NOT NULL,      -- Etabın biten kısmı, 0–1
    received_at  INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS legs_match ON legs (match_id, round_no);
CREATE INDEX IF NOT EXISTS legs_mini_game ON legs (mini_game, result);

CREATE TABLE IF NOT EXISTS feedback (
    id           INTEGER PRIMARY KEY AUTOINCREMENT,
    kind         TEXT NOT NULL,      -- FEEDBACK_KINDS
    player_id    TEXT NOT NULL,
    room_id      TEXT,
    match_id     TEXT,
    rating       INTEGER,            -- RATINGS
    body         TEXT,
    user_agent   TEXT,
    screen       TEXT,
    version      TEXT NOT NULL,
    received_at  INTEGER NOT NULL
);
-- Bir Oyuncu bir Maç için yalnızca bir Maç sonu Geri Bildirimi verebilir.
CREATE UNIQUE INDEX IF NOT EXISTS feedback_once_per_match
    ON feedback (match_id, player_id) WHERE kind = 'match_end';

CREATE TABLE IF NOT EXISTS minigame_votes (
    match_id     TEXT NOT NULL,
    player_id    TEXT NOT NULL,
    mini_game    TEXT NOT NULL,
    vote         INTEGER NOT NULL,   -- VOTES
    received_at  INTEGER NOT NULL,
    PRIMARY KEY (match_id, player_id, mini_game)
);
