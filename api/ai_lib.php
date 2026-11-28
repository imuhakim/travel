<?php
// JalanBersama — pustaka AI (Claude). Kunci API dimasukkan oleh superadmin dan disimpan tersulit di pelayan.
// Kos dikawal: perlu log masuk, had harian setiap pengguna, had harian keseluruhan, had kos bulanan (USD),
// dan AI dijeda automatik bila API melaporkan had kadar / kredit habis.
declare(strict_types=1);

use Anthropic\Client;
use Anthropic\Core\Exceptions\APIConnectionException;
use Anthropic\Core\Exceptions\APIStatusException;
use Anthropic\Core\Exceptions\AuthenticationException;
use Anthropic\Core\Exceptions\BadRequestException;
use Anthropic\Core\Exceptions\OverloadedException;
use Anthropic\Core\Exceptions\PaymentRequiredException;
use Anthropic\Core\Exceptions\PermissionDeniedException;
use Anthropic\Core\Exceptions\RateLimitException;

const AI_MODELS = ['claude-haiku-5-5' => 'Claude Haiku 5.5'];
// Harga USD setiap 1 juta token (prompt hingga 100K / melebihi 100K)
const AI_PRICE = ['claude-haiku-5-5' => [0.10, 0.50, 0.50, 2.50]];

function ai_cfg(): array {
    return [
        'enabled' => setting('ai_enabled', '0') === '1',
        'paused' => (string)setting('ai_paused', ''),
        'model' => array_key_exists((string)setting('ai_model', ''), AI_MODELS) ? (string)setting('ai_model') : 'claude-haiku-5-5',
        'has_key' => (string)setting('ai_key', '') !== '',
        'key_hint' => (string)setting('ai_key_hint', ''),
        'per_user_day' => max(0, (int)setting('ai_per_user_day', '10')),
        'total_day' => max(0, (int)setting('ai_total_day', '200')),
        'month_usd' => max(0.0, (float)setting('ai_month_usd', '5')),
        'guest' => setting('ai_guest', '1') === '1',
        'per_ip_day' => max(0, (int)setting('ai_per_ip_day', '3')),
        'features' => ['extract' => setting('ai_f_extract', '1') === '1', 'plan' => setting('ai_f_plan', '1') === '1', 'assist' => setting('ai_f_assist', '1') === '1'],
    ];
}
function ai_usage_now(?int $uid = null, string $ip = ''): array {
    $day = strtotime('today'); $month = strtotime(date('Y-m-01'));
    $q = fn(string $sql, array $p) => (function () use ($sql, $p) { $st = db()->prepare($sql); $st->execute($p); return $st->fetchColumn(); })();
    return [
        'user_today' => $uid ? (int)$q('SELECT COUNT(*) FROM ai_usage WHERE user_id = ? AND ts >= ? AND ok = 1', [$uid, $day]) : 0,
        'ip_today' => $ip !== '' ? (int)$q('SELECT COUNT(*) FROM ai_usage WHERE user_id = 0 AND ip = ? AND ts >= ? AND ok = 1', [$ip, $day]) : 0,
        'total_today' => (int)$q('SELECT COUNT(*) FROM ai_usage WHERE ts >= ? AND ok = 1', [$day]),
        'month_usd' => (float)$q('SELECT COALESCE(SUM(cost_usd),0) FROM ai_usage WHERE ts >= ?', [$month]),
        'month_calls' => (int)$q('SELECT COUNT(*) FROM ai_usage WHERE ts >= ?', [$month]),
    ];
}
// Pengguna AI: log masuk, atau tetamu jika dibenarkan superadmin (uid 0, dihadkan ikut IP)
function ai_user(array $cfg): int {
    $u = current_user();
    if ($u) return (int)$u['id'];
    if (!$cfg['guest']) fail(401, 'Sila log masuk untuk guna AI.');
    return 0;
}
function ai_ready(array $cfg): ?string {
    if (!$cfg['enabled']) return 'Ciri AI belum diaktifkan oleh pentadbir.';
    if ($cfg['paused'] !== '') return 'Ciri AI dijeda sementara: ' . $cfg['paused'];
    if (!$cfg['has_key']) return 'Kunci API AI belum dimasukkan oleh pentadbir.';
    return null;
}
function ai_check_limits(array $cfg, int $uid): void {
    $u = ai_usage_now($uid, $uid ? '' : client_ip());
    if ($uid && $u['user_today'] >= $cfg['per_user_day']) fail(429, "Had AI harian anda ({$cfg['per_user_day']} kali) sudah dicapai. Cuba lagi esok.");
    if (!$uid && $u['ip_today'] >= $cfg['per_ip_day']) fail(429, "Had AI harian tanpa log masuk ({$cfg['per_ip_day']} kali) sudah dicapai. Log masuk untuk had yang lebih tinggi, atau cuba lagi esok.");
    if ($u['total_today'] >= $cfg['total_day']) fail(429, 'Had AI harian sistem sudah dicapai. Cuba lagi esok.');
    if ($u['month_usd'] >= $cfg['month_usd']) fail(429, 'Had kos AI bulanan sudah dicapai. Hubungi pentadbir.');
}
function ai_client(): Client {
    $key = unseal((string)setting('ai_key', ''));
    if (!$key) fail(503, 'Kunci API AI tidak dapat dibaca. Pentadbir perlu memasukkannya semula.');
    // ai_base_url hanya untuk ujian tempatan dengan pelayan mock (tiada panggilan berbayar)
    $base = jk_config()['ai_base_url'] ?? null;
    return new Client(apiKey: $key, baseUrl: $base, requestOptions: ['timeout' => 120.0, 'maxRetries' => 1]);
}
function ai_cost(string $model, int $in, int $out): float {
    [$ia, $oa, $ib, $ob] = AI_PRICE[$model] ?? [0.10, 0.50, 0.50, 2.50];
    [$pi, $po] = $in > 100000 ? [$ib, $ob] : [$ia, $oa];
    return round($in / 1e6 * $pi + $out / 1e6 * $po, 6);
}
function ai_log(int $uid, string $kind, string $model, int $in, int $out, bool $ok, string $err = ''): void {
    db()->prepare('INSERT INTO ai_usage (user_id, kind, model, input_tokens, output_tokens, cost_usd, ok, error, ip, ts) VALUES (?,?,?,?,?,?,?,?,?,?)')
        ->execute([$uid, $kind, $model, $in, $out, ai_cost($model, $in, $out), $ok ? 1 : 0, mb_substr($err, 0, 255), client_ip(), time()]);
}
function ai_pause(string $reason): void { set_setting('ai_paused', mb_substr($reason, 0, 200) . ' (' . date('d/m H:i') . ')'); }

/** Panggil Claude dengan output berstruktur. Pulangkan array yang sudah di-decode. */
function ai_call(int $uid, string $kind, string $system, array $content, array $schema, int $maxTokens = 16000): array {
    $cfg = ai_cfg(); $model = $cfg['model'];
    try {
        $msg = ai_client()->messages->create(
            model: $model,
            maxTokens: $maxTokens,
            system: $system,
            messages: [['role' => 'user', 'content' => $content]],
            outputConfig: ['effort' => 'low', 'format' => ['type' => 'json_schema', 'schema' => $schema]],
        );
    } catch (RateLimitException $e) {
        ai_log($uid, $kind, $model, 0, 0, false, '429 rate_limit'); ai_pause('API melaporkan had kadar (429).');
        fail(503, 'Perkhidmatan AI sibuk atau had kadar dicapai. Ciri AI dijeda; pentadbir telah dimaklumkan.');
    } catch (PaymentRequiredException $e) {
        ai_log($uid, $kind, $model, 0, 0, false, '402 billing'); ai_pause('Kredit API habis atau isu bil (402).');
        fail(503, 'Kredit AI habis. Ciri AI dijeda; pentadbir telah dimaklumkan.');
    } catch (AuthenticationException | PermissionDeniedException $e) {
        ai_log($uid, $kind, $model, 0, 0, false, 'auth'); ai_pause('Kunci API ditolak (401/403).');
        fail(503, 'Kunci API AI tidak sah. Ciri AI dijeda; pentadbir perlu menyemak kunci.');
    } catch (OverloadedException $e) {
        ai_log($uid, $kind, $model, 0, 0, false, 'overloaded');
        fail(503, 'Perkhidmatan AI sedang sibuk. Cuba lagi sebentar.');
    } catch (BadRequestException $e) {
        $m = $e->getMessage();
        ai_log($uid, $kind, $model, 0, 0, false, '400 ' . $m);
        if (stripos($m, 'credit') !== false || stripos($m, 'balance') !== false) { ai_pause('Kredit API habis.'); fail(503, 'Kredit AI habis. Ciri AI dijeda; pentadbir telah dimaklumkan.'); }
        fail(422, 'AI tidak dapat memproses fail ini. Cuba fail lain atau isi secara manual.');
    } catch (APIStatusException $e) {
        ai_log($uid, $kind, $model, 0, 0, false, 'status ' . ($e->status ?? 0));
        fail(502, 'Ralat perkhidmatan AI. Cuba lagi sebentar.');
    } catch (APIConnectionException $e) {
        ai_log($uid, $kind, $model, 0, 0, false, 'connection');
        fail(502, 'Tidak dapat menghubungi perkhidmatan AI. Cuba lagi.');
    }
    $in = (int)$msg->usage->inputTokens; $out = (int)$msg->usage->outputTokens;
    if ($msg->stopReason === 'refusal') { ai_log($uid, $kind, $model, $in, $out, false, 'refusal'); fail(422, 'AI menolak permintaan ini. Cuba ubah maklumat yang diberi.'); }
    if ($msg->stopReason === 'max_tokens') { ai_log($uid, $kind, $model, $in, $out, false, 'max_tokens'); fail(422, 'Jawapan AI terlalu panjang. Cuba kurangkan bilangan hari atau halaman.'); }
    $text = '';
    foreach ($msg->content as $b) if ($b->type === 'text') { $text .= $b->text; }
    $data = json_decode($text, true);
    if (!is_array($data)) { ai_log($uid, $kind, $model, $in, $out, false, 'bad_json'); fail(502, 'Jawapan AI tidak dapat dibaca. Cuba lagi.'); }
    ai_log($uid, $kind, $model, $in, $out, true);
    return $data;
}

/* ---------- skema output ---------- */
function s_obj(array $props): array { return ['type' => 'object', 'properties' => $props, 'required' => array_keys($props), 'additionalProperties' => false]; }
const S_STR = ['type' => 'string'];
const S_NUM = ['type' => 'number'];
const S_INT = ['type' => 'integer'];
const S_BOOL = ['type' => 'boolean'];

function schema_extract(): array {
    return s_obj([
        'summary' => S_STR,
        'flights' => ['type' => 'array', 'items' => s_obj(['airline' => S_STR, 'no' => S_STR, 'from' => S_STR, 'to' => S_STR, 'depDate' => S_STR, 'depTime' => S_STR, 'arrDate' => S_STR, 'arrTime' => S_STR, 'pnr' => S_STR, 'seat' => S_STR, 'terminal' => S_STR, 'baggage' => S_STR])],
        'hotels' => ['type' => 'array', 'items' => s_obj(['name' => S_STR, 'checkIn' => S_STR, 'checkOut' => S_STR, 'nights' => S_INT, 'ref' => S_STR, 'total' => S_NUM, 'totalCur' => S_STR])],
        'days' => ['type' => 'array', 'items' => s_obj(['date' => S_STR, 'title' => S_STR, 'items' => ['type' => 'array', 'items' => s_obj(['time' => S_STR, 'title' => S_STR, 'place' => S_STR, 'amount' => S_NUM, 'note' => S_STR])]])],
    ]);
}
function schema_assist(string $cur): array {
    $cur = preg_match('/^[A-Z]{3}$/', $cur) ? $cur : 'MYR';
    $types = ['add_item', 'update_item', 'remove_item', 'move_item', 'add_day', 'remove_day', 'rename_day', 'add_stay', 'add_fixed', 'add_expense', 'add_member', 'add_checklist', 'set_notes', 'set_budget', 'rename_trip'];
    return s_obj([
        'reply' => S_STR,
        'actions' => ['type' => 'array', 'items' => s_obj([
            'type' => ['type' => 'string', 'enum' => $types], 'day' => S_INT, 'id' => S_STR, 'time' => S_STR, 'title' => S_STR, 'place' => S_STR,
            'cat' => ['type' => 'string', 'enum' => ['transport', 'food', 'ticket', 'shop', 'stay', 'other', '']],
            'amount' => S_NUM, 'currency' => ['type' => 'string', 'enum' => array_values(array_unique([$cur, 'MYR']))], 'per' => ['type' => 'string', 'enum' => ['pax', 'group', '']],
            'nights' => S_INT, 'date' => S_STR, 'paid_by' => S_STR, 'split' => ['type' => 'array', 'items' => S_STR], 'note' => S_STR,
        ])],
    ]);
}
function schema_plan(string $cur): array {
    $cats = ['type' => 'string', 'enum' => ['transport', 'food', 'ticket', 'shop', 'stay', 'other']];
    $per = ['type' => 'string', 'enum' => ['pax', 'group']];
    $curE = ['type' => 'string', 'enum' => array_values(array_unique([$cur, 'MYR']))];
    return s_obj([
        'name' => S_STR, 'notes' => S_STR, 'tips' => ['type' => 'array', 'items' => S_STR],
        'stays' => ['type' => 'array', 'items' => s_obj(['name' => S_STR, 'place' => S_STR, 'nights' => S_INT, 'price_per_night' => S_NUM, 'currency' => $curE, 'near_station' => S_BOOL, 'note' => S_STR])],
        'fixed' => ['type' => 'array', 'items' => s_obj(['title' => S_STR, 'cat' => $cats, 'amount' => S_NUM, 'currency' => $curE, 'per' => $per, 'note' => S_STR])],
        'days' => ['type' => 'array', 'items' => s_obj(['title' => S_STR, 'items' => ['type' => 'array', 'items' => s_obj(['time' => S_STR, 'title' => S_STR, 'place' => S_STR, 'cat' => $cats, 'amount' => S_NUM, 'currency' => $curE, 'per' => $per, 'book_early' => S_BOOL, 'hours' => S_STR, 'note' => S_STR])]])],
    ]);
}

