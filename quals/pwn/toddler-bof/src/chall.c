#include <stdio.h>
#include <stdlib.h>
#include <unistd.h>

int main(void) {
    setup();

    char buf[64];
    int something = 0x0b57ac1e;
    int somethingelse = 0xb1eed;

	printf("How does it feel to be human? ");
    read(0, buf, 128);

    if (something == 0xb1e55ed && somethingelse == 0x600ddeed) {
		printf("A way that feels so long I wonder just how 0x%x we are to be able to do small 0x%xs to the best of our ability and to be alive\n", something, somethingelse);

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
    } else {
		printf("I know that feeling, life has a lot of 0x%xs and we 0x%x along the way\n", something, somethingelse);
    }

    return 0;
}

void setup(void) {
    setvbuf(stdin, NULL, _IONBF, 0);
    setvbuf(stdout, NULL, _IONBF, 0);
    setvbuf(stderr, NULL, _IONBF, 0);
}
