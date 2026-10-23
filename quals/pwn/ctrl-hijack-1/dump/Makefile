# ==========================================
# CTF Pwn Challenge Makefile Template
# ==========================================

CC = gcc

# Compiler flags optimized for a beginner-friendly stack overflow challenge:
# -O0: Disable optimizations so assembly matches source code logically
# -fno-stack-protector: Disable stack canaries (allows direct buffer overflow)
# -no-pie: Disable Position Independent Executable (keeps win() address static)
# -fcf-protection=none: Disable Intel CET control-flow enforcement (prevents endbranch traps)
CFLAGS = -O0 -fno-stack-protector -fno-pie -no-pie -fcf-protection=none -Wall

# Linker flags (RELRO configuration)
# -z relro -z now: Full RELRO (good security baseline, doesn't interfere with stack overflows)
LDFLAGS = -Wl,-z,relro,-z,now

# Challenge name and paths
NAME = chall
BUILD_DIR = dist
TARGET = $(BUILD_DIR)/$(NAME)
SRC = $(NAME).c

all: $(TARGET)

$(TARGET): $(SRC)
	mkdir -p $(BUILD_DIR)
	$(CC) $(CFLAGS) $(SRC) $(LDFLAGS) -o $(TARGET)

# Optional: Rule to strip debugging symbols for player distribution if desired
# strip: $(TARGET)
# 	strip --strip-all $(TARGET)

clean:
	rm -rf $(BUILD_DIR)

.PHONY: all clean
