/* =========================================================================
   CONFIGURAÇÃO DO FIREBASE — Fábula Digital
   =========================================================================
   PASSO A PASSO (fazer uma vez só, direto no site do Firebase):

   1. Acesse https://console.firebase.google.com e clique em "Criar projeto".
      Pode chamar de "fabula-digital" (ou o nome que preferir).

   2. No menu lateral: Build > Authentication > Get started.
      Na aba "Sign-in method", ative os provedores:
        - "E-mail/senha"
        - "Google"

   3. No menu lateral: Build > Firestore Database > Criar banco de dados.
      Escolha "Iniciar em modo de produção" (as regras de segurança corretas
      estão no arquivo assets/firestore.rules — é só colar lá dentro,
      em Firestore Database > Regras).

   4. Na página inicial do projeto (ícone de engrenagem > Configurações do
      projeto > Geral), role até "Seus apps" e clique no ícone </> (Web)
      pra registrar o site. Dá um nome (ex: "Site Fábula") e, SEM marcar
      "Firebase Hosting", clique em registrar.

   5. O Firebase vai mostrar um objeto "firebaseConfig" — copie e cole no
      lugar do objeto de exemplo abaixo (as 6 linhas com "SUA_..." / "SEU_...").

   6. (Mais pra frente, quando formos integrar o Mercado Pago) será preciso
      ativar o plano "Blaze" do Firebase pra poder usar Cloud Functions —
      ele continua tendo cota gratuita generosa, só exige cartão cadastrado
      pra permitir chamadas a serviços externos como o Mercado Pago.
   ========================================================================= */

import { initializeApp } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-app.js";
import { getAuth } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-auth.js";
import { getFirestore } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore.js";

// EDITAR: troque pelos dados do SEU projeto
// (Firebase Console > Configurações do projeto > Geral > Seus apps)
const firebaseConfig = {
  apiKey: "AIzaSyAbwyr9bxmwezPkjzJNb21np8MT9cTW3gE",
  authDomain: "fabula-digital.firebaseapp.com",
  projectId: "fabula-digital",
  storageBucket: "fabula-digital.firebasestorage.app",
  messagingSenderId: "800686471261",
  appId: "1:800686471261:web:00383a77040be192a935b4"
};

const app = initializeApp(firebaseConfig);

export const auth = getAuth(app);
export const db = getFirestore(app);
