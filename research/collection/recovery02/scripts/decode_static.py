#!/usr/bin/env python3
"""Decode APK C staticEnc/*.enc using ARM64 NJReadFile::getNum XOR (seed 0x213f0c9).
Usage: python3 decode_static.py <input.enc> <output.json>
"""
import sys

SEED = 0x213F0C9

def get_num(n):
    # Exact translation of APK C libgame.so ARM64 NJReadFile::getNum (0x528618).
    w0 = 0
    if n == 0:
        return 1
    while True:
        if (n & 3) != 0:
            if n % 3 == 0:
                n -= 3
                w0 += 3
            elif (n & 1) == 0:
                n >>= 1
                w0 += 2
            else:
                n -= 1
                w0 += 1
        else:
            n >>= 2
            w0 += 4
        if n == 0:
            return w0 + 1

def decode(data):
    return bytes(b ^ (get_num(SEED + i) & 0xFF) for i, b in enumerate(data))

if __name__ == '__main__':
    if len(sys.argv) != 3:
        raise SystemExit('usage: decode_static.py <input.enc> <output.json>')
    raw = open(sys.argv[1], 'rb').read()
    out = decode(raw)
    open(sys.argv[2], 'wb').write(out)
    print(f'{len(raw)} bytes -> {sys.argv[2]} ({len(out)} bytes)')
