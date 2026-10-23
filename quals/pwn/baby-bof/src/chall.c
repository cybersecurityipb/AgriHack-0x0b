#include <stdio.h>
#include <stdlib.h>
#include <unistd.h>
#include <string.h>
#include <signal.h>

void win(void) {
    FILE *fp = fopen("./flag.txt", "r");

    if (fp == NULL) {
        printf("Please create your own flag.txt first\n");
        exit(1);
    }

    char flag[128];
    if (fgets(flag, sizeof(flag), fp) != NULL) {
        printf("%s", flag);
        fflush(stdout);
    }

    fclose(fp);
    exit(0);
}

void sigsegv_handler(int sig) {
    win();
}

void vuln(void) {
    char buf[128];
	gets(buf);
}

int main(void) {
	setup();

	printf("Go ahead: ");
	vuln();
	printf("Maybe next time :/\n");

    return 0;
}

void setup(void) {
    setvbuf(stdin, NULL, _IONBF, 0);
    setvbuf(stdout, NULL, _IONBF, 0);
    setvbuf(stderr, NULL, _IONBF, 0);
	signal(SIGSEGV, sigsegv_handler); 
}
