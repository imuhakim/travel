<?php
// JalanBersama API — utiliti: config, DB, sesi, respons.
declare(strict_types=1);

function jk_config(): array {
    static $cfg = null; if ($cfg !== null) return $cfg;
    $local = __DIR__ . '/config.php';
    $outside = dirname(__DIR__, 3) . '/travel_data/config.php';
    if (is_file($local)) {
        $cfg = require $local;
        // Simpan salinan di luar folder web supaya deploy semula (yang memadam folder) tidak membuang config.
        $dir = $cfg['data_dir'] ?? dirname($outside);
        if (!is_dir($dir)) @mkdir($dir, 0750, true);
        $copy = rtrim($dir, '/\\') . '/config.php';
        if (is_dir($dir) && (!is_file($copy) || filemtime($copy) < filemtime($local))) @copy($local, $copy);
    } elseif (is_file($outside)) {
        $cfg = require $outside;
    } else {
        fail(503, 'Server belum dikonfigurasi.');
    }
    $cfg['data_dir'] = rtrim($cfg['data_dir'] ?? dirname($outside), '/\\');
    return $cfg;
}

function db(): PDO {
    static $pdo = null; if ($pdo) return $pdo;
    $c = jk_config();
    if (($c['driver'] ?? 'mysql') === 'sqlite') {
        $pdo = new PDO('sqlite:' . $c['sqlite']);
        $pdo->exec('PRAGMA foreign_keys = ON');
    } else {
        $pdo = new PDO("mysql:host={$c['host']};port=" . ($c['port'] ?? 3306) . ";dbname={$c['name']};charset=utf8mb4", $c['user'], $c['pass'], [PDO::ATTR_EMULATE_PREPARES => false]);
    }
    $pdo->setAttribute(PDO::ATTR_ERRMODE, PDO::ERRMODE_EXCEPTION);
    $pdo->setAttribute(PDO::ATTR_DEFAULT_FETCH_MODE, PDO::FETCH_ASSOC);
    migrate($pdo, $c['driver'] ?? 'mysql');
    backup_daily($pdo);
    return $pdo;
}

// Backup harian ringan: salinan JSON (gzip) semua jadual di luar folder web. Simpan 14 hari terakhir.
function backup_daily(PDO $pdo): void {
    $dir = jk_config()['data_dir'] . '/backups'; $today = date('Y-m-d');
    $file = "$dir/jalankira-$today.json.gz";
    if (is_file($file)) return;
    if (!is_dir($dir) && !@mkdir($dir, 0750, true)) return;
    $lock = @fopen("$dir/.lock", 'c'); if (!$lock || !flock($lock, LOCK_EX | LOCK_NB)) return;
    try {
        $dump = ['created' => date('c')];
        foreach (['users', 'trips', 'trip_members', 'trip_invites', 'files'] as $t) $dump[$t] = $pdo->query("SELECT * FROM $t")->fetchAll();
        @file_put_contents($file, gzencode(json_encode($dump, JSON_UNESCAPED_UNICODE), 6));
        $all = glob("$dir/jalankira-*.json.gz") ?: []; sort($all);
        foreach (array_slice($all, 0, max(0, count($all) - 14)) as $old) @unlink($old);
    } catch (Throwable $e) { error_log('[jalankira] backup: ' . $e->getMessage()); }
    finally { flock($lock, LOCK_UN); fclose($lock); }
}

function migrate(PDO $pdo, string $driver): void {
    $flag = jk_config()['data_dir'] . '/schema-v1.ok';
    if (is_file($flag)) return;
    $my = $driver !== 'sqlite';
    $ai = $my ? 'INT UNSIGNED AUTO_INCREMENT PRIMARY KEY' : 'INTEGER PRIMARY KEY AUTOINCREMENT';
    $txt = $my ? 'LONGTEXT' : 'TEXT';
    $eng = $my ? ' ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci' : '';
    $sql = [
        "CREATE TABLE IF NOT EXISTS users (id $ai, email VARCHAR(190) NOT NULL UNIQUE, name VARCHAR(80) NOT NULL DEFAULT '', pass VARCHAR(255) NOT NULL, created_at INT NOT NULL)$eng",
        "CREATE TABLE IF NOT EXISTS sessions (token_hash CHAR(64) PRIMARY KEY, user_id INT NOT NULL, expires INT NOT NULL)$eng",
        "CREATE TABLE IF NOT EXISTS trips (id VARCHAR(40) PRIMARY KEY, owner_id INT NOT NULL, data $txt NOT NULL, version INT NOT NULL DEFAULT 1, share_token VARCHAR(40) NULL UNIQUE, updated_at INT NOT NULL)$eng",
        "CREATE TABLE IF NOT EXISTS trip_members (trip_id VARCHAR(40) NOT NULL, user_id INT NOT NULL, role VARCHAR(10) NOT NULL, PRIMARY KEY (trip_id, user_id))$eng",
        "CREATE TABLE IF NOT EXISTS trip_invites (trip_id VARCHAR(40) NOT NULL, email VARCHAR(190) NOT NULL, role VARCHAR(10) NOT NULL, PRIMARY KEY (trip_id, email))$eng",
        "CREATE TABLE IF NOT EXISTS files (id VARCHAR(40) PRIMARY KEY, trip_id VARCHAR(40) NOT NULL, user_id INT NOT NULL, name VARCHAR(200) NOT NULL, mime VARCHAR(80) NOT NULL, size INT NOT NULL, path VARCHAR(255) NOT NULL, created_at INT NOT NULL)$eng",
        "CREATE TABLE IF NOT EXISTS attempts (ip VARCHAR(64) NOT NULL, ts INT NOT NULL)$eng",
    ];
    foreach ($sql as $q) $pdo->exec($q);
    try { $pdo->exec('CREATE INDEX idx_members_user ON trip_members (user_id)'); } catch (Throwable $e) {}
    try { $pdo->exec('CREATE INDEX idx_trips_owner ON trips (owner_id)'); } catch (Throwable $e) {}
    try { $pdo->exec('CREATE INDEX idx_files_trip ON files (trip_id)'); } catch (Throwable $e) {}
    @file_put_contents($flag, date('c'));
}

function out($data, int $code = 200): void {
    http_response_code($code);
    header('Content-Type: application/json; charset=utf-8');
    header('Cache-Control: no-store');
    echo json_encode($data, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
    exit;
}
function fail(int $code, string $msg, array $extra = []): void { out(['error' => $msg] + $extra, $code); }

function body(): array {
    static $b = null; if ($b !== null) return $b;
    $ct = $_SERVER['CONTENT_TYPE'] ?? '';
    if (stripos($ct, 'application/json') !== false) {
        $raw = file_get_contents('php://input', false, null, 0, 4 * 1024 * 1024);
        $b = json_decode($raw ?: '[]', true); if (!is_array($b)) fail(400, 'JSON tidak sah.');
    } else $b = $_POST;
    return $b;
}
function str(string $k, int $max = 500): string { $v = body()[$k] ?? ''; return mb_substr(trim((string)$v), 0, $max); }

/* ---------- sesi ---------- */
const COOKIE = 'jk_s';
function client_ip(): string { return substr($_SERVER['REMOTE_ADDR'] ?? '0', 0, 64); }
function set_session(int $uid): void {
    $tok = bin2hex(random_bytes(32)); $exp = time() + 60 * 86400;
    db()->prepare('INSERT INTO sessions (token_hash, user_id, expires) VALUES (?,?,?)')->execute([hash('sha256', $tok), $uid, $exp]);
    setcookie(COOKIE, $tok, ['expires' => $exp, 'path' => '/', 'secure' => is_https(), 'httponly' => true, 'samesite' => 'Lax']);
}
function is_https(): bool { return (!empty($_SERVER['HTTPS']) && $_SERVER['HTTPS'] !== 'off') || (($_SERVER['HTTP_X_FORWARDED_PROTO'] ?? '') === 'https'); }
function current_user(): ?array {
    static $u = false; if ($u !== false) return $u;
    $tok = $_COOKIE[COOKIE] ?? ''; $u = null;
    if (strlen($tok) === 64) {
        $st = db()->prepare('SELECT u.id, u.email, u.name FROM sessions s JOIN users u ON u.id = s.user_id WHERE s.token_hash = ? AND s.expires > ?');
        $st->execute([hash('sha256', $tok), time()]); $u = $st->fetch() ?: null;
        if ($u) $u['id'] = (int)$u['id'];
    }
    return $u;
}
function need_user(): array { $u = current_user(); if (!$u) fail(401, 'Sila log masuk.'); return $u; }
function end_session(): void {
    $tok = $_COOKIE[COOKIE] ?? '';
    if ($tok) db()->prepare('DELETE FROM sessions WHERE token_hash = ?')->execute([hash('sha256', $tok)]);
    setcookie(COOKIE, '', ['expires' => time() - 3600, 'path' => '/', 'secure' => is_https(), 'httponly' => true, 'samesite' => 'Lax']);
}
function throttle(string $what, int $max, int $window): void {
    $pdo = db(); $ip = $what . ':' . client_ip();
    $pdo->prepare('DELETE FROM attempts WHERE ts < ?')->execute([time() - 86400]);
    $st = $pdo->prepare('SELECT COUNT(*) FROM attempts WHERE ip = ? AND ts > ?'); $st->execute([$ip, time() - $window]);
    if ((int)$st->fetchColumn() >= $max) fail(429, 'Terlalu banyak cubaan. Cuba lagi dalam beberapa minit.');
    $pdo->prepare('INSERT INTO attempts (ip, ts) VALUES (?, ?)')->execute([$ip, time()]);
}

/* ---------- akses trip ---------- */
function trip_role(string $tripId, int $uid): ?string {
    $st = db()->prepare('SELECT owner_id FROM trips WHERE id = ?'); $st->execute([$tripId]); $o = $st->fetchColumn();
    if ($o === false) return null;
    if ((int)$o === $uid) return 'owner';
    $st = db()->prepare('SELECT role FROM trip_members WHERE trip_id = ? AND user_id = ?'); $st->execute([$tripId, $uid]);
    $r = $st->fetchColumn(); return $r === false ? null : (string)$r;
}
function need_role(string $tripId, int $uid, array $roles): string {
    $r = trip_role($tripId, $uid);
    if ($r === null) fail(404, 'Trip tidak dijumpai atau anda tiada akses.');
    if (!in_array($r, $roles, true)) fail(403, 'Anda tiada kebenaran untuk tindakan ini.');
    return $r;
}
function valid_id(string $id): string { if (!preg_match('/^[A-Za-z0-9_-]{4,40}$/', $id)) fail(400, 'ID tidak sah.'); return $id; }
function rand_id(int $n = 12): string { return substr(strtr(base64_encode(random_bytes($n)), '+/=', '-_x'), 0, (int)ceil($n * 4 / 3)); }
