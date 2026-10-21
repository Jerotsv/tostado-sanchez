<script setup>
import { onMounted, ref } from 'vue'
import { supabase } from '../lib/supabase'
import SubirRecuerdos from '../components/SubirRecuerdos.vue'

const props = defineProps({
    tipo: { type: String, default: 'foto' },
})

const emit = defineEmits(['volver'])

const recuerdos = ref([])
const urls = ref({})
const cargando = ref(true)
const error = ref('')
const modalAbierto = ref(false)
const seleccionado = ref(null)

const titulo = props.tipo === 'video' ? 'Vídeos' : 'Fotos'

onMounted(cargar)

async function cargar() {
    cargando.value = true
    error.value = ''

    const { data, error: fallo } = await supabase
        .from('recuerdos')
        .select('*')
        .eq('tipo', props.tipo)
        .order('fecha', { ascending: false, nullsFirst: false })
        .order('created_at', { ascending: false })

    if (fallo) {
        error.value = fallo.message
        cargando.value = false
        return
    }

    recuerdos.value = data ?? []
    await firmar(recuerdos.value)
    cargando.value = false
}

async function firmar(lista) {
    const rutas = lista.map((r) => r.archivo)
    if (!rutas.length) return

    const { data } = await supabase.storage.from('recuerdos').createSignedUrls(rutas, 3600)
    const mapa = { ...urls.value }

    for (const item of data ?? []) {
        if (item.signedUrl) mapa[item.path] = item.signedUrl
    }

    urls.value = mapa
}

function abrir(recuerdo) {
    seleccionado.value = recuerdo
}

function formatearFecha(valor) {
    if (!valor) return ''
    const [anio, mes, dia] = valor.split('-')
    const meses = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic']
    return `${Number(dia)} ${meses[Number(mes) - 1]} ${anio}`
}
</script>

<template>
    <main class="min-h-screen bg-night">
        <!-- Cabecera -->
        <header
            class="sticky top-0 z-30 flex items-center justify-between gap-4 border-b border-white/10 bg-night/80 px-6 py-5 backdrop-blur-md sm:px-10"
        >
            <button
                type="button"
                class="flex items-center gap-2 text-[10px] uppercase tracking-[0.3em] text-white/50 transition-colors hover:text-white"
                @click="emit('volver')"
            >
                <svg class="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5">
                    <path d="M15 5l-7 7 7 7" stroke-linecap="round" stroke-linejoin="round" />
                </svg>
                Inicio
            </button>

            <h1 class="font-serif text-xl font-light sm:text-2xl">{{ titulo }}</h1>

            <button
                type="button"
                class="flex items-center gap-2 rounded-full border border-white/25 bg-white/5 px-4 py-2 text-[10px] uppercase tracking-[0.25em] text-white/80 transition-all hover:bg-white hover:text-night"
                @click="modalAbierto = true"
            >
                <svg class="h-3.5 w-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                    <path d="M12 5v14M5 12h14" stroke-linecap="round" />
                </svg>
                Añadir
            </button>
        </header>

        <div class="px-4 py-8 sm:px-10 sm:py-10">
            <p v-if="error" class="mb-6 rounded-xl border border-rojo/30 bg-rojo/10 px-4 py-3 text-sm text-rojo/90">
                {{ error }}
            </p>

            <p v-if="cargando" class="py-20 text-center text-[10px] uppercase tracking-[0.4em] text-white/30">
                Cargando…
            </p>

            <div
                v-else-if="!recuerdos.length"
                class="mx-auto max-w-md py-24 text-center"
            >
                <p class="font-serif text-2xl font-light text-white/70">
                    Todavía no hay {{ tipo === 'video' ? 'vídeos' : 'fotos' }}
                </p>
                <p class="mt-3 text-sm text-white/40">
                    Pulsa en “Añadir” para guardar el primer recuerdo.
                </p>
            </div>

            <div
                v-else
                class="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 lg:grid-cols-4 xl:grid-cols-5"
            >
                <button
                    v-for="recuerdo in recuerdos"
                    :key="recuerdo.id"
                    type="button"
                    class="group relative aspect-square overflow-hidden rounded-2xl border border-white/10 bg-white/5"
                    @click="abrir(recuerdo)"
                >
                    <img
                        v-if="recuerdo.tipo === 'foto' && urls[recuerdo.archivo]"
                        :src="urls[recuerdo.archivo]"
                        :alt="recuerdo.titulo"
                        loading="lazy"
                        class="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                    />

                    <video
                        v-else-if="recuerdo.tipo === 'video' && urls[recuerdo.archivo]"
                        :src="urls[recuerdo.archivo]"
                        preload="metadata"
                        muted
                        playsinline
                        class="h-full w-full object-cover"
                    ></video>

                    <div v-else class="h-full w-full animate-pulse bg-white/5"></div>

                    <span
                        v-if="recuerdo.tipo === 'video'"
                        class="absolute inset-0 flex items-center justify-center"
                    >
                        <span class="flex h-11 w-11 items-center justify-center rounded-full bg-night/60 backdrop-blur-sm">
                            <svg class="h-4 w-4 translate-x-px" viewBox="0 0 24 24" fill="currentColor">
                                <path d="M8 5v14l11-7z" />
                            </svg>
                        </span>
                    </span>

                    <span
                        class="absolute inset-x-0 bottom-0 bg-gradient-to-t from-night/95 to-transparent px-3 pt-6 pb-2 text-left opacity-0 transition-opacity duration-300 group-hover:opacity-100"
                    >
                        <span class="block truncate text-[11px] text-white/90">{{ recuerdo.titulo }}</span>
                        <span class="block text-[9px] uppercase tracking-[0.2em] text-white/40">
                            {{ formatearFecha(recuerdo.fecha) || 'Sin fecha' }}
                        </span>
                    </span>
                </button>
            </div>
        </div>

        <!-- Visor -->
        <Teleport to="body">
            <div
                v-if="seleccionado"
                class="fixed inset-0 z-50 flex flex-col bg-night/95 backdrop-blur-sm"
                @click.self="seleccionado = null"
            >
                <div class="flex items-start justify-between gap-4 p-5 sm:p-8">
                    <div class="min-w-0">
                        <p class="truncate font-serif text-lg text-white/90">{{ seleccionado.titulo }}</p>
                        <p class="text-[10px] uppercase tracking-[0.25em] text-white/40">
                            {{ formatearFecha(seleccionado.fecha) || 'Sin fecha' }}
                        </p>
                    </div>
                    <button
                        type="button"
                        class="shrink-0 text-white/50 transition-colors hover:text-white"
                        aria-label="Cerrar"
                        @click="seleccionado = null"
                    >
                        <svg class="h-6 w-6" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5">
                            <path d="M6 6l12 12M18 6L6 18" stroke-linecap="round" />
                        </svg>
                    </button>
                </div>

                <div class="flex flex-1 items-center justify-center overflow-hidden px-4 pb-8">
                    <img
                        v-if="seleccionado.tipo === 'foto'"
                        :src="urls[seleccionado.archivo]"
                        :alt="seleccionado.titulo"
                        class="max-h-full max-w-full rounded-lg object-contain"
                    />
                    <video
                        v-else
                        :src="urls[seleccionado.archivo]"
                        controls
                        autoplay
                        playsinline
                        class="max-h-full max-w-full rounded-lg"
                    ></video>
                </div>
            </div>
        </Teleport>

        <SubirRecuerdos v-model:visible="modalAbierto" @subido="cargar" />
    </main>
</template>
