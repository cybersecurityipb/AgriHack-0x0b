#include <string.h>
#include "license.h"
#include "license_data.h"

int validate_license(const char *text, unsigned char key[16]) {
    unsigned char previous = 0x6D;
    unsigned int difference = 0;
    size_t used = 0;
    if (strlen(text) != 19) return 0;
    for (size_t i = 0; i < 19; ++i) {
        unsigned char c = (unsigned char)text[i];
        if (i == 4 || i == 9 || i == 14) {
            if (c != '-') return 0;
        } else {
            if (!((c >= 'A' && c <= 'Z') || (c >= '0' && c <= '9'))) return 0;
            key[used++] = c;
        }
    }
    for (unsigned int i = 0; i < 16; ++i) {
        unsigned char current = key[(i * 5 + 3) % 16];
        unsigned char value = (unsigned char)((current ^ previous) * (2 * i + 3) + 17 * i);
        difference |= value ^ targets[i];
        previous = current;
    }
    return difference == 0;
}

int reconstruct_flag(const unsigned char key[16], char *out, size_t size) {
    if (size < sizeof encoded_flag + 1) return 0;
    for (size_t i = 0; i < sizeof encoded_flag; ++i)
        out[i] = (char)(encoded_flag[i] ^ key[(i * 7) % 16] ^
                        (unsigned char)(0x39 + 11 * i));
    out[sizeof encoded_flag] = '\0';
    return 1;
}
