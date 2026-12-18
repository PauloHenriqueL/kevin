/**
 * Kevin Chat — mensagens, áudio (STT/TTS), modo hands-free.
 *
 * Expects window.KEVIN_CHAT_CONFIG set before this script loads:
 *   {
 *     conversaId: <int>,
 *     userInitial: '<letra>',
 *     kevinSvg: '<URL absoluta ou relativa do SVG do Kevin>',
 *     urls: { mensagem, mensagemSync, conversa, stt, tts }
 *   }
 *
 * Ganchos DOM obrigatórios (IDs):
 *   #chat-body (.chat-body)      — container das mensagens
 *   #chat-input                  — textarea
 *   #btn-send                    — botão enviar
 *   #btn-mic                     — mic click-to-record
 *   #btn-mic-live                — mic hands-free
 *   #chat-header-kevin-expr      — opcional, slot pra trocar expressão do Kevin no header
 */
(function () {
  const cfg = window.KEVIN_CHAT_CONFIG;
  if (!cfg) {
    console.error('[Kevin] KEVIN_CHAT_CONFIG não definido.');
    return;
  }

  const SILENCE_THRESHOLD = 0.015;
  const SILENCE_TIMEOUT_MS = 2500;
  const MAX_RECORD_MS = 30000;

  const state = {
    mediaRecorder: null,
    micStream: null,
    audioContext: null,
    analyser: null,
    stopMonitor: null,
    isRecording: false,
    isSending: false,
    liveMode: false,
    liveErros: 0,               // erros consecutivos no modo ao vivo — desliga após o limite
    // TTS playback control:
    ttsSeq: 0,                  // incrementado a cada playTTS — invalida anteriores
    ttsAbortController: null,   // aborta o fetch do TTS atual
    currentTtsBlobUrl: null,    // URL.revokeObjectURL pra liberar memória
    kevinReady: false,          // true quando kevinChat.init() resolve
    // Turno da conversa: sobe quando alguém aperta Falar ou liga o ao vivo.
    // Resposta pedida num turno anterior chega depois e é descartada.
    turno: 0,
  };

  // Playground (Demanda 20): sessão sem aula. Só o que é exclusivo da sessão
  // (abertura fixa, contexto no título, Encerrar) fica atrás deste flag.
  const MODO_PLAYGROUND = window.KEVIN_MODO === 'playground';
  // Recursos do Kevin (quadro, cenário, música, jogos, Whisper, Só inglês,
  // Atenção por evento): valem no Playground E na aula (Épico A, D60). A aula
  // liga com window.KEVIN_RECURSOS = true.
  const RECURSOS = MODO_PLAYGROUND || window.KEVIN_RECURSOS === true;
  // Modo ao vivo (GPT Live / Realtime), em TESTE: liga pela URL —
  // ?live=1&voz=openai|kevin&modelo=gpt-realtime-2.1-mini&voz_openai=cedar,
  // ou ?live=1&motor=grok&voz=kevin (Grok pensa, ElevenLabs fala) / &voz_grok=eve (voz do Grok).
  // O motor fica em kevin_live.js; aqui só se decide para onde vai cada fala.
  const LIVE_CFG = (() => {
    const p = new URLSearchParams(window.location.search);
    if (p.get('live') !== '1' || window.KEVIN_DEMO_MODE) return null;
    return {
      motor: p.get('motor') === 'grok' ? 'grok' : 'openai',
      voz_grok: p.get('voz_grok') || '',
      voz: p.get('voz') === 'kevin' ? 'kevin' : 'openai',
      modelo: p.get('modelo') || '',
      voz_openai: p.get('voz_openai') || '',
    };
  })();
  // Tela de espera: marca qual versão está escolhida (atual, Live ou Grok).
  const versaoAtual = !LIVE_CFG ? 'atual' : LIVE_CFG.motor === 'grok' ? 'grok' : 'live';
  document.querySelectorAll('.versao-opcao').forEach((a) => {
    a.setAttribute('aria-current', a.dataset.versao === versaoAtual ? 'true' : 'false');
  });
  const liveAtivo = () => !!(LIVE_CFG && window.KevinLive && window.KevinLive.conectado());
  const pg = {
    estado: Object.assign(
      { whisper: false, so_ingles: false, cenario: 'floresta', quadro: '' },
      window.KEVIN_ESTADO_INICIAL || {}
    ),
    temContexto: !!window.KEVIN_TEM_CONTEXTO,
    respondendo: false,         // ações + fala de uma resposta em andamento
    encerrando: false,          // Encerrar clicado: respostas pendentes não falam mais
    musicaTocando: false,
    musicaUrl: '',
    onMusicaEnded: null,
    liveAntesDaMusica: false,
  };

  const $ = (sel) => document.querySelector(sel);
  const chatBody = $('#chat-body');
  const input = $('#chat-input');
  const btnSend = $('#btn-send');
  const btnMic = $('#btn-mic');
  const btnMicLive = $('#btn-mic-live');

  // ───────────── Kevin Animado (motor kevin-puppet) ─────────────
  let kevinChat = null;

  function setInteractionDisabled(disabled) {
    // Desabilita botões de interação enquanto Kevin não carrega.
    // O input de texto continua editável — só o envio fica gated.
    if (btnSend) btnSend.disabled = disabled;
    if (btnMic) btnMic.disabled = disabled;
    if (btnMicLive) btnMicLive.disabled = disabled;
    document.querySelectorAll('.suggestion-chip').forEach((chip) => {
      chip.disabled = disabled;
      chip.style.opacity = disabled ? '0.55' : '';
      chip.style.cursor = disabled ? 'wait' : '';
    });
  }

  async function initializeKevin() {
    if (!window.KevinChatIntegration || !window.KEVIN_RIG_CONFIG) {
      // O motor não carregou (módulo 404 / parse error / extensão bloqueando).
      // Habilita a UI mesmo assim — chat de texto continua funcional sem o puppet.
      console.warn('[Chat] Kevin não inicializado (config ou integração ausente)');
      setInteractionDisabled(false);
      return;
    }
    setInteractionDisabled(true);
    try {
      kevinChat = new KevinChatIntegration(
        window.KEVIN_RIG_CONFIG.rigMountSelector,
        window.KEVIN_RIG_CONFIG.svgUrl,
        // O config inteiro, não só o background: o motor precisa das URLs
        // de vídeo, áudio, quadro-negro e vocabulário (ver assetOptions).
        window.KEVIN_RIG_CONFIG
      );
      await kevinChat.init();
      state.kevinReady = !!(kevinChat.isReady && kevinChat.isReady());
      // Congela o 1º frame da entrada atrás da tela de espera (#call-standby)
      // em vez de deixar o Kevin em standby já visível por trás do popup.
      if (state.kevinReady && kevinChat.freezeEntrada && window.KEVIN_RIG_CONFIG.entradaVideoUrl) {
        kevinChat.freezeEntrada(window.KEVIN_RIG_CONFIG.entradaVideoUrl);
      }
    } catch (error) {
      console.error('[Chat] Erro ao inicializar Kevin:', error);
    } finally {
      setInteractionDisabled(false);
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initializeKevin);
  } else {
    initializeKevin();
  }

  // ───────────── CSRF ─────────────
  function getCookie(name) {
    const m = document.cookie.match(new RegExp('(^| )' + name + '=([^;]+)'));
    return m ? m[2] : '';
  }

  // ───────────── Audio context ─────────────
  function ensureAudioContext() {
    if (!state.audioContext) {
      state.audioContext = new (window.AudioContext || window.webkitAudioContext)();
    }
    if (state.audioContext.state === 'suspended') state.audioContext.resume();
  }

  // ───────────── UI: mensagens ─────────────
  function kevinAvatarHTML() {
    return `
      <div class="msg-avatar kevin-avatar">
        <img class="kevin-mascot" src="${cfg.kevinSvg}" alt="Kevin">
      </div>`;
  }

  function userAvatarHTML() {
    return `<div class="msg-avatar user-avatar">${cfg.userInitial}</div>`;
  }

  function appendMessage(role, content) {
    // Primeira mensagem: remove o empty state, se existir
    const empty = document.getElementById('chat-empty-state');
    if (empty) empty.remove();

    const avatar = role === 'assistant' ? kevinAvatarHTML() : userAvatarHTML();
    const bubble = `<div class="msg-bubble">${escapeHTML(content)}</div>`;
    const listen = role === 'assistant'
      ? `<button class="btn-listen" type="button" aria-label="Ouvir resposta do Kevin" data-text="${escapeAttr(content)}">
           <svg class="icon-play" width="14" height="14" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M3 22V2l18 10z"/></svg>
           <svg class="icon-pause" width="14" height="14" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M6 4h4v16H6zM14 4h4v16h-4z"/></svg>
           <span class="btn-listen-label">Ouvir</span>
         </button>`
      : '';
    const msg = document.createElement('div');
    msg.className = 'message ' + role;
    msg.innerHTML = role === 'assistant'
      ? `${avatar}<div class="msg-content">${bubble}${listen}</div>`
      : `${avatar}${bubble}`;
    chatBody.appendChild(msg);
    chatBody.scrollTop = chatBody.scrollHeight;
    return msg;
  }

  function escapeAttr(s) {
    return String(s).replace(/"/g, '&quot;').replace(/</g, '&lt;');
  }

  function escapeHTML(s) {
    return String(s).replace(/[&<>"']/g, (c) => ({
      '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
    }[c]));
  }

  function showTyping() {
    if (document.getElementById('typing-indicator')) return;
    const t = document.createElement('div');
    t.className = 'typing-indicator';
    t.id = 'typing-indicator';
    t.innerHTML = `${kevinAvatarHTML()}<div class="typing-dots"><span></span><span></span><span></span></div>`;
    chatBody.appendChild(t);
    chatBody.scrollTop = chatBody.scrollHeight;

    // Kevin pensando enquanto IA processa
    if (kevinChat) kevinChat.onAssistantThinking();
  }

  function hideTyping() {
    const t = document.getElementById('typing-indicator');
    if (t) t.remove();
  }

  // ───────────── Modo Demo (sem IA) ─────────────
  const DEMO_REPLIES = [
    'Que pergunta interessante! Deixa eu te ajudar com isso.',
    'Sim, claro! Posso te dar várias dicas sobre essa aula.',
    'Boa! Esse é um tema muito importante para os alunos pequenos.',
    'Olha só, eu sugiro começar com uma música para engajar a turma.',
    'Pode contar comigo! Vamos pensar juntos como fazer essa atividade.',
    'Excelente ideia! As crianças vão adorar isso.',
    'Para essa idade, o ideal é usar muitas imagens e gestos.',
    'Dica: repetir o vocabulário várias vezes em contextos diferentes ajuda na memorização.',
  ];

  function demoReply(userText) {
    const t = userText.toLowerCase();
    if (t.match(/\b(oi|olá|hello|hi)\b/)) return 'Oi! Tudo bem? Em que posso ajudar com a aula de hoje?';
    if (t.includes('?')) return DEMO_REPLIES[Math.floor(Math.random() * 4)];
    if (t.includes('obrigad')) return 'Por nada! Estou aqui sempre que precisar.';
    return DEMO_REPLIES[Math.floor(Math.random() * DEMO_REPLIES.length)];
  }

  // ───────────── Envio de texto ─────────────
  function enviarMensagem() {
    const texto = input.value.trim();
    if (!texto || state.isSending) return;

    // Sala barulhenta: o professor digita e o Kevin fala E age, como na voz.
    // Aproveita esse user gesture pra destravar o AudioContext do TTS.
    input.value = '';
    input.style.height = 'auto';
    if (kevinChat && kevinChat.unlockAudio) {
      kevinChat.unlockAudio().catch(() => {/* já logado pelo adapter */});
    }
    pgAntesDeInteragir();
    sendTextAndSpeak(texto);
  }

  // ───────────── Envio síncrono (live mode) ─────────────
  async function enviarMensagemSync(texto) {
    const r = await fetch(cfg.urls.mensagemSync, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'X-CSRFToken': getCookie('csrftoken') },
      body: JSON.stringify({ conteudo: texto, tipo: 'texto' }),
    });
    if (!r.ok) throw new Error('HTTP ' + r.status);
    return r.json();
  }

  // ───────────── Medição de latência ─────────────
  // Do fim da fala do professor até o Kevin começar a falar (o que a turma
  // sente). Fica em window.__kevinLatencias para o benchmark e para o console.
  window.__kevinLatencias = window.__kevinLatencias || [];
  const medida = { fimFala: null, etapas: {} };

  function marcarFimFala(t) {
    medida.fimFala = t || performance.now();
    medida.etapas = {};
  }

  function marcarEtapa(nome) {
    if (medida.fimFala !== null) medida.etapas[nome] = Math.round(performance.now() - medida.fimFala);
  }

  function registrarPrimeiroAudio(modo) {
    if (medida.fimFala === null) return;
    const registro = {
      modo,
      ttfa_ms: Math.round(performance.now() - medida.fimFala),
      etapas: medida.etapas,
      // Relógio de parede do fim da fala: cruza com o toque no celular.
      fim_fala_epoch: Math.round(Date.now() - (performance.now() - medida.fimFala)),
      em: new Date().toISOString(),
    };
    window.__kevinLatencias.push(registro);
    console.info('[Kevin] latência até o 1º áudio:', registro);
    medida.fimFala = null;
  }

  // ───────────── Gravação com VAD ─────────────
  // `ptt` (push-to-talk, D62): quem fecha é o professor, soltando o botão — sem
  // esperar 2,5 s de silêncio. Só o teto de 30 s continua valendo.
  async function startRecording(opts = {}) {
    if (state.isRecording || state.isSending || state.abrindoMic) return;
    state.ptt = !!opts.ptt;
    state.abrindoMic = true;
    pgAntesDeInteragir();
    // Destrava o AudioContext do TTS enquanto ainda há user gesture do clique
    // do mic (será usado pra falar a resposta depois). Só faz sentido na
    // PRIMEIRA chamada do gesture; chamadas em loop do live mode já não
    // têm gesture mas o ctx já fica destravado.
    if (kevinChat && kevinChat.unlockAudio) {
      kevinChat.unlockAudio().catch(() => {/* já logado */});
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      state.micStream = stream;
      state.mediaRecorder = new MediaRecorder(stream);
      const chunks = [];

      state.mediaRecorder.ondataavailable = (e) => { if (e.data.size > 0) chunks.push(e.data); };
      state.mediaRecorder.onstop = () => handleRecordingStop(stream, chunks);
      state.mediaRecorder.start();
      state.mediaRecorder._hasSpeech = false;
      state.isRecording = true;
      state.abrindoMic = false;
      setMicBtnState('recording');
      if (kevinChat) kevinChat.setStatus('listening', 'Te gravando…');
      // Pose de ouvir enquanto grava; showTyping() troca pra "thinking"
      // quando o áudio sai, e endListeningPose() desfaz se não houver fala.
      if (kevinChat && kevinChat.startListeningPose) kevinChat.startListeningPose();

      ensureAudioContext();
      const src = state.audioContext.createMediaStreamSource(stream);
      const analyser = state.audioContext.createAnalyser();
      analyser.fftSize = 2048;
      src.connect(analyser);
      state.analyser = analyser;

      const dataArray = new Uint8Array(analyser.fftSize);
      let silenceStart = null;
      let speechDetected = false;
      let monitorRunning = true;

      const hardTimeout = setTimeout(() => {
        if (state.isRecording) {
          state.mediaRecorder._hasSpeech = speechDetected;
          stopRecording();
        }
      }, MAX_RECORD_MS);

      function monitor() {
        if (!monitorRunning || !state.isRecording) {
          clearTimeout(hardTimeout);
          return;
        }
        analyser.getByteTimeDomainData(dataArray);
        let sum = 0;
        for (let i = 0; i < dataArray.length; i++) {
          const v = (dataArray[i] - 128) / 128;
          sum += v * v;
        }
        const rms = Math.sqrt(sum / dataArray.length);

        if (rms > SILENCE_THRESHOLD) {
          speechDetected = true;
          silenceStart = null;
        } else if (state.ptt) {
          // Push-to-talk: o silêncio não fecha; o professor solta o botão.
        } else if (speechDetected) {
          if (silenceStart === null) {
            silenceStart = Date.now();
            state.silencioDesde = performance.now();  // fim real da fala, para a medição
          }
          if (Date.now() - silenceStart >= SILENCE_TIMEOUT_MS) {
            state.mediaRecorder._hasSpeech = true;
            clearTimeout(hardTimeout);
            marcarFimFala(state.silencioDesde);
            stopRecording();
            return;
          }
        } else {
          if (silenceStart === null) silenceStart = Date.now();
          if (Date.now() - silenceStart >= SILENCE_TIMEOUT_MS * 2) {
            clearTimeout(hardTimeout);
            stopRecording();
            return;
          }
        }
        requestAnimationFrame(monitor);
      }
      state.stopMonitor = () => { monitorRunning = false; clearTimeout(hardTimeout); };
      requestAnimationFrame(monitor);
    } catch (err) {
      state.abrindoMic = false;
      console.error('Mic error:', err);
      alert('Não foi possível acessar o microfone. Verifique as permissões.');
      state.liveMode = false;
      setMicBtnState('idle');
    }
    // O professor soltou o botão enquanto o microfone ainda abria.
    if (state.fecharAoAbrir) {
      state.fecharAoAbrir = false;
      pararGravacaoPtt();
    }
  }

  /** Push-to-talk: o professor soltou o botão. A fala vai para o Kevin. */
  function pararGravacaoPtt() {
    if (state.abrindoMic) { state.fecharAoAbrir = true; return; }
    if (!state.isRecording || !state.mediaRecorder) return;
    state.mediaRecorder._hasSpeech = true;
    marcarFimFala();
    stopRecording();
  }

  function stopRecording() {
    if (state.mediaRecorder && state.mediaRecorder.state !== 'inactive') state.mediaRecorder.stop();
    if (state.stopMonitor) { state.stopMonitor(); state.stopMonitor = null; }
    state.isRecording = false;
  }

  async function handleRecordingStop(stream, chunks) {
    stream.getTracks().forEach((t) => t.stop());
    state.micStream = null;
    const hasSpeech = !!state.mediaRecorder._hasSpeech;
    const turno = state.turno;

    if (!hasSpeech) {
      if (kevinChat && kevinChat.endListeningPose) kevinChat.endListeningPose();
      setMicBtnState(state.liveMode ? 'live' : 'idle');
      if (state.liveMode && !state.isSending) {
        setTimeout(() => { if (state.liveMode && !state.isRecording) startRecording(); }, 500);
      }
      return;
    }

    const blob = new Blob(chunks, { type: 'audio/webm' });
    setMicBtnState('thinking');
    showTyping();

    try {
      const fd = new FormData();
      fd.append('audio', blob, 'audio.webm');
      const sttRes = await fetch(cfg.urls.stt, {
        method: 'POST',
        headers: { 'X-CSRFToken': getCookie('csrftoken') },
        body: fd,
      });
      if (!sttRes.ok) throw new Error('STT ' + sttRes.status);
      const sttData = await sttRes.json();
      marcarEtapa('stt');
      const texto = (sttData.text || '').trim();
      if (!texto) {
        hideTyping();
        // showTyping() deixou o Kevin em "thinking"; sem texto, nada responde.
        if (kevinChat && kevinChat.endListeningPose) kevinChat.endListeningPose();
        setMicBtnState(state.liveMode ? 'live' : 'idle');
        // Re-checa liveMode DENTRO do callback: usuário pode ter desligado
        // live mode no meio do flow (privacy: senão o mic abre de novo sem permissão).
        setTimeout(() => { if (state.liveMode && !state.isRecording) startRecording(); }, 400);
        return;
      }

      // Áudio (manual ou live) sempre faz IA + TTS síncronos,
      // só o live re-abre o mic automaticamente depois.
      state.isSending = true;
      appendMessage('user', '🎤 ' + texto);
      const data = await pgEnviarTeacher(texto);
      marcarEtapa('ia');
      state.isSending = false;
      state.liveErros = 0;  // turno OK: zera a contagem de erros consecutivos
      hideTyping();
      await pgResponder(data, turno);
      setMicBtnState(state.liveMode ? 'live' : 'idle');
      // Re-checa liveMode DENTRO do callback (privacy: ver acima).
      setTimeout(() => { if (state.liveMode && !state.isRecording) startRecording(); }, 400);
    } catch (err) {
      // Erro transitório (rede/STT/IA/TTS). NÃO abrir alert bloqueante no meio
      // de uma conversa hands-free, e NÃO deixar o loop morrer: no modo ao vivo
      // reabre o mic pra continuar — igual aos caminhos de sucesso e de silêncio.
      console.error('Audio flow error:', err);
      hideTyping();
      state.isSending = false;
      if (kevinChat) kevinChat.onError();

      if (state.liveMode) {
        state.liveErros += 1;
        if (state.liveErros >= 3) {
          // Falha persistente: desliga o modo ao vivo pra não ficar em loop mudo.
          state.liveMode = false;
          state.liveErros = 0;
          setMicBtnState('idle');
          appendMessage('assistant', 'Tive problemas seguidos pra te ouvir — desliguei a conversa ao vivo. Toque no microfone pra tentar de novo.');
        } else {
          setMicBtnState('live');
          setTimeout(() => { if (state.liveMode && !state.isRecording) startRecording(); }, 600);
        }
      } else {
        setMicBtnState('idle');
        appendMessage('assistant', 'Tive um probleminha pra te ouvir. Pode tentar de novo?');
      }
    }
  }

  function toggleRecording() {
    if (liveAtivo()) {
      // Ao vivo: o botão Falar do telão vira push-to-talk (clica, fala, clica).
      if (window.KevinLive.gravando()) falarFim(); else falarInicio();
      return;
    }
    if (state.liveMode) return;
    if (state.isRecording) stopRecording();
    else { interromperKevin(); startRecording(); }
  }

  // ───────────── Live mode ─────────────
  function toggleLiveMode() {
    if (liveAtivo()) {
      const maosLivres = window.KevinLive.alternarMaosLivres();
      setMicBtnState(maosLivres ? 'live' : 'idle');
      return;
    }
    if (state.liveMode) {
      state.liveMode = false;
      stopRecording();
      stopAllAudio();
      setMicBtnState('idle');
    } else {
      state.liveMode = true;
      interromperKevin();
      ensureAudioContext();
      // Destrava o AudioContext do TTS AGORA — depois do loop de gravação
      // não tem user gesture pra fazer isso. Sem unlock, o primeiro speaking
      // depois da resposta da IA falha silenciosamente.
      if (kevinChat && kevinChat.unlockAudio) {
        kevinChat.unlockAudio().catch(() => {/* já logado */});
      }
      setMicBtnState('live');
      startRecording();
    }
  }

  /**
   * Para QUALQUER reprodução de TTS em andamento e invalida invocações pendentes
   * de playTTS (qualquer await que retomar depois deste call vai abortar pelo
   * mismatch de token). Limpa o blob URL e devolve o puppet pra standby.
   */
  /** Alguém vai falar: o Kevin cala na hora e a resposta que estava a caminho é descartada. */
  function interromperKevin() {
    state.turno++;
    state.isSending = false;
    stopAllAudio();
  }

  function stopAllAudio() {
    // Invalida invocações pendentes — qualquer playTTS que tiver capturado
    // um seq mais antigo vai sair na próxima checagem.
    state.ttsSeq++;
    // Aborta o fetch do TTS em andamento, se houver.
    if (state.ttsAbortController) {
      try { state.ttsAbortController.abort(); } catch (e) {}
      state.ttsAbortController = null;
    }
    // Para o áudio em reprodução.
    const audioEl = kevinChat && kevinChat.getAudioElement && kevinChat.getAudioElement();
    if (audioEl && !audioEl.paused) {
      try { audioEl.pause(); audioEl.currentTime = 0; } catch (e) {}
    }
    // Libera o blob URL.
    if (state.currentTtsBlobUrl) {
      try { URL.revokeObjectURL(state.currentTtsBlobUrl); } catch (e) {}
      state.currentTtsBlobUrl = null;
    }
    // Tira o puppet do speaking.
    if (kevinChat && kevinChat.stopSpeaking) kevinChat.stopSpeaking();
  }

  /**
   * Se a resposta pediu celebrate (Mensagem.celebrar, D38), dispara o gesto
   * e espera ele terminar antes de seguir pro TTS — o celebrate agora fala
   * "yeah, you got it", e a resposta da IA por cima embolaria as duas falas.
   * kevinChat.celebrate() só resolve quando o Kevin volta ao standby.
   */
  async function celebrarSeNecessario(celebrar) {
    if (!celebrar || !kevinChat || !kevinChat.celebrate) return;
    try {
      await kevinChat.celebrate();
    } catch (e) { /* segue sem celebrar */ }
  }

  /**
   * Toca o TTS no <audio> compartilhado do adapter e ativa o lipsync.
   * Serializa invocações concorrentes via state.ttsSeq (token); só a última
   * efetivamente toca — as anteriores são abortadas em qualquer await.
   */
  /** Pede o áudio do texto ao TTS (ElevenLabs). Devolve o Blob, ou null se falhar. */
  async function buscarTTS(texto, signal) {
    const res = await fetch(cfg.urls.tts, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'X-CSRFToken': getCookie('csrftoken') },
      body: JSON.stringify(Object.assign({ text: texto }, pgEstiloVoz())),
      signal,
    });
    if (!res.ok) { console.warn('TTS falhou:', res.status); return null; }
    return res.blob();
  }

  async function playTTS(texto, blobPronto) {
    if (!kevinChat || !kevinChat.getAudioElement) {
      console.warn('[Chat] playTTS: adapter ainda não inicializado.');
      return;
    }
    const audioEl = kevinChat.getAudioElement();
    // Cancela qualquer playback/fetch anterior ANTES de capturar o token.
    stopAllAudio();
    const mySeq = ++state.ttsSeq;
    const isStale = () => state.ttsSeq !== mySeq;

    const abortController = new AbortController();
    state.ttsAbortController = abortController;

    let url = null;
    try {
      // `blobPronto`: áudio já pedido antes (Playground pré-carrega a abertura
      // durante a animação de entrada). Sem ele, busca agora — como sempre.
      const blob = blobPronto ? await blobPronto : await buscarTTS(texto, abortController.signal);
      if (isStale() || !blob) return;
      marcarEtapa('tts');

      url = URL.createObjectURL(blob);
      state.currentTtsBlobUrl = url;
      audioEl.src = url;
      // Whisper: reforço de volume baixo para qualquer provider de TTS (D52).
      if (RECURSOS) audioEl.volume = pg.estado.whisper ? 0.55 : 1;

      // Ativa o lipsync ANTES do play.
      const speakingOk = await kevinChat.startSpeaking();
      if (isStale()) return;
      if (!speakingOk) {
        // Adapter não conseguiu entrar em speaking (audio context travado).
        // Tenta tocar mesmo assim — o usuário ouve, só fica sem lipsync.
        console.warn('[Chat] lipsync indisponível, tocando sem animação de boca.');
      }

      setMicBtnState(state.liveMode ? 'speaking' : 'idle');

      try {
        await audioEl.play();
      } catch (playErr) {
        // Autoplay bloqueado ou aborto (stopAllAudio dispara pause).
        if (!isStale()) {
          console.warn('[Chat] play() rejeitado:', playErr);
        }
        return;
      }
      if (isStale()) return;
      registrarPrimeiroAudio('tradicional');

      // Espera o áudio terminar (ou erro / abort).
      await new Promise((resolve) => {
        const cleanup = () => {
          audioEl.removeEventListener('ended', cleanup);
          audioEl.removeEventListener('error', cleanup);
          audioEl.removeEventListener('pause', onPause);
          resolve();
        };
        // Resolve também se algo PAUSAR (ex: stopAllAudio chamado externamente).
        const onPause = () => { if (isStale()) cleanup(); };
        audioEl.addEventListener('ended', cleanup);
        audioEl.addEventListener('error', cleanup);
        audioEl.addEventListener('pause', onPause);
      });

      if (!isStale()) {
        kevinChat.stopSpeaking();
        if (state.liveMode) setMicBtnState('live');
      }
    } catch (err) {
      if (err && err.name === 'AbortError') return; // esperado em stopAllAudio
      console.error('playTTS:', err);
      if (!isStale()) kevinChat.stopSpeaking();
    } finally {
      // Cleanup do blob URL: só revoga se ESTE invocation criou e ainda é o atual.
      if (url && state.currentTtsBlobUrl === url) {
        try { URL.revokeObjectURL(url); } catch (e) {}
        state.currentTtsBlobUrl = null;
      } else if (url && state.currentTtsBlobUrl !== url) {
        // Eu não sou mais o atual mas criei um url próprio que ninguém revogou.
        try { URL.revokeObjectURL(url); } catch (e) {}
      }
      // Limpa abort controller se ainda for o nosso.
      if (state.ttsAbortController === abortController) {
        state.ttsAbortController = null;
      }
    }
  }

  // ───────────── Estado visual dos botões ─────────────
  function setMicBtnState(s) {
    btnMic.classList.remove('recording');
    btnMicLive.classList.remove('active', 'recording');
    switch (s) {
      case 'recording': btnMic.classList.add('recording'); break;
      case 'live': btnMicLive.classList.add('active'); break;
      case 'speaking': btnMicLive.classList.add('active'); break;
    }
  }

  // ───────────── Bindings ─────────────
  btnSend.addEventListener('click', enviarMensagem);
  btnMic.addEventListener('click', toggleRecording);
  btnMicLive.addEventListener('click', toggleLiveMode);

  // Botão "Ouvir" delegado em todas as mensagens do assistant.
  // Preserva ícones SVG; só troca o label de texto (Ouvir → Tocando…).
  chatBody.addEventListener('click', async (e) => {
    // Suggestion chip (empty state) → injeta texto e envia
    const chip = e.target.closest('.suggestion-chip');
    if (chip) {
      const sugg = chip.dataset.suggestion || chip.textContent.trim();
      if (sugg) {
        input.value = sugg;
        input.focus();
        enviarMensagem();
      }
      return;
    }

    const btn = e.target.closest('.btn-listen');
    if (!btn) return;
    if (btn.disabled) return;
    const texto = btn.dataset.text || btn.closest('.message')?.querySelector('.msg-bubble')?.innerText || '';
    if (!texto) return;
    stopAllAudio();
    btn.disabled = true;
    btn.classList.add('playing');
    const label = btn.querySelector('.btn-listen-label');
    const originalLabel = label ? label.textContent : null;
    if (label) label.textContent = 'Tocando…';
    try {
      await playTTS(texto);
    } finally {
      btn.disabled = false;
      btn.classList.remove('playing');
      if (label && originalLabel !== null) label.textContent = originalLabel;
    }
  });
  input.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      enviarMensagem();
    }
  });
  input.addEventListener('input', () => {
    input.style.height = 'auto';
    input.style.height = Math.min(input.scrollHeight, 120) + 'px';
  });

  // ───────────── Modo chamada (TV): standby + kickoff + drawer ─────────────
  const callRoot    = document.getElementById('aula-call');
  const btnIniciar  = document.getElementById('btn-iniciar-aula');
  const chatFab     = document.getElementById('chat-fab');
  const chatDrawer  = document.getElementById('chat-drawer');
  const drawerClose = document.getElementById('chat-drawer-close');

  /**
   * Envia um texto e faz o Kevin FALAR a resposta (TTS), como no fluxo de
   * áudio. Funciona em modo demo (resposta local) e em modo normal (backend
   * síncrono). O TTS é opcional: se não houver chave configurada, o endpoint
   * falha e seguimos só com o texto.
   */
  async function sendTextAndSpeak(texto) {
    if (liveAtivo()) {
      appendMessage('user', texto);
      window.KevinLive.enviarTexto(texto);
      return;
    }
    appendMessage('user', texto);
    if (kevinChat) kevinChat.onUserMessage(texto);
    showTyping();

    let resp = null;
    try {
      if (window.KEVIN_DEMO_MODE) {
        await new Promise((r) => setTimeout(r, 1300 + Math.random() * 700));
        resp = demoReply(texto);
      } else {
        state.isSending = true;
        const turno = state.turno;
        const data = await pgEnviarTeacher(texto);
        state.isSending = false;
        hideTyping();
        if (await pgResponder(data, turno)) return;
      }
    } catch (err) {
      console.error('[Chat] sendTextAndSpeak:', err);
    }
    state.isSending = false;

    hideTyping();
    if (!resp) {
      appendMessage('assistant', 'Ops, tive um problema pra começar. Tenta o microfone!');
      if (kevinChat) kevinChat.onError();
      return;
    }
    appendMessage('assistant', resp);
    if (kevinChat) kevinChat.onAssistantMessage(resp);
    try { await playTTS(resp); } catch (e) { /* TTS é opcional */ }
  }

  /**
   * Clique em "Iniciar aula": destrava o áudio (gesture), toca a entrada e
   * dispara o kickoff. Sem o Open class gravado (D58): a abertura é a resposta
   * da IA ao kickoff, com a voz do Kevin, e ele espera a turma responder.
   */
  async function iniciarAula() {
    if (!callRoot || callRoot.dataset.state === 'live') return;
    // Esse clique é o user gesture — destrava o AudioContext pro TTS tocar sozinho.
    if (kevinChat && kevinChat.unlockAudio) {
      try { await kevinChat.unlockAudio(); } catch (e) {/* já logado */}
    }
    callRoot.dataset.state = 'live';
    // Ao vivo: a conexão com a OpenAI abre em paralelo com a animação de entrada.
    const conexaoLive = iniciarLive();
    // Vídeo de entrada ("abre a cortina" e revela o Kevin) antes do kickoff.
    // Teto de 8s: se o vídeo não terminar, a Promise do motor nunca resolve.
    if (kevinChat && kevinChat.playEntrada) {
      try {
        await Promise.race([kevinChat.playEntrada(), new Promise((r) => setTimeout(r, 8000))]);
      } catch (e) {/* segue sem a entrada animada */}
    }
    await conexaoLive;
    // Página recarregada no meio da aula: restaura o quadro.
    if (pg.estado.quadro) pgMostrarNoQuadro(pg.estado.quadro);
    const kickoff = window.KEVIN_KICKOFF || 'Olá Kevin, o que vamos fazer hoje? Por onde começamos?';
    sendTextAndSpeak(kickoff);
  }

  function toggleDrawer(force) {
    if (!chatDrawer) return;
    const open = (force !== undefined) ? force : !chatDrawer.classList.contains('open');
    chatDrawer.classList.toggle('open', open);
    chatDrawer.setAttribute('aria-hidden', open ? 'false' : 'true');
    if (chatFab) chatFab.setAttribute('aria-expanded', open ? 'true' : 'false');
    if (callRoot) callRoot.classList.toggle('drawer-open', open);
    if (open) { chatBody.scrollTop = chatBody.scrollHeight; input.focus(); }
  }

  if (btnIniciar) btnIniciar.addEventListener('click', iniciarAula);
  if (chatFab) chatFab.addEventListener('click', () => toggleDrawer());
  if (drawerClose) drawerClose.addEventListener('click', () => toggleDrawer(false));
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && chatDrawer && chatDrawer.classList.contains('open')) {
      toggleDrawer(false);
    }
  });

  // ── Modal de conclusão (Demanda 11) ──
  const btnAbrirConcluir = document.getElementById('btn-abrir-concluir');
  const modalConcluir = document.getElementById('modal-concluir');
  const modalConcluirClose = document.getElementById('modal-concluir-close');
  const modalConcluirCancelar = document.getElementById('modal-concluir-cancelar');
  function toggleModalConcluir(abrir) {
    if (!modalConcluir) return;
    modalConcluir.hidden = !abrir;
  }
  if (btnAbrirConcluir) btnAbrirConcluir.addEventListener('click', () => toggleModalConcluir(true));
  if (modalConcluirClose) modalConcluirClose.addEventListener('click', () => toggleModalConcluir(false));
  if (modalConcluirCancelar) modalConcluirCancelar.addEventListener('click', () => toggleModalConcluir(false));
  if (modalConcluir) {
    modalConcluir.addEventListener('click', (e) => { if (e.target === modalConcluir) toggleModalConcluir(false); });
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && !modalConcluir.hidden) toggleModalConcluir(false);
    });

    // Despedida: com a aula em andamento, o Kevin se despede com a própria
    // voz (TTS, D58) antes de a página sair. Aula nem iniciada = envia direto.
    // Teto de 8s: o professor está esperando a tela fechar.
    const formConcluir = modalConcluir.querySelector('form');
    let despedindo = false;
    if (formConcluir) {
      formConcluir.addEventListener('submit', async (e) => {
        const aoVivo = callRoot && callRoot.dataset.state === 'live';
        if (despedindo || !aoVivo || !kevinChat || window.KEVIN_DEMO_MODE) return;
        e.preventDefault();
        despedindo = true;
        toggleModalConcluir(false);
        state.liveMode = false;
        stopRecording();
        if (pg.musicaTocando) pgFinalizarMusica(null);
        try {
          await Promise.race([playTTS(PG_DESPEDIDA), new Promise((r) => setTimeout(r, 8000))]);
        } catch (err) { /* sai mesmo assim */ }
        formConcluir.submit();
      });
    }
  }

  // ── Botão de listening (atividade de escuta) ──
  // Toggle simples: toca/para o áudio de listening. Sem ukulele, sem lipsync —
  // é a turma escutando um áudio de compreensão.
  const btnListening = document.getElementById('btn-listening');
  if (btnListening && kevinChat) {
    btnListening.addEventListener('click', async () => {
      const tocando = btnListening.dataset.playing === 'true';
      if (tocando) {
        if (kevinChat.stopListening) kevinChat.stopListening();
        btnListening.dataset.playing = 'false';
      } else {
        if (kevinChat.playListening) await kevinChat.playListening(window.KEVIN_LISTENING_URL);
        btnListening.dataset.playing = 'true';
      }
    });
  }

  // ───────────── Recursos do Kevin (Demanda 20 + Épico A) ─────────────
  // Nasceram no Playground (sessão sem aula: o Kevin pergunta o tema e conduz
  // a partir da resposta do professor) e valem também na aula estruturada
  // (D60). Ações por tool calling (D51), eventos da sala, modos e música.

  /** Estilo de voz do TTS: sussurro enquanto o Everybody Whisper estiver ativo. */
  function pgEstiloVoz() {
    return (RECURSOS && pg.estado.whisper) ? { estilo: 'sussurro' } : {};
  }

  function pgMostrarContexto(texto) {
    const el = document.getElementById('pg-contexto');
    if (!el || !texto) return;
    el.textContent = texto.length > 60 ? texto.slice(0, 59) + '…' : texto;
    el.hidden = false;
  }

  /**
   * Envia a fala do Teacher. A 1ª resposta vira o contexto da sessão (D49).
   *
   * Sem Open class aqui, de propósito (D54): as sequências do motor são MP3
   * gravados com OUTRA voz. No Playground o Kevin só fala pela ElevenLabs.
   */
  async function pgEnviarTeacher(texto) {
    if (!pg.temContexto) {
      pg.temContexto = true;
      pgMostrarContexto(texto);
    }
    return enviarMensagemSync(texto);
  }

  /**
   * Fato da sala para o Kevin ("a música terminou", "o Teacher ligou o
   * Whisper"): vai como evento, sem bolha de usuário, e a resposta é tratada
   * como qualquer outra. Espera a vez: não corta a resposta em andamento.
   */
  async function enviarEvento(texto) {
    if (!RECURSOS || window.KEVIN_DEMO_MODE) return;
    if (liveAtivo()) { window.KevinLive.enviarEvento(texto); return; }
    await pgEsperarVez();
    // Ao vivo gravando: descarta o trecho (o professor apertou um botão) e
    // não deixa o mic gravar a própria resposta do Kevin.
    const reabrirAoVivo = state.liveMode;
    if (state.isRecording) {
      state.isSending = true;
      if (state.mediaRecorder) state.mediaRecorder._hasSpeech = false;
      stopRecording();
    }
    state.isSending = true;
    showTyping();
    const turno = state.turno;
    try {
      const r = await fetch(cfg.urls.mensagemSync, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'X-CSRFToken': getCookie('csrftoken') },
        body: JSON.stringify({ conteudo: texto, tipo: 'evento' }),
      });
      if (!r.ok) throw new Error('HTTP ' + r.status);
      const data = await r.json();
      hideTyping();
      await pgResponder(data, turno);
    } catch (err) {
      console.error('[Playground] evento:', err);
      hideTyping();
      if (kevinChat) kevinChat.onError();
    } finally {
      state.isSending = false;
      if (reabrirAoVivo && state.liveMode && !state.isRecording) {
        setMicBtnState('live');
        setTimeout(() => { if (state.liveMode && !state.isRecording) startRecording(); }, 400);
      }
    }
  }

  /**
   * Um caminho só para a resposta do Kevin no Playground (voz, texto e
   * evento): ações de antes da fala → fala (TTS) → ações de depois.
   * Devolve false se não veio nada para falar nem fazer.
   */
  async function pgResponder(data, turno) {
    // Alguém começou a falar depois do pedido: o Kevin escuta, não responde.
    if (turno !== state.turno) return true;
    const resposta = data && data.resposta;
    const texto = resposta && resposta.conteudo;
    const acoes = (resposta && resposta.acoes) || [];
    if (!texto && !acoes.length) return false;
    pg.respondendo = true;
    try {
      if (texto) appendMessage('assistant', texto);
      if (kevinChat) kevinChat.onAssistantMessage(texto || '');
      await pgExecutarAntes(acoes);
      // Encerrar no meio (ex.: durante o celebrate): não corta a despedida.
      if (texto && !pg.encerrando && turno === state.turno) await playTTS(texto);
    } finally {
      pg.respondendo = false;
    }
    if (!pg.encerrando) pgExecutarDepois(acoes);
    return true;
  }

  /** Espera o Kevin terminar o turno atual (requisição, ações e fala). Teto de 60s. */
  async function pgEsperarVez() {
    const limite = Date.now() + 60000;
    while ((state.isSending || pg.respondendo || state.currentTtsBlobUrl) && Date.now() < limite) {
      await new Promise((r) => setTimeout(r, 250));
    }
  }

  // Ordem FIXA, independente da ordem em que a IA chamou as ferramentas.
  const PG_ORDEM_ANTES = ['whisper', 'so_ingles', 'cenario', 'pay_attention', 'celebrar', 'quadro'];

  async function pgExecutarAntes(acoes) {
    for (const tipo of PG_ORDEM_ANTES) {
      for (const acao of acoes.filter((a) => a.tipo === tipo)) {
        try { await pgExecutar(acao); } catch (e) { console.warn('[Playground] ação', acao, e); }
      }
    }
  }

  function pgExecutarDepois(acoes) {
    const musica = acoes.find((a) => a.tipo === 'musica');
    if (musica) pgTocarMusica(musica.url || '', musica.nome || '');
  }

  async function pgExecutar(acao) {
    switch (acao.tipo) {
      case 'whisper':
        pgAplicarModo('whisper', !!acao.ativo);
        break;
      case 'so_ingles':
        pgAplicarModo('so_ingles', !!acao.ativo);
        break;
      case 'cenario':
        await pgTrocarCenario(acao.cenario);
        break;
      case 'pay_attention':
        // Só o gesto (aceno), em silêncio: no Playground as falas gravadas do
        // motor estão desligadas (hiVoiceUrls vazio, D54). A frase de atenção
        // é o texto da resposta, falado em seguida pela ElevenLabs.
        if (kevinChat && kevinChat.waveHello) await kevinChat.waveHello();
        break;
      case 'celebrar':
        await celebrarSeNecessario(true);
        break;
      case 'quadro':
        pgMostrarNoQuadro(acao.texto || '');
        // Palavra nova no quadro = o Repetir vale por 2 min (D59).
        if (acao.texto) pgArmarRepetir(REPETIR_JANELA_S);
        break;
    }
  }

  // ── Botão Repetir (Demanda 24, D59) ──
  // Só fica ativo nos 2 minutos depois de uma palavra nova; o servidor valida
  // a janela de novo e recusa (409) se passou. A IA conduz a reintrodução.
  const REPETIR_JANELA_S = 120;
  const btnRepetir = document.getElementById('btn-repetir');
  let repetirTimer = null;

  function pgArmarRepetir(segundos) {
    if (!btnRepetir) return;
    if (repetirTimer) { clearTimeout(repetirTimer); repetirTimer = null; }
    if (!segundos || segundos <= 0 || window.KEVIN_DEMO_MODE) {
      btnRepetir.disabled = true;
      return;
    }
    btnRepetir.disabled = false;
    repetirTimer = setTimeout(() => { btnRepetir.disabled = true; repetirTimer = null; }, segundos * 1000);
  }

  async function pgRepetir() {
    if (!btnRepetir || btnRepetir.disabled || window.KEVIN_DEMO_MODE) return;
    if (kevinChat && kevinChat.unlockAudio) kevinChat.unlockAudio().catch(() => {});
    if (liveAtivo()) {
      // Ao vivo: o servidor só valida a janela e devolve a palavra (D59); quem
      // fala é o modelo realtime, a partir do evento.
      try {
        const r = await fetch(cfg.urls.repetir, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', 'X-CSRFToken': getCookie('csrftoken') },
          body: JSON.stringify({ apenas_palavra: true }),
        });
        if (r.status === 409) { pgArmarRepetir(0); return; }
        if (!r.ok) throw new Error('HTTP ' + r.status);
        window.KevinLive.enviarEvento((await r.json()).evento);
      } catch (err) { console.error('[Repetir ao vivo]', err); }
      return;
    }
    await pgEsperarVez();
    const reabrirAoVivo = state.liveMode;
    if (state.isRecording) {
      state.isSending = true;
      if (state.mediaRecorder) state.mediaRecorder._hasSpeech = false;
      stopRecording();
    }
    state.isSending = true;
    showTyping();
    const turno = state.turno;
    try {
      const r = await fetch(cfg.urls.repetir, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'X-CSRFToken': getCookie('csrftoken') },
      });
      if (r.status === 409) { pgArmarRepetir(0); hideTyping(); return; }
      if (!r.ok) throw new Error('HTTP ' + r.status);
      const data = await r.json();
      hideTyping();
      await pgResponder(data, turno);
    } catch (err) {
      console.error('[Repetir]', err);
      hideTyping();
      if (kevinChat) kevinChat.onError();
    } finally {
      state.isSending = false;
      if (reabrirAoVivo && state.liveMode && !state.isRecording) {
        setMicBtnState('live');
        setTimeout(() => { if (state.liveMode && !state.isRecording) startRecording(); }, 400);
      }
    }
  }

  /** Liga/desliga o overlay e o botão de um modo (Whisper / Só inglês). */
  function pgAplicarModo(chave, ativo) {
    pg.estado[chave] = ativo;
    if (callRoot) {
      callRoot.dataset[chave === 'whisper' ? 'whisper' : 'soIngles'] = ativo ? 'on' : 'off';
    }
    const btn = document.getElementById(chave === 'whisper' ? 'btn-whisper' : 'btn-so-ingles');
    if (btn) btn.setAttribute('aria-pressed', ativo ? 'true' : 'false');
  }

  async function pgTrocarCenario(chave) {
    const url = window.KEVIN_BACKGROUNDS && window.KEVIN_BACKGROUNDS[chave];
    if (!url || chave === pg.estado.cenarioNaTela) return;
    const puppet = kevinChat && kevinChat.getPuppet && kevinChat.getPuppet();
    if (!puppet || !puppet.setBackground) return;
    pg.estado.cenarioNaTela = chave;
    // Teto de 5s: se o vídeo de transição falhar (404, autoplay), a Promise do
    // motor nunca resolve — e a fala do Kevin ficaria presa esperando.
    await Promise.race([
      puppet.setBackground(url),
      new Promise((r) => setTimeout(r, 5000)),
    ]);
  }

  /**
   * Palavra no quadro. O motor só renderiza item FORA da lista se o quadro já
   * estiver ativo; enquanto ele entra, guarda só o id e procura na lista — e
   * a palavra não aparece. Por isso o item entra na lista antes. Palavra que
   * já tem imagem (KEVIN_VOCABULARIO) usa o item existente.
   */
  function pgMostrarNoQuadro(texto) {
    const puppet = kevinChat && kevinChat.getPuppet && kevinChat.getPuppet();
    if (!puppet || !puppet.showTeachingVocabulary) return;
    if (texto === pg.estado.quadroNaTela) return;
    pg.estado.quadroNaTela = texto;
    if (!texto) {
      puppet.hideTeachingVocabulary();
      return;
    }
    const itens = puppet.getVocabularyItems();
    const alvo = texto.trim().toLowerCase();
    let item = itens.find((i) => (i.words || '').toLowerCase() === alvo);
    if (!item) {
      item = { id: 'pg-' + alvo.replace(/[^a-z0-9]+/g, '-'), words: texto.trim() };
      puppet.setVocabularyItems(itens.filter((i) => i.id !== item.id).concat([item]));
    }
    puppet.showTeachingVocabulary(item.id);
  }

  // ── Música ──
  // playMusica() toca a faixa no MESMO <audio> do TTS. Por isso o modo ao
  // vivo pausa enquanto a música toca (senão o mic grava a música e a
  // próxima resposta do Kevin corta a faixa), e no fim o Kevin é avisado.
  const btnMusicaPg = document.getElementById('btn-musica-pg');
  const btnMusicaPgLabel = document.getElementById('btn-musica-pg-label');

  function pgMarcarMusica(tocando) {
    pg.musicaTocando = tocando;
    if (btnMusicaPg) btnMusicaPg.dataset.playing = tocando ? 'true' : 'false';
    if (btnMusicaPgLabel) btnMusicaPgLabel.textContent = tocando ? 'Parar' : 'Música';
  }

  async function pgTocarMusica(url, nome) {
    if (!kevinChat || !kevinChat.playMusica) return;
    pg.liveAntesDaMusica = state.liveMode;
    if (state.liveMode) toggleLiveMode();  // desliga: stopRecording + stopAllAudio
    const audioEl = kevinChat.getAudioElement && kevinChat.getAudioElement();
    if (audioEl) audioEl.volume = 1;
    pg.musicaUrl = url;
    pgMarcarMusica(true);
    await kevinChat.playMusica(url);
    if (url && audioEl) {
      pg.onMusicaEnded = () => {
        // O <audio> é compartilhado: só conta o fim se ainda for a música.
        if (pg.musicaTocando && audioEl.src === pg.musicaUrl) pgFinalizarMusica('A música terminou.');
      };
      audioEl.addEventListener('ended', pg.onMusicaEnded, { once: true });
    }
  }

  /** Encerra a música. `evento` avisa o Kevin para retomar o tema; null = silêncio. */
  async function pgFinalizarMusica(evento) {
    if (!pg.musicaTocando) return;
    const audioEl = kevinChat && kevinChat.getAudioElement && kevinChat.getAudioElement();
    if (audioEl && pg.onMusicaEnded) audioEl.removeEventListener('ended', pg.onMusicaEnded);
    pg.onMusicaEnded = null;
    pgMarcarMusica(false);
    if (kevinChat && kevinChat.stopMusica) kevinChat.stopMusica();
    const reabrir = pg.liveAntesDaMusica;
    pg.liveAntesDaMusica = false;
    // O evento primeiro (o Kevin responde e fala); o ao vivo só reabre depois,
    // para o mic não gravar a fala dele.
    if (evento) await enviarEvento(evento);
    if (reabrir && !state.liveMode) toggleLiveMode();
  }

  /** O professor vai falar/digitar: música em andamento para, sem evento. */
  function pgAntesDeInteragir() {
    if (RECURSOS && pg.musicaTocando) pgFinalizarMusica(null);
  }

  // ── Início, botões e encerramento ──
  const btnIniciarPg = document.getElementById('btn-iniciar-playground');
  const PG_DESPEDIDA = 'Bye bye, kids! See you next time!';

  /** "Começar": destrava o áudio, toca a entrada e fala a abertura fixa (D53). */
  async function iniciarPlayground() {
    if (!callRoot || callRoot.dataset.state === 'live') return;
    if (kevinChat && kevinChat.unlockAudio) {
      try { await kevinChat.unlockAudio(); } catch (e) {/* já logado */}
    }
    callRoot.dataset.state = 'live';
    const abertura = pg.temContexto ? '' : (window.KEVIN_ABERTURA || '');
    const conexaoLive = iniciarLive();
    // A voz da abertura é pedida JÁ, em paralelo com a animação de entrada:
    // quando a cortina abre, o áudio está pronto e o Kevin fala na hora.
    const audioAbertura = (abertura && !LIVE_CFG) ? buscarTTS(abertura).catch(() => null) : null;
    if (kevinChat && kevinChat.playEntrada) {
      // Teto de 8s: se o vídeo de entrada não terminar (falha de rede/decodificação),
      // a Promise do motor nunca resolve e a abertura nunca seria falada.
      try {
        await Promise.race([kevinChat.playEntrada(), new Promise((r) => setTimeout(r, 8000))]);
      } catch (e) {/* segue sem a entrada animada */}
    }
    await conexaoLive;
    // Veio do botão Roteiro: o Kevin abre o warm up.
    if (pg.estado.roteiro && new URLSearchParams(window.location.search).get('roteiro') === '1' && liveAtivo()) {
      if (pg.estado.quadro) pgMostrarNoQuadro(pg.estado.quadro);
      enviarEvento(ROTEIRO_LIGADO);
      return;
    }
    // Página recarregada no meio da sessão: restaura o quadro e não repete a abertura.
    if (pg.temContexto) {
      if (pg.estado.quadro) pgMostrarNoQuadro(pg.estado.quadro);
      return;
    }
    if (abertura && liveAtivo()) {
      window.KevinLive.dizer(abertura);
    } else if (abertura) {
      try { await playTTS(abertura, audioAbertura); } catch (e) { /* TTS é opcional */ }
    }
  }

  /** Botões Whisper / Só inglês: grava o estado, mostra o overlay e avisa o Kevin. */
  async function pgAlternarModo(chave) {
    const ativo = !pg.estado[chave];
    pgAplicarModo(chave, ativo);
    if (!window.KEVIN_DEMO_MODE) {
      try {
        const r = await fetch(cfg.urls.estado, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json', 'X-CSRFToken': getCookie('csrftoken') },
          body: JSON.stringify({ [chave]: ativo }),
        });
        if (!r.ok) throw new Error('HTTP ' + r.status);
      } catch (err) {
        console.error('[Playground] estado:', err);
        pgAplicarModo(chave, !ativo);  // não salvou: desfaz na tela
        return;
      }
    }
    const nome = chave === 'whisper' ? 'o Everybody Whisper' : 'o No Portuguese Allowed';
    enviarEvento(`O professor ${ativo ? 'ativou' : 'desativou'} ${nome} pelo botão.`);
  }

  // O Roteiro roda sempre no GPT Live com a voz do Kevin (pedido do Paulo, 09/12/2026).
  const ROTEIRO_URL = '?live=1&voz=kevin&roteiro=1';
  const noGptLive = () => !!(LIVE_CFG && LIVE_CFG.motor === 'openai');
  const ROTEIRO_LIGADO = 'O professor ligou o Roteiro. Conduza a aula pelo método da Bebelingue, começando pelo warm up.';

  /** Botão Roteiro (só no Playground): liga o método dos modelos de aula da Bebelingue no prompt. */
  async function pgAlternarRoteiro(btn) {
    const ativo = !pg.estado.roteiro;
    try {
      const r = await fetch(cfg.urls.estado, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json', 'X-CSRFToken': getCookie('csrftoken') },
        body: JSON.stringify({ roteiro: ativo }),
      });
      if (!r.ok) throw new Error('HTTP ' + r.status);
      if (liveAtivo()) await window.KevinLive.atualizarInstrucoes();
    } catch (err) {
      console.error('[Playground] roteiro:', err);
      return;
    }
    if (ativo && !noGptLive()) {  // recarrega no GPT Live; o Kevin começa o roteiro ao reconectar
      window.location.search = ROTEIRO_URL;
      return;
    }
    pg.estado.roteiro = ativo;
    btn.setAttribute('aria-pressed', ativo ? 'true' : 'false');
    enviarEvento(ativo ? ROTEIRO_LIGADO : 'O professor desligou o Roteiro. Volte a conduzir o Playground como antes.');
  }

  const modalMusicas = document.getElementById('modal-musicas');
  function pgToggleModalMusicas(abrir) {
    if (modalMusicas) modalMusicas.hidden = !abrir;
  }

  if (RECURSOS) {
    pg.estado.cenarioNaTela = pg.estado.cenario || window.KEVIN_BACKGROUND;

    // Repetir: no load, o servidor diz quanto da janela ainda vale. Sem IA
    // (demo) o botão some.
    if (btnRepetir) {
      if (window.KEVIN_DEMO_MODE) btnRepetir.closest('.call-btn-wrap').hidden = true;
      else pgArmarRepetir(Number(pg.estado.repetir_restante) || 0);
      btnRepetir.addEventListener('click', pgRepetir);
    }

    // Atenção: o Kevin chama a turma com a própria voz (ElevenLabs), via IA.
    // Sem IA (demo), fica só o gesto.
    const btnAtencao = document.getElementById('btn-pay-attention');
    if (btnAtencao) btnAtencao.addEventListener('click', acaoAtencao);

    const btnWhisper = document.getElementById('btn-whisper');
    if (btnWhisper) btnWhisper.addEventListener('click', () => pgAlternarModo('whisper'));
    const btnSoIngles = document.getElementById('btn-so-ingles');
    if (btnSoIngles) btnSoIngles.addEventListener('click', () => pgAlternarModo('so_ingles'));
    const btnRoteiro = document.getElementById('btn-roteiro');
    if (btnRoteiro) {
      if (window.KEVIN_DEMO_MODE) btnRoteiro.closest('.call-btn-wrap').hidden = true;
      else btnRoteiro.addEventListener('click', () => pgAlternarRoteiro(btnRoteiro));
    }

    if (btnMusicaPg) {
      btnMusicaPg.addEventListener('click', () => {
        if (pg.musicaTocando) pgFinalizarMusica('O professor parou a música.');
        else pgToggleModalMusicas(true);
      });
    }
    if (modalMusicas) {
      modalMusicas.addEventListener('click', (e) => {
        if (e.target === modalMusicas || e.target.closest('#modal-musicas-close')) {
          pgToggleModalMusicas(false);
          return;
        }
        const opcao = e.target.closest('.pg-musica-opcao');
        if (!opcao) return;
        pgToggleModalMusicas(false);
        const nome = opcao.dataset.nome || '';
        if (opcao.dataset.aula === '1') {
          // Música desta aula (D61): toca direto, sem passar pela IA. Ao
          // terminar, o evento "A música terminou." devolve a vez ao Kevin.
          pgTocarMusica(window.KEVIN_MUSICA_URL || '', nome);
          return;
        }
        if (window.KEVIN_DEMO_MODE) {
          // Sem IA: toca direto, sem o Kevin anunciar.
          const musica = (window.KEVIN_MUSICAS || []).find((m) => m.nome === nome);
          pgTocarMusica(musica ? musica.url : '', nome);
          return;
        }
        enviarEvento(nome
          ? `O professor escolheu a música "${nome}".`
          : 'O professor vai cantar uma música com a turma; acompanhe só com o ukulele.');
      });
      document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape' && !modalMusicas.hidden) pgToggleModalMusicas(false);
      });
    }
  }

  // ── Exclusivo da sessão de Playground: Começar (abertura fixa) e Encerrar ──
  if (MODO_PLAYGROUND) {
    if (btnIniciarPg) btnIniciarPg.addEventListener('click', iniciarPlayground);

    const btnEncerrar = document.getElementById('btn-encerrar-playground');
    let encerrando = false;
    if (btnEncerrar) {
      btnEncerrar.addEventListener('click', async () => {
        if (encerrando) return;
        encerrando = true;
        pg.encerrando = true;
        state.liveMode = false;
        stopRecording();
        stopAllAudio();
        if (pg.musicaTocando) pgFinalizarMusica(null);
        const aoVivo = callRoot && callRoot.dataset.state === 'live';
        if (aoVivo && !window.KEVIN_DEMO_MODE) {
          // Despedida com a voz do Kevin (ElevenLabs), não o "bye" gravado (D54).
          // Teto de 8s: o professor está esperando a tela fechar.
          try {
            await Promise.race([playTTS(PG_DESPEDIDA), new Promise((r) => setTimeout(r, 8000))]);
          } catch (err) { /* sai mesmo assim */ }
        }
        window.location.href = cfg.urls.sair;
      });
    }
  }

  /** Atenção: o Kevin acena e chama a turma com a própria voz, via IA (sem IA, só o gesto). */
  function acaoAtencao() {
    if (kevinChat && kevinChat.unlockAudio) kevinChat.unlockAudio().catch(() => {});
    if (window.KEVIN_DEMO_MODE) {
      if (kevinChat && kevinChat.waveHello) kevinChat.waveHello();
      return;
    }
    enviarEvento('O professor apertou o botão Atenção: use pay_attention e chame a atenção da turma, numa frase curta e animada.');
  }

  // ───────────── Falar por push-to-talk (D62) ─────────────
  // Usado pelo celular e, ao vivo, pelo botão Falar do telão. Microfone
  // fechado: abre quando o professor aperta e fecha quando solta.

  function aulaIniciada() {
    return !!callRoot && callRoot.dataset.state === 'live';
  }

  function falarInicio() {
    if (!aulaIniciada()) return;
    pgAntesDeInteragir();
    if (liveAtivo()) {
      window.KevinLive.falarInicio();
      setMicBtnState('recording');
      return;
    }
    if (state.liveMode) {         // mãos livres ligado: o botão manda mais
      state.liveMode = false;
      stopRecording();
    }
    interromperKevin();
    startRecording({ ptt: true });
  }

  function falarFim() {
    if (liveAtivo()) {
      window.KevinLive.falarFim();
      setMicBtnState('idle');
      return;
    }
    pararGravacaoPtt();
  }

  // ───────────── Modo ao vivo (teste) ─────────────
  let liveIniciando = null;

  /** Abre a sessão realtime (só com ?live=1). Falhou: segue no modo tradicional. */
  function iniciarLive() {
    if (!LIVE_CFG || !window.KevinLive) return Promise.resolve(false);
    if (liveIniciando) return liveIniciando;
    window.KevinLive.conectar({
      cfg: LIVE_CFG,
      urls: cfg.urls,
      csrf: () => getCookie('csrftoken'),
      kevin: () => kevinChat,
      appendMessage,
      executarAntes: pgExecutarAntes,
      executarDepois: pgExecutarDepois,
      marcarFimFala,
      marcarEtapa,
      registrarPrimeiroAudio,
    });
    const selo = document.getElementById('live-selo');
    liveIniciando = window.KevinLive.iniciar().then((ok) => {
      if (selo) {
        selo.hidden = false;
        selo.textContent = ok
          ? `AO VIVO (teste) · voz ${LIVE_CFG.voz === 'kevin' ? 'do Kevin' : 'OpenAI'}`
          : 'Ao vivo falhou: modo normal';
        selo.dataset.ok = ok ? 'true' : 'false';
      }
      return ok;
    });
    return liveIniciando;
  }

  // ───────────── Controle pelo celular (D62) ─────────────
  // O telão publica o próprio estado e executa os comandos que o celular põe
  // na fila do servidor. Polling: sem Redis/Channels em produção, e o gunicorn
  // é síncrono (conexão longa prenderia um worker).
  const ctl = {
    ativo: false,
    ultimoId: null,        // null = ainda não sincronizou (não reexecuta fila antiga)
    timer: null,
    celularConectado: false,
    executando: Promise.resolve(),
  };
  const modalCelular = document.getElementById('modal-celular');
  const btnCelular = document.getElementById('btn-celular');

  function faseTelao() {
    const audioEl = kevinChat && kevinChat.getAudioElement && kevinChat.getAudioElement();
    if (pg.musicaTocando) return 'musica';
    if (liveAtivo()) return window.KevinLive.fase();
    if (state.isRecording || state.abrindoMic) return 'gravando';
    if (audioEl && !audioEl.paused && state.currentTtsBlobUrl) return 'falando';
    if (state.isSending || pg.respondendo) return 'pensando';
    return 'ocioso';
  }

  // Para o console e o benchmark: em que fase o telão está agora.
  window.__kevinFase = () => faseTelao();

  function estadoTelao() {
    return {
      fase: faseTelao(),
      iniciado: aulaIniciada(),
      repetir: !!(btnRepetir && !btnRepetir.disabled),
      whisper: !!pg.estado.whisper,
      so_ingles: !!pg.estado.so_ingles,
      modo: liveAtivo() ? 'live' : 'tradicional',
    };
  }

  const COMANDOS_TELAO = {
    iniciar: () => (MODO_PLAYGROUND ? iniciarPlayground() : iniciarAula()),
    falar_inicio: falarInicio,
    falar_fim: falarFim,
    atencao: acaoAtencao,
    repetir: pgRepetir,
    whisper: () => pgAlternarModo('whisper'),
    so_ingles: () => pgAlternarModo('so_ingles'),
    parar: () => {
      if (liveAtivo()) window.KevinLive.interromper();
      stopAllAudio();
      if (pg.musicaTocando) pgFinalizarMusica(null);
    },
  };

  function executarComando(comando) {
    const fn = COMANDOS_TELAO[comando.tipo];
    if (!fn) return;
    // Em ordem, mas sem esperar o Kevin terminar de falar: falar_fim precisa
    // valer logo depois de falar_inicio.
    ctl.executando = ctl.executando.then(() => {
      try { fn(); } catch (e) { console.error('[Controle] comando', comando, e); }
    });
  }

  async function sincronizarControle() {
    ctl.timer = null;
    try {
      const r = await fetch(cfg.urls.controleSync, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'X-CSRFToken': getCookie('csrftoken') },
        body: JSON.stringify({ apos: ctl.ultimoId || 0, estado: estadoTelao() }),
      });
      if (!r.ok) throw new Error('HTTP ' + r.status);
      const dados = await r.json();
      if (dados.ativo === false) { ctl.ativo = false; return; }  // ainda sem QR
      const comandos = dados.comandos || [];
      if (ctl.ultimoId === null) {
        // 1ª busca depois de carregar a página: o que já estava na fila é velho.
        ctl.ultimoId = comandos.reduce((m, c) => Math.max(m, c.id), 0);
      } else {
        comandos.forEach((c) => { ctl.ultimoId = Math.max(ctl.ultimoId, c.id); executarComando(c); });
      }
      atualizarStatusCelular(!!dados.celular_conectado);
    } catch (err) {
      console.warn('[Controle] sync:', err);
    }
    if (ctl.ativo) {
      const rapido = ctl.celularConectado || (modalCelular && !modalCelular.hidden);
      ctl.timer = setTimeout(sincronizarControle, rapido ? 350 : 1500);
    }
  }

  function ligarControle() {
    ctl.ativo = true;
    if (!ctl.timer) sincronizarControle();
  }

  function atualizarStatusCelular(conectado) {
    const mudou = conectado !== ctl.celularConectado;
    ctl.celularConectado = conectado;
    const status = document.getElementById('modal-celular-status');
    if (status) {
      status.dataset.conectado = conectado ? 'true' : 'false';
      status.textContent = conectado ? 'Celular conectado' : 'Aguardando o celular ler o QR…';
    }
    if (btnCelular) btnCelular.setAttribute('aria-pressed', conectado ? 'true' : 'false');
    if (mudou && conectado && kevinChat) kevinChat.setStatus('idle', 'Celular conectado', 2500);
    // Conectou com o modal aberto: fecha sozinho para liberar a tela.
    if (mudou && conectado && modalCelular && !modalCelular.hidden) {
      setTimeout(() => { modalCelular.hidden = true; }, 1200);
    }
  }

  async function gerarQrCelular() {
    const qr = document.getElementById('modal-celular-qr');
    const link = document.getElementById('modal-celular-link');
    if (qr) qr.innerHTML = '<div class="modal-celular-carregando">Gerando…</div>';
    try {
      const r = await fetch(cfg.urls.controle, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'X-CSRFToken': getCookie('csrftoken') },
      });
      if (!r.ok) throw new Error('HTTP ' + r.status);
      const dados = await r.json();
      if (qr) qr.innerHTML = dados.qr_svg;
      if (link) { link.href = dados.url; link.textContent = dados.url; }
      ctl.ultimoId = 0;  // controle novo: fila vazia
      atualizarStatusCelular(false);
      ligarControle();
    } catch (err) {
      console.error('[Controle] QR:', err);
      if (qr) qr.innerHTML = '<div class="modal-celular-carregando">Não deu para gerar o QR. Tente de novo.</div>';
    }
  }

  if (modalCelular && cfg.urls.controle) {
    // Botão Celular da barra e o atalho da tela de espera (parear antes de começar).
    document.querySelectorAll('[data-abrir-celular]').forEach((el) => el.addEventListener('click', () => {
      // Este clique é o gesto do usuário que libera o áudio: depois dele, os
      // comandos do celular podem fazer o Kevin falar sem outro clique no telão.
      if (kevinChat && kevinChat.unlockAudio) kevinChat.unlockAudio().catch(() => {});
      modalCelular.hidden = false;
      if (!ctl.ativo || !document.getElementById('modal-celular-link').href) gerarQrCelular();
    }));
    modalCelular.addEventListener('click', (e) => {
      if (e.target === modalCelular || e.target.closest('#modal-celular-close')) modalCelular.hidden = true;
      if (e.target.closest('#modal-celular-novo')) gerarQrCelular();
    });
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && !modalCelular.hidden) modalCelular.hidden = true;
    });
  }
  // Página recarregada com um celular já pareado: retoma a busca (404 = sem QR, para).
  if (cfg.urls.controleSync && !window.KEVIN_DEMO_MODE) ligarControle();

  chatBody.scrollTop = chatBody.scrollHeight;
})();
