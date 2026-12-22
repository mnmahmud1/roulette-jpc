<?php
declare(strict_types=1);

header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: no-store, no-cache, must-revalidate, max-age=0');

$dataDir = __DIR__ . DIRECTORY_SEPARATOR . 'data';
if (!is_dir($dataDir)) {
    mkdir($dataDir, 0777, true);
}

$configsFile = $dataDir . DIRECTORY_SEPARATOR . 'configs.json';
$logsFile = $dataDir . DIRECTORY_SEPARATOR . 'logs.json';

if (!file_exists($configsFile)) {
    file_put_contents($configsFile, json_encode([], JSON_PRETTY_PRINT));
}
if (!file_exists($logsFile)) {
    file_put_contents($logsFile, json_encode([], JSON_PRETTY_PRINT));
}

function readJsonFile(string $path): array {
    if (!file_exists($path)) {
        return [];
    }
    $content = file_get_contents($path);
    if ($content === false || trim($content) === '') {
        return [];
    }
    $decoded = json_decode($content, true);
    return is_array($decoded) ? $decoded : [];
}

function writeJsonFile(string $path, array $data): bool {
    $json = json_encode($data, JSON_PRETTY_PRINT | JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
    if ($json === false) {
        return false;
    }
    return file_put_contents($path, $json, LOCK_EX) !== false;
}

function getRequestBody(): array {
    $raw = file_get_contents('php://input');
    if ($raw === false || trim($raw) === '') {
        return [];
    }
    $decoded = json_decode($raw, true);
    return is_array($decoded) ? $decoded : [];
}

function generateUniqueCode(array $existingConfigs): string {
    $chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
    $existingCodes = array_flip(array_map(static function ($c) {
        return strtoupper((string)($c['code'] ?? ''));
    }, $existingConfigs));

    for ($attempt = 0; $attempt < 50; $attempt++) {
        $part = '';
        for ($i = 0; $i < 6; $i++) {
            $part .= $chars[random_int(0, strlen($chars) - 1)];
        }
        $code = 'JPC-' . $part;
        if (!isset($existingCodes[$code])) {
            return $code;
        }
    }
    return 'JPC-' . strtoupper(bin2hex(random_bytes(3)));
}

function respond(array $payload, int $status = 200): void {
    http_response_code($status);
    echo json_encode($payload, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
    exit;
}

$action = $_GET['action'] ?? $_POST['action'] ?? '';

switch ($action) {
    case 'list_configs': {
        $configs = readJsonFile($configsFile);
        usort($configs, static function ($a, $b) {
            return strcmp((string)($b['updated_at'] ?? $b['created_at'] ?? ''), (string)($a['updated_at'] ?? $a['created_at'] ?? ''));
        });
        respond(['ok' => true, 'configs' => array_slice($configs, 0, 30)]);
    }

    case 'get_config': {
        $code = strtoupper(trim((string)($_GET['code'] ?? '')));
        if ($code === '') {
            respond(['ok' => false, 'error' => 'Kode konfigurasi wajib diisi.'], 400);
        }
        $configs = readJsonFile($configsFile);
        foreach ($configs as $cfg) {
            if (strtoupper((string)($cfg['code'] ?? '')) === $code) {
                respond(['ok' => true, 'config' => $cfg]);
            }
        }
        respond(['ok' => false, 'error' => "Konfigurasi dengan kode '$code' tidak ditemukan."], 404);
    }

    case 'save_config': {
        $body = getRequestBody();
        $configs = readJsonFile($configsFile);
        $code = generateUniqueCode($configs);
        $now = date('c');

        $name = trim((string)($body['name'] ?? ''));
        if ($name === '') {
            $name = 'Konfigurasi ' . date('d M Y H:i');
        }

        $entry = [
            'code' => $code,
            'name' => $name,
            'created_at' => $now,
            'updated_at' => $now,
            'participants' => array_values((array)($body['participants'] ?? [])),
            'drawn' => array_values((array)($body['drawn'] ?? [])),
            'previous_winner' => $body['previous_winner'] ?? null,
            'settings' => (array)($body['settings'] ?? []),
        ];

        array_unshift($configs, $entry);
        // Keep up to 100 saved configurations
        $configs = array_slice($configs, 0, 100);

        if (!writeJsonFile($configsFile, $configs)) {
            respond(['ok' => false, 'error' => 'Gagal menyimpan file konfigurasi JSON.'], 500);
        }

        respond(['ok' => true, 'code' => $code, 'config' => $entry]);
    }

    case 'delete_config': {
        $body = getRequestBody();
        $code = strtoupper(trim((string)($body['code'] ?? $_GET['code'] ?? '')));
        if ($code === '') {
            respond(['ok' => false, 'error' => 'Kode konfigurasi tidak valid.'], 400);
        }
        $configs = readJsonFile($configsFile);
        $filtered = array_values(array_filter($configs, static function ($c) use ($code) {
            return strtoupper((string)($c['code'] ?? '')) !== $code;
        }));
        writeJsonFile($configsFile, $filtered);
        respond(['ok' => true]);
    }

    case 'list_logs': {
        $logs = readJsonFile($logsFile);
        $limit = max(1, min(500, (int)($_GET['limit'] ?? 200)));
        respond(['ok' => true, 'logs' => array_slice($logs, 0, $limit), 'total' => count($logs)]);
    }

    case 'add_log': {
        $body = getRequestBody();
        $logs = readJsonFile($logsFile);
        $entry = [
            'id' => uniqid('log_', true),
            'timestamp' => date('c'),
            'type' => (string)($body['type'] ?? 'event'),
            'winner' => $body['winner'] ?? null,
            'drawn_count' => isset($body['drawn_count']) ? (int)$body['drawn_count'] : null,
            'remaining_count' => isset($body['remaining_count']) ? (int)$body['remaining_count'] : null,
            'total_count' => isset($body['total_count']) ? (int)$body['total_count'] : null,
            'config_code' => $body['config_code'] ?? null,
            'details' => (string)($body['details'] ?? ''),
        ];
        array_unshift($logs, $entry);
        // Keep up to 1000 log entries
        $logs = array_slice($logs, 0, 1000);

        if (!writeJsonFile($logsFile, $logs)) {
            respond(['ok' => false, 'error' => 'Gagal menyimpan log ke JSON.'], 500);
        }
        respond(['ok' => true, 'log' => $entry]);
    }

    case 'clear_logs': {
        writeJsonFile($logsFile, []);
        respond(['ok' => true]);
    }

    default:
        respond(['ok' => false, 'error' => 'Unknown API action.'], 400);
}
