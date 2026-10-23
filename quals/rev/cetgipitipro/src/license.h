#ifndef LICENSE_H
#define LICENSE_H
#include <stddef.h>
int validate_license(const char *text, unsigned char key[16]);
int reconstruct_flag(const unsigned char key[16], char *out, size_t size);
#endif
