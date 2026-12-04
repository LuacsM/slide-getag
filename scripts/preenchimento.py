# Fração ocupada da área útil de cada página (0 a 1), em JSON. Uso: preenchimento.py arquivo.pdf margem_sup_mm margem_inf_mm
import sys, json, pymupdf
doc = pymupdf.open(sys.argv[1]); top, bottom = float(sys.argv[2]), float(sys.argv[3]); mm = 72 / 25.4
H = doc[0].rect.height; area = H - (top + bottom) * mm
out = []
for p in doc:
    ys = [b[3] for b in p.get_text('blocks') if top * mm - 2 < b[1] < H - bottom * mm]
    out.append(round((max(ys) - top * mm) / area, 3) if ys else 0)
print(json.dumps(out))
