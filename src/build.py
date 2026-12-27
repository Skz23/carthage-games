"""Construit index.html à partir des sources.

    python3 src/build.py            # cartes françaises (phase de test)
    python3 src/build.py carthage   # cartes personnalisées de Carthage
"""
import base64, pathlib, sys
S = pathlib.Path(__file__).parent
DESC = {'francais': '40 cartes françaises', 'carthage': '40 cartes illustrées sur le thème de Carthage'}
deck = sys.argv[1] if len(sys.argv) > 1 else 'francais'
out = pathlib.Path(sys.argv[2]) if len(sys.argv) > 2 else S.parent / 'index.html'
txt = lambda f: (S / f).read_text('utf-8')
b64 = lambda f: base64.b64encode((S / f).read_bytes()).decode()
page = txt('page.html')
for k, v in {'ENGINEB': txt('bazgua.js'), 'ENGINE': txt('chkobba.js'), 'UIB': txt('bazgua-ecran.js'), 'DECKDESC': DESC[deck], 'DECK': deck,
             'AV': b64('portraits.webp'), 'SHEET': b64(f'cartes/{deck}/sheet.webp'), 'BACK': b64(f'cartes/{deck}/back.webp')}.items():
    page = page.replace(f'@@{k}@@', v)
assert '@@' not in page.replace('@@media', '')
out.write_text(page, 'utf-8'); print(out, deck, len(page) // 1024, 'Ko')
