ENCODED = b'\x15\x1c\' 2z3NEOPOab+g\xb5\xc4\xd5\x98\xc4\x9b\xbc\xe5\xa1\xd6\xf2\xdd\x8f\xdc\xf6\xf5\xdf\xf6Y]I\x056d-jk^KMkD"+p('
KEY = b"gatau-mau-apa-ini-probset-di-paksa-buat-soal-mampus-key-nya-panjang"


def decode_flag():
    result = bytearray()
    for i in range(len(ENCODED)):
        value = ENCODED[i] ^ KEY[i % len(KEY)] ^ ((i * 7 + 19) & 255)
        result.append(value)
    return result.decode("ascii")


def stomach_size():
    return len(ENCODED)
