
CC = gcc
CFLAGS = -fstack-protector-all -fcf-protection=none -no-pie -z noexecstack -Wl,-z,relro,-z,now

TARGET = chall
SRC = chall.c

all:
	$(CC) $(SRC) -o $(TARGET) $(CFLAGS)

clean:
	rm -f $(TARGET)

rebuild: clean all

.PHONY: all clean rebuild
