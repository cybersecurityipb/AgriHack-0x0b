#include <stdint.h>
#include <stdio.h>
#include "flag_data.h"

static volatile uint32_t status_akses = 0x1337;

__attribute__((noinline)) static int verifikasi(void) {
    return status_akses == 0xC0FFEE42u;
}

__attribute__((noinline)) static void buka_rahasia(void) {
    char result[sizeof encoded_flag + 1];
    for (size_t i = 0; i < sizeof encoded_flag; ++i) {
        unsigned char value = (unsigned char)(encoded_flag[i] - 3 * i);
        result[i] = (char)(value ^ (unsigned char)(0x5A + 13 * i));
    }
    result[sizeof encoded_flag] = '\0';
    puts("[*] TUTTTTTTTTTTTT");
    puts("[+] mainnya hebat");
    puts(result);
}

int main(void) {
    puts("[*] tut");
    puts("[*] tut");
    puts("[*] tut");
    if (verifikasi()) {
        buka_rahasia();
        return 0;
    }
    puts("[*] TUTTTTTTTTTTTT");
    puts("[-] DUAAAAAAAR");
    return 1;
}
