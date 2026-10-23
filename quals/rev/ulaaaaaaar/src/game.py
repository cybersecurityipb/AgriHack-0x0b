import os
os.environ["PYGAME_HIDE_SUPPORT_PROMPT"] = "1"
import random
import pygame
import decryptor

CELL, COLS, ROWS = 24, 28, 18
WIDTH, HEIGHT = COLS * CELL + 48, ROWS * CELL + 150
BG, GRID = (13, 20, 24), (25, 39, 43)
GREEN, RED, WHITE = (90, 240, 110), (246, 65, 77), (222, 239, 220)
WIN_LINES = (
    "Kamu hengker ya", "", "Jujur keren sampe sini tapi bukan disini wle",
)
DIRECTIONS = {
    pygame.K_w: (0, -1), pygame.K_UP: (0, -1),
    pygame.K_s: (0, 1), pygame.K_DOWN: (0, 1),
    pygame.K_a: (-1, 0), pygame.K_LEFT: (-1, 0),
    pygame.K_d: (1, 0), pygame.K_RIGHT: (1, 0),
}


class Game:
    def __init__(self):
        self.reset()

    def reset(self):
        self.snake = [(7, 8), (6, 8), (5, 8)]
        self.direction = (1, 0)
        self.pending = self.direction
        self.turned = False
        self.score = 0
        self.state = "main"
        self.apple = self.new_apple()
        # Impor dan pemakaian nyata memastikan modul ikut dalam PYZ.
        self.stomach = decryptor.stomach_size()

    def new_apple(self):
        free = [(x, y) for y in range(ROWS) for x in range(COLS)
                if (x, y) not in self.snake]
        return random.choice(free)

    def handle_key(self, key):
        if key in (pygame.K_r, pygame.K_RETURN) and self.state != "main":
            self.reset()
        elif key in DIRECTIONS and not self.turned and self.state == "main":
            direction = DIRECTIONS[key]
            if direction != (-self.direction[0], -self.direction[1]):
                self.pending = direction
                self.turned = True

    def step(self):
        if self.state != "main":
            return
        self.direction = self.pending
        self.turned = False
        x, y = self.snake[0]
        dx, dy = self.direction
        head = (x + dx, y + dy)
        eating = head == self.apple
        body = self.snake if eating else self.snake[:-1]
        if not (0 <= head[0] < COLS and 0 <= head[1] < ROWS) or head in body:
            self.state = "kalah"
            return
        self.snake.insert(0, head)
        if eating:
            self.score += 1
            if self.score == 999999:
                self.state = "menang"
                self.apple = None
            else:
                self.apple = self.new_apple()
        else:
            self.snake.pop()


def render(screen, game, font, big):
    screen.fill(BG)
    def text(value, x, y, color=WHITE, large=False):
        screen.blit((big if large else font).render(value, True, color), (x, y))
    text("ulaaaaaaar", 24, 16, GREEN, True)
    text(f"APEL: {game.score:02d}/999999", WIDTH - 200, 30, GREEN)
    for y in range(ROWS):
        for x in range(COLS):
            pygame.draw.rect(screen, GRID, (24 + x * CELL, 82 + y * CELL, CELL, CELL), 1)
    if game.apple:
        x, y = game.apple
        pygame.draw.circle(screen, RED, (36 + x * CELL, 94 + y * CELL), 9)
        pygame.draw.line(screen, GREEN, (36 + x * CELL, 85 + y * CELL),
                         (39 + x * CELL, 81 + y * CELL), 3)
    for i, (x, y) in enumerate(game.snake):
        pygame.draw.rect(screen, GREEN if i == 0 else (34, 167, 75),
                         (25 + x * CELL, 83 + y * CELL, CELL - 2, CELL - 2))
    x, y = game.snake[0]
    dx, dy = game.direction
    pygame.draw.circle(screen, BG, (36 + x * CELL + dx * 6,
                                    94 + y * CELL + dy * 6), 3)
    text("WASD / Panah: belok | ESC: keluar", 24, HEIGHT - 48)
    if game.state != "main":
        panel = pygame.Surface((WIDTH - 64, 322))
        panel.fill((7, 13, 17))
        screen.blit(panel, (32, 116))
        pygame.draw.rect(screen, GREEN, (32, 116, WIDTH - 64, 322), 2)
        lines = WIN_LINES if game.state == "menang" else (
            "Cupu", "", "maen bekel aja bekel cupu")
        for i, line in enumerate(lines):
            text(line, 54, 135 + i * 28, GREEN if i == 0 else WHITE)
        text("R / ENTER: main lagi", 54, 402, GREEN)
    pygame.display.flip()


def main():
    pygame.display.init()
    pygame.font.init()
    screen = pygame.display.set_mode((WIDTH, HEIGHT))
    pygame.display.set_caption("ulaaaaaaar")
    font = pygame.font.Font(None, 28)
    big = pygame.font.Font(None, 46)
    game = Game()
    clock = pygame.time.Clock()
    elapsed = 0
    running = True
    while running:
        elapsed += clock.tick(60)
        for event in pygame.event.get():
            if event.type == pygame.QUIT:
                running = False
            elif event.type == pygame.KEYDOWN:
                if event.key == pygame.K_ESCAPE:
                    running = False
                else:
                    game.handle_key(event.key)
        if elapsed >= 130:
            game.step()
            elapsed = 0
        render(screen, game, font, big)
    pygame.quit()


if __name__ == "__main__":
    main()
