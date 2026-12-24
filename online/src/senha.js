// Confere a senha do site e cria a sessão de quem acertou.
import { createHash, createHmac, timingSafeEqual } from 'node:crypto';

export const DURACAO = 12 * 60 * 60; // em segundos
const MINUTO = 60 * 1000;
const ERROS_POR_MINUTO = 20;

// Leva o mesmo tempo com qualquer texto: a demora não revela quanto da senha está certo.
function iguais(um, outro) {
  const resumir = (texto) => createHash('sha256').update(texto).digest();
  return timingSafeEqual(resumir(um), resumir(outro));
}

export function criarPorteiro() {
  let erros = []; // horário de cada senha errada
  return (tentativa, senha) => {
    const agora = Date.now();
    erros = erros.filter((horario) => agora - horario < MINUTO);
    if (erros.length >= ERROS_POR_MINUTO) return 'esperar';
    if (iguais(tentativa, senha)) return 'certa';
    erros.push(agora);
    return 'errada';
  };
}

// A sessão é o horário em que ela termina, assinado com a senha: só o site consegue criar uma.
export function criarSessao(senha) {
  const fim = String(Date.now() + DURACAO * 1000);
  return `${fim}.${assinar(fim, senha)}`;
}

export function sessaoValida(sessao = '', senha) {
  const [fim, assinatura = ''] = sessao.split('.');
  return iguais(assinatura, assinar(fim, senha)) && Date.now() < Number(fim);
}

function assinar(texto, senha) {
  return createHmac('sha256', senha).update(texto).digest('base64url');
}
