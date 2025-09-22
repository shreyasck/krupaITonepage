<?php
// Basic contact form handler — plain PHP mail()
// Ensure your server has mail configured, or check the fallback log at storage/forms/contact.log

header('Content-Type: application/json; charset=utf-8');

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
  http_response_code(405);
  echo json_encode(['success' => false, 'message' => 'Method not allowed']);
  exit;
}

// Honeypot
$hp = isset($_POST['company']) ? trim($_POST['company']) : '';
if ($hp !== '') {
  // Silently accept to avoid spammers probing
  echo json_encode(['success' => true, 'message' => 'OK']);
  exit;
}

function field($key) {
  return isset($_POST[$key]) ? trim((string)$_POST[$key]) : '';
}

$name = substr(field('name'), 0, 120);
$email = substr(field('email'), 0, 160);
$phone = substr(field('phone'), 0, 40);
$message = substr(field('message'), 0, 5000);
$consent = isset($_POST['consent']);

if ($name === '' || $email === '' || $message === '') {
  http_response_code(400);
  echo json_encode(['success' => false, 'message' => 'Missing required fields.']);
  exit;
}

if (!filter_var($email, FILTER_VALIDATE_EMAIL)) {
  http_response_code(400);
  echo json_encode(['success' => false, 'message' => 'Please provide a valid email.']);
  exit;
}

if (!$consent) {
  http_response_code(400);
  echo json_encode(['success' => false, 'message' => 'Consent is required.']);
  exit;
}

// Compose email
$to = 'info@krupa-it.in';
$subject = 'New Contact Form Submission — Krupa IT';
$body = "You have a new inquiry from the website:\n\n" .
        "Name: {$name}\n" .
        "Email: {$email}\n" .
        ($phone !== '' ? "Phone: {$phone}\n" : '') .
        "Consent: yes\n\n" .
        "Message:\n{$message}\n\n" .
        "--\nSent from krupa-it.onepage";

$headers = [];
$headers[] = 'MIME-Version: 1.0';
$headers[] = 'Content-type: text/plain; charset=utf-8';
$headers[] = 'From: Krupa IT Website <no-reply@krupa-it.in>';
$headers[] = 'Reply-To: ' . $email;
$headers[] = 'X-Mailer: PHP/' . phpversion();

$ok = @mail($to, $subject, $body, implode("\r\n", $headers));

if (!$ok) {
  // Fallback: write to local log
  $dir = __DIR__ . '/storage/forms';
  if (!is_dir($dir)) {
    @mkdir($dir, 0775, true);
  }
  $log = $dir . '/contact.log';
  $logLine = date('c') . "\t" . json_encode([
    'name' => $name,
    'email' => $email,
    'phone' => $phone,
    'message' => $message,
  ], JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE) . "\n";
  @file_put_contents($log, $logLine, FILE_APPEND);
}

echo json_encode(['success' => true, 'message' => 'Sent']);

