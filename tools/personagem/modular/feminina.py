"""
REMODELAGEM DA PERSONAGEM FEMININA (29/11/2026)

O corpo-base feminino vinha da mesma linha do masculino, mas com a cabeça grande
demais para o corpo (22 % da altura, contra 17 % no masculino), rosto redondo e
largo, nariz grande e queixo largo: lia como criança, e com o mesmo rosto do
masculino. Aqui o corpo-base feminino ganha proporções e rosto próprios:

1. reduzir_cabeca: a cabeça (e o que pesa no osso da cabeça) encolhe em torno da
   base do pescoço, sem mexer no esqueleto nem nas UVs; as medidas do rosto
   (olhos, boca, sobrancelhas) acompanham.
2. esculpir_rosto: maxilar e queixo afinados (rosto em forma de coração suave),
   queixo levemente à frente, bochechas mais altas, nariz menor e mais fino,
   pescoço mais fino.

Só move vértices: a textura pintada, os pesos e o esqueleto continuam valendo.
Usado por pecas.py quando o gênero é feminino (o masculino não passa por aqui).
"""
import numpy as np
from mathutils import Vector


def _suave(x):
    x = np.clip(x, 0, 1)
    return x * x * (3 - 2 * x)


def _coords(ob):
    a = np.empty(len(ob.data.vertices) * 3)
    ob.data.vertices.foreach_get('co', a)
    return a.reshape(-1, 3)


def _set(ob, c):
    ob.data.vertices.foreach_set('co', c.reshape(-1))
    ob.data.update()


def _peso(ob, nomes):
    idx = {g.index for g in ob.vertex_groups if g.name in nomes}
    w = np.zeros(len(ob.data.vertices))
    for v in ob.data.vertices:
        for g in v.groups:
            if g.group in idx:
                w[v.index] += g.weight
    return np.clip(w, 0, 1)


def reduzir_cabeca(corpo, arm, R, escala=0.86):
    """Cabeça menor, em torno da base do pescoço. Devolve as medidas do rosto transformadas."""
    c = _coords(corpo)
    zp = arm.data.bones['neck01'].head_local.z
    zh = arm.data.bones['head'].head_local.z
    w_h = _peso(corpo, ['head'])
    w_n = _peso(corpo, ['neck01', 'neck02', 'neck03'])
    # pivô: centro do pescoço na base da cabeça
    pesc = c[(np.abs(c[:, 2] - (zp + 0.02)) < 0.01) & (w_n + w_h > 0.4)]
    piv = np.array([float(R['centro_x']), float(np.median(pesc[:, 1])) if len(pesc) else 0.0, zp])
    # quanto cada vértice encolhe: tudo o que é cabeça encolhe inteiro; o pescoço faz a transição
    k = np.maximum(w_h, _suave((c[:, 2] - zp) / max(zh - zp, 0.02)) * (w_h + w_n > 0.3))
    k = np.clip(k, 0, 1)
    s = 1 - (1 - escala) * k
    c2 = piv + (c - piv) * s[:, None]
    _set(corpo, c2)

    def tz(x, z):
        return piv[0] + (x - piv[0]) * escala, piv[2] + (z - piv[2]) * escala

    R2 = dict(R)
    for o in ('olho_R', 'olho_L'):
        R2[o] = list(tz(*R[o]))
    R2['olho_raio'] = [R['olho_raio'][0] * escala, R['olho_raio'][1] * escala]
    bx, bz = tz(R['boca'][0], R['boca'][1])
    R2['boca'] = [bx, bz, R['boca'][2] * escala]
    R2['sobrancelha_z'] = tz(0, R['sobrancelha_z'])[1]
    print('feminina: cabeça reduzida a', escala, 'pivô', tuple(round(v, 3) for v in piv), 'altura', round(float(c2[:, 2].max()), 3))
    return R2


def esculpir_rosto(corpo, arm, R):
    """Rosto feminino: maxilar e queixo finos, bochechas altas, nariz menor, pescoço fino."""
    c = _coords(corpo)
    cx = float(R['centro_x'])
    ez = (R['olho_R'][1] + R['olho_L'][1]) / 2
    mz = R['boca'][1]
    zp = arm.data.bones['neck01'].head_local.z
    w_h = _peso(corpo, ['head'])
    w_n = _peso(corpo, ['neck01', 'neck02', 'neck03'])
    cab = c[(w_h > 0.6)]
    yc = float(np.median(cab[:, 1]))
    # queixo: ponto mais baixo da frente do rosto
    frente_rosto = (w_h > 0.5) & (c[:, 1] < yc - 0.04) & (np.abs(c[:, 0] - cx) < 0.03)
    z_queixo = float(c[frente_rosto, 2].min())
    dx = c[:, 0] - cx
    # peso da frente da cabeça (o maxilar some em direção às orelhas e à nuca)
    frente = _suave((yc + 0.03 - c[:, 1]) / 0.08) * np.clip(w_h * 1.5, 0, 1)
    # 1. maxilar e queixo: estreitam de baixo da boca até o queixo (sem mexer na boca)
    f_baixo = _suave((mz + 0.012 - c[:, 2]) / max(mz + 0.012 - z_queixo, 0.01))
    estreita = 0.22 * f_baixo * frente
    # 2. bochechas: o terço de baixo do rosto, entre a boca e os olhos, um pouco mais fino nas laterais
    f_boch = _suave((ez - 0.012 - c[:, 2]) / 0.03) * _suave((c[:, 2] - (mz - 0.01)) / 0.03)
    estreita += 0.09 * f_boch * frente * _suave((np.abs(dx) - 0.03) / 0.04)
    c[:, 0] = cx + dx * (1 - estreita)
    # queixo um pouco à frente e mais definido (ponta)
    ponta = _suave((mz - 0.02 - c[:, 2]) / 0.03) * _suave(1 - np.abs(dx) / 0.035) * frente
    c[:, 1] -= 0.004 * ponta
    # 3. nariz: menor e mais fino (encolhe em direção à base, no rosto)
    nz0, nz1 = mz + 0.012, ez - 0.012
    faixa_n = _suave((c[:, 2] - nz0) / 0.01) * _suave((nz1 - c[:, 2]) / 0.01) * _suave(1 - np.abs(dx) / 0.03)
    sel = faixa_n > 0.05
    if sel.any():
        y_ponta = float(c[sel, 1].min())
        y_base = y_ponta + 0.022
        sobra = np.clip(y_base - c[:, 1], 0, None)  # quanto o ponto sai do rosto
        c[:, 1] += sobra * 0.28 * faixa_n
        c[:, 0] = cx + (c[:, 0] - cx) * (1 - 0.12 * faixa_n * _suave(sobra / 0.008))
    # 4. pescoço mais fino (vista de frente), sem mexer na base que encontra a túnica
    f_pesc = np.clip(w_n, 0, 1) * _suave((c[:, 2] - (zp - 0.01)) / 0.03) * (1 - np.clip(w_h, 0, 1))
    c[:, 0] = cx + (c[:, 0] - cx) * (1 - 0.10 * f_pesc)
    _set(corpo, c)
    print('feminina: rosto esculpido; queixo em', round(z_queixo, 3), 'boca', round(mz, 3), 'olhos', round(ez, 3))


def proporcao_rosto(corpo, arm, R, alonga=1.09, cranio=0.92):
    """Proporções de rosto jovem-adulto (não infantil): o terço de baixo do rosto (dos olhos ao
    queixo) alonga e o crânio acima das sobrancelhas fica mais baixo. Devolve as medidas novas."""
    c = _coords(corpo)
    zp = arm.data.bones['neck01'].head_local.z
    zh = arm.data.bones['head'].head_local.z
    w_h = _peso(corpo, ['head'])
    w_n = _peso(corpo, ['neck01', 'neck02', 'neck03'])
    k = np.clip(np.maximum(w_h, _suave((c[:, 2] - zp) / max(zh - zp, 0.02)) * (w_h + w_n > 0.3)), 0, 1)
    ez = (R['olho_R'][1] + R['olho_L'][1]) / 2
    zs = float(R['sobrancelha_z'])
    z = c[:, 2]
    baixo = z < ez
    z2 = z.copy()
    z2[baixo] = ez - (ez - z[baixo]) * (1 + (alonga - 1) * k[baixo])
    cima = z > zs
    z2[cima] = zs + (z[cima] - zs) * (1 - (1 - cranio) * k[cima])
    c[:, 2] = z2
    _set(corpo, c)
    R2 = dict(R)
    b = list(R['boca'])
    b[1] = ez - (ez - b[1]) * alonga
    R2['boca'] = b
    print('feminina: terço inferior do rosto x', alonga, '; crânio x', cranio)
    return R2


def aplicar(corpo, arm, R, escala=0.86):
    R2 = reduzir_cabeca(corpo, arm, R, escala)
    R2 = proporcao_rosto(corpo, arm, R2)
    esculpir_rosto(corpo, arm, R2)
    return R2


__all__ = ['aplicar', 'reduzir_cabeca', 'esculpir_rosto', 'Vector']
