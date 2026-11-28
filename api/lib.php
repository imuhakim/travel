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
    $dir = jk_config()['data_dir'];
    $my = $driver !== 'sqlite';
    if (!is_file($dir . '/schema-v1.ok')) migrate_v1($pdo, $my);
    if (!is_file($dir . '/schema-v2.ok')) migrate_v2($pdo, $my);
    if (!is_file($dir . '/schema-v3.ok')) migrate_v3($pdo, $my);
    if (!is_file($dir . '/schema-v4.ok')) migrate_v4($pdo);
    if (!is_file($dir . '/schema-v5.ok')) migrate_v5($pdo);
}
// v5: pautan jemputan edit (kawan buka pautan, log masuk, terus boleh edit)
function migrate_v5(PDO $pdo): void {
    try { $pdo->exec('ALTER TABLE trips ADD COLUMN edit_token VARCHAR(40) NULL'); } catch (Throwable $e) {}
    try { $pdo->exec('CREATE INDEX idx_trips_edit_token ON trips (edit_token)'); } catch (Throwable $e) {}
    @file_put_contents(jk_config()['data_dir'] . '/schema-v5.ok', date('c'));
}
// v4: alamat IP pada log AI (had harian untuk tetamu tanpa log masuk)
function migrate_v4(PDO $pdo): void {
    try { $pdo->exec("ALTER TABLE ai_usage ADD COLUMN ip VARCHAR(64) NOT NULL DEFAULT ''"); } catch (Throwable $e) {}
    @file_put_contents(jk_config()['data_dir'] . '/schema-v4.ok', date('c'));
}
// v3: tetapan aplikasi (termasuk kunci AI tersulit) dan log penggunaan AI
function migrate_v3(PDO $pdo, bool $my): void {
    $ai = $my ? 'INT UNSIGNED AUTO_INCREMENT PRIMARY KEY' : 'INTEGER PRIMARY KEY AUTOINCREMENT';
    $txt = $my ? 'TEXT' : 'TEXT';
    $eng = $my ? ' ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci' : '';
    $pdo->exec("CREATE TABLE IF NOT EXISTS settings (k VARCHAR(60) PRIMARY KEY, v $txt NOT NULL)$eng");
    $pdo->exec("CREATE TABLE IF NOT EXISTS ai_usage (id $ai, user_id INT NOT NULL, kind VARCHAR(20) NOT NULL, model VARCHAR(60) NOT NULL DEFAULT '', input_tokens INT NOT NULL DEFAULT 0, output_tokens INT NOT NULL DEFAULT 0, cost_usd DOUBLE NOT NULL DEFAULT 0, ok INT NOT NULL DEFAULT 1, error VARCHAR(255) NOT NULL DEFAULT '', ts INT NOT NULL)$eng");
    try { $pdo->exec('CREATE INDEX idx_ai_usage_ts ON ai_usage (ts)'); } catch (Throwable $e) {}
    @file_put_contents(jk_config()['data_dir'] . '/schema-v3.ok', date('c'));
}
/* ---------- tetapan ---------- */
function setting(string $k, $def = null) { $st = db()->prepare('SELECT v FROM settings WHERE k = ?'); $st->execute([$k]); $v = $st->fetchColumn(); return $v === false ? $def : $v; }
function set_setting(string $k, ?string $v): void {
    db()->prepare('DELETE FROM settings WHERE k = ?')->execute([$k]);
    if ($v !== null) db()->prepare('INSERT INTO settings (k, v) VALUES (?, ?)')->execute([$k, $v]);
}
// Rahsia aplikasi untuk menyulitkan kunci API (disimpan di luar folder web, dicipta sekali)
function app_secret(): string {
    $f = jk_config()['data_dir'] . '/app-secret.key';
    if (!is_file($f)) { @file_put_contents($f, base64_encode(random_bytes(SODIUM_CRYPTO_SECRETBOX_KEYBYTES)), LOCK_EX); @chmod($f, 0600); }
    $k = base64_decode((string)@file_get_contents($f)); if (strlen($k) !== SODIUM_CRYPTO_SECRETBOX_KEYBYTES) fail(500, 'Rahsia aplikasi rosak.');
    return $k;
}
function seal(string $plain): string { $n = random_bytes(SODIUM_CRYPTO_SECRETBOX_NONCEBYTES); return base64_encode($n . sodium_crypto_secretbox($plain, $n, app_secret())); }
function unseal(string $box): ?string { $b = base64_decode($box, true); if ($b === false || strlen($b) <= SODIUM_CRYPTO_SECRETBOX_NONCEBYTES) return null; $p = sodium_crypto_secretbox_open(substr($b, SODIUM_CRYPTO_SECRETBOX_NONCEBYTES), substr($b, 0, SODIUM_CRYPTO_SECRETBOX_NONCEBYTES), app_secret()); return $p === false ? null : $p; }
// v2: peranan superadmin, gantung akaun, log masuk terakhir, log tindakan admin
function migrate_v2(PDO $pdo, bool $my): void {
    foreach (["ALTER TABLE users ADD COLUMN role VARCHAR(20) NOT NULL DEFAULT 'user'", "ALTER TABLE users ADD COLUMN disabled INT NOT NULL DEFAULT 0", "ALTER TABLE users ADD COLUMN last_login INT NOT NULL DEFAULT 0"] as $q) { try { $pdo->exec($q); } catch (Throwable $e) {} }
    $ai = $my ? 'INT UNSIGNED AUTO_INCREMENT PRIMARY KEY' : 'INTEGER PRIMARY KEY AUTOINCREMENT';
    $eng = $my ? ' ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci' : '';
    $pdo->exec("CREATE TABLE IF NOT EXISTS admin_log (id $ai, admin_id INT NOT NULL, action VARCHAR(40) NOT NULL, target VARCHAR(120) NOT NULL DEFAULT '', detail VARCHAR(255) NOT NULL DEFAULT '', ip VARCHAR(64) NOT NULL DEFAULT '', ts INT NOT NULL)$eng");
    @file_put_contents(jk_config()['data_dir'] . '/schema-v2.ok', date('c'));
}
function migrate_v1(PDO $pdo, bool $my): void {
    $flag = jk_config()['data_dir'] . '/schema-v1.ok';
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
        $st = db()->prepare('SELECT u.id, u.email, u.name, u.role FROM sessions s JOIN users u ON u.id = s.user_id WHERE s.token_hash = ? AND s.expires > ? AND u.disabled = 0');
        $st->execute([hash('sha256', $tok), time()]); $u = $st->fetch() ?: null;
        if ($u) $u['id'] = (int)$u['id'];
    }
    return $u;
}
function need_user(): array { $u = current_user(); if (!$u) fail(401, 'Sila log masuk.'); return $u; }
// Superadmin: kod persediaan sekali guna (hanya hash disimpan; kod diberi kepada pemilik secara peribadi)
const ADMIN_SETUP_HASH = '5d738735bd4af3e5350c6d550dc0a257728a259923515877ddcddd26817080dc';
function need_admin(): array { $u = need_user(); if (($u['role'] ?? '') !== 'superadmin') fail(403, 'Akses superadmin sahaja.'); return $u; }
function admin_log(int $adminId, string $action, string $target = '', string $detail = ''): void {
    db()->prepare('INSERT INTO admin_log (admin_id, action, target, detail, ip, ts) VALUES (?,?,?,?,?,?)')->execute([$adminId, $action, mb_substr($target, 0, 120), mb_substr($detail, 0, 255), client_ip(), time()]);
}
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
