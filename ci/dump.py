# What a crash file (minidump) of the emulator says: which part of the program fell, and what it was in the middle of.
# No names of functions (the machine has no table of them), only the program parts and the places in them.
#   python3 ci/dump.py <file.dmp>
import struct, sys

def main(path):
    b = open(path, 'rb').read()
    if b[:4] != b'MDMP':
        print('not a crash file of the kind expected:', b[:16]); return
    n, at = struct.unpack_from('<II', b, 8)
    streams = {}
    for i in range(n):
        kind, size, rva = struct.unpack_from('<III', b, at + 12 * i)
        streams[kind] = (rva, size)
    mods = []
    if 4 in streams:
        rva, _ = streams[4]
        (count,) = struct.unpack_from('<I', b, rva)
        for i in range(count):
            o = rva + 4 + 108 * i
            base, size = struct.unpack_from('<QI', b, o)
            (name_rva,) = struct.unpack_from('<I', b, o + 20)
            (ln,) = struct.unpack_from('<I', b, name_rva)
            mods.append((base, size, b[name_rva + 4:name_rva + 4 + ln].decode('utf-16-le', 'replace')))
    def where(a):
        for base, size, name in mods:
            if base <= a < base + size:
                return '%s+0x%x' % (name.split('/')[-1], a - base)
        return None
    print('%d program parts in the file' % len(mods))
    crashed = None
    if 6 in streams:
        rva, _ = streams[6]
        crashed, _, code, flags, _rec, addr = struct.unpack_from('<IIIIQQ', b, rva)
        ctx_size, ctx_rva = struct.unpack_from('<II', b, rva + 8 + 152)
        print('it fell with signal/code 0x%x at address 0x%x, in thread %d' % (code, addr, crashed))
        if ctx_size >= 256:
            (rip,) = struct.unpack_from('<Q', b, ctx_rva + 0xF8)
            (rsp,) = struct.unpack_from('<Q', b, ctx_rva + 0x98)
            print('the place it was at: 0x%x = %s' % (rip, where(rip) or 'in no program part'))
    else:
        print('the file names no fall (no exception record)')
    if 3 in streams and crashed is not None:
        rva, _ = streams[3]
        (count,) = struct.unpack_from('<I', b, rva)
        for i in range(count):
            o = rva + 4 + 48 * i
            tid = struct.unpack_from('<I', b, o)[0]
            if tid != crashed:
                continue
            _start, size, mem = struct.unpack_from('<QII', b, o + 24)
            seen, out = set(), []
            for k in range(0, min(size, 64 * 1024) - 7, 8):
                (v,) = struct.unpack_from('<Q', b, mem + k)
                w = where(v)
                if w and w not in seen:
                    seen.add(w); out.append(w)
                if len(out) >= 60:
                    break
            print('what it was in the middle of (places found on its stack, the newest first):')
            for w in out:
                print('   ', w)
    # words the program kept for the crash report, if any
    for kind, (rva, size) in streams.items():
        if kind in (0x43500001, 0x43500007):
            pass
    text = [s for s in b.split(b'\x00') if 24 < len(s) < 400 and (b'FATAL' in s or b'Abort' in s or b'abort' in s or b'gfxstream' in s or b'Check failed' in s or b'ERROR' in s)]
    for s in text[:12]:
        print('words in the file:', s.decode('utf-8', 'replace')[:300])

if __name__ == '__main__':
    try:
        main(sys.argv[1])
    except Exception as e:
        print('the crash file could not be read:', repr(e)[:200])
