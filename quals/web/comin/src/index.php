<?php
error_reporting(0);

$response = '';
if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    $ip = (string)($_POST['ip'] ?? '');
    $response = shell_exec("ping -c 3 " . $ip);
}
?>
<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Ping Service</title>
    <link href="https://cdn.jsdelivr.net/npm/bootstrap@5.3.0/dist/css/bootstrap.min.css" rel="stylesheet">
</head>
<body>
    <div class="p-5 mb-4 rounded-3">
        <div class="container-fluid py-5">
            <h1>Send your IP</h1>
            <p>
                The "check IP with ping" service sends several network packets to the address
                you enter and displays the result.
            </p>
            <form method="POST" action="index.php">
                <div class="input-group mb-3">
                    <input type="text" name="ip" class="form-control col-4" placeholder="8.8.8.8">
                    <input type="submit" class="btn btn-primary" value="Submit">
                </div>
            </form>
            <pre><?php echo htmlspecialchars((string)$response); ?></pre>
            <!-- Temukan flag di / -->
        </div>
    </div>
    <script src="https://cdn.jsdelivr.net/npm/bootstrap@5.3.0/dist/js/bootstrap.min.js"></script>
</body>
</html>
