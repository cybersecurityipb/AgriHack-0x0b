#include <stdio.h>
#include <string.h>
#include "flag.h"

__attribute__((used)) const volatile char catatan_rahasia[] = FLAG;

int main(void) {
    char username[64], password[64];
    if (!catatan_rahasia[0]) return 2;
    printf("User: "); fflush(stdout);
    if (!fgets(username, sizeof username, stdin)) return 1;
    printf("Pass: "); fflush(stdout);
    if (!fgets(password, sizeof password, stdin)) return 1;
    username[strcspn(username, "\r\n")] = 0;
    password[strcspn(password, "\r\n")] = 0;
    if (!strcmp(username, "mimint") && !strcmp(password, "durrr")) {
        puts("Aduhh abang blunder lagi dekkk");
        return 0;
    }
    puts("apa yhhhhh");
    return 1;
}
