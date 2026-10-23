#include <stdio.h>
#include <stdlib.h>
#include <unistd.h>

__attribute__((naked, used))
void gadgets(void) {
    __asm__(
        "pop %rdi; ret;"
        "pop %rsi; ret;"
        "pop %rdx; ret;"
    );
}
void win(int a, int b, int c) {
    if (a != 1 || b != 9 || c != 1963) {
        printf("\n");
        exit(1);
    }

    FILE *fp = fopen("./flag.txt", "r");

    if (fp == NULL) {
        printf("Please create your own flag.txt first\n");
        exit(1);
    }

    char flag[128];
    if (fgets(flag, sizeof(flag), fp) != NULL) {
        printf("Grateful to be here, to be part of IPB.\nIni flagnya ya: %s", flag);
        fflush(stdout);
    }

    fclose(fp);
    exit(0);
}

void vuln(void) {
    char buf[32];
    gets(buf);
}

int main(void) {
    setup();

    vuln();
    printf("Bye!\n");

    return 0;
}

void setup(void) {
    setvbuf(stdin, NULL, _IONBF, 0);
    setvbuf(stdout, NULL, _IONBF, 0);
    setvbuf(stderr, NULL, _IONBF, 0);
}
