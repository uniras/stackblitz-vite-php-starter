<?php
$db = new PDO('sqlite:' . dirname(__DIR__, 2) . '/data.db');
$db->exec('create table if not exists clicks(id integer primary key)');
if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    $db->exec('insert into clicks default values');
}
header('Content-Type: application/json');
echo json_encode([
    'count' => (int) $db->query('select count(*) from clicks')->fetchColumn(),
    'php' => PHP_VERSION,
]);
