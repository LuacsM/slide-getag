# Aplica o papel timbrado (1 página PDF) por baixo de todas as páginas do relatório.
import sys, os, pymupdf
alvo, timbrado = sys.argv[1], sys.argv[2]
doc, lh = pymupdf.open(alvo), pymupdf.open(timbrado)
for page in doc:
    page.show_pdf_page(page.rect, lh, 0, overlay=False)
tmp = alvo + '.tmp'
doc.save(tmp, garbage=3, deflate=True)
doc.close()
os.replace(tmp, alvo)
