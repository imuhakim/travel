<?php
// JalanBersama API. Panggil: api/?a=<tindakan>
declare(strict_types=1);
require __DIR__ . '/lib.php';
ini_set('display_errors', '0');

header('X-Content-Type-Options: nosniff');
header('Referrer-Policy: same-origin');
set_exception_handler(function (Throwable $e) { error_log('[jalankira] ' . $e->getMessage()); fail(500, 'Ralat pelayan. Cuba lagi.'); });

$a = $_GET['a'] ?? '';
$method = $_SERVER['REQUEST_METHOD'];
// Perlindungan CSRF: semua POST mesti datang dari app sendiri (header khas + SameSite cookie).
if ($method === 'POST' && ($_SERVER['HTTP_X_REQUESTED_WITH'] ?? '') !== 'JalanKira') fail(403, 'Permintaan ditolak.');
$post = fn() => $method === 'POST' || fail(405, 'Guna POST.');
// Endpoint superadmin (selepas semakan CSRF di atas)
if (str_starts_with($a, 'admin_')) { require __DIR__ . '/admin.php'; exit; }
if (str_starts_with($a, 'ai_')) { require __DIR__ . '/ai.php'; exit; }

switch ($a) {
case 'health':
    db(); out(['ok' => true]);

case 'me':
    $u = current_user(); out(['user' => $u ? ['id' => $u['id'], 'email' => $u['email'], 'name' => $u['name'], 'role' => $u['role'] ?? 'user'] : null]);

case 'register': {
    $post(); throttle('reg', 10, 3600);
    $email = strtolower(str('email', 190)); $name = str('name', 80); $pass = (string)(body()['password'] ?? '');
    if (!filter_var($email, FILTER_VALIDATE_EMAIL)) fail(422, 'Emel tidak sah.');
    if (mb_strlen($pass) < 8) fail(422, 'Kata laluan mesti sekurang-kurangnya 8 aksara.');
    if ($name === '') fail(422, 'Sila isi nama.');
    $pdo = db();
    $st = $pdo->prepare('SELECT id FROM users WHERE email = ?'); $st->execute([$email]);
    if ($st->fetchColumn()) fail(409, 'Emel ini sudah didaftarkan. Sila log masuk.');
    $pdo->prepare('INSERT INTO users (email, name, pass, created_at, last_login) VALUES (?,?,?,?,?)')->execute([$email, $name, password_hash($pass, PASSWORD_DEFAULT), time(), time()]);
    $uid = (int)$pdo->lastInsertId();
    // Tukar jemputan yang menunggu kepada keahlian
    $st = $pdo->prepare('SELECT trip_id, role FROM trip_invites WHERE email = ?'); $st->execute([$email]);
    foreach ($st->fetchAll() as $inv) {
        $pdo->prepare('INSERT INTO trip_members (trip_id, user_id, role) VALUES (?,?,?)')->execute([$inv['trip_id'], $uid, $inv['role']]);
    }
    $pdo->prepare('DELETE FROM trip_invites WHERE email = ?')->execute([$email]);
    set_session($uid);
    out(['user' => ['id' => $uid, 'email' => $email, 'name' => $name]]);
}

case 'login': {
    $post(); throttle('login', 20, 900);
    $email = strtolower(str('email', 190)); $pass = (string)(body()['password'] ?? '');
    $st = db()->prepare('SELECT id, email, name, pass, role, disabled FROM users WHERE email = ?'); $st->execute([$email]); $u = $st->fetch();
    if (!$u || !password_verify($pass, $u['pass'])) fail(401, 'Emel atau kata laluan salah.');
    if ((int)$u['disabled']) fail(403, 'Akaun ini telah digantung. Hubungi support@jagung.my.');
    db()->prepare('UPDATE users SET last_login = ? WHERE id = ?')->execute([time(), $u['id']]);
    if (password_needs_rehash($u['pass'], PASSWORD_DEFAULT)) db()->prepare('UPDATE users SET pass = ? WHERE id = ?')->execute([password_hash($pass, PASSWORD_DEFAULT), $u['id']]);
    db()->prepare('DELETE FROM sessions WHERE expires < ?')->execute([time()]);
    set_session((int)$u['id']);
    out(['user' => ['id' => (int)$u['id'], 'email' => $u['email'], 'name' => $u['name'], 'role' => $u['role'] ?: 'user']]);
}

case 'logout':
    $post(); end_session(); out(['ok' => true]);

case 'password': {
    $post(); $u = need_user(); throttle('pw', 10, 900);
    $old = (string)(body()['old'] ?? ''); $new = (string)(body()['new'] ?? '');
    if (mb_strlen($new) < 8) fail(422, 'Kata laluan baru mesti sekurang-kurangnya 8 aksara.');
    $st = db()->prepare('SELECT pass FROM users WHERE id = ?'); $st->execute([$u['id']]);
    if (!password_verify($old, (string)$st->fetchColumn())) fail(401, 'Kata laluan semasa salah.');
    db()->prepare('UPDATE users SET pass = ? WHERE id = ?')->execute([password_hash($new, PASSWORD_DEFAULT), $u['id']]);
    $tok = $_COOKIE[COOKIE] ?? '';
    db()->prepare('DELETE FROM sessions WHERE user_id = ? AND token_hash <> ?')->execute([$u['id'], hash('sha256', $tok)]);
    out(['ok' => true]);
}

case 'list': {
    $u = need_user();
    $st = db()->prepare("SELECT t.id, t.version, t.updated_at, t.share_token, t.owner_id, 'owner' AS role FROM trips t WHERE t.owner_id = ?
        UNION SELECT t.id, t.version, t.updated_at, t.share_token, t.owner_id, m.role FROM trips t JOIN trip_members m ON m.trip_id = t.id WHERE m.user_id = ?");
    $st->execute([$u['id'], $u['id']]);
    $rows = array_map(fn($r) => ['id' => $r['id'], 'version' => (int)$r['version'], 'updated' => (int)$r['updated_at'], 'role' => $r['role'], 'owner' => (int)$r['owner_id'], 'share_token' => $r['role'] === 'owner' ? $r['share_token'] : null], $st->fetchAll());
    out(['trips' => $rows]);
}

case 'get': {
    $u = need_user(); $id = valid_id((string)($_GET['id'] ?? ''));
    $role = need_role($id, $u['id'], ['owner', 'edit', 'view']);
    $st = db()->prepare('SELECT data, version, owner_id, share_token FROM trips WHERE id = ?'); $st->execute([$id]); $t = $st->fetch();
    out(['trip' => ['data' => json_decode($t['data'], true), 'version' => (int)$t['version'], 'role' => $role, 'owner' => (int)$t['owner_id'], 'share_token' => $role === 'owner' ? $t['share_token'] : null]]);
}

case 'ver': {
    $u = need_user(); $id = valid_id((string)($_GET['id'] ?? ''));
    need_role($id, $u['id'], ['owner', 'edit', 'view']);
    $st = db()->prepare('SELECT version FROM trips WHERE id = ?'); $st->execute([$id]); out(['version' => (int)$st->fetchColumn()]);
}

case 'save': {
    $post(); $u = need_user(); $b = body();
    $id = valid_id((string)($b['id'] ?? '')); $base = (int)($b['version'] ?? 0); $data = $b['data'] ?? null;
    if (!is_array($data) || !isset($data['days'])) fail(422, 'Data trip tidak sah.');
    $data['id'] = $id;
    $json = json_encode($data, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
    if (strlen($json) > 2 * 1024 * 1024) fail(413, 'Trip terlalu besar.');
    $pdo = db(); $pdo->beginTransaction();
    $st = $pdo->prepare('SELECT owner_id, version, data FROM trips WHERE id = ?' . (db()->getAttribute(PDO::ATTR_DRIVER_NAME) === 'mysql' ? ' FOR UPDATE' : '')); $st->execute([$id]); $cur = $st->fetch();
    if (!$cur) {
        $pdo->prepare('INSERT INTO trips (id, owner_id, data, version, updated_at) VALUES (?,?,?,1,?)')->execute([$id, $u['id'], $json, time()]);
        $pdo->commit(); out(['version' => 1, 'role' => 'owner']);
    }
    $role = trip_role($id, $u['id']);
    if ($role === null) { $pdo->rollBack(); fail(409, 'ID trip bertembung. Salin trip dan cuba lagi.', ['clash' => true]); }
    if ($role === 'view') { $pdo->rollBack(); fail(403, 'Anda hanya boleh melihat trip ini.'); }
    if ((int)$cur['version'] !== $base) {
        $pdo->rollBack();
        fail(409, 'Trip telah dikemas kini oleh ahli lain.', ['trip' => ['data' => json_decode($cur['data'], true), 'version' => (int)$cur['version'], 'role' => $role]]);
    }
    $v = $base + 1;
    $pdo->prepare('UPDATE trips SET data = ?, version = ?, updated_at = ? WHERE id = ?')->execute([$json, $v, time(), $id]);
    $pdo->commit(); out(['version' => $v, 'role' => $role]);
}

case 'delete': {
    $post(); $u = need_user(); $id = valid_id(str('id', 40)); need_role($id, $u['id'], ['owner']);
    $pdo = db();
    $st = $pdo->prepare('SELECT path FROM files WHERE trip_id = ?'); $st->execute([$id]);
    foreach ($st->fetchAll(PDO::FETCH_COLUMN) as $p) @unlink(jk_config()['data_dir'] . '/uploads/' . basename($p));
    foreach (['files', 'trip_members', 'trip_invites'] as $tb) $pdo->prepare("DELETE FROM $tb WHERE trip_id = ?")->execute([$id]);
    $pdo->prepare('DELETE FROM trips WHERE id = ?')->execute([$id]);
    out(['ok' => true]);
}

case 'leave': {
    $post(); $u = need_user(); $id = valid_id(str('id', 40));
    db()->prepare('DELETE FROM trip_members WHERE trip_id = ? AND user_id = ?')->execute([$id, $u['id']]); out(['ok' => true]);
}

case 'share': {
    $post(); $u = need_user(); $id = valid_id(str('id', 40)); need_role($id, $u['id'], ['owner']);
    $on = !empty(body()['on']); $tok = $on ? rand_id(15) : null;
    db()->prepare('UPDATE trips SET share_token = ? WHERE id = ?')->execute([$tok, $id]);
    out(['token' => $tok]);
}

case 'public': {
    $tok = (string)($_GET['token'] ?? '');
    if (!preg_match('/^[A-Za-z0-9_-]{10,40}$/', $tok)) fail(404, 'Pautan tidak sah.');
    $st = db()->prepare('SELECT data FROM trips WHERE share_token = ?'); $st->execute([$tok]); $d = $st->fetchColumn();
    if ($d === false) fail(404, 'Pautan tidak sah atau sudah dimatikan.');
    $data = json_decode($d, true);
    unset($data['expenses']); // belanja peribadi & bahagi kos tidak dikongsi secara awam
    foreach (['stays', 'fixed'] as $k) foreach ($data[$k] ?? [] as $i => $x) { $data[$k][$i]['ref'] = ''; }
    foreach ($data['days'] ?? [] as $di => $day) foreach ($day['items'] ?? [] as $ii => $x) { $data['days'][$di]['items'][$ii]['ref'] = ''; }
    out(['trip' => ['data' => $data]]);
}

case 'members': {
    $u = need_user(); $id = valid_id((string)($_GET['id'] ?? '')); need_role($id, $u['id'], ['owner', 'edit', 'view']);
    $pdo = db();
    $st = $pdo->prepare("SELECT u.id AS user_id, u.name, u.email, 'owner' AS role FROM trips t JOIN users u ON u.id = t.owner_id WHERE t.id = ?
        UNION ALL SELECT u.id, u.name, u.email, m.role FROM trip_members m JOIN users u ON u.id = m.user_id WHERE m.trip_id = ?");
    $st->execute([$id, $id]); $members = $st->fetchAll();
    $st = $pdo->prepare('SELECT email, role FROM trip_invites WHERE trip_id = ?'); $st->execute([$id]); $invites = $st->fetchAll();
    $tok = null;
    if (trip_role($id, $u['id']) === 'owner') { $st = $pdo->prepare('SELECT edit_token FROM trips WHERE id = ?'); $st->execute([$id]); $tok = $st->fetchColumn() ?: null; }
    out(['members' => $members, 'invites' => $invites, 'edit_token' => $tok]);
}

// Pautan jemputan edit: pemilik cipta / matikan
case 'joinlink': {
    $post(); $u = need_user(); $id = valid_id(str('id', 40)); need_role($id, $u['id'], ['owner']);
    $tok = !empty(body()['on']) ? rand_id(18) : null;
    db()->prepare('UPDATE trips SET edit_token = ? WHERE id = ?')->execute([$tok, $id]);
    out(['token' => $tok]);
}

// Lihat ringkas trip daripada pautan jemputan (sebelum log masuk)
case 'joinpeek': {
    $tok = (string)($_GET['token'] ?? '');
    if (!preg_match('/^[A-Za-z0-9_-]{10,40}$/', $tok)) fail(404, 'Pautan jemputan tidak sah.');
    throttle('joinpeek', 60, 3600);
    $st = db()->prepare('SELECT t.data, u.name FROM trips t JOIN users u ON u.id = t.owner_id WHERE t.edit_token = ?'); $st->execute([$tok]); $r = $st->fetch();
    if (!$r) fail(404, 'Pautan jemputan tidak sah atau sudah dimatikan.');
    $d = json_decode($r['data'], true) ?: [];
    out(['trip' => ['name' => (string)($d['name'] ?? ''), 'dest' => (string)($d['dest'] ?? ''), 'start' => (string)($d['start'] ?? ''), 'days' => count($d['days'] ?? [])], 'owner' => (string)$r['name']]);
}

// Sertai trip sebagai ahli boleh edit melalui pautan jemputan
case 'join': {
    $post(); $u = need_user(); throttle('join', 30, 3600);
    $tok = str('token', 40);
    if (!preg_match('/^[A-Za-z0-9_-]{10,40}$/', $tok)) fail(404, 'Pautan jemputan tidak sah.');
    $pdo = db(); $st = $pdo->prepare('SELECT id FROM trips WHERE edit_token = ?'); $st->execute([$tok]); $id = $st->fetchColumn();
    if ($id === false) fail(404, 'Pautan jemputan tidak sah atau sudah dimatikan.');
    $role = trip_role((string)$id, (int)$u['id']);
    if ($role !== 'owner' && $role !== 'edit') {
        $pdo->prepare('DELETE FROM trip_members WHERE trip_id = ? AND user_id = ?')->execute([$id, $u['id']]);
        $pdo->prepare('INSERT INTO trip_members (trip_id, user_id, role) VALUES (?,?,?)')->execute([$id, $u['id'], 'edit']);
    }
    out(['id' => $id, 'role' => $role === 'owner' ? 'owner' : 'edit']);
}

case 'invite': {
    $post(); $u = need_user(); $id = valid_id(str('id', 40)); need_role($id, $u['id'], ['owner']); throttle('invite', 40, 3600);
    $email = strtolower(str('email', 190)); $role = str('role', 10) === 'view' ? 'view' : 'edit';
    if (!filter_var($email, FILTER_VALIDATE_EMAIL)) fail(422, 'Emel tidak sah.');
    if ($email === strtolower($u['email'])) fail(422, 'Itu emel anda sendiri.');
    $pdo = db(); $st = $pdo->prepare('SELECT id FROM users WHERE email = ?'); $st->execute([$email]); $tid = $st->fetchColumn();
    if ($tid) {
        $pdo->prepare('DELETE FROM trip_members WHERE trip_id = ? AND user_id = ?')->execute([$id, $tid]);
        $pdo->prepare('INSERT INTO trip_members (trip_id, user_id, role) VALUES (?,?,?)')->execute([$id, $tid, $role]);
        out(['ok' => true, 'pending' => false]);
    }
    $pdo->prepare('DELETE FROM trip_invites WHERE trip_id = ? AND email = ?')->execute([$id, $email]);
    $pdo->prepare('INSERT INTO trip_invites (trip_id, email, role) VALUES (?,?,?)')->execute([$id, $email, $role]);
    out(['ok' => true, 'pending' => true]);
}

case 'uninvite': {
    $post(); $u = need_user(); $id = valid_id(str('id', 40)); need_role($id, $u['id'], ['owner']);
    db()->prepare('DELETE FROM trip_invites WHERE trip_id = ? AND email = ?')->execute([$id, strtolower(str('email', 190))]); out(['ok' => true]);
}

case 'kick': {
    $post(); $u = need_user(); $id = valid_id(str('id', 40)); need_role($id, $u['id'], ['owner']);
    db()->prepare('DELETE FROM trip_members WHERE trip_id = ? AND user_id = ?')->execute([$id, (int)(body()['user_id'] ?? 0)]); out(['ok' => true]);
}

case 'files': {
    $u = need_user(); $id = valid_id((string)($_GET['id'] ?? '')); need_role($id, $u['id'], ['owner', 'edit', 'view']);
    $st = db()->prepare('SELECT id, name, mime, size, created_at FROM files WHERE trip_id = ? ORDER BY created_at DESC'); $st->execute([$id]);
    out(['files' => array_map(fn($f) => $f + ['size' => (int)$f['size']], $st->fetchAll())]);
}

case 'upload': {
    $post(); $u = need_user(); $id = valid_id((string)($_POST['id'] ?? '')); need_role($id, $u['id'], ['owner', 'edit']); throttle('upload', 120, 3600);
    $f = $_FILES['file'] ?? null;
    if (!$f || $f['error'] !== UPLOAD_ERR_OK) fail(422, 'Fail tidak diterima. Cuba lagi.');
    if ($f['size'] > 8 * 1024 * 1024) fail(413, 'Fail terlalu besar (maksimum 8 MB).');
    $mime = (new finfo(FILEINFO_MIME_TYPE))->file($f['tmp_name']) ?: '';
    $ok = ['application/pdf' => 'pdf', 'image/jpeg' => 'jpg', 'image/png' => 'png', 'image/webp' => 'webp', 'image/heic' => 'heic', 'image/heif' => 'heic', 'image/gif' => 'gif'];
    if (!isset($ok[$mime])) fail(415, 'Hanya PDF atau gambar dibenarkan.');
    $cnt = db()->prepare('SELECT COUNT(*), COALESCE(SUM(size),0) FROM files WHERE trip_id = ?'); $cnt->execute([$id]); [$n, $sum] = $cnt->fetch(PDO::FETCH_NUM);
    if ($n >= 100 || $sum + $f['size'] > 200 * 1024 * 1024) fail(413, 'Had lampiran trip ini sudah penuh.');
    $dir = jk_config()['data_dir'] . '/uploads'; if (!is_dir($dir)) mkdir($dir, 0750, true);
    $fid = rand_id(12); $path = $fid . '.' . $ok[$mime];
    if (!move_uploaded_file($f['tmp_name'], "$dir/$path")) fail(500, 'Gagal menyimpan fail.');
    $name = mb_substr(preg_replace('/[^\p{L}\p{N} ._()-]/u', '_', (string)$f['name']), 0, 180) ?: 'fail';
    db()->prepare('INSERT INTO files (id, trip_id, user_id, name, mime, size, path, created_at) VALUES (?,?,?,?,?,?,?,?)')->execute([$fid, $id, $u['id'], $name, $mime, (int)$f['size'], $path, time()]);
    out(['file' => ['id' => $fid, 'name' => $name, 'size' => (int)$f['size'], 'mime' => $mime]]);
}

case 'file': {
    $u = need_user(); $fid = valid_id((string)($_GET['id'] ?? ''));
    $st = db()->prepare('SELECT * FROM files WHERE id = ?'); $st->execute([$fid]); $f = $st->fetch();
    if (!$f) fail(404, 'Fail tidak dijumpai.');
    need_role($f['trip_id'], $u['id'], ['owner', 'edit', 'view']);
    $p = jk_config()['data_dir'] . '/uploads/' . basename($f['path']); if (!is_file($p)) fail(404, 'Fail tidak dijumpai.');
    header('Content-Type: ' . $f['mime']); header('Content-Length: ' . filesize($p));
    header('Content-Disposition: inline; filename="' . rawurlencode($f['name']) . '"'); header('Cache-Control: private, max-age=86400');
    header("Content-Security-Policy: default-src 'none'; img-src 'self'; style-src 'unsafe-inline'; sandbox");
    readfile($p); exit;
}

case 'delfile': {
    $post(); $u = need_user(); $fid = valid_id(str('id', 40));
    $st = db()->prepare('SELECT * FROM files WHERE id = ?'); $st->execute([$fid]); $f = $st->fetch(); if (!$f) fail(404, 'Fail tidak dijumpai.');
    need_role($f['trip_id'], $u['id'], ['owner', 'edit']);
    @unlink(jk_config()['data_dir'] . '/uploads/' . basename($f['path']));
    db()->prepare('DELETE FROM files WHERE id = ?')->execute([$fid]); out(['ok' => true]);
}

default:
    fail(404, 'Tindakan tidak dikenali.');
}
