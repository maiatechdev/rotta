"""Confere docs/api/openapi.yaml: referências, antiforgery e 401 nas rotas certas, e se os schemas batem com src/domain/tipos.ts.

Uso, na raiz do repositório: python scripts/checar_openapi.py (requer PyYAML). Sai com código 1 se houver falha."""
import re, sys, yaml
spec = yaml.safe_load(open('docs/api/openapi.yaml', encoding='utf-8'))
ts = open('src/domain/tipos.ts', encoding='utf-8').read()
falhas = []

# 1. todas as $ref resolvem
def refs(n):
    if isinstance(n, dict):
        for k, v in n.items():
            if k == '$ref': yield v
            else: yield from refs(v)
    elif isinstance(n, list):
        for v in n: yield from refs(v)
def resolve(r):
    n = spec
    for p in r.lstrip('#/').split('/'): n = n[p]
    return n
for r in set(refs(spec)):
    try: resolve(r)
    except KeyError: falhas.append(f'$ref quebrada: {r}')

# 2. operações: operationId único, responses, antiforgery nas que alteram dados, segurança
ids = []
for caminho, ops in spec['paths'].items():
    for metodo, op in ops.items():
        ids.append(op.get('operationId'))
        if not op.get('responses'): falhas.append(f'{metodo} {caminho} sem responses')
        params = [p.get('$ref', p.get('name')) for p in op.get('parameters', [])]
        altera = metodo in ('post', 'put', 'patch', 'delete')
        if altera and '#/components/parameters/Antiforgery' not in params: falhas.append(f'{metodo} {caminho} sem X-XSRF-TOKEN')
        if altera and '400' not in op['responses']: falhas.append(f'{metodo} {caminho} sem resposta 400 de antiforgery')
        protegida = op.get('security', spec['security']) != []
        if protegida and '401' not in op['responses']: falhas.append(f'{metodo} {caminho} protegida sem 401')
        for v in re.findall(r'\{(\w+)\}', caminho):
            todos = [resolve(p['$ref']) if '$ref' in p else p for p in op.get('parameters', [])]
            if not any(p['name'] == v and p['in'] == 'path' for p in todos): falhas.append(f'{metodo} {caminho} sem parâmetro {v}')
if len(ids) != len(set(ids)): falhas.append('operationId repetido')

# 3. schemas batem com tipos.ts (campos e obrigatórios)
def campos(nome):
    s = spec['components']['schemas'][nome]; props, req = {}, set()
    for parte in s.get('allOf', [s]):
        parte = resolve(parte['$ref']) if '$ref' in parte else parte
        sub_props, sub_req = (campos_de(parte))
        props.update(sub_props); req |= sub_req
    return props, req
def campos_de(parte):
    if 'allOf' in parte:
        p, r = {}, set()
        for x in parte['allOf']:
            x = resolve(x['$ref']) if '$ref' in x else x
            a, b = campos_de(x); p.update(a); r |= b
        return p, r
    return parte.get('properties', {}), set(parte.get('required', []))
def interface(nome):
    m = re.search(r'export interface ' + nome + r'(?: extends (\w+))? \{(.*?)\n\}', ts, re.S)
    if not m: return None
    base, corpo = m.group(1), m.group(2)
    corpo = re.sub(r'/\*\*.*?\*/', '', corpo, flags=re.S)
    p, r = {}, set()
    if base: p, r = interface(base)
    # só campos de primeiro nível (indentação de 2 espaços)
    for linha in corpo.split('\n'):
        mm = re.match(r'^  (\w+)(\?)?:', linha)
        if mm:
            p[mm.group(1)] = True
            if not mm.group(2): r.add(mm.group(1))
    return p, r
comparados = 0
for nome in spec['components']['schemas']:
    t = interface(nome)
    if t is None: continue
    comparados += 1
    (sp, sr), (tp, tr) = campos(nome), t
    if set(sp) != set(tp): falhas.append(f'{nome}: campos diferentes. só no yaml {set(sp)-set(tp)}, só no ts {set(tp)-set(sp)}')
    if sr != tr: falhas.append(f'{nome}: obrigatórios diferentes. yaml {sorted(sr ^ tr)}')
# enums
for nome in ['Papel', 'Financiador', 'StatusProjeto', 'EstadoEntrega', 'EstadoMarco']:
    m = re.search(r'export type ' + nome + r' =([^\n]*(?:\n\s*\|[^\n]*)*)', ts)
    valores = re.findall(r"'([^']+)'", m.group(1))
    if valores != spec['components']['schemas'][nome]['enum']: falhas.append(f'{nome}: enum diferente {valores}')
print(f'rotas: {sum(len(v) for v in spec["paths"].values())} operações; schemas comparados com tipos.ts: {comparados}')
print('\n'.join(falhas) if falhas else 'sem falhas')
sys.exit(1 if falhas else 0)
