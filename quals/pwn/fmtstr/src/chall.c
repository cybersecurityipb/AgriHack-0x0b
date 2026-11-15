#include <stdio.h>
#include <stdlib.h>
#include <unistd.h>
#include <string.h>

void setup(void) {
    setvbuf(stdin, NULL, _IONBF, 0);
    setvbuf(stdout, NULL, _IONBF, 0);
    setvbuf(stderr, NULL, _IONBF, 0);
}

int main(void) {
    setup();

    char flag[128];
    char buf[256];

    FILE *fp = fopen("flag.txt", "r");
    if (!fp) {
		printf("Please create your own flag.txt in this directory first\n");
        return 1;
    }

    fgets(flag, sizeof(flag), fp);
    fclose(fp);

    printf("I am a simple echo server, tell me anything and I'll say it back to you\n");
    printf("> ");

    fgets(buf, sizeof(buf), stdin);

    printf(buf);

    return 0;
}
