/* =========================================================================
   AGENDA-ADMIN — Fábula Digital (só usado pelo painel da administradora)
   =========================================================================
   Reserva e libera espaço nas duas agendas (ver assets/agenda.js):
     agendas/projetos/dias/{dia}  -> horas do seu tempo de criação
     agendas/producao/dias/{dia}  -> peças da produção física terceirizada
   As regras do Firestore só deixam a administradora gravar nelas.

   Tudo é feito em transações do Firestore: se a agenda mudar no meio
   (outra aba, outro pedido), a transação é refeita em vez de estourar o dia.
   ========================================================================= */

import { db } from './firebase-config.js';
import { doc, runTransaction, serverTimestamp, deleteField, setDoc } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore.js";
import { CONFIG, buscarAgenda, statusProjeto, limiteDoDia, livreNoDia, pacotePorId,
         chave, dataDeChave, proximoDiaUtil, formatarCurta, ehUtil } from './agenda.js';

class ConflitoAgenda extends Error {}

const refDia = (ag, k) => doc(db, 'agendas', ag, 'dias', k);

async function lerDias(tx, ag, dias){
  const out = {};
  for(const k of dias) out[k] = await tx.get(refDia(ag, k));
  return out;
}
const regDe = (snaps, k) => (snaps[k] && snaps[k].exists()) ? snaps[k].data() : {};

function somar(tx, ag, snaps, deltas, sinal){
  for(const [k, v] of Object.entries(deltas)){
    const novo = Math.max(0, (regDe(snaps, k).usado || 0) + sinal * v);
    tx.set(refDia(ag, k), { usado: novo }, { merge: true });
  }
}

const MOTIVOS = {
  'fora-do-calendario': 'Essa data não é um dia útil.',
  passado: 'Essa data já passou (ou é hoje).',
  horizonte: 'Essa data está longe demais no calendário.',
  bloqueado: 'Esse dia está bloqueado.',
  cheio: 'Esse dia está cheio.',
  antecedencia: 'Antecedência menor que o prazo mínimo.',
  'grande-demais': 'O pedido é maior que a capacidade de um dia.'
};

/* ---------------------------------------------------------------------
   PEDIDOS DA LOJA
   --------------------------------------------------------------------- */

/** primeiro dia (a partir de `desde`) com `horas` livres na agenda de projetos */
function primeiroDiaComHoras(ocup, desde, horas){
  const fim = new Date(); fim.setDate(fim.getDate() + CONFIG.horizonteDias);
  for(let d = new Date(desde); d <= fim; d.setDate(d.getDate() + 1)){
    if(ehUtil(d) && livreNoDia('projetos', chave(d), ocup) >= horas) return chave(d);
  }
  return null;
}

/** Confirma o pagamento: reserva os dias e marca o pedido como "pago". */
export async function reservarPedido(pedidoId, pedido){
  const pecas = pedido.pecas || { digital: 0, fisico: 0 };
  const diaFisico = pecas.fisico > 0 ? (pedido.envioFisico || '') : '';
  if(pecas.fisico > 0 && !diaFisico){
    throw new Error('Esse pedido tem item físico e ainda não tem data de envio. Preencha "Data de envio (físicos)", salve e confirme de novo.');
  }
  const horasDigital = pecas.digital > 0 ? CONFIG.kitDigital.horas : 0;

  for(let tentativa = 0; tentativa < 3; tentativa++){
    let diaDigital = '';
    if(horasDigital){
      const ocup = await buscarAgenda('projetos', { fresco: true });
      const minimo = proximoDiaUtil();
      const escolhido = pedido.envioDigital ? dataDeChave(pedido.envioDigital) : minimo;
      diaDigital = primeiroDiaComHoras(ocup, escolhido > minimo ? escolhido : minimo, horasDigital);
      if(!diaDigital) throw new Error('Sem horas livres na agenda de projetos dentro do horizonte.');
    }

    try{
      return await runTransaction(db, async (tx) => {
        const pedRef = doc(db, 'pedidos', pedidoId);
        const pedSnap = await tx.get(pedRef);
        if(!pedSnap.exists()) throw new Error('Pedido não encontrado.');
        const st = pedSnap.data().status;
        if(st === 'pago' || st === 'em_producao') throw new Error('Esse pedido já tem reserva na agenda.');

        const snapsProd = diaFisico ? await lerDias(tx, 'producao', [diaFisico]) : {};
        const snapsProj = diaDigital ? await lerDias(tx, 'projetos', [diaDigital]) : {};

        if(diaFisico){
          const reg = regDe(snapsProd, diaFisico);
          if(reg.bloqueado || (reg.usado || 0) + pecas.fisico > limiteDoDia('producao', reg)){
            throw new Error(`O dia ${formatarCurta(diaFisico)} não tem espaço para ${pecas.fisico} peça(s). Combine outra data com a cliente, altere "Data de envio (físicos)" no pedido, salve e confirme de novo.`);
          }
        }
        if(diaDigital){
          const reg = regDe(snapsProj, diaDigital);
          if(reg.bloqueado || (reg.usado || 0) + horasDigital > limiteDoDia('projetos', reg)) throw new ConflitoAgenda();
        }

        if(diaFisico) somar(tx, 'producao', snapsProd, { [diaFisico]: pecas.fisico }, +1);
        if(diaDigital) somar(tx, 'projetos', snapsProj, { [diaDigital]: horasDigital }, +1);

        const datas = [diaFisico, diaDigital].filter(Boolean).sort();
        const envioConfirmado = datas[datas.length - 1];
        tx.update(pedRef, {
          status: 'pago',
          pagoEm: serverTimestamp(),
          reserva: {
            producao: diaFisico ? { [diaFisico]: pecas.fisico } : {},
            projetos: diaDigital ? { [diaDigital]: horasDigital } : {}
          },
          envioConfirmado,
          ...(diaDigital ? { envioDigital: diaDigital } : {})
        });
        return { envioConfirmado, diaFisico, diaDigital };
      });
    }catch(e){
      if(e instanceof ConflitoAgenda) continue; // a agenda mudou no meio: tenta de novo
      throw e;
    }
  }
  throw new Error('A agenda mudou várias vezes seguidas. Tente de novo.');
}

/** Cancela o pedido e devolve o que estava reservado nas duas agendas. */
export async function cancelarPedido(pedidoId){
  await runTransaction(db, async (tx) => {
    const pedRef = doc(db, 'pedidos', pedidoId);
    const pedSnap = await tx.get(pedRef);
    if(!pedSnap.exists()) throw new Error('Pedido não encontrado.');
    const reserva = pedSnap.data().reserva || {};
    const prod = reserva.producao || {};
    const proj = reserva.projetos || {};
    const snapsProd = await lerDias(tx, 'producao', Object.keys(prod));
    const snapsProj = await lerDias(tx, 'projetos', Object.keys(proj));
    somar(tx, 'producao', snapsProd, prod, -1);
    somar(tx, 'projetos', snapsProj, proj, -1);
    tx.update(pedRef, { status: 'cancelado', canceladoEm: serverTimestamp(), reserva: deleteField() });
  });
}

/* ---------------------------------------------------------------------
   PROJETOS PERSONALIZADOS (orçamentos fechados)
   Coleção reservasProjetos/{id}: só a administradora lê e grava.
   --------------------------------------------------------------------- */

const novoId = () => (globalThis.crypto && crypto.randomUUID)
  ? crypto.randomUUID().replace(/-/g, '').slice(0, 20)
  : String(Date.now()) + Math.random().toString(36).slice(2, 8);

/** Reserva as horas de um pacote para a data de entrega das artes. */
export async function reservarProjeto({ pacoteId, entrega, nota = '', forcar = false }){
  const pacote = pacotePorId(pacoteId);
  if(!pacote) throw new Error('Escolha o pacote.');
  if(!/^\d{4}-\d{2}-\d{2}$/.test(entrega)) throw new Error('Escolha a data de entrega das artes.');

  for(let tentativa = 0; tentativa < 3; tentativa++){
    const ocup = await buscarAgenda('projetos', { fresco: true });
    const D = dataDeChave(entrega);
    const st = statusProjeto(pacote.horas, D, ocup);

    let alocacao = st.alocacao;
    const encaixe = !alocacao;                       // dia indisponível, mas você forçou
    if(encaixe){
      if(!forcar) throw new Error((MOTIVOS[st.motivo] || 'Data indisponível.') + ' Marque "reservar mesmo assim" para encaixar.');
      alocacao = { [entrega]: pacote.horas };      // encaixe manual: tudo no dia da entrega
    }
    const urgente = st.urgente || encaixe;

    try{
      await runTransaction(db, async (tx) => {
        const dias = Object.keys(alocacao);
        const snaps = await lerDias(tx, 'projetos', dias);
        if(!urgente){
          for(const k of dias){
            const reg = regDe(snaps, k);
            if(reg.bloqueado || (reg.usado || 0) + alocacao[k] > limiteDoDia('projetos', reg)) throw new ConflitoAgenda();
          }
        }
        somar(tx, 'projetos', snaps, alocacao, +1);
        tx.set(doc(db, 'reservasProjetos', novoId()), {
          pacoteId: pacote.id, pacoteNome: pacote.nome, horas: pacote.horas,
          entrega, alocacao, nota: String(nota).slice(0, 200),
          urgente, forcado: !!forcar && encaixe, status: 'ativo', criadoEm: serverTimestamp()
        });
      });
      return { alocacao, urgente };
    }catch(e){
      if(e instanceof ConflitoAgenda) continue;
      throw e;
    }
  }
  throw new Error('A agenda mudou várias vezes seguidas. Tente de novo.');
}

/** Cancela uma reserva de projeto e devolve as horas. */
export async function cancelarReservaProjeto(id){
  await runTransaction(db, async (tx) => {
    const ref = doc(db, 'reservasProjetos', id);
    const s = await tx.get(ref);
    if(!s.exists()) throw new Error('Reserva não encontrada.');
    const r = s.data();
    if(r.status !== 'ativo') throw new Error('Essa reserva já foi cancelada.');
    const snaps = await lerDias(tx, 'projetos', Object.keys(r.alocacao || {}));
    somar(tx, 'projetos', snaps, r.alocacao || {}, -1);
    tx.update(ref, { status: 'cancelado', canceladoEm: serverTimestamp() });
  });
}

/* ---------------------------------------------------------------------
   EDIÇÃO DIRETA DOS DIAS
   --------------------------------------------------------------------- */

/** grava os ajustes de um dia (ocupado, limite, bloqueio, encaixe urgente) */
export async function salvarDia(agenda, k, { usado, limite, bloqueado, urgencia }){
  const dados = { bloqueado: !!bloqueado };
  const u = Number(usado);
  dados.usado = Number.isFinite(u) && u > 0 ? Math.floor(u) : 0;
  if(limite === '' || limite == null) dados.limite = deleteField();
  else {
    const l = Number(limite);
    if(!Number.isFinite(l) || l < 0) throw new Error('Limite inválido.');
    dados.limite = Math.floor(l);
  }
  if(agenda === 'projetos') dados.urgencia = !!urgencia;
  await setDoc(refDia(agenda, k), dados, { merge: true });
}

/** aplica o mesmo limite a vários dias de uma vez */
export async function aplicarLimiteEmLote(agenda, chaves, limite){
  const l = Number(limite);
  if(!Number.isFinite(l) || l < 0) throw new Error('Limite inválido.');
  await Promise.all(chaves.map(k => setDoc(refDia(agenda, k), { limite: Math.floor(l) }, { merge: true })));
}

/** bloqueia (ou libera) vários dias de uma vez, sem mexer nas horas já reservadas */
export async function bloquearDias(agenda, chaves, bloqueado){
  await Promise.all(chaves.map(k => setDoc(refDia(agenda, k), { bloqueado: !!bloqueado }, { merge: true })));
}
