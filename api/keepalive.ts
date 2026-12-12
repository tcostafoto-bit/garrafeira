// Vercel Cron diário (06:00 UTC): atividade real na base de dados para o Supabase grátis
// não pausar ao fim de 7 dias. Reserva: .github/workflows/keepalive.yml (duas vezes por dia).
export async function GET(req: Request): Promise<Response> {
  const segredo = process.env.CRON_SECRET;
  if (segredo && req.headers.get('authorization') !== `Bearer ${segredo}`) {
    return new Response('Não autorizado', { status: 401 });
  }
  const url = process.env.VITE_SUPABASE_URL;
  const chave = process.env.VITE_SUPABASE_ANON_KEY;
  if (!url || !chave) return new Response('Falta configurar o Supabase', { status: 500 });

  const headers = { apikey: chave, Authorization: `Bearer ${chave}`, 'Content-Type': 'application/json' };
  const rpc = (nome: string, corpo: object) =>
    fetch(`${url}/rest/v1/rpc/${nome}`, { method: 'POST', headers, body: JSON.stringify(corpo) });

  // 1) Escrita real (migração 006). Se ainda não existir (404), não conta como falha.
  const escrita = await rpc('keepalive', {});
  // 2) Função SQL que lê tabelas (token inventado devolve null).
  const funcao = await rpc('ver_partilha', { p_token: 'keepalive' });
  // 3) Leitura simples de uma tabela.
  const leitura = await fetch(`${url}/rest/v1/vinhos?select=id&limit=1`, { headers });

  const ok = (escrita.ok || escrita.status === 404) && funcao.ok && leitura.ok;
  const corpo = {
    ok,
    escrita: escrita.status,
    funcao: funcao.status,
    leitura: leitura.status,
    em: new Date().toISOString(),
  };
  console.log('keepalive', JSON.stringify(corpo));
  // Erro 500 se falhar, para aparecer a vermelho nos registos da Vercel.
  return Response.json(corpo, { status: ok ? 200 : 500 });
}
