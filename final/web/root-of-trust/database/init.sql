-- ============================================================================
--  ROOT OF TRUST — Verdant Dynamics Greenhouse Management Platform
--  Database schema + facility template data
--
--  Template tables (tpl_*) describe the canonical facility layout.
--  Every operator session receives an isolated *workspace*: a private copy of
--  plots, sensors and telemetry cloned from these templates at login time.
-- ============================================================================

PRAGMA foreign_keys = ON;

-- ---------------------------------------------------------------------------
--  Identity
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS users (
  id            INTEGER PRIMARY KEY AUTOINCREMENT,
  username      TEXT    NOT NULL UNIQUE,
  display_name  TEXT    NOT NULL,
  role          TEXT    NOT NULL,           -- operator | agronomist | administrator
  clearance     TEXT    NOT NULL,           -- L1 .. L4
  department    TEXT    NOT NULL,
  password_hash TEXT    NOT NULL,
  created_at    INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS sessions (
  id           TEXT    PRIMARY KEY,
  user_id      INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  workspace_id TEXT    NOT NULL,
  created_at   INTEGER NOT NULL,
  expires_at   INTEGER NOT NULL
);

-- ---------------------------------------------------------------------------
--  Facility templates
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS tpl_plots (
  code               TEXT PRIMARY KEY,
  name               TEXT NOT NULL,
  crop               TEXT NOT NULL,
  zone               TEXT NOT NULL,
  area_m2            REAL NOT NULL,
  owner_username     TEXT NOT NULL,     -- telemetry write authority
  custodian_username TEXT NOT NULL,     -- harvest request authority
  classification     TEXT NOT NULL,     -- STANDARD | CONTROLLED | RESTRICTED
  vault_linked       INTEGER NOT NULL DEFAULT 0,
  growth_stage       TEXT NOT NULL,
  planted_days_ago   INTEGER NOT NULL,
  moisture_min       REAL NOT NULL,
  moisture_max       REAL NOT NULL,
  ph_min             REAL NOT NULL,
  ph_max             REAL NOT NULL,
  nitrogen_min       REAL NOT NULL,
  requires_reference INTEGER NOT NULL DEFAULT 0,
  description        TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS tpl_sensors (
  sensor_id         TEXT PRIMARY KEY,
  plot_code         TEXT NOT NULL REFERENCES tpl_plots(code),
  model             TEXT NOT NULL,
  firmware          TEXT NOT NULL,
  calibration_class TEXT NOT NULL,      -- field | reference
  last_seq          INTEGER NOT NULL,
  status            TEXT NOT NULL DEFAULT 'ACTIVE'
);

-- Baseline environmental profile used to synthesise deterministic history.
CREATE TABLE IF NOT EXISTS tpl_profiles (
  plot_code     TEXT PRIMARY KEY REFERENCES tpl_plots(code),
  moisture_base REAL NOT NULL,
  ph_base       REAL NOT NULL,
  nitrogen_base REAL NOT NULL,
  temp_base     REAL NOT NULL,
  humidity_base REAL NOT NULL
);

-- ---------------------------------------------------------------------------
--  Per-session workspaces
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS workspaces (
  id            TEXT PRIMARY KEY,
  user_id       INTEGER NOT NULL,
  created_at    INTEGER NOT NULL,
  last_active   INTEGER NOT NULL,
  vault_unlocked INTEGER NOT NULL DEFAULT 0,
  unlocked_at   INTEGER
);

CREATE TABLE IF NOT EXISTS plots (
  workspace_id       TEXT NOT NULL REFERENCES workspaces(id) ON DELETE CASCADE,
  code               TEXT NOT NULL,
  name               TEXT NOT NULL,
  crop               TEXT NOT NULL,
  zone               TEXT NOT NULL,
  area_m2            REAL NOT NULL,
  owner_username     TEXT NOT NULL,
  custodian_username TEXT NOT NULL,
  classification     TEXT NOT NULL,
  vault_linked       INTEGER NOT NULL,
  growth_stage       TEXT NOT NULL,
  planted_at         INTEGER NOT NULL,
  moisture_min       REAL NOT NULL,
  moisture_max       REAL NOT NULL,
  ph_min             REAL NOT NULL,
  ph_max             REAL NOT NULL,
  nitrogen_min       REAL NOT NULL,
  requires_reference INTEGER NOT NULL,
  description        TEXT NOT NULL,
  harvest_status     TEXT NOT NULL DEFAULT 'GROWING',  -- GROWING | SCHEDULED
  PRIMARY KEY (workspace_id, code)
);

CREATE TABLE IF NOT EXISTS sensors (
  workspace_id      TEXT NOT NULL REFERENCES workspaces(id) ON DELETE CASCADE,
  sensor_id         TEXT NOT NULL,
  plot_code         TEXT NOT NULL,
  model             TEXT NOT NULL,
  firmware          TEXT NOT NULL,
  calibration_class TEXT NOT NULL,
  last_seq          INTEGER NOT NULL,
  status            TEXT NOT NULL,
  PRIMARY KEY (workspace_id, sensor_id)
);

CREATE TABLE IF NOT EXISTS telemetry (
  id           INTEGER PRIMARY KEY AUTOINCREMENT,
  workspace_id TEXT    NOT NULL REFERENCES workspaces(id) ON DELETE CASCADE,
  plot_code    TEXT    NOT NULL,
  sensor_id    TEXT    NOT NULL,
  seq          INTEGER NOT NULL,
  captured_at  INTEGER NOT NULL,
  moisture     REAL    NOT NULL,
  ph           REAL    NOT NULL,
  nitrogen     REAL    NOT NULL,
  temperature  REAL,
  humidity     REAL,
  source_class TEXT    NOT NULL,      -- field | reference
  manifest_id  TEXT                   -- NULL for facility baseline data
);
CREATE INDEX IF NOT EXISTS idx_telemetry_ws_plot ON telemetry(workspace_id, plot_code, captured_at);

CREATE TABLE IF NOT EXISTS manifests (
  id           INTEGER PRIMARY KEY AUTOINCREMENT,
  workspace_id TEXT    NOT NULL REFERENCES workspaces(id) ON DELETE CASCADE,
  manifest_ref TEXT    NOT NULL,
  submitted_at INTEGER NOT NULL,
  plot_code    TEXT,
  sensor_id    TEXT,
  readings     INTEGER NOT NULL DEFAULT 0,
  status       TEXT    NOT NULL,      -- ACCEPTED | REJECTED
  digest       TEXT    NOT NULL,
  detail       TEXT    NOT NULL
);

CREATE TABLE IF NOT EXISTS harvest_requests (
  id           INTEGER PRIMARY KEY AUTOINCREMENT,
  workspace_id TEXT    NOT NULL REFERENCES workspaces(id) ON DELETE CASCADE,
  plot_code    TEXT    NOT NULL,
  requested_at INTEGER NOT NULL,
  status       TEXT    NOT NULL,      -- APPROVED | DENIED
  report       TEXT    NOT NULL
);

CREATE TABLE IF NOT EXISTS activity (
  id           INTEGER PRIMARY KEY AUTOINCREMENT,
  workspace_id TEXT    NOT NULL REFERENCES workspaces(id) ON DELETE CASCADE,
  ts           INTEGER NOT NULL,
  level        TEXT    NOT NULL,      -- info | success | warn | alert
  category     TEXT    NOT NULL,
  message      TEXT    NOT NULL
);

-- ---------------------------------------------------------------------------
--  Facility template data
-- ---------------------------------------------------------------------------
INSERT OR IGNORE INTO tpl_plots VALUES
 ('GH-01','Lumen Lettuce Bay','Butterhead Lettuce','North Atrium',   184.0,'operator.kestrel','operator.kestrel','STANDARD',  0,'Vegetative',  31, 55, 75, 5.8, 6.8,  90, 0,
  'Hydroponic NFT channels under full-spectrum LED canopy. Fast-cycle crop used for operator certification.'),
 ('GH-02','Basil Terrace','Genovese Basil','North Atrium',            96.5,'operator.kestrel','operator.kestrel','STANDARD',  0,'Flowering',   44, 50, 70, 6.0, 7.0, 110, 0,
  'Tiered substrate beds with drip irrigation. Aromatic yield monitored for essential-oil contract.'),
 ('GH-03','Cherry Tomato Spire','Sungold Cherry Tomato','East Wing', 240.0,'operator.kestrel','operator.kestrel','STANDARD',  0,'Fruiting',    68, 60, 80, 6.2, 6.8, 130, 0,
  'Vertical trellis towers with pollination drones. Fruit set tracked by the vision subsystem.'),
 ('GH-04','Strawberry Vertical Array','Albion Strawberry','East Wing',152.0,'agr.lindqvist','agr.lindqvist','STANDARD',      0,'Fruiting',    57, 60, 75, 5.5, 6.5, 100, 0,
  'Gutter-mounted everbearing cultivar. Managed by the Agronomy team.'),
 ('GH-05','Saffron Crocus Chamber','Crocus sativus','Climate Vault B', 48.0,'agr.lindqvist','agr.lindqvist','CONTROLLED',    0,'Dormant',     12, 35, 50, 6.0, 8.0,  60, 1,
  'Cold-cycle chamber replicating Mediterranean dormancy. High-value spice line.'),
 ('GH-07','Genesis Seed Reserve','Heirloom Wheat — Seed Line VD-G0','Root Vault', 64.0,'agr.lindqvist','operator.kestrel','RESTRICTED', 1,'Maturation', 112, 60, 70, 6.2, 6.8, 180, 1,
  'Founding germplasm line for the Verdant breeding programme. Harvest output is sealed into the Secure Harvest Vault. Night-shift operators act as harvest custodians.');

INSERT OR IGNORE INTO tpl_sensors VALUES
 ('VD-SN-0101','GH-01','Terrasense TS-4 Soil Probe',   'fw 4.2.1','field',     1208,'ACTIVE'),
 ('VD-SN-0102','GH-01','Terrasense TS-4 Soil Probe',   'fw 4.2.1','field',      977,'ACTIVE'),
 ('VD-SN-0201','GH-02','Terrasense TS-4 Soil Probe',   'fw 4.2.0','field',      655,'ACTIVE'),
 ('VD-SN-0301','GH-03','Terrasense TS-6 Multiprobe',   'fw 6.0.3','field',     2311,'ACTIVE'),
 ('VD-SN-0302','GH-03','Terrasense TS-6 Multiprobe',   'fw 6.0.3','field',     2290,'MAINTENANCE'),
 ('VD-SN-0401','GH-04','Terrasense TS-6 Multiprobe',   'fw 6.0.3','field',     1874,'ACTIVE'),
 ('VD-RF-0501','GH-05','Halcyon RX-9 Reference Probe', 'fw 9.1.0','reference',  402,'ACTIVE'),
 ('VD-RF-0701','GH-07','Halcyon RX-9 Reference Probe', 'fw 9.1.0','reference', 4410,'ACTIVE'),
 ('VD-RF-0702','GH-07','Halcyon RX-9 Reference Probe', 'fw 9.1.0','reference', 4388,'ACTIVE');

INSERT OR IGNORE INTO tpl_profiles VALUES
 ('GH-01', 64.0, 6.30, 104.0, 21.5, 68.0),
 ('GH-02', 58.0, 6.55,  96.0, 23.0, 61.0),
 ('GH-03', 71.0, 6.45, 121.0, 24.5, 72.0),
 ('GH-04', 66.0, 6.05, 112.0, 20.5, 70.0),
 ('GH-05', 42.0, 7.10,  58.0, 12.0, 45.0),
 ('GH-07', 65.5, 6.48, 141.0, 18.0, 55.0);
