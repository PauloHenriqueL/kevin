from django.contrib import messages
from django.db import transaction
from django.http import Http404
from django.shortcuts import get_object_or_404, redirect
from django.views import View
from django.views.generic import ListView, TemplateView

from apps.accounts.mixins import ProfessorRequiredMixin
from apps.chat.diretor import politicas
from apps.chat.models import Conversa, Mensagem
from apps.curriculo.models import Atividade, Aula, AulaTurma

from .models import Turma


def _criar_mensagem_boas_vindas(conversa, aula):
    return Mensagem.objects.create(
        conversa=conversa,
        role='assistant',
        tipo='texto',
        conteudo=(
            f'Olá! Sou o Kevin 🐝\n\n'
            f'Já estou por dentro do conteúdo da aula **{aula.titulo}**.\n\n'
            f'Posso te ajudar com:\n'
            f'- Dicas de como apresentar os conteúdos\n'
            f'- Sugestões de atividades\n'
            f'- Tradução e pronúncia\n'
            f'- Ideias para o homework\n\n'
            f'É só perguntar!'
        ),
    )


def _estado_inicial_aula(aula):
    """Estado da sala no começo da aula (D61): o cenário é o da aula."""
    return {
        'cenario': aula.background or 'floresta', 'quadro': '',
        'whisper': False, 'so_ingles': False, 'jogo_id': None,
    }


def _completar_estado_aula(conversa, aula):
    """Conversa criada antes do Épico A: ganha as chaves que faltam, sem
    sobrescrever as que já tem."""
    base = _estado_inicial_aula(aula)
    atual = conversa.estado or {}
    faltando = {k: v for k, v in base.items() if k not in atual}
    if faltando:
        conversa.estado = {**atual, **faltando}
        conversa.save(update_fields=['estado'])


def _kevin_demo_mode(turma):
    """Respostas locais (sem IA) só quando o plano não tem chave de IA."""
    plano = getattr(turma.escola, 'plano', None)
    return not bool(plano and plano.ia_api_key)


class YearsView(ProfessorRequiredMixin, TemplateView):
    """Professor escolhe o Year."""
    template_name = 'professor/years.html'

    def get_context_data(self, **kwargs):
        ctx = super().get_context_data(**kwargs)
        professor = self.request.user.professor

        turmas = Turma.objects.filter(
            professor=professor,
        )

        years_set = set(turmas.values_list('year', flat=True))
        colors = ['purple', 'coral', 'mint', 'mustard']
        emojis = ['🌱', '🌿', '🌳', '🌟', '🚀']

        years = []
        for i, year in enumerate(sorted(years_set)):
            years.append({
                'year': year,
                'total_aulas': Aula.objects.filter(year=year).count(),
                'total_turmas': turmas.filter(year=year).count(),
                'color': colors[i % len(colors)],
                'emoji': emojis[i % len(emojis)],
            })

        ctx['years'] = years
        return ctx


class TurmasYearView(ProfessorRequiredMixin, TemplateView):
    """Professor escolhe a turma dentro de um Year."""
    template_name = 'professor/turmas.html'

    def get_context_data(self, **kwargs):
        ctx = super().get_context_data(**kwargs)
        year = kwargs['year']
        professor = self.request.user.professor

        ctx['year'] = year
        ctx['turmas'] = Turma.objects.filter(
            professor=professor,
            year=year,
        ).select_related('escola')
        ctx['total_aulas'] = Aula.objects.filter(year=year).count()

        return ctx


class TurmaAulasView(ProfessorRequiredMixin, TemplateView):
    """Lista de aulas para a turma escolhida."""
    template_name = 'professor/turma_aulas.html'

    def get_context_data(self, **kwargs):
        ctx = super().get_context_data(**kwargs)
        professor = self.request.user.professor

        turma = Turma.objects.filter(
            id=kwargs['turma_id'],
            professor=professor,
        ).select_related('escola').first()

        if not turma:
            raise Http404

        aulas = turma.aulas_do_curriculo().prefetch_related('blocos', 'homeworks')

        # Anexa status de progresso a cada aula
        progressos = dict(
            AulaTurma.objects.filter(turma=turma).values_list('aula_id', 'status')
        )
        for aula in aulas:
            aula.progresso_status = progressos.get(aula.id, 'nao_iniciada')

        ctx['turma'] = turma
        ctx['aulas'] = aulas

        return ctx


class AulaDetailView(ProfessorRequiredMixin, TemplateView):
    """
    Página da aula com conteúdo + Chat Kevin lateral.
    Cria ou reutiliza a conversa automaticamente.
    """
    template_name = 'professor/aula_detail.html'

    def get_context_data(self, **kwargs):
        ctx = super().get_context_data(**kwargs)
        professor = self.request.user.professor

        turma = Turma.objects.filter(
            id=kwargs['turma_id'],
            professor=professor,
        ).select_related('escola').first()

        if not turma:
            raise Http404

        aula = Aula.objects.filter(codigo=kwargs['aula_codigo']).first()
        if not aula:
            raise Http404

        blocos = aula.blocos.select_related('atividade').order_by('fase', 'ordem')
        homeworks = aula.homeworks.all()

        # Cria ou busca a conversa do professor com esta aula
        conversa, created = Conversa.objects.get_or_create(
            professor=professor,
            aula=aula,
            defaults={'estado': _estado_inicial_aula(aula)},
        )

        if created:
            _criar_mensagem_boas_vindas(conversa, aula)
        else:
            _completar_estado_aula(conversa, aula)

        # Eventos (botões, fim de música) não aparecem no chat.
        mensagens = (
            Mensagem.objects.filter(conversa=conversa)
            .exclude(tipo=Mensagem.TipoChoices.EVENTO)
            .order_by('created_at')
        )

        # Marca como 'em andamento' se estava não iniciada
        progresso, _ = AulaTurma.objects.get_or_create(
            turma=turma,
            aula=aula,
            defaults={'status': 'em_andamento'},
        )
        if progresso.status == 'nao_iniciada':
            progresso.status = 'em_andamento'
            progresso.save()

        ctx['turma'] = turma
        ctx['aula'] = aula
        ctx['blocos'] = blocos
        ctx['homeworks'] = homeworks
        ctx['conversa'] = conversa
        ctx['mensagens'] = mensagens
        ctx['progresso_status'] = progresso.status
        # Recursos do Playground na aula (D60): estado da sala e catálogo de
        # músicas para o seletor; a música da aula entra em primeiro (D61).
        from apps.chat.ferramentas import catalogo_musicas, segundos_restantes_para_repetir
        ctx['estado'] = {
            **(conversa.estado or {}),
            'repetir_restante': segundos_restantes_para_repetir(conversa),
        }
        ctx['cenario'] = ctx['estado'].get('cenario') or aula.background or 'floresta'
        ctx['musicas'] = [
            {'nome': a.nome, 'url': a.arquivo_url} for a in catalogo_musicas(conversa)
        ]
        ctx['comandos'] = politicas()

        # Modo demo (respostas locais, sem IA) SÓ quando o plano não tem chave
        # de IA — em produção, com a chave preenchida, o chat usa o Kevin real.
        # Era hardcoded `true` e vazava para produção (Kevin "robótico").
        ctx['kevin_demo_mode'] = _kevin_demo_mode(turma)

        return ctx


class BibliotecaView(ProfessorRequiredMixin, ListView):
    """Biblioteca de conteúdos — somente leitura, com busca e filtro por tipo."""
    template_name = 'professor/biblioteca.html'
    context_object_name = 'conteudos'

    def get_queryset(self):
        from django.db.models import Count, Q

        # Catálogo oficial (escola nula) + atividades locais da própria escola.
        escola = self.request.user.professor.escola
        qs = Atividade.objects.select_related('escola', 'criado_por').filter(
            Q(escola__isnull=True) | Q(escola=escola)
        ).annotate(uso_count=Count('blocos', distinct=True))

        q = self.request.GET.get('q', '').strip()
        if q:
            qs = qs.filter(
                Q(nome__icontains=q) | Q(descricao__icontains=q)
                | Q(objetivo_pedagogico__icontains=q) | Q(tags__icontains=q)
            )

        tipo = self.request.GET.get('tipo', '').strip()
        if tipo:
            qs = qs.filter(tipo=tipo)

        origem = self.request.GET.get('origem', '').strip()
        if origem == 'oficial':
            qs = qs.filter(escola__isnull=True)
        elif origem == 'escola':
            qs = qs.filter(escola=escola)

        return qs.order_by('tipo', 'nome')

    def get_context_data(self, **kwargs):
        ctx = super().get_context_data(**kwargs)
        ctx['q'] = self.request.GET.get('q', '')
        ctx['tipo_filtro'] = self.request.GET.get('tipo', '')
        ctx['origem_filtro'] = self.request.GET.get('origem', '')
        return ctx


class TodasAulasView(ProfessorRequiredMixin, ListView):
    """Lista todas as aulas do currículo com busca e filtro por year."""
    template_name = 'professor/todas_aulas.html'
    context_object_name = 'aulas'

    def get_queryset(self):
        qs = Aula.objects.prefetch_related('blocos', 'homeworks').all()

        q = self.request.GET.get('q', '').strip()
        if q:
            qs = qs.filter(titulo__icontains=q)

        year = self.request.GET.get('year', '').strip()
        if year:
            qs = qs.filter(year=year)

        return qs

    def get_context_data(self, **kwargs):
        ctx = super().get_context_data(**kwargs)
        ctx['q'] = self.request.GET.get('q', '')
        year_raw = self.request.GET.get('year', '')
        ctx['year_filtro'] = int(year_raw) if year_raw.isdigit() else None
        ctx['years_disponiveis'] = sorted(
            Aula.objects.values_list('year', flat=True).distinct()
        )
        return ctx


class AtualizarProgressoView(ProfessorRequiredMixin, View):
    """POST: professor marca o status da aula.

    Ao concluir, grava data e professor automaticamente (D22). Presença e
    observação ficam opcionais — não travam a conclusão.
    """

    def post(self, request, turma_id, aula_codigo):
        from django.utils import timezone

        professor = request.user.professor
        turma = get_object_or_404(Turma, id=turma_id, professor=professor)
        aula = get_object_or_404(Aula, codigo=aula_codigo)

        novo_status = request.POST.get('status', 'em_andamento')
        if novo_status not in ('em_andamento', 'concluida', 'nao_iniciada', 'pulada'):
            novo_status = 'em_andamento'

        progresso, _ = AulaTurma.objects.get_or_create(turma=turma, aula=aula)
        progresso.status = novo_status
        if novo_status == 'concluida':
            progresso.data_realizada = progresso.data_realizada or timezone.localdate()
            progresso.professor = progresso.professor or professor
            presentes = request.POST.get('presentes', '').strip()
            if presentes.isdigit():
                progresso.presentes = int(presentes)
            obs = request.POST.get('observacoes', '').strip()
            if obs:
                progresso.observacoes = obs
        progresso.save()

        # Concluir pelo modal (Demanda 11): volta para a lista de aulas da turma.
        if novo_status == 'concluida' and request.POST.get('redirect') == 'lista':
            messages.success(
                request, f'Aula {aula.codigo} concluída para a turma {turma.year}{turma.nome}.'
            )
            return redirect('professor:turma_aulas', turma_id=turma.id)

        return redirect('professor:aula_detail', turma_id=turma.id, aula_codigo=aula.codigo)


class ResetAulaView(ProfessorRequiredMixin, View):
    """
    POST: reseta a aula para aquela turma do zero.
    - Apaga o AulaTurma (na próxima abertura volta a 'em_andamento').
    - Limpa o histórico de chat com o Kevin para essa aula e recria
      a mensagem inicial de boas-vindas.
    """

    def post(self, request, turma_id, aula_codigo):
        professor = request.user.professor
        turma = get_object_or_404(Turma, id=turma_id, professor=professor)
        aula = get_object_or_404(Aula, codigo=aula_codigo)

        AulaTurma.objects.filter(turma=turma, aula=aula).delete()

        conversa = Conversa.objects.filter(professor=professor, aula=aula).first()
        if conversa:
            Mensagem.objects.filter(conversa=conversa).delete()
            _criar_mensagem_boas_vindas(conversa, aula)
            conversa.estado = _estado_inicial_aula(aula)
            conversa.save(update_fields=['estado'])

        return redirect('professor:aula_detail', turma_id=turma.id, aula_codigo=aula.codigo)


class MeuProgressoView(ProfessorRequiredMixin, TemplateView):
    """Visão geral do progresso de todas as turmas do professor."""
    template_name = 'professor/meu_progresso.html'

    def get_context_data(self, **kwargs):
        ctx = super().get_context_data(**kwargs)
        professor = self.request.user.professor

        turmas = Turma.objects.filter(
            professor=professor,
        ).select_related('escola')

        turmas_data = []
        for turma in turmas:
            total_aulas = turma.aulas_do_curriculo().count()
            concluidas = AulaTurma.objects.filter(
                turma=turma, status='concluida',
            ).count()
            parciais = AulaTurma.objects.filter(
                turma=turma, status='em_andamento',
            ).count()
            pct = round((concluidas / total_aulas) * 100) if total_aulas else 0

            turmas_data.append({
                'turma': turma,
                'total_aulas': total_aulas,
                'concluidas': concluidas,
                'parciais': parciais,
                'nao_iniciadas': total_aulas - concluidas - parciais,
                'pct': pct,
            })

        ctx['turmas_data'] = turmas_data
        return ctx


# ── Playground (Demanda 20) ──────────────────────────────────────────────────
#
# Sessão com o Kevin sem aula cadastrada. É um modo da Conversa (D47): cada
# entrada cria uma sessão nova, presa a uma turma, e não gera AulaTurma — o
# progresso continua sendo do TG.

CENARIO_INICIAL_PLAYGROUND = 'floresta'


class PlaygroundView(ProfessorRequiredMixin, TemplateView):
    """Professor escolhe a turma para abrir o Playground."""
    template_name = 'professor/playground_turmas.html'

    def get_context_data(self, **kwargs):
        ctx = super().get_context_data(**kwargs)
        ctx['turmas'] = Turma.objects.filter(
            professor=self.request.user.professor,
        ).select_related('escola').order_by('year', 'nome')
        return ctx


class IniciarPlaygroundView(ProfessorRequiredMixin, View):
    """POST: cria a sessão e grava a abertura fixa como 1ª fala do Kevin (D53).

    O evento de início vem ANTES da abertura para o histórico começar por uma
    mensagem do usuário — exigência de alguns provedores de IA.
    """

    def post(self, request, turma_id):
        from apps.chat.prompts import PLAYGROUND_ABERTURA_PADRAO

        professor = request.user.professor
        turma = get_object_or_404(
            Turma.objects.select_related('serie__tg'), id=turma_id, professor=professor,
        )
        tg = turma.tg
        abertura = tg.get_abertura_playground() if tg else PLAYGROUND_ABERTURA_PADRAO

        with transaction.atomic():
            conversa = Conversa.objects.create(
                professor=professor,
                turma=turma,
                modo=Conversa.Modo.PLAYGROUND,
                estado={
                    'cenario': CENARIO_INICIAL_PLAYGROUND, 'quadro': '',
                    'whisper': False, 'so_ingles': False, 'jogo_id': None,
                },
            )
            Mensagem.objects.create(
                conversa=conversa, role='user', tipo=Mensagem.TipoChoices.EVENTO,
                conteudo='Sessão de Playground iniciada.',
            )
            Mensagem.objects.create(
                conversa=conversa, role='assistant', tipo='texto', conteudo=abertura,
            )

        return redirect('professor:playground_sessao', conversa_id=conversa.id)


class PlaygroundSessaoView(ProfessorRequiredMixin, TemplateView):
    """A sessão do Playground, no mesmo formato do telão da aula."""
    template_name = 'professor/playground.html'

    def get_context_data(self, **kwargs):
        from apps.chat.ferramentas import catalogo_musicas, segundos_restantes_para_repetir

        ctx = super().get_context_data(**kwargs)
        conversa = Conversa.objects.filter(
            id=kwargs['conversa_id'],
            professor=self.request.user.professor,
            modo=Conversa.Modo.PLAYGROUND,
        ).select_related('turma__escola__plano').first()
        if not conversa or not conversa.turma:
            raise Http404

        mensagens = Mensagem.objects.filter(conversa=conversa).order_by('created_at')
        abertura = mensagens.filter(role='assistant').first()
        estado = {
            **(conversa.estado or {}),
            'repetir_restante': segundos_restantes_para_repetir(conversa),
        }

        ctx['conversa'] = conversa
        ctx['turma'] = conversa.turma
        ctx['mensagens'] = mensagens.exclude(tipo=Mensagem.TipoChoices.EVENTO)
        ctx['abertura'] = abertura.conteudo if abertura else ''
        ctx['estado'] = estado
        ctx['cenario'] = estado.get('cenario') or CENARIO_INICIAL_PLAYGROUND
        ctx['musicas'] = [
            {'nome': a.nome, 'url': a.arquivo_url} for a in catalogo_musicas(conversa)
        ]
        ctx['comandos'] = politicas()
        ctx['kevin_demo_mode'] = _kevin_demo_mode(conversa.turma)
        return ctx
