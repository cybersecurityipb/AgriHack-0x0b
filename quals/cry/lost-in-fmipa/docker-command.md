1. Build image
```bash
sudo docker build -f private/Dockerfile -t lost-in-fmipa .
```

2. Run container
```bash
sudo docker run -d \
  --name lost-in-fmipa \
  --restart unless-stopped \
  -p 33001:1337 \
  -e FLAG="$(cat private/flag.txt)" \
  lost-in-fmipa
```
