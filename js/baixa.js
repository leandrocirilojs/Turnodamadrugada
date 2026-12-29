// Baixar arquivos sem desistir na primeira falha e sem ficar esperando para sempre.
const espera = ms => new Promise(ok => setTimeout(ok, ms));
// baixa um arquivo; se a conexão travar ou falhar, tenta de novo
export async function baixa(u) {
  for (let i = 0; ; i++) {
    const c = new AbortController(), t = setTimeout(() => c.abort(), 40000);
    try { const r = await fetch(u, { signal: c.signal, cache: i ? 'reload' : 'default' }); if (!r.ok) throw 0; const b = await r.arrayBuffer(); return { json: () => JSON.parse(new TextDecoder().decode(b)), arrayBuffer: () => b }; }
    catch (e) { if (i > 1) throw new Error('não baixou ' + u); await espera(700); } finally { clearTimeout(t); }
  }
}
// imagem com a mesma teimosia. Devolve null se não vier de jeito nenhum
export const teima = u => new Promise(ok => { let i = 0, fim = false; const vai = () => { const m = new Image(), n = ++i, prox = () => { if (fim || n !== i) return; clearTimeout(t); i < 3 ? setTimeout(vai, 500) : (fim = true, ok(null)); }, t = setTimeout(prox, 40000); m.onload = () => { if (fim) return; fim = true; clearTimeout(t); ok(m); }; m.onerror = prox; m.src = u + (n > 1 ? '?de-novo=' + n : ''); }; vai(); });
