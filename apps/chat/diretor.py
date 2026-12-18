"""Diretor da fala (Demanda 28, etapa 1): o servidor decide o que um botão faz.

Botões do telão, eventos da sala e comandos do celular chegam como comando
tipado (`{"tipo": "whisper", "ativo": true}`). A tabela COMANDOS diz, para
cada um: o efeito no `Conversa.estado`, o tipo de resposta e o que fazer se o
Kevin estiver falando. O telão só obedece; a política chega a ele pelo
template (`politicas()`), antes de ele mandar o comando.

Respostas:
- silêncio: só as ações para o telão.
- fixa: fala escrita em prompts/comandos.py, gravada como mensagem do Kevin
  sem chamar a IA. O telão a sintetiza (tradicional) ou a diz pelo modelo ao
  vivo (`KevinLive.dizer`).
- gerada: o evento, escrito aqui no servidor, vai para a IA. No tradicional a
  IA responde neste request; ao vivo o áudio não passa pelo servidor, e o
  telão manda o evento ao modelo realtime. Nos dois, o evento fica gravado.
"""
from dataclasses import dataclass
from typing import Callable

from .ferramentas import segundos_restantes_para_repetir
from .models import Mensagem
from .prompts.comandos import EVENTOS, FALAS_FIXAS
from .tasks import responder_ia_sync

SILENCIO, FIXA, GERADA = 'silencio', 'fixa', 'gerada'
# Se o Kevin estiver falando quando o comando chega:
INTERROMPE, FILA, DESCARTA = 'interrompe', 'fila', 'descarta'


class ComandoInvalido(Exception):
    """Tipo desconhecido ou parâmetro errado (400)."""


class ComandoRecusado(Exception):
    """A sala não permite agora, ex.: Repetir fora da janela (409)."""


@dataclass(frozen=True)
class Comando:
    resposta: str
    ao_falar: str
    # (conversa, dados) -> (ações para o telão, fala fixa ou evento)
    executar: Callable


def _ativo(dados):
    ativo = dados.get('ativo')
    if not isinstance(ativo, bool):
        raise ComandoInvalido('"ativo" deve ser true ou false.')
    return ativo


def _parar(conversa, dados):
    return [{'tipo': 'parar'}], ''


def _limpar_quadro(conversa, dados):
    conversa.atualizar_estado(quadro='')
    return [{'tipo': 'quadro', 'texto': ''}], ''


def _atencao(conversa, dados):
    return [{'tipo': 'pay_attention'}], FALAS_FIXAS['atencao']


def _modo(chave):
    """Whisper e Só inglês: a ação vem antes da fala (o aviso do Whisper já sai sussurrado)."""
    def executar(conversa, dados):
        ativo = _ativo(dados)
        conversa.atualizar_estado(**{chave: ativo})
        fala = FALAS_FIXAS[f'{chave}_{"ligado" if ativo else "desligado"}']
        return [{'tipo': chave, 'ativo': ativo}], fala
    return executar


def _repetir(conversa, dados):
    """D59: a palavra é a registrada no ensino (`ultima_palavra`), nunca a do histórico."""
    palavra = ((conversa.estado or {}).get('ultima_palavra') or {}).get('texto')
    if not palavra:
        raise ComandoRecusado('Nenhuma palavra ensinada agora.')
    if segundos_restantes_para_repetir(conversa) <= 0:
        raise ComandoRecusado('O tempo para repetir passou.')
    return [], EVENTOS['repetir'].format(palavra=palavra)


def _musica(conversa, dados):
    nome = str(dados.get('nome') or '').strip()
    if not nome:
        raise ComandoInvalido('"nome" obrigatório.')
    return [], EVENTOS['musica'].format(nome=nome)


def _evento(chave):
    return lambda conversa, dados: ([], EVENTOS[chave])


def _roteiro(conversa, dados):
    ativo = _ativo(dados)
    conversa.atualizar_estado(roteiro=ativo)
    evento = EVENTOS['roteiro_ligado' if ativo else 'roteiro_desligado']
    return [{'tipo': 'roteiro', 'ativo': ativo}], evento


COMANDOS = {
    'parar':           Comando(SILENCIO, INTERROMPE, _parar),
    'limpar_quadro':   Comando(SILENCIO, FILA, _limpar_quadro),
    'atencao':         Comando(FIXA, INTERROMPE, _atencao),
    'whisper':         Comando(FIXA, INTERROMPE, _modo('whisper')),
    'so_ingles':       Comando(FIXA, INTERROMPE, _modo('so_ingles')),
    'repetir':         Comando(GERADA, INTERROMPE, _repetir),
    'musica':          Comando(GERADA, FILA, _musica),
    'ukulele':         Comando(GERADA, FILA, _evento('ukulele')),
    'musica_terminou': Comando(GERADA, DESCARTA, _evento('musica_terminou')),
    'musica_parada':   Comando(GERADA, FILA, _evento('musica_parada')),
    'roteiro':         Comando(GERADA, FILA, _roteiro),
}


def politicas():
    """O que o telão precisa saber antes de mandar o comando."""
    return {tipo: {'resposta': c.resposta, 'ao_falar': c.ao_falar} for tipo, c in COMANDOS.items()}


def executar(conversa, tipo, dados, ao_vivo):
    """Aplica o comando. Devolve `acoes` e, se houver fala, `resposta` (a
    Mensagem do Kevin) ou, ao vivo com fala gerada, `evento` (o texto para o
    modelo realtime)."""
    comando = COMANDOS.get(tipo)
    if not comando:
        raise ComandoInvalido('Comando desconhecido.')
    acoes, texto = comando.executar(conversa, dados)
    saida = {'acoes': acoes}
    if comando.resposta == FIXA:
        saida['resposta'] = Mensagem.objects.create(
            conversa=conversa, role=Mensagem.RoleChoices.ASSISTANT, conteudo=texto,
        )
    elif comando.resposta == GERADA:
        Mensagem.objects.create(
            conversa=conversa, role=Mensagem.RoleChoices.USER,
            tipo=Mensagem.TipoChoices.EVENTO, conteudo=texto,
        )
        if ao_vivo:
            saida['evento'] = texto
        else:
            saida['resposta'] = responder_ia_sync(conversa.id)
    return saida
