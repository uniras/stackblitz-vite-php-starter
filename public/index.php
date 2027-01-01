<?php
$db = new PDO('sqlite:' . dirname(__DIR__) . '/data.db');
$db->exec('create table if not exists clicks(id integer primary key)');
$count = (int) $db->query('select count(*) from clicks')->fetchColumn();
$title = 'Vite + PHP';
?>
<!doctype html>
<html lang="ja">
  <head>
    <meta charset="utf-8">
    <title><?= htmlspecialchars($title) ?></title>
    <script type="module" src="/src/main.ts"></script>
  </head>
  <body>
    <button id="add" data-count="<?= $count ?>">+1</button>
    <span id="out"><?= $count ?> (PHP <?= PHP_VERSION ?>)</span>
    <?php if ($count > 0): ?>
      <p>Welcome back!</p>
    <?php endif ?>
  </body>
</html>
