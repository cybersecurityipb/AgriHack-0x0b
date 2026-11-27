import base64
import random

LINK = "https://drive.google.com/drive/folders/1eVOVkkqaaBUzn6VmOMdMJZ_eZgjnF_Dx?usp=sharing"

SENTENCES = [
    "Perjalanan kali ini akhirnya mempertemukan kami semua di satu titik, sebuah pendakian yang sudah lama direncanakan.",
    "Awalnya semua terasa menyenangkan, tawa dan candaan terus menemani langkah kami meninggalkan kaki gunung.",
    "Semakin tinggi kami berjalan, semakin terasa bahwa perjalanan ini tidak akan semudah yang dibayangkan.",
    "Jalanan mulai menanjak, bebatuan licin, dan beberapa dari kami mulai kehabisan tenaga.",
    "Ada yang berjalan paling depan, ada yang tertinggal di belakang, tetapi tidak ada yang benar-benar ditinggalkan.",
    "Sesekali kami berhenti untuk menarik napas, minum, dan sekadar memastikan semuanya masih baik-baik saja.",
    "Di tengah perjalanan, hujan sempat turun dan membuat jalur yang kami lewati semakin sulit.",
    "Sepatu mulai kotor, pakaian basah, dan rasa lelah perlahan mengalahkan semangat di awal perjalanan.",
    "Namun, setiap kali ada yang ingin menyerah, selalu ada teman yang mengulurkan tangan dan berkata sedikit lagi.",
    "Kami berbagi makanan, air minum, bahkan saling membantu membawa barang ketika ada yang sudah tidak sanggup.",
    "Entah kenapa, hal-hal sederhana seperti itu justru menjadi bagian paling berkesan dari perjalanan ini.",
    "Setelah melewati banyak tanjakan dan perjalanan panjang, akhirnya kami sampai di tempat yang selama ini kami tuju.",
    "Tidak banyak kata yang keluar ketika kami melihat langit mulai berubah warna.",
    "Matahari perlahan turun di balik pegunungan, menyisakan warna jingga keemasan yang memenuhi cakrawala.",
    "Awan terlihat seperti lautan, sementara cahaya matahari menyentuh puncak-puncak gunung di kejauhan.",
    "Rasanya semua rasa lelah, dingin, dan perjuangan sepanjang perjalanan terbayar lunas saat itu.",
    "Kami duduk bersama, menikmati sunset terbaik yang mungkin pernah kami lihat, tanpa perlu mengatakan apa-apa.",
    "Mungkin inilah alasan mengapa perjalanan bukan hanya tentang sampai ke tujuan, tetapi juga tentang siapa yang berjalan bersama kita.",
    "Terima kasih untuk setiap langkah, tawa, keluh kesah, dan bantuan kecil yang membuat perjalanan ini begitu berarti.",
    "Sampai bertemu di perjalanan berikutnya, dengan cerita dan kenangan yang lebih banyak lagi."
]

HASHTAGS = "#Mountain #Sunset #Nature #SyA9IGNzaXRlcmJhaWs #Hiking #Adventure"


def split_random(s, min_size=5, max_size=10):
    """Memecah string menjadi potongan acak sepanjang 5-10 karakter."""
    random.seed(2026)

    parts = []
    i = 0

    while len(s) - i > max_size:
        remaining = len(s) - i

        possible = [
            size for size in range(min_size, max_size + 1)
            if remaining - size == 0 or remaining - size >= min_size
        ]

        size = random.choice(possible)
        parts.append(s[i:i + size])
        i += size

    if i < len(s):
        parts.append(s[i:])

    return parts


# Encode link menjadi Base64
b64 = base64.b64encode(LINK.encode()).decode()

# Pecah menjadi fragmen acak 5-10 karakter
frags = split_random(b64)

# Pastikan panjang setiap fragmen sesuai
assert all(5 <= len(f) <= 10 for f in frags)

# Sebarkan fragmen secara berurutan di antara kalimat
parts = []

for idx, sent in enumerate(SENTENCES):
    parts.append(sent)

    if idx < len(frags):
        parts.append(frags[idx])

caption = " ".join(parts) + "\n\n" + HASHTAGS

# Self-test: ekstrak kembali seluruh fragmen
fragment_set = set(frags)
found = [
    word for word in caption.split()
    if word in fragment_set
]

# Verifikasi hasil rekonstruksi
reconstructed = "".join(found)

assert reconstructed == b64
assert base64.b64decode(reconstructed).decode() == LINK

print(f"Base64 ({len(b64)} karakter):")
print(b64)

print(f"\nJumlah fragmen: {len(frags)}")
print("Daftar fragmen:")

for i, frag in enumerate(frags, 1):
    print(f"{i:02d}. {frag} ({len(frag)} karakter)")

print(f"\nPanjang caption: {len(caption)} karakter")
print(f"Batas Instagram: 2200 karakter")

print("\n----- CAPTION -----\n")
print(caption)

print("\n----- SELF TEST -----")
print("[+] Semua fragmen berhasil ditemukan.")
print("[+] Base64 berhasil direkonstruksi.")
print("[+] Link berhasil di-decode.")
print(f"[+] LINK: {LINK}")
