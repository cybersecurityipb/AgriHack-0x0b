#include <stdio.h>
#include <stdlib.h>
#include <unistd.h>

void setup(void) {
    setvbuf(stdin, NULL, _IONBF, 0);
    setvbuf(stdout, NULL, _IONBF, 0);
    setvbuf(stderr, NULL, _IONBF, 0);
}

int main(void) {
    setup();

    char buffer[256];

    printf("I'll be nice, buffer is at %p\n", (void *)buffer);
    printf("Now send me your payload: ");

    read(0, buffer, 512);

    printf("Bye!\n");

    return 0;
}
