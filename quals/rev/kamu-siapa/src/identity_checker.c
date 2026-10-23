#include <stdint.h>
#include <stdio.h>
#include <string.h>

static int hex_digit(char c) {
    if (c >= '0' && c <= '9') return c - '0';
    if (c >= 'a' && c <= 'f') return c - 'a' + 10;
    if (c >= 'A' && c <= 'F') return c - 'A' + 10;
    return -1;
}

static int parse_hex(const char *text, unsigned char *out, size_t size) {
    if (strlen(text) != size * 2) return 0;
    for (size_t i = 0; i < size; ++i) {
        int a = hex_digit(text[2*i]), b = hex_digit(text[2*i+1]);
        if (a < 0 || b < 0) return 0;
        out[i] = (unsigned char)(a * 16 + b);
    }
    return 1;
}

__attribute__((noinline)) static int check_identity(const unsigned char nonce[4],
                                                 const unsigned char response[8]) {
    unsigned char expected[8];
    unsigned char previous = 0xA7;
    unsigned int difference = 0;
    for (unsigned int i = 0; i < 8; ++i) {
        unsigned char value = (unsigned char)(nonce[(3 * i + 1) % 4] + 0x3D + 17 * i);
        value ^= (unsigned char)(0xB6 - 9 * i);
        unsigned int shift = i % 7 + 1;
        value = (unsigned char)((value << shift) | (value >> (8 - shift)));
        value ^= previous;
        expected[(5 * i + 3) % 8] = value;
        previous = (unsigned char)(value + nonce[i % 4]);
    }
    for (size_t i = 0; i < 8; ++i) difference |= expected[i] ^ response[i];
    return difference == 0;
}

int main(int argc, char **argv) {
    unsigned char nonce[4], response[8];
    if (argc != 3) {
        puts("ang ang ang ang ang");
        puts("./duar <nonce> <respons>");
        return 2;
    }
    if (!parse_hex(argv[1], nonce, 4) || !parse_hex(argv[2], response, 8)) {
        puts("cupu banget");
        return 2;
    }
    if (!check_identity(nonce, response)) {
        puts("cupu");
        return 1;
    }
    puts("Kamu Tidak Cupu");
    return 0;
}
