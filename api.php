<?php
declare(strict_types=1);

header('Content-Type: application/json; charset=utf-8');

session_set_cookie_params([
    'httponly' => true,
    'secure' => !empty($_SERVER['HTTPS']) && $_SERVER['HTTPS'] !== 'off',
    'samesite' => 'Lax',
]);
session_start();

function send_json(array $data, int $status = 200): void
{
    http_response_code($status);
    echo json_encode($data);
    exit;
}

$action = $_GET['action'] ?? '';

if ($action === 'session' && $_SERVER['REQUEST_METHOD'] === 'GET') {
    send_json([
        'authenticated' => isset($_SESSION['user']),
        'user' => $_SESSION['user'] ?? null,
    ]);
}

if ($action === 'logout' && $_SERVER['REQUEST_METHOD'] === 'POST') {
    $_SESSION = [];
    if (ini_get('session.use_cookies')) {
        $cookie = session_get_cookie_params();
        setcookie(session_name(), '', time() - 42000, $cookie['path'], $cookie['domain'], $cookie['secure'], $cookie['httponly']);
    }
    session_destroy();
    send_json(['success' => true]);
}

if (!in_array($action, ['register', 'login'], true) || $_SERVER['REQUEST_METHOD'] !== 'POST') {
    send_json(['error' => 'Unsupported request.'], 404);
}

$input = json_decode(file_get_contents('php://input'), true);
if (!is_array($input)) {
    send_json(['error' => 'Invalid request data.'], 400);
}

try {
    require_once __DIR__ . '/db.php';
    $pdo = get_db_connection();
    $columns = $pdo->query('SHOW COLUMNS FROM users')->fetchAll(PDO::FETCH_COLUMN);
    $requiredColumns = ['user_id', 'username', 'email', 'password', 'role'];
    if (array_diff($requiredColumns, $columns)) {
        send_json(['error' => 'The users table is missing required columns. Check the database setup.'], 500);
    }

    if ($action === 'register') {
        $fullName = trim((string) ($input['fullName'] ?? ''));
        $username = trim((string) ($input['username'] ?? ''));
        $email = trim((string) ($input['email'] ?? ''));
        $password = (string) ($input['password'] ?? '');

        if ($fullName === '' || strlen($fullName) > 100) {
            send_json(['error' => 'Enter a name of 1 to 100 characters.'], 422);
        }
        if (strlen($username) < 3 || strlen($username) > 50) {
            send_json(['error' => 'Username must be between 3 and 50 characters.'], 422);
        }
        if (!filter_var($email, FILTER_VALIDATE_EMAIL) || strlen($email) > 254) {
            send_json(['error' => 'Enter a valid email address.'], 422);
        }
        if (strlen($password) < 4 || strlen($password) > 72) {
            send_json(['error' => 'Password must be between 4 and 72 characters.'], 422);
        }

        $duplicateCheck = $pdo->prepare(
            'SELECT user_id FROM users WHERE LOWER(username) = LOWER(:username) OR LOWER(email) = LOWER(:email) LIMIT 1'
        );
        $duplicateCheck->execute(['username' => $username, 'email' => $email]);
        if ($duplicateCheck->fetch()) {
            send_json(['error' => 'That username or email is already registered.'], 409);
        }

        $insertColumns = ['username', 'email', 'password', 'role'];
        $insertValues = [':username', ':email', ':password', "'customer'"];
        $parameters = [
            'username' => $username,
            'email' => $email,
            'password' => password_hash($password, PASSWORD_DEFAULT),
        ];

        if (in_array('full_name', $columns, true)) {
            array_unshift($insertColumns, 'full_name');
            array_unshift($insertValues, ':full_name');
            $parameters['full_name'] = $fullName;
        }

        $insert = $pdo->prepare(
            'INSERT INTO users (' . implode(', ', $insertColumns) . ') VALUES (' . implode(', ', $insertValues) . ')'
        );
        $insert->execute($parameters);
        send_json(['success' => true, 'message' => 'Account created. You can now log in.'], 201);
    }

    $identity = trim((string) ($input['identity'] ?? ''));
    $password = (string) ($input['password'] ?? '');
    if ($identity === '' || $password === '') {
        send_json(['error' => 'Enter your username or email and password.'], 422);
    }

    $nameColumn = in_array('full_name', $columns, true) ? 'full_name' : 'username AS full_name';
    $lookup = $pdo->prepare(
        'SELECT user_id, username, email, password, role, ' . $nameColumn .
        ' FROM users WHERE LOWER(username) = LOWER(:username) OR LOWER(email) = LOWER(:email) LIMIT 1'
    );
    $lookup->execute(['username' => $identity, 'email' => $identity]);
    $user = $lookup->fetch();

    if (!$user) {
        send_json(['error' => 'Invalid username/email or password.'], 401);
    }

    $storedPassword = (string) $user['password'];
    $passwordInfo = password_get_info($storedPassword);
    $isHashedPassword = ($passwordInfo['algoName'] ?? 'unknown') !== 'unknown';
    $passwordMatches = $isHashedPassword
        ? password_verify($password, $storedPassword)
        : hash_equals($storedPassword, $password);

    if (!$passwordMatches) {
        send_json(['error' => 'Invalid username/email or password.'], 401);
    }

    if (!$isHashedPassword) {
        $upgrade = $pdo->prepare('UPDATE users SET password = :password WHERE user_id = :user_id');
        $upgrade->execute([
            'password' => password_hash($password, PASSWORD_DEFAULT),
            'user_id' => $user['user_id'],
        ]);
    }

    session_regenerate_id(true);
    $_SESSION['user'] = [
        'user_id' => (int) $user['user_id'],
        'username' => $user['username'],
        'email' => $user['email'],
        'full_name' => $user['full_name'] ?: $user['username'],
        'role' => $user['role'],
    ];

    send_json(['success' => true, 'user' => $_SESSION['user']]);
} catch (PDOException $exception) {
    error_log('Authentication API database error: ' . $exception->getMessage());
    send_json(['error' => 'Could not connect to the database. Check your MySQL service and db.php settings.'], 500);
}