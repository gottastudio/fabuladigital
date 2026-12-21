/* =========================================================================
   AGENDA — Fábula Digital
   =========================================================================
   Um calendário só, com DUAS agendas (as duas funcionam do mesmo jeito:
   cada dia tem um limite, uma parte já usada, e pode ser bloqueado):

   1) projetos  — o SEU tempo de criação, medido em HORAS (dia = 8h).
        A cliente escolhe a data de ENTREGA DAS ARTES. O sistema reserva as
        horas nos dias úteis imediatamente anteriores que ainda tiverem
        espaço. Estados de uma data:
          livre     -> cabe, com 3 dias úteis ou mais de antecedência
          urgente   -> cabe mas faltam menos de 3 dias úteis, OU o dia está
                       cheio e você marcou "aceito encaixe urgente"
                       (taxa de urgência: CONFIG.urgencia.taxa, hoje 30%)
          indisponivel -> cheio, bloqueado, fim de semana ou no passado
   2) producao  — a produção física TERCEIRIZADA, medida em PEÇAS por dia de
        DESPACHO. A cliente escolhe a data de envio. Um pedido ocupa um único
        dia (vários pedidos dividem o mesmo dia enquanto houver capacidade).
        A cliente vê só "disponível" ou "indisponível", sem os números.

   Kits digitais da loja: ocupam CONFIG.kitDigital.horas na agenda de
   projetos e a data é automática (primeiro dia com horas livres depois do
   prazo mínimo).

   No Firestore (cada dia só tem documento se algo foi configurado nele):
       agendas/{projetos|producao}/dias/{AAAA-MM-DD}
          { usado: 3, limite: 40, bloqueado: true, urgencia: true }
       limite  -> opcional; sem ele vale o padrão do CONFIG abaixo
       usado   -> horas (projetos) ou peças (producao) já reservadas
       urgencia-> (só projetos) aceita encaixe urgente mesmo com o dia cheio

   SEGURANÇA: qualquer pessoa LÊ (a cliente precisa ver as datas livres, e
   nada ali tem nome ou dado pessoal). Só a administradora GRAVA (painel).
   ========================================================================= */

import { db } from './firebase-config.js';
import { collection, getDocs, query, where, documentId } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore.js";
import { PRODUCTS } from './products-data.js';

/* ---------- EDITAR: seus números reais ---------- */
export const CONFIG = {
  // dias em que você trabalha / despacha (0=domingo ... 6=sábado)
  diasUteis: [1, 2, 3, 4, 5],
  // dias sem trabalho além dos feriados nacionais (ex.: ['2026-12-24', '2026-12-31']). Formato AAAA-MM-DD.
  diasFolgaExtras: [],
  // até quantos dias à frente o calendário mostra datas
  horizonteDias: 120,

  urgencia: {
    taxa: 0.30,            // 30% sobre o valor do pacote
    diasUteisMinimos: 3    // datas com menos de 3 dias úteis de antecedência = urgência
  },

  // seu tempo de criação (horas por dia)
  projetos: { limiteDia: 8 },

  // produção física terceirizada (peças por dia de despacho)
  // >>> VALOR DE TESTE: troque quando a papeleira passar a capacidade real
  producao: {
    limiteDia: 50,
    prazoMinimoDias: 5     // dias úteis até o 1º despacho possível (inclui a coleta da transportadora)
  },

  // kit digital da loja (só nome, idade e frase) — VALOR DE TESTE
  kitDigital: { horas: 1, prazoMinimoDias: 7 },

  // "Outro projeto / ainda não sei" (Orçamento): só para mostrar as datas disponíveis; o prazo real vem no orçamento
  outroProjeto: { nome: 'Outro projeto / ainda não sei', horas: 8 },

  // pacotes: "horas" = total que ocupa na sua agenda (já inclui a identidade visual)
  pacotes: [
    { id: 'identidade', nome: 'Identidade Visual', horas: 4,  descricao: 'Único serviço avulso.' },
    { id: 'convite',    nome: 'Pacote Convite',    horas: 5,  descricao: 'Identidade visual + convite.' },
    { id: 'cenario3d',  nome: 'Pacote Cenário com simulação 3D', horas: 16, descricao: 'Identidade visual + cenário + simulação 3D (2 dias úteis).' },
    { id: 'hotsite',    nome: 'Pacote Hotsite',    horas: 16, descricao: 'Identidade visual + hotsite (2 dias úteis).' },
    // diasExtras: dias úteis da gráfica (impressão e envio) depois da sua parte; não ocupam a sua agenda
    { id: 'impressos',  nome: 'Pacote Impressos',  horas: 8,  diasExtras: 8, descricao: 'Identidade visual + impressos (1 dia seu + impressão e envio).' }
  ]
};

export const pacotePorId = (id) => CONFIG.pacotes.find(p => p.id === id);

/* ---------- datas ---------- */
export const chave = (d) => {
  const p = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
};
export function dataDeChave(k){
  const [a, m, d] = String(k).split('-').map(Number);
  return new Date(a, m - 1, d, 12, 0, 0);
}
export function formatarDataPrazo(d){
  return d.toLocaleDateString('pt-BR', { weekday: 'long', day: '2-digit', month: '2-digit' });
}
/** 'AAAA-MM-DD' -> 'terça-feira, 01/12' */
export function formatarChave(k){ return formatarDataPrazo(dataDeChave(k)); }
/** 'AAAA-MM-DD' -> '01/12/2026' */
export function formatarCurta(k){ return String(k).split('-').reverse().join('/'); }

const meioDia = (d = new Date()) => { const n = new Date(d); n.setHours(12, 0, 0, 0); return n; };
const somarDias = (d, n) => { const x = new Date(d); x.setDate(x.getDate() + n); return x; };
/* ---------- feriados nacionais (você não trabalha neles; exceções, só à mão) ---------- */
const pascoa = (ano) => {            // algoritmo de Meeus/Jones/Butcher (calendário gregoriano)
  const a = ano % 19, b = Math.floor(ano / 100), c = ano % 100;
  const d = Math.floor(b / 4), e = b % 4, f = Math.floor((b + 8) / 25);
  const g = Math.floor((b - f + 1) / 3), h = (19 * a + b - d - g + 15) % 30;
  const i = Math.floor(c / 4), k = c % 4, l = (32 + 2 * e + 2 * i - h - k) % 7;
  const m = Math.floor((a + 11 * h + 22 * l) / 451);
  const mes = Math.floor((h + l - 7 * m + 114) / 31), dia = ((h + l - 7 * m + 114) % 31) + 1;
  return new Date(ano, mes - 1, dia, 12);
};
const FIXOS = ['01-01', '04-21', '05-01', '09-07', '10-12', '11-02', '11-15', '11-20', '12-25'];
const cacheFeriados = {};
export function feriadosDoAno(ano){
  if(cacheFeriados[ano]) return cacheFeriados[ano];
  const p = pascoa(ano); p.setDate(p.getDate() - 2);   // Sexta-feira Santa
  const mm = String(p.getMonth() + 1).padStart(2, '0'), dd = String(p.getDate()).padStart(2, '0');
  return (cacheFeriados[ano] = new Set([...FIXOS.map(x => ano + '-' + x), ano + '-' + mm + '-' + dd]));
}
export function ehFeriado(d){
  const k = d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  return feriadosDoAno(d.getFullYear()).has(k) || CONFIG.diasFolgaExtras.includes(k);
}
export const ehUtil = (d) => CONFIG.diasUteis.includes(d.getDay()) && !ehFeriado(d);

/** primeiro dia útil DEPOIS de `hoje` */
export function proximoDiaUtil(hoje = new Date()){
  let d = somarDias(meioDia(hoje), 1);
  while(!ehUtil(d)) d = somarDias(d, 1);
  return d;
}
/** avança `n` dias úteis a partir de `inicio` (o próprio início não conta) */
export function somarDiasUteis(inicio, n){
  let d = meioDia(inicio);
  let faltam = n;
  while(faltam > 0){ d = somarDias(d, 1); if(ehUtil(d)) faltam--; }
  return d;
}
/** quantos dias úteis existem depois de `hoje` até `alvo` (alvo incluído) */
export function diasUteisAte(hoje, alvo){
  let n = 0;
  for(let d = somarDias(meioDia(hoje), 1); d <= alvo; d = somarDias(d, 1)) if(ehUtil(d)) n++;
  return n;
}

/* ---------- o que o carrinho consome ----------
   devolve { digital: 0|1 (tem item digital?), fisico: nº de peças físicas } */
export function pecasDoCarrinho(items){
  const total = { digital: 0, fisico: 0 };
  items.forEach(i => {
    const produto = PRODUCTS.find(p => p.id === i.id);
    const pecas = (produto && produto.pecas) || { digital: 1 };
    if(pecas.digital) total.digital = 1;
    total.fisico += (pecas.fisico || 0) * i.qtd;
  });
  return total;
}

/* ---------- leitura das agendas (cache curto) ---------- */
const cache = {};

/** devolve { 'AAAA-MM-DD': {usado, limite, bloqueado, urgencia} } da agenda 'projetos' ou 'producao' */
export async function buscarAgenda(nome, { fresco = false } = {}){
  const c = cache[nome];
  if(!fresco && c && Date.now() - c.quando < 60000) return c.dados;
  const hoje = meioDia();
  const ini = chave(somarDias(hoje, -45));
  const fim = chave(somarDias(hoje, CONFIG.horizonteDias + 45));
  const snap = await getDocs(query(
    collection(db, 'agendas', nome, 'dias'),
    where(documentId(), '>=', ini),
    where(documentId(), '<=', fim)
  ));
  const dados = {};
  snap.forEach(d => { dados[d.id] = d.data(); });
  cache[nome] = { quando: Date.now(), dados };
  return dados;
}

/* ---------- regras (funções puras, fáceis de testar) ---------- */
export const limiteDoDia = (nome, reg) =>
  (reg && Number.isFinite(reg.limite)) ? reg.limite : CONFIG[nome].limiteDia;

export function livreNoDia(nome, k, ocup){
  const reg = ocup[k] || {};
  if(reg.bloqueado) return 0;
  return Math.max(0, limiteDoDia(nome, reg) - (reg.usado || 0));
}

/** reserva `horas` andando para trás a partir do dia de entrega `D` */
export function alocarRetroativo(horas, D, ocup, hoje = new Date()){
  const primeiro = proximoDiaUtil(hoje);
  const alocacao = {};
  let faltam = horas;
  for(let d = meioDia(D); faltam > 0 && d >= primeiro; d = somarDias(d, -1)){
    if(!ehUtil(d)) continue;
    const k = chave(d);
    const livre = livreNoDia('projetos', k, ocup);
    if(livre > 0){
      const pega = Math.min(livre, faltam);
      alocacao[k] = pega;
      faltam -= pega;
    }
  }
  return { faltam, alocacao };
}

const INDISP = (motivo) => ({ estado: 'indisponivel', selecionavel: false, motivo, urgente: false, alocacao: null });

/** estado de uma data de ENTREGA DAS ARTES para um projeto de `horas` */
export function statusProjeto(horas, D, ocup, hoje = new Date()){
  const dia = meioDia(D);
  const k = chave(dia);
  if(!ehUtil(dia)) return INDISP('fora-do-calendario');
  if(dia < proximoDiaUtil(hoje)) return INDISP('passado');
  if(dia > somarDias(meioDia(hoje), CONFIG.horizonteDias)) return INDISP('horizonte');
  const reg = ocup[k] || {};
  if(reg.bloqueado) return INDISP('bloqueado');

  const { faltam, alocacao } = alocarRetroativo(horas, dia, ocup, hoje);
  const antecedencia = diasUteisAte(hoje, dia);
  const cabe = faltam === 0 && livreNoDia('projetos', k, ocup) > 0;

  if(cabe){
    const urgente = antecedencia < CONFIG.urgencia.diasUteisMinimos;
    return { estado: urgente ? 'urgente' : 'livre', selecionavel: true, motivo: urgente ? 'prazo-curto' : '', urgente, alocacao };
  }
  if(reg.urgencia){
    // encaixe: você aceitou mais um projeto neste dia, então todas as horas entram nele
    return { estado: 'urgente', selecionavel: true, motivo: 'encaixe', urgente: true, alocacao: { [k]: horas } };
  }
  return INDISP('cheio');
}

/** estado de uma data de ENVIO FÍSICO para um pedido de `pecas` peças */
export function statusProducao(pecas, D, ocup, hoje = new Date()){
  const dia = meioDia(D);
  const k = chave(dia);
  if(!ehUtil(dia)) return INDISP('fora-do-calendario');
  if(dia < somarDiasUteis(hoje, CONFIG.producao.prazoMinimoDias)) return INDISP('antecedencia');
  if(dia > somarDias(meioDia(hoje), CONFIG.horizonteDias)) return INDISP('horizonte');
  const reg = ocup[k] || {};
  if(reg.bloqueado) return INDISP('bloqueado');
  if(pecas > limiteDoDia('producao', reg)) return INDISP('grande-demais');
  if(pecas > livreNoDia('producao', k, ocup)) return INDISP('cheio');
  return { estado: 'livre', selecionavel: true, motivo: '', urgente: false, alocacao: { [k]: pecas } };
}

/** algum dia dentro do horizonte aceita esse pedido físico? (senão: "consulte pelo WhatsApp") */
export function haDataParaProducao(pecas){
  return pecas <= CONFIG.producao.limiteDia;
}

/** primeira data automática para os kits digitais da loja (ou null) */
export function primeiraDataKitDigital(ocup, hoje = new Date()){
  const horas = CONFIG.kitDigital.horas;
  const fim = somarDias(meioDia(hoje), CONFIG.horizonteDias);
  let d = somarDiasUteis(hoje, CONFIG.kitDigital.prazoMinimoDias);
  while(d <= fim){
    if(ehUtil(d) && livreNoDia('projetos', chave(d), ocup) >= horas) return d;
    d = somarDias(d, 1);
  }
  return null;
}
