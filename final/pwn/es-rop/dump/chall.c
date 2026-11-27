#include <stdio.h>
#include <unistd.h>
__attribute__((used))

static const char binsh[] = "/bin/sh";
const char hint[] = "If you're looking for binsh, its already somewhere in this binary :)";

__attribute__((naked, used))
void helper(void) {
    __asm__ volatile (
        "syscall;"
        "ret;"
        "pop %rax;"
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

    puts("Apa itu es rop?");
    printf("> ");

    read(0, buf, 512);

    puts("Apa tuh, aku juga nggak tau");
}

int main(void) {
    setup();
    vuln();

    return 0;
}
