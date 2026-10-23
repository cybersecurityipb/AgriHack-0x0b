#define _GNU_SOURCE
#include <stdio.h>
#include <stdlib.h>
#include <string.h>

typedef struct MagicSlot {
    char magic[32];
    void (*incantation)(char *);
} MagicSlot;

#define MAX_SLOTS 32
#define INPUT_SIZE 256

static MagicSlot *history[MAX_SLOTS];
static size_t history_count;

static void whisper_incantation(char *magic) {
    printf("[Swallowtail] Spell activated: %s\n", magic);
}

void win(void) {
    FILE *flag = fopen("flag.txt", "r");
    char secret[256];
    if (flag == NULL) {
        perror("[Swallowtail] Could not read the forbidden spell");
        return;
    }
    if (fgets(secret, sizeof(secret), flag) != NULL)
        printf("%s", secret);
    fclose(flag);
}

static void channel_magic(const char *input) {
    if (history_count >= MAX_SLOTS) {
        puts("[Swallowtail] No more magic can be stored.");
        return;
    }

    MagicSlot *slot = malloc(sizeof(*slot));
    if (slot == NULL) {
        perror("malloc");
        exit(EXIT_FAILURE);
    }
    slot->incantation = whisper_incantation;

    strcpy(slot->magic, input);

    history[history_count++] = slot;
    puts("[Swallowtail] Magic stored.");
}

static void cast(void) {
    if (history_count == 0) {
        puts("[Swallowtail] No magic has been stored yet.");
        return;
    }
    MagicSlot *last = history[history_count - 1];
    puts("[Swallowtail] Casting stored magic...");
    last->incantation(last->magic);
}

int main(void) {
    char input[INPUT_SIZE];
    setvbuf(stdout, NULL, _IONBF, 0);
    puts("[Swallowtail] stores magic in a limited-capacity slot.");
    puts("Enter text to store magic, type 'cast' to use it, or 'exit' to leave.");

    for (;;) {
        printf("> ");
        if (fgets(input, sizeof(input), stdin) == NULL)
            break;
        input[strcspn(input, "\n")] = '\0';

        if (strcmp(input, "cast") == 0)
            cast();
        else if (strcmp(input, "exit") == 0) {
            puts("[Swallowtail] The relic falls silent. Farewell.].");
            break;
        } else
            channel_magic(input);
    }

    for (size_t i = 0; i < history_count; ++i)
        free(history[i]);
    return 0;
}
