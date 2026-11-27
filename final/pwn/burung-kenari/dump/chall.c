
#include <stdio.h>
#include <unistd.h>
#include <stdlib.h>
#include <string.h>

void setup(void) {
    setvbuf(stdin, NULL, _IONBF, 0);
    setvbuf(stdout, NULL, _IONBF, 0);
    setvbuf(stderr, NULL, _IONBF, 0);
}

void win(void) {
    system("cat flag.txt");
}

void vuln(void) {
    char buf[64];

    puts("Masukkan nama kamu");
    printf("> ");

    read(0, buf, sizeof(buf) - 1);
    buf[strcspn(buf, "\n")] = '\0';

    printf("Halo ");
    printf(buf); 

    puts("\nApa ciri-ciri burung kenari?");
    printf("> ");

    read(0, buf, 512); 

    puts("Badannya kecil, warna bulunya cerah, merdu sekali kicauannya di pagi hari");

}

int main(void) {
    setup();
    vuln();

    return 0;
}
