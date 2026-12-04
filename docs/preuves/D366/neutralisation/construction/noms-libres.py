# D366 — contrôle statique : tout nom MAJUSCULE lu au niveau du module du harnais y est-il défini ? Calibré : un nom retiré doit être vu.
import ast, builtins, sys
def libres(src):
    a = ast.parse(src)
    definis = set(dir(builtins)) | {"__file__", "__name__", "__doc__"}
    for n in ast.walk(a):
        if isinstance(n, ast.Name) and isinstance(n.ctx, ast.Store): definis.add(n.id)
        if isinstance(n, (ast.FunctionDef, ast.ClassDef)): definis.add(n.name)
        if isinstance(n, (ast.Import, ast.ImportFrom)):
            for al in n.names: definis.add((al.asname or al.name).split(".")[0])
        if isinstance(n, ast.arg): definis.add(n.arg)
        if isinstance(n, ast.ExceptHandler) and n.name: definis.add(n.name)
    lus = [n.id for n in ast.walk(a) if isinstance(n, ast.Name) and isinstance(n.ctx, ast.Load)]
    return len(lus), sorted(set(x for x in lus if x not in definis))
src = open(sys.argv[1], encoding="utf-8").read()
n, r = libres(src)
cal = libres(src.replace('A_DECOUVRIR = "?"', 'pass', 1))[1]
print(f"{sys.argv[1]} : {n} lectures de noms examinées · noms lus jamais définis {r} (attendu []) · calibration (constante retirée) {cal} (attendu ['A_DECOUVRIR'])")
