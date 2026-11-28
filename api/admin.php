<?php
// JalanBersama — endpoint superadmin. Dimuatkan oleh index.php selepas semakan CSRF.
declare(strict_types=1);

$pdo = db();
$now = time();
$count = fn(string $sql, array $p = []) => (int)(function () use ($pdo, $sql, $p) { $st = $pdo->prepare($sql); $st->execute($p); return $st->fetchColumn(); })();
$superCount = fn() => $count("SELECT COUNT(*) FROM users WHERE role = 'superadmin' AND disabled = 0");
$tripName = function (?string $json): array { $d = json_decode((string)$json, true) ?: []; return ['name' => mb_substr((string)($d['name'] ?? ''), 0, 120), 'dest' => mb_substr((string)($d['dest'] ?? ''), 0, 120), 'start' => (string)($d['start'] ?? ''), 'days' => count($d['days'] ?? []), 'items' => array_sum(array_map(fn($x) => count($x['items'] ?? []), $d['days'] ?? [])), 'flights' => count($d['flights'] ?? []), 'stays' => count($d['stays'] ?? []), 'expenses' => count($d['expenses'] ?? []), 'members' => count($d['members'] ?? [])]; };

switch ($a) {

case 'admin_status': {
    $u = current_user();
    out(['hasAdmin' => $superCount() > 0, 'user' => $u ? ['name' => $u['name'], 'email' => $u['email'], 'role' => $u['role'] ?? 'user'] : null]);
}

case 'admin_setup': {
    $post(); throttle('admin_setup', 5, 3600);
    if ($superCount() > 0) fail(409, 'Superadmin sudah wujud. Sila log masuk.');
    $code = strtoupper(preg_replace('/\s+/', '', str('code', 60)));
    if (!hash_equals(ADMIN_SETUP_HASH, hash('sha256', $code))) fail(403, 'Kod persediaan tidak sah.');
    $email = strtolower(str('email', 190)); $name = str('name', 80); $pass = (string)(body()['password'] ?? '');
    if (!filter_var($email, FILTER_VALIDATE_EMAIL)) fail(422, 'Emel tidak sah.');
    if (mb_strlen($pass) < 10) fail(422, 'Kata laluan superadmin mesti sekurang-kurangnya 10 aksara.');
    $st = $pdo->prepare('SELECT id, pass FROM users WHERE email = ?'); $st->execute([$email]); $ex = $st->fetch();
    if ($ex) {
        if (!password_verify($pass, $ex['pass'])) fail(401, 'Emel ini sudah berdaftar. Masukkan kata laluan akaun itu untuk jadikannya superadmin.');
        $uid = (int)$ex['id'];
        $pdo->prepare("UPDATE users SET role = 'superadmin', disabled = 0, last_login = ? WHERE id = ?")->execute([$now, $uid]);
    } else {
        if ($name === '') fail(422, 'Sila isi nama.');
        $pdo->prepare("INSERT INTO users (email, name, pass, created_at, last_login, role) VALUES (?,?,?,?,?,'superadmin')")->execute([$email, $name, password_hash($pass, PASSWORD_DEFAULT), $now, $now]);
        $uid = (int)$pdo->lastInsertId();
    }
    admin_log($uid, 'setup', $email, 'Superadmin pertama dicipta');
    set_session($uid);
    out(['ok' => true]);
}

case 'admin_stats': {
    need_admin();
    $d7 = $now - 7 * 86400; $d30 = $now - 30 * 86400;
    $stats = [
        'users' => $count('SELECT COUNT(*) FROM users'),
        'users_new7' => $count('SELECT COUNT(*) FROM users WHERE created_at > ?', [$d7]),
        'users_active7' => $count('SELECT COUNT(*) FROM users WHERE last_login > ?', [$d7]),
        'users_active30' => $count('SELECT COUNT(*) FROM users WHERE last_login > ?', [$d30]),
        'users_disabled' => $count('SELECT COUNT(*) FROM users WHERE disabled = 1'),
        'trips' => $count('SELECT COUNT(*) FROM trips'),
        'trips_updated7' => $count('SELECT COUNT(*) FROM trips WHERE updated_at > ?', [$d7]),
        'trips_shared' => $count('SELECT COUNT(*) FROM trips WHERE share_token IS NOT NULL'),
        'members' => $count('SELECT COUNT(*) FROM trip_members'),
        'invites' => $count('SELECT COUNT(*) FROM trip_invites'),
        'files' => $count('SELECT COUNT(*) FROM files'),
        'files_bytes' => $count('SELECT COALESCE(SUM(size),0) FROM files'),
        'superadmins' => $superCount(),
    ];
    // pendaftaran 14 hari
    $days = []; for ($i = 13; $i >= 0; $i--) $days[date('Y-m-d', $now - $i * 86400)] = 0;
    $st = $pdo->prepare('SELECT created_at FROM users WHERE created_at > ?'); $st->execute([$now - 14 * 86400]);
    foreach ($st->fetchAll(PDO::FETCH_COLUMN) as $ts) { $k = date('Y-m-d', (int)$ts); if (isset($days[$k])) $days[$k]++; }
    // destinasi popular
    $dest = []; $st = $pdo->query('SELECT data FROM trips ORDER BY updated_at DESC LIMIT 2000');
    foreach ($st->fetchAll(PDO::FETCH_COLUMN) as $j) { $t = $tripName($j); $k = trim(explode(',', $t['dest'])[0]); if ($k !== '') $dest[$k] = ($dest[$k] ?? 0) + 1; }
    arsort($dest);
    $st = $pdo->query('SELECT l.action, l.target, l.detail, l.ts, u.email AS admin FROM admin_log l LEFT JOIN users u ON u.id = l.admin_id ORDER BY l.id DESC LIMIT 12');
    out(['stats' => $stats, 'signups' => $days, 'destinations' => array_slice($dest, 0, 8, true), 'log' => $st->fetchAll()]);
}

case 'admin_users': {
    need_admin();
    $q = '%' . str_replace(['%', '_'], ['\%', '\_'], mb_substr(trim((string)($_GET['q'] ?? '')), 0, 100)) . '%';
    $page = max(0, (int)($_GET['page'] ?? 0)); $lim = 50;
    $total = $count('SELECT COUNT(*) FROM users WHERE email LIKE ? OR name LIKE ?', [$q, $q]);
    $st = $pdo->prepare("SELECT u.id, u.name, u.email, u.role, u.disabled, u.created_at, u.last_login,
        (SELECT COUNT(*) FROM trips t WHERE t.owner_id = u.id) AS trips,
        (SELECT COUNT(*) FROM trip_members m WHERE m.user_id = u.id) AS member_of,
        (SELECT COUNT(*) FROM files f WHERE f.user_id = u.id) AS files
        FROM users u WHERE u.email LIKE ? OR u.name LIKE ? ORDER BY u.created_at DESC LIMIT $lim OFFSET " . ($page * $lim));
    $st->execute([$q, $q]);
    out(['total' => $total, 'page' => $page, 'per' => $lim, 'users' => array_map(fn($r) => array_merge($r, ['id' => (int)$r['id'], 'disabled' => (int)$r['disabled'], 'created_at' => (int)$r['created_at'], 'last_login' => (int)$r['last_login'], 'trips' => (int)$r['trips'], 'member_of' => (int)$r['member_of'], 'files' => (int)$r['files']]), $st->fetchAll())]);
}

case 'admin_user': {
    $post(); $me = need_admin();
    $uid = (int)(body()['user_id'] ?? 0); $op = str('op', 30);
    $st = $pdo->prepare('SELECT id, email, role, disabled FROM users WHERE id = ?'); $st->execute([$uid]); $u = $st->fetch();
    if (!$u) fail(404, 'Pengguna tidak dijumpai.');
    $self = $uid === $me['id'];
    $isSuper = $u['role'] === 'superadmin';
    if ($self && in_array($op, ['disable', 'remove_admin', 'delete'], true)) fail(422, 'Anda tidak boleh buat tindakan ini pada akaun sendiri.');
    if ($isSuper && in_array($op, ['disable', 'delete'], true)) fail(422, 'Buang peranan superadmin dahulu sebelum menggantung atau memadam akaun ini.');
    switch ($op) {
        case 'disable':
            $pdo->prepare('UPDATE users SET disabled = 1 WHERE id = ?')->execute([$uid]);
            $pdo->prepare('DELETE FROM sessions WHERE user_id = ?')->execute([$uid]);
            admin_log($me['id'], 'user_disable', $u['email']); out(['ok' => true]);
        case 'enable':
            $pdo->prepare('UPDATE users SET disabled = 0 WHERE id = ?')->execute([$uid]);
            admin_log($me['id'], 'user_enable', $u['email']); out(['ok' => true]);
        case 'make_admin':
            $pdo->prepare("UPDATE users SET role = 'superadmin' WHERE id = ?")->execute([$uid]);
            admin_log($me['id'], 'admin_add', $u['email']); out(['ok' => true]);
        case 'remove_admin':
            if ($superCount() <= 1) fail(422, 'Mesti ada sekurang-kurangnya seorang superadmin.');
            $pdo->prepare("UPDATE users SET role = 'user' WHERE id = ?")->execute([$uid]);
            admin_log($me['id'], 'admin_remove', $u['email']); out(['ok' => true]);
        case 'reset_password':
            $alpha = 'abcdefghjkmnpqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789'; $tmp = '';
            for ($i = 0; $i < 12; $i++) $tmp .= $alpha[random_int(0, strlen($alpha) - 1)];
            $pdo->prepare('UPDATE users SET pass = ? WHERE id = ?')->execute([password_hash($tmp, PASSWORD_DEFAULT), $uid]);
            $pdo->prepare('DELETE FROM sessions WHERE user_id = ?')->execute([$uid]);
            admin_log($me['id'], 'user_reset_password', $u['email']); out(['ok' => true, 'temp_password' => $tmp]);
        case 'logout_all':
            $pdo->prepare('DELETE FROM sessions WHERE user_id = ?')->execute([$uid]);
            admin_log($me['id'], 'user_logout_all', $u['email']); out(['ok' => true]);
        case 'delete':
            if (str('confirm', 190) !== $u['email']) fail(422, 'Taip emel pengguna untuk mengesahkan pemadaman.');
            $st = $pdo->prepare('SELECT id FROM trips WHERE owner_id = ?'); $st->execute([$uid]);
            foreach ($st->fetchAll(PDO::FETCH_COLUMN) as $tid) admin_delete_trip($pdo, (string)$tid);
            $st = $pdo->prepare('SELECT path FROM files WHERE user_id = ?'); $st->execute([$uid]);
            foreach ($st->fetchAll(PDO::FETCH_COLUMN) as $p) @unlink(jk_config()['data_dir'] . '/uploads/' . basename($p));
            foreach (['files' => 'user_id', 'trip_members' => 'user_id', 'sessions' => 'user_id'] as $tb => $col) $pdo->prepare("DELETE FROM $tb WHERE $col = ?")->execute([$uid]);
            $pdo->prepare('DELETE FROM trip_invites WHERE email = ?')->execute([$u['email']]);
            $pdo->prepare('DELETE FROM users WHERE id = ?')->execute([$uid]);
            admin_log($me['id'], 'user_delete', $u['email']); out(['ok' => true]);
    }
    fail(400, 'Tindakan tidak dikenali.');
}

case 'admin_trips': {
    need_admin();
    $q = mb_strtolower(trim((string)($_GET['q'] ?? '')));
    $page = max(0, (int)($_GET['page'] ?? 0)); $lim = 50;
    $st = $pdo->query("SELECT t.id, t.data, t.version, t.updated_at, t.share_token, u.email AS owner,
        (SELECT COUNT(*) FROM trip_members m WHERE m.trip_id = t.id) AS members,
        (SELECT COUNT(*) FROM files f WHERE f.trip_id = t.id) AS files
        FROM trips t LEFT JOIN users u ON u.id = t.owner_id ORDER BY t.updated_at DESC LIMIT 3000");
    $rows = [];
    foreach ($st->fetchAll() as $r) {
        $info = $tripName($r['data']);
        if ($q !== '' && !str_contains(mb_strtolower($info['name'] . ' ' . $info['dest'] . ' ' . $r['owner'] . ' ' . $r['id']), $q)) continue;
        $rows[] = ['id' => $r['id'], 'owner' => $r['owner'], 'version' => (int)$r['version'], 'updated' => (int)$r['updated_at'], 'shared' => $r['share_token'] !== null, 'members' => (int)$r['members'], 'files' => (int)$r['files'], 'bytes' => strlen((string)$r['data'])] + $info;
    }
    out(['total' => count($rows), 'page' => $page, 'per' => $lim, 'trips' => array_slice($rows, $page * $lim, $lim)]);
}

case 'admin_trip': {
    $post(); $me = need_admin();
    $id = valid_id(str('id', 40)); $op = str('op', 20);
    $st = $pdo->prepare('SELECT t.id, u.email FROM trips t LEFT JOIN users u ON u.id = t.owner_id WHERE t.id = ?'); $st->execute([$id]); $t = $st->fetch();
    if (!$t) fail(404, 'Trip tidak dijumpai.');
    if ($op === 'unshare') { $pdo->prepare('UPDATE trips SET share_token = NULL WHERE id = ?')->execute([$id]); admin_log($me['id'], 'trip_unshare', $id, (string)$t['email']); out(['ok' => true]); }
    if ($op === 'delete') { admin_delete_trip($pdo, $id); admin_log($me['id'], 'trip_delete', $id, (string)$t['email']); out(['ok' => true]); }
    fail(400, 'Tindakan tidak dikenali.');
}

case 'admin_log': {
    need_admin();
    $st = $pdo->query('SELECT l.id, l.action, l.target, l.detail, l.ip, l.ts, u.email AS admin FROM admin_log l LEFT JOIN users u ON u.id = l.admin_id ORDER BY l.id DESC LIMIT 200');
    out(['log' => $st->fetchAll()]);
}

case 'admin_system': {
    need_admin();
    $dir = jk_config()['data_dir'];
    $backups = array_map(fn($f) => ['name' => basename($f), 'size' => filesize($f), 'time' => filemtime($f)], glob("$dir/backups/jalankira-*.json.gz") ?: []);
    usort($backups, fn($a, $b) => $b['time'] <=> $a['time']);
    $up = 0; foreach (glob("$dir/uploads/*") ?: [] as $f) $up += filesize($f);
    out(['php' => PHP_VERSION, 'db' => $pdo->getAttribute(PDO::ATTR_DRIVER_NAME), 'backups' => $backups, 'uploads_bytes' => $up, 'sessions' => $count('SELECT COUNT(*) FROM sessions WHERE expires > ?', [$now]), 'server_time' => date('c')]);
}

case 'admin_ai_get': {
    need_admin(); require_once __DIR__ . '/ai_lib.php';
    $cfg = ai_cfg(); $use = ai_usage_now();
    $st = $pdo->query('SELECT a.kind, a.model, a.input_tokens, a.output_tokens, a.cost_usd, a.ok, a.error, a.ts, a.ip, a.user_id, u.email FROM ai_usage a LEFT JOIN users u ON u.id = a.user_id ORDER BY a.id DESC LIMIT 30');
    $recent = $st->fetchAll();
    // Kos ikut pengguna (bulan ini): berdaftar ikut user_id, tetamu ikut IP
    $day = strtotime('today'); $month = strtotime(date('Y-m-01'));
    $st = $pdo->prepare("SELECT a.user_id, CASE WHEN a.user_id = 0 THEN a.ip ELSE '' END AS ip, MAX(u.email) AS email, MAX(u.name) AS name,
        COUNT(*) AS calls, SUM(CASE WHEN a.ok = 1 THEN 1 ELSE 0 END) AS ok_calls, SUM(a.input_tokens) AS tin, SUM(a.output_tokens) AS tout,
        SUM(a.cost_usd) AS cost, SUM(CASE WHEN a.ts >= ? THEN a.cost_usd ELSE 0 END) AS cost_today, SUM(CASE WHEN a.ts >= ? THEN 1 ELSE 0 END) AS calls_today, MAX(a.ts) AS last
        FROM ai_usage a LEFT JOIN users u ON u.id = a.user_id WHERE a.ts >= ?
        GROUP BY a.user_id, CASE WHEN a.user_id = 0 THEN a.ip ELSE '' END ORDER BY cost DESC LIMIT 100");
    $st->execute([$day, $day, $month]);
    $per = array_map(fn($r) => ['user_id' => (int)$r['user_id'], 'ip' => $r['ip'], 'email' => $r['email'], 'name' => $r['name'], 'calls' => (int)$r['calls'], 'ok_calls' => (int)$r['ok_calls'],
        'tokens_in' => (int)$r['tin'], 'tokens_out' => (int)$r['tout'], 'cost' => (float)$r['cost'], 'cost_today' => (float)$r['cost_today'], 'calls_today' => (int)$r['calls_today'], 'last' => (int)$r['last']], $st->fetchAll());
    $st = $pdo->prepare('SELECT COALESCE(SUM(cost_usd),0) FROM ai_usage WHERE ts >= ?'); $st->execute([$day]); $todayUsd = (float)$st->fetchColumn();
    $st = $pdo->prepare('SELECT kind, COUNT(*) AS n, COALESCE(SUM(cost_usd),0) AS c FROM ai_usage WHERE ts >= ? GROUP BY kind'); $st->execute([$month]);
    $byKind = []; foreach ($st->fetchAll() as $r) $byKind[$r['kind']] = ['calls' => (int)$r['n'], 'cost' => (float)$r['c']];
    out(['cfg' => $cfg, 'usage' => $use + ['today_usd' => $todayUsd], 'recent' => $recent, 'per_user' => $per, 'by_kind' => $byKind, 'models' => AI_MODELS, 'server_time' => time()]);
}

case 'admin_ai_set': {
    $post(); $me = need_admin(); require_once __DIR__ . '/ai_lib.php';
    $b = body(); $changed = [];
    if (array_key_exists('enabled', $b)) { set_setting('ai_enabled', !empty($b['enabled']) ? '1' : '0'); $changed[] = 'enabled=' . (!empty($b['enabled']) ? 1 : 0); }
    if (isset($b['model']) && array_key_exists((string)$b['model'], AI_MODELS)) { set_setting('ai_model', (string)$b['model']); $changed[] = 'model'; }
    if (array_key_exists('guest', $b)) { set_setting('ai_guest', !empty($b['guest']) ? '1' : '0'); $changed[] = 'guest=' . (!empty($b['guest']) ? 1 : 0); }
    foreach (['per_user_day' => [0, 1000], 'total_day' => [0, 100000], 'per_ip_day' => [0, 1000]] as $k => [$lo, $hi]) if (isset($b[$k])) { set_setting('ai_' . $k, (string)max($lo, min($hi, (int)$b[$k]))); $changed[] = $k; }
    if (isset($b['month_usd'])) { set_setting('ai_month_usd', (string)max(0, min(10000, round((float)$b['month_usd'], 2)))); $changed[] = 'month_usd'; }
    foreach (['extract', 'plan', 'assist'] as $f) if (array_key_exists('f_' . $f, $b)) { set_setting('ai_f_' . $f, !empty($b['f_' . $f]) ? '1' : '0'); $changed[] = 'f_' . $f; }
    if (array_key_exists('api_key', $b)) {
        $key = trim((string)$b['api_key']);
        if ($key === '') { set_setting('ai_key', null); set_setting('ai_key_hint', null); $changed[] = 'key_cleared'; }
        else {
            if (!preg_match('/^sk-ant-[A-Za-z0-9_\-]{20,}$/', $key)) fail(422, 'Format kunci API tidak sah (sepatutnya bermula dengan sk-ant-).');
            set_setting('ai_key', seal($key)); set_setting('ai_key_hint', '…' . substr($key, -4)); set_setting('ai_paused', null); $changed[] = 'key_set';
        }
    }
    if (!empty($b['resume'])) { set_setting('ai_paused', null); $changed[] = 'resume'; }
    admin_log($me['id'], 'ai_settings', implode(',', $changed));
    out(['ok' => true, 'cfg' => ai_cfg()]);
}

case 'admin_ai_test': {
    // Semak kunci dengan endpoint kiraan token (percuma, tiada kredit digunakan)
    $post(); $me = need_admin();
    require_once __DIR__ . '/vendor/autoload.php'; require_once __DIR__ . '/ai_lib.php';
    $cfg = ai_cfg(); if (!$cfg['has_key']) fail(422, 'Masukkan kunci API dahulu.');
    try {
        $r = ai_client()->messages->countTokens(model: $cfg['model'], messages: [['role' => 'user', 'content' => 'Uji sambungan JalanBersama']]);
        admin_log($me['id'], 'ai_test', 'ok');
        out(['ok' => true, 'message' => 'Kunci sah dan model ' . AI_MODELS[$cfg['model']] . ' boleh dicapai. Ujian ini tidak menggunakan kredit.', 'tokens' => $r->inputTokens]);
    } catch (\Anthropic\Core\Exceptions\AuthenticationException | \Anthropic\Core\Exceptions\PermissionDeniedException $e) {
        admin_log($me['id'], 'ai_test', 'auth_fail'); fail(422, 'Kunci API ditolak. Semak kunci di console.anthropic.com.');
    } catch (\Anthropic\Core\Exceptions\NotFoundException $e) {
        fail(422, 'Model tidak dijumpai untuk kunci ini.');
    } catch (\Anthropic\Core\Exceptions\APIStatusException $e) {
        fail(502, 'Ralat daripada API (' . ($e->status ?? 0) . '). Cuba lagi.');
    } catch (\Anthropic\Core\Exceptions\APIConnectionException $e) {
        fail(502, 'Pelayan tidak dapat menghubungi API Anthropic.');
    }
}

default:
    fail(404, 'Tindakan admin tidak dikenali.');
}

function admin_delete_trip(PDO $pdo, string $id): void {
    $st = $pdo->prepare('SELECT path FROM files WHERE trip_id = ?'); $st->execute([$id]);
    foreach ($st->fetchAll(PDO::FETCH_COLUMN) as $p) @unlink(jk_config()['data_dir'] . '/uploads/' . basename($p));
    foreach (['files', 'trip_members', 'trip_invites'] as $tb) $pdo->prepare("DELETE FROM $tb WHERE trip_id = ?")->execute([$id]);
    $pdo->prepare('DELETE FROM trips WHERE id = ?')->execute([$id]);
}
