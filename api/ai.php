<?php
// JalanBersama — endpoint AI untuk pengguna. Logik dalam ai_lib.php.
declare(strict_types=1);
require_once __DIR__ . '/vendor/autoload.php';
require_once __DIR__ . '/ai_lib.php';

switch ($a) {
case 'ai_status': {
    $u = current_user(); $cfg = ai_cfg();
    $why = ai_ready($cfg);
    $left = null;
    if (!$why && $u) $left = max(0, $cfg['per_user_day'] - ai_usage_now($u['id'])['user_today']);
    elseif (!$why && $cfg['guest']) $left = max(0, $cfg['per_ip_day'] - ai_usage_now(null, client_ip())['ip_today']);
    out(['available' => $why === null, 'reason' => $why, 'guest' => $cfg['guest'], 'features' => $cfg['features'], 'left_today' => $left, 'model' => AI_MODELS[$cfg['model']]]);
}

case 'ai_extract': {
    $post(); $cfg = ai_cfg(); $uid = ai_user($cfg);
    if ($why = ai_ready($cfg)) fail(503, $why);
    if (!$cfg['features']['extract']) fail(403, 'Ciri AI baca dokumen tidak diaktifkan.');
    ai_check_limits($cfg, $uid);
    $f = $_FILES['file'] ?? null;
    if (!$f || $f['error'] !== UPLOAD_ERR_OK) fail(422, 'Fail tidak diterima.');
    if ($f['size'] > 10 * 1024 * 1024) fail(413, 'Fail terlalu besar untuk AI (maksimum 10 MB).');
    $mime = (new finfo(FILEINFO_MIME_TYPE))->file($f['tmp_name']) ?: '';
    $b64 = base64_encode((string)file_get_contents($f['tmp_name']));
    if ($mime === 'application/pdf') $block = ['type' => 'document', 'source' => ['type' => 'base64', 'mediaType' => 'application/pdf', 'data' => $b64]];
    elseif (in_array($mime, ['image/jpeg', 'image/png', 'image/webp', 'image/gif'], true)) $block = ['type' => 'image', 'source' => ['type' => 'base64', 'mediaType' => $mime, 'data' => $b64]];
    else fail(415, 'AI hanya boleh membaca PDF atau gambar (JPG, PNG, WEBP).');
    $system = "Anda membaca dokumen perjalanan (e-tiket penerbangan, tempahan hotel, tiket pengangkutan, atau jadual) untuk app JalanBersama. "
        . "Ekstrak HANYA maklumat yang benar-benar tertulis dalam dokumen. Jangan teka atau reka nombor penerbangan, PNR, nombor tempahan, harga atau tarikh. "
        . "Jika sesuatu medan tiada, isi dengan string kosong atau 0. Tarikh dalam format YYYY-MM-DD, masa HH:MM (24 jam). Kod lapangan terbang IATA 3 huruf. "
        . "'summary' ialah ringkasan 1-2 ayat dalam Bahasa Melayu tentang isi dokumen.";
    $data = ai_call($uid, 'extract', $system, [$block, ['type' => 'text', 'text' => 'Ekstrak maklumat perjalanan daripada dokumen ini.']], schema_extract());
    out(['result' => $data]);
}

case 'ai_plan': {
    $post(); $cfg = ai_cfg(); $uid = ai_user($cfg);
    if ($why = ai_ready($cfg)) fail(503, $why);
    if (!$cfg['features']['plan']) fail(403, 'Ciri AI perancang trip tidak diaktifkan.');
    ai_check_limits($cfg, $uid);
    $b = body();
    $dest = str('dest', 120); $from = str('from', 80) ?: 'Kuala Lumpur'; $start = str('start', 10);
    $days = max(1, min(21, (int)($b['days'] ?? 4))); $adults = max(1, min(30, (int)($b['adults'] ?? 2))); $kids = max(0, min(20, (int)($b['kids'] ?? 0)));
    $style = str('style', 60); $budget = (float)($b['budget'] ?? 0); $interests = str('interests', 400); $halal = !empty($b['halal']);
    $blevel = str('budget_level', 30); $end = str('end', 10);
    if (preg_match('/^\d{4}-\d{2}-\d{2}$/', $start) && preg_match('/^\d{4}-\d{2}-\d{2}$/', $end)) { $d = (int)round((strtotime($end) - strtotime($start)) / 86400) + 1; if ($d >= 1) $days = max(1, min(21, $d)); }
    $cur = strtoupper(str('cur', 3)); if (!preg_match('/^[A-Z]{3}$/', $cur)) $cur = 'MYR';
    if ($dest === '') fail(422, 'Sila isi destinasi.');
    $system = "Anda perancang perjalanan untuk traveller Malaysia dalam app JalanBersama. Hasilkan pelan trip DIY yang realistik dan boleh terus digunakan.\n"
        . "Peraturan:\n- Semua teks dalam Bahasa Melayu yang mudah.\n- Gunakan nama tempat sebenar yang boleh dicari di peta (nama rasmi atau nama Inggeris yang biasa).\n"
        . "- Hari pertama ialah ketibaan dan hari terakhir ialah pulang. Susun aktiviti setiap hari mengikut kawasan supaya tidak berulang-alik.\n"
        . "- Cadangkan penginapan dekat stesen tren atau pusat pengangkutan, dan jumlah malam = bilangan hari - 1.\n"
        . "- Semua harga ialah ANGGARAN munasabah dalam mata wang yang diberi (harga tiket masuk sebenar jika diketahui umum). 'per' = 'pax' untuk harga seorang, 'group' untuk kos kongsi (teksi, tol, minyak, sewa kereta).\n"
        . "- Kos besar ('fixed') termasuk tiket penerbangan pergi-balik dari bandar asal dalam MYR, pengangkutan antara bandar, pas tren, insurans dan sim data jika sesuai.\n"
        . "- Jangan reka nombor tempahan, nombor penerbangan atau nama hotel yang tidak wujud; gunakan nama penginapan umum (contoh 'Hotel dekat Stesen Ueno') jika tidak pasti.\n"
        . "- Masa dalam format HH:MM. 'book_early' = true untuk tarikan yang perlu ditempah awal.\n"
        . ($halal ? "- Kumpulan ini Muslim: utamakan makanan halal atau mesra Muslim, sediakan masa untuk solat, dan nyatakan masjid berdekatan jika relevan.\n" : "")
        . "- 'notes' ialah nota penting ringkas (maksimum 3 ayat). 'tips' ialah 3-6 petua praktikal untuk destinasi ini.";
    $req = "Destinasi: $dest\nBertolak dari: $from\nTarikh pergi: " . ($start ?: 'belum ditetapkan') . "\nTarikh balik: " . ($end ?: 'ikut bilangan hari') . "\nBilangan hari: $days (hari pertama tiba, hari terakhir pulang)\nAhli: $adults dewasa, $kids kanak-kanak\n"
        . "Jenis trip: " . ($style ?: 'percutian biasa') . "\nMata wang destinasi: $cur\n" . ($blevel !== '' ? "Tahap bajet: $blevel\n" : '') . ($budget > 0 ? "Bajet keseluruhan: RM " . number_format($budget, 0) . " (cuba kekalkan jumlah dalam had ini)\n" : '')
        . ($interests !== '' ? "Minat / permintaan khas: $interests\n" : '') . "Hasilkan tepat $days hari dalam 'days'.";
    $data = ai_call($uid, 'plan', $system, [['type' => 'text', 'text' => $req]], schema_plan($cur));
    out(['plan' => $data, 'meta' => ['dest' => $dest, 'from' => $from, 'start' => $start, 'end' => $end, 'days' => $days, 'adults' => $adults, 'kids' => $kids, 'cur' => $cur, 'style' => $style, 'budget' => $budget]]);
}

case 'ai_assist': {
    // Pembantu AI untuk trip semasa: jawab soalan dan cadangkan perubahan (pengguna perlu terima dahulu)
    $post(); $cfg = ai_cfg(); $uid = ai_user($cfg);
    if ($why = ai_ready($cfg)) fail(503, $why);
    if (!$cfg['features']['assist']) fail(403, 'Pembantu AI tidak diaktifkan.');
    ai_check_limits($cfg, $uid);
    $b = body();
    $msg = str('message', 800); if ($msg === '') fail(422, 'Tulis apa yang anda mahu AI buat.');
    $trip = $b['trip'] ?? null; if (!is_array($trip)) fail(422, 'Data trip tidak sah.');
    $tripJson = json_encode($trip, JSON_UNESCAPED_UNICODE);
    if (strlen($tripJson) > 120000) fail(413, 'Trip ini terlalu besar untuk pembantu AI.');
    $hist = array_slice(array_values(array_filter((array)($b['history'] ?? []), 'is_array')), -6);
    $today = date('Y-m-d');
    $system = "Anda Pembantu AI dalam app JalanBersama untuk traveller Malaysia. Anda boleh MENJAWAB soalan tentang trip pengguna dan MENCADANGKAN perubahan kepada trip melalui 'actions'. Pengguna akan menyemak dan menerima perubahan sebelum ia berlaku.\n"
        . "Peraturan:\n- Balas dalam Bahasa Melayu yang mudah dan mesra, ringkas (maksimum 5 ayat) dalam 'reply'. Jika ada perubahan, terangkan ringkas apa yang dicadangkan.\n"
        . "- Gunakan data trip yang diberi. 'day' bermula dari 1. Untuk item sedia ada, guna 'id' tepat seperti dalam data. Jangan reka id.\n"
        . "- Jika permintaan hanya soalan (contoh jumlah kos, siapa hutang siapa, cadangan), jawab dalam 'reply' dan biarkan 'actions' kosong, kecuali pengguna minta tambah/ubah.\n"
        . "- Harga ialah anggaran munasabah. Jangan reka nombor tempahan, PNR atau nama hotel yang tidak wujud. Gunakan nama tempat sebenar yang boleh dicari di peta.\n"
        . "- Untuk 'update_item': isi hanya medan yang berubah; medan lain biar \"\" dan amount = -1 jika harga tidak berubah.\n"
        . "- Medan yang tidak berkaitan dengan jenis tindakan: string kosong \"\", nombor 0 (amount -1 untuk update), split [].\n"
        . "- 'currency' sama ada mata wang trip atau MYR. 'per' = 'pax' (harga seorang) atau 'group' (kos kongsi).\n"
        . "- add_expense: 'paid_by' nama ahli; 'split' senarai nama ahli (kosong = semua); 'date' YYYY-MM-DD.\n"
        . "- add_checklist: 'title' perkara, 'note' kumpulan (contoh Dokumen, Pakaian). set_notes: 'note' teks nota penting penuh. set_budget: 'amount' dalam RM. rename_trip/rename_day/add_member/add_day: guna 'title'.\n"
        . "- add_stay: 'title' nama, 'place' lokasi, 'nights', 'amount' harga semalam.\n"
        . (!empty($b['halal']) ? "- Pengguna Muslim: utamakan makanan halal dan masa solat.\n" : "")
        . "Tarikh hari ini: $today.";
    $content = "DATA TRIP (JSON):\n" . $tripJson . "\n\n";
    foreach ($hist as $h) { $r = ($h['role'] ?? '') === 'ai' ? 'AI' : 'Pengguna'; $content .= "$r: " . mb_substr((string)($h['text'] ?? ''), 0, 600) . "\n"; }
    $content .= "Pengguna: $msg";
    $data = ai_call($uid, 'assist', $system, [['type' => 'text', 'text' => $content]], schema_assist((string)($trip['cur'] ?? 'MYR')));
    out(['reply' => (string)($data['reply'] ?? ''), 'actions' => $data['actions'] ?? []]);
}

default:
    fail(404, 'Tindakan AI tidak dikenali.');
}
