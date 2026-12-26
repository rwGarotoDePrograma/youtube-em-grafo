#!/usr/bin/env python3
"""Prepara uma versão nova. Não envia nada: no fim, mostra os comandos para enviar.

    python3 publicar.py 0.9.0
    python3 publicar.py 0.9.0 --repo usuario/youtube-em-grafo   (se a pasta ainda não está ligada ao GitHub)
"""
import argparse, hashlib, json, os, re, subprocess, sys, zipfile
from pathlib import Path

RAIZ = Path(__file__).resolve().parent
EXT, LISTA, LEIA = RAIZ / 'extensao', RAIZ / 'updates.json', RAIZ / 'README.md'
numero = lambda v: tuple(int(x) for x in v.split('.'))

def repositorio():
    r = subprocess.run(['git', '-C', RAIZ, 'remote', 'get-url', 'origin'], capture_output=True, text=True)
    m = re.search(r'github\.com[:/]([\w.-]+/[\w.-]+?)(?:\.git)?/?$', r.stdout.strip())
    return m and m[1]

def pede(manifesto):  # permissão nova faz o navegador perguntar em vez de atualizar sozinho
    return set(manifesto.get('permissions', [])) | {m for c in manifesto['content_scripts'] for m in c['matches']}

a = argparse.ArgumentParser(); a.add_argument('versao'); a.add_argument('--repo'); a.add_argument('--base', help='outro endereço, só para testes'); a = a.parse_args()
if not re.fullmatch(r'\d+(\.\d+){1,3}', a.versao): sys.exit('A versão precisa ser só números e pontos, como 0.9.0.')
repo = a.repo or repositorio()
if not repo or not re.fullmatch(r'[\w.-]+/[\w.-]+', repo): sys.exit('Não sei qual é o repositório. Use --repo usuario/nome.')
base = a.base or f'https://raw.githubusercontent.com/{repo}/main'

manifesto = json.loads((EXT / 'manifest.json').read_text('utf-8')); gecko = manifesto['browser_specific_settings']['gecko']; dono = gecko['id']
if LISTA.exists():
    ultima = json.loads(LISTA.read_text('utf-8'))['addons'][dono]['updates'][0]['version']
    if numero(a.versao) <= numero(ultima): sys.exit(f'A última versão foi a {ultima}. A nova precisa ser maior, senão os navegadores ignoram.')
antigos = sorted(RAIZ.glob('youtube-em-grafo-*.xpi'))
for velho in antigos:
    novas = pede(manifesto) - pede(json.loads(zipfile.ZipFile(velho).read('manifest.json')))
    if novas: print('ATENÇÃO: permissões novas', sorted(novas), '- cada navegador vai pedir confirmação antes de atualizar.')

manifesto['version'] = a.versao; gecko['update_url'] = f'{base}/updates.json'
(EXT / 'manifest.json').write_text(json.dumps(manifesto, ensure_ascii=False, indent=2) + '\n', 'utf-8')
pacote = RAIZ / f'youtube-em-grafo-{a.versao}.xpi'; novo = pacote.with_suffix('.novo')
with zipfile.ZipFile(novo, 'w', zipfile.ZIP_DEFLATED) as z:
    for f in sorted(p for p in EXT.rglob('*') if p.is_file()): z.write(f, f.relative_to(EXT).as_posix())
os.replace(novo, pacote)
for velho in antigos:
    if velho != pacote: velho.unlink()  # as anteriores continuam no histórico do git
resumo = hashlib.sha256(pacote.read_bytes()).hexdigest()
LISTA.write_text(json.dumps({'addons': {dono: {'updates': [{'version': a.versao, 'update_link': f'{base}/{pacote.name}', 'update_hash': f'sha256:{resumo}', 'applications': {'gecko': {'strict_min_version': gecko['strict_min_version']}}}]}}}, indent=2) + '\n', 'utf-8')
LEIA.write_text(re.sub(r'<!-- baixar -->.*?<!-- fim -->', lambda _: f'<!-- baixar -->[Baixar a versão {a.versao}]({base}/{pacote.name})<!-- fim -->', LEIA.read_text('utf-8'), flags=re.S), 'utf-8')
print(f'Pronto: {pacote.name} ({pacote.stat().st_size // 1024} KB), para {repo}.\nPara enviar:\n  git add -A\n  git commit -m "Versão {a.versao}"\n  git push')
