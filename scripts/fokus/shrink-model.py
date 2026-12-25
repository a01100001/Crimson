"""Makes public/fokus/ear.bin, the small model that helps Foküs to understand her.

It is all-MiniLM-L6-v2 (sentence-transformers, Apache 2.0) with four bits a
weight instead of eight and without the rarest words of its vocabulary, in a
file that src/fokus/model.ts can read. It only has to run again if the model
itself changes; for new words or subjects run build-ear.mjs.

  python shrink-model.py all-minilm-l6-v2-q.onnx tokenizer.json talk.json ear.bin
"""
import json, re, struct, sys
import numpy as np, onnx
from onnx import numpy_helper as nh

onnx_file, tok_file, talk_file, out_file = sys.argv[1:5]
KEEP, GROUP = 12000, 64
I = {i.name: nh.to_array(i) for i in onnx.load(onnx_file).graph.initializer}
vocab = json.load(open(tok_file))['model']['vocab']


def real(base):
    q, z, s = (I[f'{base}_{x}'].astype(np.float32) for x in ('quantized', 'zero_point', 'scale'))
    return (q - z) * s


def pieces(word):
    out, i = [], 0
    while i < len(word):
        j = len(word)
        while j > i and ('##' if i else '') + word[i:j] not in vocab:
            j -= 1
        if j == i:
            return []
        out.append(('##' if i else '') + word[i:j])
        i = j
    return out


words = set(re.findall(r'\w+', open(talk_file).read().lower()))
used = {p for w in words for p in pieces(w)}
keep = [t for t, i in sorted(vocab.items(), key=lambda x: x[1]) if t in ('[UNK]', '[CLS]', '[SEP]') or ((i < KEEP or t in used) and re.fullmatch(r"(##)?[a-z0-9?!',.]+", t))]
embed = real('embeddings.word_embeddings.weight')[[vocab[t] for t in keep]]
# where a word stands and which sentence it is in, in one table; 64 words are plenty
place = real('embeddings.position_embeddings.weight')[:64] + real('embeddings.token_type_embeddings.weight')[0]
mats = sorted({k[: -len('_quantized')] for k in I if re.match(r'onnx::MatMul_\d+_quantized', k)}, key=lambda s: int(s.split('_')[1]))
assert len(mats) == 36

four, full, parts = {}, {}, []


def put(name, x):
    """four bits a number, and one scale for every 64 of them"""
    y = x.reshape(-1, GROUP)
    s = np.abs(y).max(1, keepdims=True) / 7 + 1e-9
    q = (np.clip(np.round(y / s), -7, 7) + 8).astype(np.uint8).reshape(-1)
    four[name] = list(x.shape)
    parts.append(s.astype(np.float32).tobytes())
    parts.append((q[0::2] | (q[1::2] << 4)).tobytes())


put('embed', embed)
for l in range(6):
    for j, n in enumerate(('q', 'k', 'v', 'o', 'up', 'down')):
        put(f'{l}.{n}', real(mats[l * 6 + j]).T.copy())  # one row for each number that comes out
rest = [('place', place), ('ln.w', I['embeddings.LayerNorm.weight']), ('ln.b', I['embeddings.LayerNorm.bias'])]
for l in range(6):
    p = f'encoder.layer.{l}.'
    rest += [(f'{l}.{n}.b', I[p + k]) for n, k in (('q', 'attention.self.query.bias'), ('k', 'attention.self.key.bias'), ('v', 'attention.self.value.bias'), ('o', 'attention.output.dense.bias'), ('up', 'intermediate.dense.bias'), ('down', 'output.dense.bias'), ('ln1.w', 'attention.output.LayerNorm.weight'), ('ln1', 'attention.output.LayerNorm.bias'), ('ln2.w', 'output.LayerNorm.weight'), ('ln2', 'output.LayerNorm.bias'))]
for n, x in rest:
    full[n] = list(x.shape)
    parts.append(x.astype(np.float32).tobytes())
head = json.dumps({'group': GROUP, 'vocab': keep, 'four': four, 'full': full}, separators=(',', ':')).encode()
head += b' ' * (-(len(head) + 4) % 4)
data = b''.join(parts)
open(out_file, 'wb').write(struct.pack('<I', len(head)) + head + data)
print(len(keep), 'words,', round((4 + len(head) + len(data)) / 1e6, 2), 'MB')
