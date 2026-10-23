#define WIN32_LEAN_AND_MEAN
#include <windows.h>
#include "license.h"

enum { ID_KEY = 101, ID_ACTIVATE, ID_LATER, ID_ABOUT, ID_STATUS };
static HWND input, activate, status;
static HFONT normal_font, title_font;
static HBRUSH background;

static HWND control(HWND parent, const char *type, const char *text,
                    DWORD style, int x, int y, int w, int h, int id) {
    HWND result = CreateWindowExA(!lstrcmpA(type, "EDIT") ? WS_EX_CLIENTEDGE : 0,
        type, text, WS_CHILD | WS_VISIBLE | style, x, y, w, h, parent,
        (HMENU)(INT_PTR)id, GetModuleHandleA(NULL), NULL);
    SendMessageA(result, WM_SETFONT, (WPARAM)normal_font, TRUE);
    return result;
}

static LRESULT CALLBACK window_proc(HWND hwnd, UINT message, WPARAM wp, LPARAM lp) {
    switch (message) {
    case WM_CREATE: {
        HWND title = control(hwnd, "STATIC", "CetGipiti Pro", 0,
                             24, 20, 500, 35, 0);
        SendMessageA(title, WM_SETFONT, (WPARAM)title_font, TRUE);
        control(hwnd, "STATIC", "Masa coba habis. Bayar dong masa token gratis xixixi.", 0,
                24, 66, 510, 25, 0);
        control(hwnd, "STATIC", "Beli premium untuk melanjutkan menatap jendela ini.", 0,
                24, 92, 510, 25, 0);
        control(hwnd, "STATIC", "Kunci lisensi (XXXX-XXXX-XXXX-XXXX):", 0,
                24, 136, 500, 22, 0);
        input = control(hwnd, "EDIT", "", WS_TABSTOP | ES_AUTOHSCROLL,
                        24, 164, 490, 30, ID_KEY);
        // Izinkan input panjang agar validator menolak, bukan memotong ke kunci valid.
        SendMessageA(input, EM_SETLIMITTEXT, 255, 0);
        activate = control(hwnd, "BUTTON", "Aktifkan", WS_TABSTOP | BS_DEFPUSHBUTTON,
                           24, 211, 150, 34, ID_ACTIVATE);
        control(hwnd, "BUTTON", "Nanti Saja", WS_TABSTOP, 194, 211, 150, 34, ID_LATER);
        control(hwnd, "BUTTON", "Tentang", WS_TABSTOP, 364, 211, 150, 34, ID_ABOUT);
        status = control(hwnd, "STATIC", "Status: masa coba berakhir ihsg turun terus soalnya :(.", 0,
                         24, 264, 490, 70, ID_STATUS);
        SetFocus(input);
        return 0;
    }
    case WM_COMMAND:
        switch (LOWORD(wp)) {
        case ID_ACTIVATE: {
            char text[256], flag[513], announcement[800];
            unsigned char key[16];
            GetWindowTextA(input, text, sizeof text);
            if (!validate_license(text, key)) {
                SetWindowTextA(status, "Status: lisensi ditolak. Bayarla masa brute force cupu");
                MessageBoxA(hwnd, "Lisensi tidak valid. cupu",
                            "Aktivasi gagal", MB_OK | MB_ICONERROR);
                return 0;
            }
            if (!reconstruct_flag(key, flag, sizeof flag)) return 0;
            wsprintfA(announcement, "OMMO.\r\n\r\n%s", flag);
            SetWindowTextA(status, announcement);
            EnableWindow(input, FALSE);
            EnableWindow(activate, FALSE);
            MessageBoxA(hwnd, announcement, "Selamat datang, cupu!", MB_OK | MB_ICONINFORMATION);
            return 0;
        }
        case ID_LATER:
            MessageBoxA(hwnd, "Cupu. Bayar aja napa si cupu.\r\n\r\ncupu.",
                        "cupu", MB_OK | MB_ICONINFORMATION);
            return 0;
        case ID_ABOUT:
            MessageBoxA(hwnd, "trial expired\r\nCetGipitiPRo\r\n\r\nToken makin mahalll.\r\nMasa coba: 0 hari. Yahahah gada ai brenrot.",
                        "Cupu", MB_OK | MB_ICONINFORMATION);
            return 0;
        }
        break;
    case WM_CTLCOLORSTATIC:
        SetBkColor((HDC)wp, RGB(212, 208, 200));
        SetTextColor((HDC)wp, RGB(20, 20, 20));
        return (LRESULT)background;
    case WM_DESTROY:
        PostQuitMessage(0);
        return 0;
    }
    return DefWindowProcA(hwnd, message, wp, lp);
}

int WINAPI WinMain(HINSTANCE instance, HINSTANCE previous, LPSTR command, int show) {
    (void)previous; (void)command;
    background = CreateSolidBrush(RGB(212, 208, 200));
    normal_font = CreateFontA(-17, 0, 0, 0, FW_NORMAL, FALSE, FALSE, FALSE,
        DEFAULT_CHARSET, OUT_DEFAULT_PRECIS, CLIP_DEFAULT_PRECIS,
        DEFAULT_QUALITY, DEFAULT_PITCH, "Tahoma");
    title_font = CreateFontA(-25, 0, 0, 0, FW_BOLD, FALSE, FALSE, FALSE,
        DEFAULT_CHARSET, OUT_DEFAULT_PRECIS, CLIP_DEFAULT_PRECIS,
        DEFAULT_QUALITY, DEFAULT_PITCH, "Tahoma");
    WNDCLASSA cls = {0};
    cls.lpfnWndProc = window_proc;
    cls.hInstance = instance;
    cls.hCursor = LoadCursor(NULL, IDC_ARROW);
    cls.hIcon = LoadIcon(NULL, IDI_APPLICATION);
    cls.hbrBackground = background;
    cls.lpszClassName = "CetGipitiPro";
    if (!RegisterClassA(&cls)) return 1;
    HWND window = CreateWindowExA(0, cls.lpszClassName, "CetGipiTi Pro",
        WS_OVERLAPPED | WS_CAPTION | WS_SYSMENU | WS_MINIMIZEBOX,
        CW_USEDEFAULT, CW_USEDEFAULT, 560, 390, NULL, NULL, instance, NULL);
    if (!window) return 1;
    ShowWindow(window, show);
    UpdateWindow(window);
    MSG msg;
    int result;
    while ((result = GetMessageA(&msg, NULL, 0, 0)) > 0) {
        if (!IsDialogMessageA(window, &msg)) {
            TranslateMessage(&msg);
            DispatchMessageA(&msg);
        }
    }
    DeleteObject(normal_font);
    DeleteObject(title_font);
    DeleteObject(background);
    return result < 0 ? 1 : (int)msg.wParam;
}
