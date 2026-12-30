<script setup lang="ts">
import FormImage from '~/components/forms/formImage.vue'
import FormTitle from '~/components/forms/FormTitle.vue'
import FormMessage from '~/components/forms/formMessage.vue'

definePageMeta({ middleware: 'auth' })

const config = useRuntimeConfig()
const etapaAtual = ref(0)
const etapas = [FormImage, FormTitle, FormMessage]
const titulosEtapas = ['Escolha a imagem', 'Dados do card', 'Sua mensagem']

interface DadosDoCard {
    imageFile: File | null
    title: string
    date: string
    message: string
}

type DadosDaEtapa =
    | { imageFile: File }
    | { title: string; date: string }
    | { message: string }

const dadosCompletos = ref<DadosDoCard>({
    imageFile: null,
    title: '',
    date: '',
    message: ''
})

const processando = ref(false)
const erro = ref('')
const reservandoVaga = ref(true)
const reservaId = ref('')
let inicializacaoReserva: Promise<void> | undefined
let intervaloRenovacao: ReturnType<typeof setInterval> | undefined
let saindoDaPagina = false

function mensagemErroApi(error: unknown, fallback: string): string {
    if (typeof error === 'object' && error !== null && 'data' in error) {
        const data = error.data
        if (typeof data === 'object' && data !== null && 'message' in data && typeof data.message === 'string') {
            return data.message
        }
    }

    return error instanceof Error ? error.message : fallback
}

function statusErroApi(error: unknown): number | undefined {
    if (typeof error !== 'object' || error === null) {
        return undefined
    }

    if ('statusCode' in error && typeof error.statusCode === 'number') {
        return error.statusCode
    }

    if ('status' in error && typeof error.status === 'number') {
        return error.status
    }

    if ('data' in error && typeof error.data === 'object' && error.data !== null &&
        'statusCode' in error.data && typeof error.data.statusCode === 'number') {
        return error.data.statusCode
    }

    return undefined
}

function pararRenovacao() {
    if (intervaloRenovacao) {
        clearInterval(intervaloRenovacao)
        intervaloRenovacao = undefined
    }
}

async function reservarVaga() {
    reservandoVaga.value = true
    erro.value = ''

    try {
        const reserva = await $fetch<{ id: string }>('/api/cards/reservations', {
            method: 'POST',
        })

        if (saindoDaPagina) {
            await $fetch(`/api/cards/reservations/${reserva.id}`, { method: 'DELETE' })
            return
        }

        reservaId.value = reserva.id
        intervaloRenovacao = setInterval(() => {
            void renovarReserva()
        }, 5 * 60 * 1000)
    } catch (error: unknown) {
        erro.value = mensagemErroApi(error, 'Não foi possível reservar uma vaga para seu card.')
    } finally {
        reservandoVaga.value = false
    }
}

async function liberarReserva() {
    const id = reservaId.value
    if (!id) {
        return
    }

    pararRenovacao()
    await $fetch(`/api/cards/reservations/${id}`, { method: 'DELETE' })
    reservaId.value = ''
}

async function renovarReserva(): Promise<boolean> {
    const id = reservaId.value
    if (!id) {
        return false
    }

    try {
        await $fetch(`/api/cards/reservations/${id}`, { method: 'PATCH' })
        return true
    } catch (error: unknown) {
        erro.value = mensagemErroApi(error, 'Não foi possível confirmar sua vaga. Verifique sua conexão.')
        if (statusErroApi(error) === 410) {
            reservaId.value = ''
            pararRenovacao()
        }
        return false
    }
}

async function cancelarCriacao() {
    if (processando.value) {
        return
    }

    saindoDaPagina = true

    try {
        await inicializacaoReserva
        await liberarReserva()
    } catch (error: unknown) {
        saindoDaPagina = false
        erro.value = mensagemErroApi(error, 'Não foi possível liberar a vaga. Tente novamente.')
        return
    }

    etapaAtual.value = 0
    dadosCompletos.value = {
        imageFile: null,
        title: '',
        date: '',
        message: ''
    }
    erro.value = ''
    await navigateTo('/dashboard')
}

function liberarReservaAoSairDaPagina() {
    saindoDaPagina = true
    const id = reservaId.value
    if (!id) {
        return
    }

    pararRenovacao()
    reservaId.value = ''
    void fetch(`/api/cards/reservations/${id}`, {
        method: 'DELETE',
        credentials: 'same-origin',
        keepalive: true,
    })
}

function reservarVagaAoVoltar(event: PageTransitionEvent) {
    if (event.persisted) {
        saindoDaPagina = false
        const inicializacaoAnterior = inicializacaoReserva
        inicializacaoReserva = (async () => {
            await inicializacaoAnterior
            if (!reservaId.value) {
                await reservarVaga()
            }
        })()
    }
}

function irParaProximaEtapa(dadosDaEtapa: DadosDaEtapa) {
    // Salva os dados dessa etapa
    Object.assign(dadosCompletos.value, dadosDaEtapa)

    if (etapaAtual.value === etapas.length - 1) {
        processarTudo()
        return
    }

    etapaAtual.value++
}

function voltarEtapa() {
    if (etapaAtual.value > 0) {
        etapaAtual.value--
    }
}

async function uploadImage(file: File): Promise<string> {
    const cloudName = config.public.cloudnaryName
    const uploadPreset = config.public.uploadPreset
    
    const formDataUpload = new FormData()
    formDataUpload.append('file', file)
    formDataUpload.append('upload_preset', uploadPreset)

    const response = await fetch(
        `https://api.cloudinary.com/v1_1/${cloudName}/image/upload`,
        {
            method: 'POST',
            body: formDataUpload
        }
    )

    if (!response.ok) {
        throw new Error('Falha no upload da imagem')
    }

    const data = await response.json()
    
    return data.secure_url
}

// ========================================
// PROCESSA TUDO: UPLOAD + SALVAR
// ========================================
async function processarTudo() {
    processando.value = true
    erro.value = ''

    try {
        if (!reservaId.value || !(await renovarReserva())) {
            throw new Error(erro.value || 'A reserva expirou. Volte ao painel e inicie novamente.')
        }

        const imageFile = dadosCompletos.value.imageFile
        if (!imageFile) {
            throw new Error('Selecione uma imagem para continuar.')
        }

        const imageUrl = await uploadImage(imageFile)
        await $fetch('/api/cards/create', {
            method: 'POST',
            body: {
                reservationId: reservaId.value,
                imageUrl,
                title: dadosCompletos.value.title,
                date: dadosCompletos.value.date,
                message: dadosCompletos.value.message
            }
        })
        reservaId.value = ''
        pararRenovacao()
        processando.value = false
        alert('Card criado com sucesso!')
        navigateTo('/dashboard')
    } catch (error: unknown) {
        console.error('Erro:', error)
        erro.value = mensagemErroApi(error, 'Erro ao criar card')
        alert(erro.value)
    } finally {
      processando.value = false
    }
}

onMounted(() => {
    window.addEventListener('pagehide', liberarReservaAoSairDaPagina)
    window.addEventListener('pageshow', reservarVagaAoVoltar)
    inicializacaoReserva = reservarVaga()
})

onBeforeUnmount(() => {
    pararRenovacao()
    window.removeEventListener('pagehide', liberarReservaAoSairDaPagina)
    window.removeEventListener('pageshow', reservarVagaAoVoltar)
})

onBeforeRouteLeave(async () => {
    if (processando.value) {
        erro.value = 'Aguarde o término do envio antes de sair.'
        return false
    }

    saindoDaPagina = true
    pararRenovacao()

    try {
        await inicializacaoReserva
        await liberarReserva()
        return true
    } catch (error: unknown) {
        saindoDaPagina = false
        erro.value = mensagemErroApi(error, 'Não foi possível liberar a vaga. Tente novamente.')
        return false
    }
})
</script>

<template>
  <main class="form-page">
    <section class="form-container" aria-labelledby="form-heading">
      <header class="form-heading">
        <h1 id="form-heading">Crie seu card</h1>
        <p>Preencha as três etapas para preparar uma surpresa especial.</p>
      </header>

      <div v-if="reservandoVaga" class="form-status" role="status" aria-live="polite">
        Reservando uma vaga para seu card...
      </div>

      <div v-else-if="!reservaId" class="form-status form-status--error">
        <p>{{ erro || 'Não há uma vaga reservada para este card.' }}</p>
        <button type="button" class="btn-cancelar" @click="cancelarCriacao">
          Voltar ao painel
        </button>
      </div>

      <template v-else>
      <ol class="wizard-progress" aria-label="Progresso do formulário">
        <li
          v-for="(titulo, index) in titulosEtapas"
          :key="titulo"
          class="wizard-step"
          :class="{
            'wizard-step--active': index === etapaAtual,
            'wizard-step--completed': index < etapaAtual
          }"
          :aria-current="index === etapaAtual ? 'step' : undefined"
        >
          <span class="wizard-step-bar" aria-hidden="true"></span>
          <span class="wizard-step-label">
            <span class="wizard-step-number">0{{ index + 1 }}</span>
            <span class="wizard-step-title">{{ titulo }}</span>
          </span>
        </li>
      </ol>

      <div v-if="erro" class="form-error" role="alert">
        {{ erro }}
      </div>

      <div v-if="!processando" class="wizard-content" aria-live="polite">
        <component
          :key="etapaAtual"
          :is="etapas[etapaAtual]"
          :dados-iniciais="dadosCompletos"
          @proximo="irParaProximaEtapa"
        />

        <button
          v-if="etapaAtual > 0"
          type="button"
          @click="voltarEtapa"
          class="btn-voltar"
        >
          ← Voltar
        </button>
      </div>

      <div v-else class="processing" role="status" aria-live="polite">
        <span class="processing-spinner" aria-hidden="true"></span>
        <h2>Processando seu card...</h2>
        <p>Estamos enviando a imagem e salvando os dados. Aguarde um instante.</p>
      </div>
      <div v-if="!processando" class="form-actions">
        <button type="button" class="btn-cancelar" @click="cancelarCriacao">
          Cancelar criação
        </button>
      </div>
      </template>
    </section>
  </main>
</template>

<style scoped>
.form-page {
  min-height: calc(100vh - 4.5rem);
  padding: clamp(1.5rem, 5vw, 4rem) 1rem;
  background: var(--color-background-pink);
}

.form-container {
  width: min(100%, 760px);
  margin: 0 auto;
  padding: clamp(1.25rem, 4vw, 2.5rem);
  border: 1px solid rgba(140, 0, 29, 0.08);
  border-radius: 1.25rem;
  background: white;
  box-shadow: 0 1rem 2.5rem rgba(80, 0, 20, 0.1);
}

.form-heading {
  margin-bottom: 2rem;
  text-align: center;
}

.form-heading h1 {
  margin-bottom: 0.5rem;
  color: var(--color-text-primary);
  font-size: clamp(1.5rem, 4vw, 2rem);
}

.form-heading p {
  color: var(--color-text-muted);
  line-height: 1.5;
}

.wizard-progress {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 0.75rem;
  margin: 0 0 2rem;
  padding: 0;
  list-style: none;
}

.wizard-step {
  min-width: 0;
}

.wizard-step-bar {
  display: block;
  height: 0.4rem;
  margin-bottom: 0.65rem;
  border-radius: 99px;
  background: var(--color-neutral-200);
  transition: background-color 200ms ease;
}

.wizard-step--active .wizard-step-bar,
.wizard-step--completed .wizard-step-bar {
  background: var(--fuchsia-red);
}

.wizard-step-label {
  display: flex;
  align-items: baseline;
  gap: 0.4rem;
  color: var(--color-text-muted);
  font-size: 0.875rem;
}

.wizard-step--active .wizard-step-label,
.wizard-step--completed .wizard-step-label {
  color: var(--ruby-red);
}

.wizard-step-number {
  flex: 0 0 auto;
  font-weight: 700;
}

.wizard-step-title {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.form-error {
  margin-bottom: 1rem;
  padding: 0.85rem 1rem;
  border-radius: 0.6rem;
  background: var(--color-error-background);
  color: var(--color-error-text);
}

.form-status {
  display: grid;
  justify-items: center;
  gap: 1rem;
  padding: 1rem;
  color: var(--color-text-muted);
  text-align: center;
}

.form-status--error {
  border-radius: 0.6rem;
  background: var(--color-error-background);
  color: var(--color-error-text);
}

.form-actions {
  display: flex;
  justify-content: flex-start;
  margin-top: 1rem;
}

.btn-cancelar {
  padding: 0.65rem 1rem;
  border: 1px solid var(--color-neutral-400);
  border-radius: 0.6rem;
  background: white;
  color: var(--color-text-body);
  font: inherit;
  cursor: pointer;
}

.btn-cancelar:hover {
  border-color: var(--ruby-red);
  background: var(--color-button-hover-background);
}

.wizard-content {
  min-width: 0;
}

.btn-voltar {
  margin-top: 1rem;
  padding: 0.65rem 1rem;
  border: 1px solid var(--color-neutral-400);
  border-radius: 0.6rem;
  background: white;
  color: var(--color-text-body);
  font: inherit;
  cursor: pointer;
  transition: background-color 150ms ease, border-color 150ms ease;
}

.btn-voltar:hover {
  border-color: var(--ruby-red);
  background: var(--color-button-hover-background);
}

.processing {
  display: grid;
  justify-items: center;
  gap: 0.75rem;
  padding: 3rem 1rem;
  text-align: center;
}

.processing h2 {
  color: var(--color-text-primary);
  font-size: 1.25rem;
}

.processing p {
  max-width: 28rem;
  color: var(--color-text-muted);
  line-height: 1.5;
}

.processing-spinner {
  width: 2.25rem;
  height: 2.25rem;
  border: 3px solid var(--color-spinner-track);
  border-top-color: var(--ruby-red);
  border-radius: 50%;
  animation: spin 750ms linear infinite;
}

@keyframes spin {
  to {
    transform: rotate(360deg);
  }
}

@media (max-width: 480px) {
  .wizard-progress {
    gap: 0.4rem;
  }

  .wizard-step-label {
    gap: 0.25rem;
    font-size: 0.72rem;
  }
}

@media (prefers-reduced-motion: reduce) {
  .wizard-step-bar,
  .btn-voltar {
    transition: none;
  }

  .processing-spinner {
    animation-duration: 2s;
  }
}
</style>