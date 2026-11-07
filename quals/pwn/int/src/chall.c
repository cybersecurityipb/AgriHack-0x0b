#include <stdio.h>
#include <stdlib.h>

void setup(){
    setvbuf(stdout,(char *)0x0,2,0);
    setvbuf(stderr,(char *)0x0,2,0);
    setvbuf(stdin,(char *)0x0,2,0);
}

void main(){
    setup();

    int a,b,c;

    printf("\n======== I am a simple calculator ========\n");
    printf("[*] Masukkan dua bilangan bulat positif sehingga jika keduanya dijumlahkan, hasilnya negatif\n");
    printf("[>] a: ");
    scanf("%d",&a);
    printf("[>] b: ");
    scanf("%d",&b);
    c = a+b;

    if(a >= 0 && b >= 0){
        printf("[*] %d ditambah %d hasilnya %d\n",a,b,c);
        if(c >= 0){
			printf("\n[*] Salah!\n");
        }
        else {
			printf("\n[*] Nice, coba sekali lagi\n");

			long long int x, y, z;

			printf("[>] x: ");
			scanf("%lld", &x);
			printf("[>] y: ");
			scanf("%lld", &y);
			z = x + y;
			
			if (x >= 0 && y >= 0){
				printf("[*] %lld ditambah %lld hasilnya %lld\n",x,y,z);
        		if(z >= 0){
					printf("[*] Salah!\n");
				} else {
					system("cat flag.txt");
				}
			} else printf("\n[*] No no bilangan negatif ya\n");
        }
	}
    else printf("\n[*] No no bilangan negatif ya\n");

	return 0;

}
