
#include <stdio.h>
#include <unistd.h>
#include <stdlib.h>

__attribute__((naked, used))
void helper(void) {
    __asm__(
        "pop %rdi;"
        "ret;"
    );
}

void setup(void) {
    setvbuf(stdin, NULL, _IONBF, 0);
    setvbuf(stdout, NULL, _IONBF, 0);
    setvbuf(stderr, NULL, _IONBF, 0);
}

void vuln(void) {
    char buf[64];

    puts("Ayo ke perpus, minggu depan kuis PTK");
    printf("> ");

    read(0, buf, 256);

    puts("Nggak jadi deh rame");
}

int main(void) {
    setup();
    vuln();

    return 0;
}
