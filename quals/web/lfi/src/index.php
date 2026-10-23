<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>Include Directive</title>
  <link href="https://cdn.jsdelivr.net/npm/bootstrap@5.2.2/dist/css/bootstrap.min.css" rel="stylesheet">
</head>
<body>
  <div class="p-5 mb-4 bg-light rounded-3">
    <div class="container-fluid py-5">
      <h1 class="display-5 fw-bold">Include Directive</h1>
      <p class="col-md-8 fs-4">
        The include directive inserts the contents of another file into the current file.
        This small documentation site loads pages from a query parameter.
      </p>
      <ol>
        <li><a href="/pageview.php?page=header.php" class="btn btn-primary btn-lg">Header files</a></li>
        <br>
        <li><a href="/pageview.php?page=purpose.php" class="btn btn-primary btn-lg">Purpose</a></li>
        <br>
        <li><a href="/pageview.php?page=language.php" class="btn btn-primary btn-lg">Language support</a></li>
      </ol>
    </div>
  </div>
  <script src="https://cdn.jsdelivr.net/npm/bootstrap@5.2.2/dist/js/bootstrap.bundle.min.js"></script>
</body>
</html>
