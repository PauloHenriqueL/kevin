"""Textos dos comandos da sala (Demanda 28, etapa 1). Quem usa é o diretor.py.

FALAS_FIXAS: o Kevin diz exatamente isto, sem passar pela IA (direto ao TTS).
São PROVISÓRIAS: o texto definitivo é pedagogia, da equipe da Bebelingue.
Português para o professor; inglês só na frase da turma.

EVENTOS: o fato da sala que vai para a IA, que gera a fala do Kevin.
"""

FALAS_FIXAS = {
    'atencao': 'Eyes on me, kids!',
    'whisper_ligado': 'Agora todo mundo bem baixinho. Everybody whisper!',
    'whisper_desligado': 'Pode voltar a voz normal. Thank you, kids!',
    'so_ingles_ligado': 'Agora é só inglês. No Portuguese allowed!',
    'so_ingles_desligado': 'Pode voltar o português. Good job, kids!',
}

EVENTOS = {
    'repetir': (
        'O professor apertou Repetir. Reapresente agora a palavra "{palavra}" '
        'perguntando à turma "How do you say {palavra} in English?" e peça para '
        'repetirem duas vezes.'
    ),
    'musica': 'O professor escolheu a música "{nome}".',
    'ukulele': 'O professor vai cantar uma música com a turma; acompanhe só com o ukulele.',
    'musica_terminou': 'A música terminou.',
    'musica_parada': 'O professor parou a música.',
    'roteiro_ligado': (
        'O professor ligou o Roteiro. Conduza a aula pelo método da Bebelingue, '
        'começando pelo warm up.'
    ),
    'roteiro_desligado': 'O professor desligou o Roteiro. Volte a conduzir o Playground como antes.',
}
