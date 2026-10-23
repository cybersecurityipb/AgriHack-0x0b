#include <stdio.h>
#include <stdlib.h>
#include <unistd.h>

void win_or_nah(int auth) {
	if(auth != 0xc0ffee) {
		printf("Eits, no no ya\n");
		return 0;
	}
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
