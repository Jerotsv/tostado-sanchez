<script setup>
import { computed, onMounted, ref, watch } from 'vue'
import { supabase } from '../lib/supabase'
import { coincide, terminosDe } from '../lib/buscar'
import EscribirHistoria from '../components/EscribirHistoria.vue'
import Cabecera from '../components/Cabecera.vue'
import Buscador from '../components/Buscador.vue'

defineProps({
    nombre: { type: String, default: '' },
    email: { type: String, default: '' },
})

const emit = defineEmits(['navegar'])

const historias = ref([])
const actual = ref(null)
const cargando = ref(true)
const error = ref('')
const escribiendo = ref(false)
const esAdmin = ref(false)
const usuarioId = ref(null)
const abierto = ref(false)
const confirmacion = ref(null)
const borrando = ref(false)
const busqueda = ref('')
const modoSeleccion = ref(false)
const seleccionados = ref([])
const cantidadSeleccionada = computed(() => seleccionados.value.length)

const visibles = computed(() => {
    const terminos = terminosDe(busqueda.value)
    if (!terminos.length) return historias.value

    return historias.value.filter((historia) =>
        coincide(terminos, [historia.titulo, historia.autor].join(' ')),
    )
})

const indiceActual = computed(() =>
    visibles.value.findIndex((historia) => historia.id === actual.value?.id),
)

watch(visibles, (lista) => {
    if (!lista.some((historia) => historia.id === actual.value?.id)) {
        actual.value = lista[0] ?? null
    }
})

onMounted(preparar)

async function preparar() {
    const { data } = await supabase.auth.getSession()
    usuarioId.value = data.session?.user?.id ?? null

    if (usuarioId.value) {
        const { data: perfil } = await supabase
            .from('profiles')
            .select('rol')
            .eq('id', usuarioId.value)
            .maybeSingle()

        esAdmin.value = perfil?.rol === 'admin'
    }

    await cargar()
}

async function cargar() {
    cargando.value = true
    error.value = ''

    const { data, error: fallo } = await supabase
        .from('cartas')
        .select('*')
        .eq('tipo', 'historia')
        .order('fecha', { ascending: true, nullsFirst: false })
        .order('created_at', { ascending: true })

    if (fallo) {
        error.value = fallo.message
        cargando.value = false
        return
    }

    historias.value = data ?? []

    if (!historias.value.some((historia) => historia.id === actual.value?.id)) {
        actual.value = historias.value[0] ?? null
    }

    cargando.value = false
}

function formatearFecha(valor) {
    if (!valor) return ''
    const [anio, mes, dia] = valor.split('-')
    const meses = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre']
    return `${Number(dia)} de ${meses[Number(mes) - 1]} de ${anio}`
}

function irA(indice) {
    const total = visibles.value.length
    if (!total) return
    actual.value = visibles.value[(indice + total) % total]
}

function puedeBorrar(historia) {
    return esAdmin.value || (!!usuarioId.value && historia.escrito_por === usuarioId.value)
}

function alternarSeleccion(id) {
    seleccionados.value = seleccionados.value.includes(id)
        ? seleccionados.value.filter((valor) => valor !== id)
        : [...seleccionados.value, id]
}

function alternarModo() {
    modoSeleccion.value = !modoSeleccion.value
    seleccionados.value = []
}

function pedirBorrado(historiasSeleccionadas) {
    if (borrando.value || !historiasSeleccionadas?.length) return
    confirmacion.value = historiasSeleccionadas
}

async function confirmarBorrado() {
    if (!confirmacion.value?.length || borrando.value) return

    borrando.value = true

    const ids = confirmacion.value.map((historia) => historia.id)

    const { error: fallo } = await supabase
        .from('cartas')
        .delete()
        .in('id', ids)

    borrando.value = false

    if (fallo) {
        error.value = fallo.message
        confirmacion.value = null
        return
    }

    confirmacion.value = null
    seleccionados.value = []
    modoSeleccion.value = false
    actual.value = null
    await cargar()

    if (!historias.value.length) {
        abierto.value = false
    }
}

function alGuardar() {
    abierto.value = true
    busqueda.value = ''
    cargar()
}
</script>

<template>
    <main class="min-h-screen">
        <!-- Fondo de la página (public/historias.jpg) -->
        <div
            class="pointer-events-none fixed inset-0 -z-20 bg-ink bg-cover bg-center bg-no-repeat"
            style="background-image: url('/historias.jpg')"
        ></div>
        <div class="pointer-events-none fixed inset-0 -z-10 bg-gradient-to-b from-night/80 via-night/85 to-night"></div>

        <Cabecera
            :email="email"
            :nombre="nombre"
            vista="historias"
            @navegar="emit('navegar', $event)"
        >
            <template #acciones>
                <button
                    v-if="esAdmin"
                    type="button"
                    class="flex items-center gap-2 rounded-full border border-white/25 px-3 py-2 text-[10px] uppercase tracking-[0.25em] transition-all sm:px-4"
                    :class="modoSeleccion ? 'bg-white text-night' : 'bg-white/5 text-white/70 hover:bg-white hover:text-night'"
                    :aria-label="modoSeleccion ? 'Cancelar selección' : 'Seleccionar'"
                    :title="modoSeleccion ? 'Cancelar selección' : 'Seleccionar'"
                    @click="alternarModo"
                >
                    <svg v-if="!modoSeleccion" class="h-3.5 w-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7">
                        <rect x="3" y="3" width="18" height="18" rx="3" />
                        <path d="m8 12 3 3 5-6" stroke-linecap="round" stroke-linejoin="round" />
                    </svg>
                    <svg v-else class="h-3.5 w-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7">
                        <path d="M5 5l14 14M19 5 5 19" stroke-linecap="round" />
                    </svg>
                    <span class="hidden sm:inline">{{ modoSeleccion ? 'Cancelar' : 'Seleccionar' }}</span>
                </button>

                <button
                    v-if="esAdmin && cantidadSeleccionada"
                    type="button"
                    class="flex items-center gap-2 rounded-full border border-rojo/50 bg-rojo/15 px-3 py-2 text-[10px] uppercase tracking-[0.25em] text-rojo/90 transition-all hover:bg-rojo hover:text-white sm:px-4"
                    @click="pedirBorrado(historias.filter((historia) => seleccionados.includes(historia.id)))"
                >
                    <svg class="h-3.5 w-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5">
                        <path d="M4 7h16M9 7V5h6v2M6 7l1 13h10l1-13" stroke-linecap="round" stroke-linejoin="round" />
                    </svg>
                    <span class="hidden sm:inline">Borrar</span>
                    ({{ cantidadSeleccionada }})
                </button>

                <button
                    v-if="!modoSeleccion"
                    type="button"
                    class="flex items-center gap-2 rounded-full border border-white/25 bg-white/5 px-3 py-2 text-[10px] uppercase tracking-[0.25em] text-white/80 transition-all hover:bg-white hover:text-night sm:px-4"
                    @click="escribiendo = true"
                >
                    <svg class="h-3.5 w-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8">
                        <path d="M4 20h4l10-10a2.8 2.8 0 10-4-4L4 16v4z" stroke-linecap="round" stroke-linejoin="round" />
                    </svg>
                    <span class="hidden sm:inline">Escribir</span>
                </button>
            </template>
        </Cabecera>

        <div class="px-4 pt-8 pb-14 sm:px-10 sm:pt-10 sm:pb-20">
            <p v-if="error" class="mx-auto mb-6 max-w-5xl rounded-xl border border-rojo/30 bg-rojo/10 px-4 py-3 text-sm text-rojo/90">
                {{ error }}
            </p>

            <p v-if="cargando" class="py-24 text-center text-[10px] uppercase tracking-[0.4em] text-white/30">
                Abriendo el libro…
            </p>

            <template v-else>
                <p class="mb-6 text-center text-[9px] uppercase tracking-[0.45em] text-white/40">
                    El libro de nuestra familia
                </p>

                <Transition name="libro" mode="out-in">
                    <!-- Libro cerrado -->
                    <div v-if="!abierto" key="cerrado" class="flex flex-col items-center">
                        <button
                            type="button"
                            class="portada relative block aspect-3/4 w-full max-w-80 overflow-hidden rounded-l-sm rounded-r-xl sm:max-w-96"
                            aria-label="Abrir el libro"
                            @click="abierto = true"
                        >
                            <span class="absolute inset-y-0 left-0 w-5 bg-gradient-to-r from-black/70 to-transparent"></span>
                            <span class="absolute inset-y-0 left-5 w-px bg-[#b99a5e]/25"></span>

                            <span class="absolute inset-y-5 right-0 w-2 bg-[#e6d8bc] shadow-[inset_-1px_0_0_rgba(120,100,70,.35)]"></span>

                            <span class="absolute inset-4 rounded-sm border border-[#b99a5e]/35"></span>

                            <span class="relative flex h-full flex-col items-center justify-between px-8 py-10 text-center">
                                <span class="flex h-16 w-16 items-center justify-center rounded-full border border-[#c9ae76]/50">
                                    <span class="kanji text-xl tracking-[0.15em] text-[#d9c08a]">家族</span>
                                </span>

                                <span>
                                    <span class="block font-serif text-4xl font-light italic text-[#dcc48f] sm:text-5xl">
                                        Historias
                                    </span>
                                    <span class="mt-3 block text-[9px] uppercase tracking-[0.4em] text-[#c2ac83]">
                                        de la familia
                                    </span>
                                </span>

                                <span>
                                    <span class="block text-[9px] uppercase tracking-[0.35em] text-[#b39c72]">
                                        Tostado Sánchez
                                    </span>
                                    <span class="mt-2 block text-[9px] uppercase tracking-[0.3em] text-[#8f7c5b]">
                                        {{ historias.length }} {{ historias.length === 1 ? 'hoja' : 'hojas' }}
                                    </span>
                                </span>
                            </span>
                        </button>

                        <p class="mt-7 text-[10px] uppercase tracking-[0.4em] text-white/40">
                            Pulsa para abrir el libro
                        </p>
                    </div>

                    <!-- Libro abierto -->
                    <div v-else key="abierto">
                <div
                    v-if="historias.length"
                    class="mx-auto mb-5 flex max-w-5xl flex-col gap-3 sm:flex-row sm:items-center sm:justify-between"
                >
                    <Buscador v-model="busqueda" marcador="Buscar por título o autor…" />

                    <p class="text-[10px] uppercase tracking-[0.3em] text-white/35">
                        {{ visibles.length }} de {{ historias.length }} hojas
                    </p>
                </div>

                <!-- Selección de hojas -->
                <div
                    v-if="modoSeleccion"
                    class="mx-auto mb-5 max-w-5xl rounded-2xl border border-white/15 bg-night/85 p-4"
                >
                    <p class="text-[9px] uppercase tracking-[0.35em] text-white/40">Marca las hojas que quieras borrar</p>

                    <p v-if="!visibles.length" class="mt-3 font-serif text-base italic text-white/45">
                        Ninguna hoja coincide con la búsqueda.
                    </p>

                    <ul v-else class="mt-3 grid gap-2 sm:grid-cols-2">
                        <li v-for="historia in visibles" :key="historia.id">
                            <button
                                type="button"
                                class="flex w-full items-center gap-3 rounded-xl border px-4 py-2.5 text-left transition-colors"
                                :class="seleccionados.includes(historia.id)
                                    ? 'border-white/60 bg-white/10'
                                    : 'border-white/10 hover:border-white/30'"
                                @click="alternarSeleccion(historia.id)"
                            >
                                <span
                                    class="flex h-5 w-5 shrink-0 items-center justify-center rounded-full border transition-colors"
                                    :class="seleccionados.includes(historia.id)
                                        ? 'border-transparent bg-white text-night'
                                        : 'border-white/40 text-transparent'"
                                >
                                    <svg class="h-3 w-3" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5">
                                        <path d="M5 13l4 4L19 7" stroke-linecap="round" stroke-linejoin="round" />
                                    </svg>
                                </span>

                                <span class="min-w-0 flex-1 truncate font-serif text-base text-white/80">
                                    {{ historia.titulo }}
                                </span>

                                <span class="hidden shrink-0 text-[9px] uppercase tracking-[0.2em] text-white/35 sm:block">
                                    {{ historia.autor || 'Anónimo' }}
                                </span>
                            </button>
                        </li>
                    </ul>
                </div>

                <!-- Hojas en móvil -->
                <div
                    v-if="visibles.length"
                    class="mb-4 flex gap-2 overflow-x-auto pb-1 md:hidden"
                >
                    <button
                        v-for="(historia, indice) in visibles"
                        :key="historia.id"
                        type="button"
                        class="flex shrink-0 items-center gap-2 rounded-full border px-4 py-2 text-[10px] uppercase tracking-[0.2em] transition-colors"
                        :class="actual?.id === historia.id
                            ? 'border-transparent bg-[#e8dcc4] text-[#3a3226]'
                            : 'border-white/25 text-white/55'"
                        @click="actual = historia"
                    >
                        {{ indice + 1 }}
                    </button>
                </div>

                <div class="libro-marco relative mx-auto w-full max-w-5xl">
                    <div class="libro">
                        <!-- Hoja izquierda: índice -->
                        <div class="libro__hoja libro__hoja--izq hidden flex-col md:flex">
                            <p class="text-[9px] uppercase tracking-[0.35em] text-[#9a8a6d]">Índice</p>

                            <h2 class="mt-3 font-serif text-2xl font-light italic text-[#2f2a22]">
                                Nuestras historias
                            </h2>

                            <ol v-if="visibles.length" class="mt-7 space-y-3">
                                <li v-for="(historia, indice) in visibles" :key="historia.id">
                                    <button
                                        type="button"
                                        class="group flex w-full items-baseline gap-2 text-left"
                                        @click="actual = historia"
                                    >
                                        <span
                                            class="font-serif text-[17px] leading-snug transition-colors"
                                            :class="actual?.id === historia.id
                                                ? 'text-[#2f2a22] italic'
                                                : 'text-[#6b604c] group-hover:text-[#3a3226]'"
                                        >
                                            {{ historia.titulo }}
                                        </span>
                                        <span class="mx-1 mb-1 flex-1 border-b border-dotted border-[#c4b394]"></span>
                                        <span class="text-[10px] tracking-[0.2em] text-[#9a8a6d]">
                                            {{ indice + 1 }}
                                        </span>
                                    </button>
                                </li>
                            </ol>

                            <p v-else class="mt-7 font-serif text-lg italic text-[#8a7a5f]">
                                {{ busqueda ? 'Ninguna hoja coincide.' : 'Todavía no hay hojas.' }}
                            </p>

                            <p class="mt-auto pt-10 text-[9px] uppercase tracking-[0.3em] text-[#b3a385]">
                                Tostado Sánchez
                            </p>
                        </div>

                        <!-- Hoja derecha: la historia -->
                        <div class="libro__hoja libro__hoja--der flex flex-col">
                            <Transition name="hoja" mode="out-in">
                                <article v-if="actual" :key="actual.id" class="flex flex-1 flex-col">
                                    <p class="text-[9px] uppercase tracking-[0.3em] text-[#9a8a6d]">
                                        Hoja {{ indiceActual + 1 }} de {{ visibles.length }}
                                    </p>

                                    <h2 class="mt-5 font-serif text-3xl leading-tight font-light text-[#2f2a22] sm:text-4xl">
                                        {{ actual.titulo }}
                                    </h2>

                                    <p class="mt-3 text-[10px] uppercase tracking-[0.25em] text-[#9a8a6d]">
                                        por {{ actual.autor || 'Anónimo' }}
                                        <span v-if="actual.fecha"> · {{ formatearFecha(actual.fecha) }}</span>
                                    </p>

                                    <div class="texto mt-7 whitespace-pre-line">{{ actual.contenido }}</div>

                                    <div class="mt-auto flex items-end justify-between gap-4 pt-10">
                                        <p v-if="actual.autor" class="firma">
                                            {{ actual.autor }}
                                        </p>

                                        <button
                                            v-if="puedeBorrar(actual)"
                                            type="button"
                                            class="ml-auto text-[#a08e6f] transition-colors hover:text-[#8b2f2f]"
                                            aria-label="Borrar hoja"
                                            @click="pedirBorrado([actual])"
                                        >
                                            <svg class="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5">
                                                <path d="M4 7h16M9 7V5h6v2M6 7l1 13h10l1-13" stroke-linecap="round" stroke-linejoin="round" />
                                            </svg>
                                        </button>
                                    </div>
                                </article>

                                <div v-else key="vacio" class="flex flex-1 flex-col items-center justify-center py-20 text-center">
                                    <p class="font-serif text-2xl font-light italic text-[#6b604c]">
                                        {{ busqueda ? 'Ninguna hoja coincide' : 'El libro está en blanco' }}
                                    </p>
                                    <p class="mt-3 text-sm text-[#8a7a5f]">
                                        {{ busqueda ? 'Prueba con otra palabra, un autor o un año.' : 'Pulsa en “Escribir” para añadir la primera hoja.' }}
                                    </p>
                                </div>
                            </Transition>
                        </div>
                    </div>
                </div>

                <!-- Pasar hojas / cerrar -->
                <div class="mt-7 flex flex-wrap items-center justify-center gap-x-8 gap-y-3 text-[10px] uppercase tracking-[0.3em] text-white/50">
                    <button
                        v-if="visibles.length > 1"
                        type="button"
                        class="transition-colors hover:text-white"
                        @click="irA(indiceActual - 1)"
                    >
                        ‹ Anterior
                    </button>

                    <button
                        type="button"
                        class="transition-colors hover:text-white"
                        @click="abierto = false"
                    >
                        Cerrar el libro
                    </button>

                    <button
                        v-if="visibles.length > 1"
                        type="button"
                        class="transition-colors hover:text-white"
                        @click="irA(indiceActual + 1)"
                    >
                        Siguiente ›
                    </button>
                </div>
                    </div>
                </Transition>
            </template>
        </div>

        <!-- Confirmar borrado -->
        <Teleport to="body">
            <div
                v-if="confirmacion"
                class="fixed inset-0 z-60 flex items-center justify-center bg-night/85 p-4 backdrop-blur-sm"
                @click.self="!borrando && (confirmacion = null)"
            >
                <div class="w-full max-w-sm rounded-3xl border border-white/15 bg-[#0d141d] p-7 text-center">
                    <span
                        class="mx-auto flex h-12 w-12 items-center justify-center rounded-full border border-rojo/40 bg-rojo/10 text-rojo/90"
                    >
                        <svg class="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5">
                            <path d="M4 7h16M9 7V5h6v2M6 7l1 13h10l1-13" stroke-linecap="round" stroke-linejoin="round" />
                        </svg>
                    </span>

                    <h2 class="mt-5 font-serif text-xl font-light text-white/90">
                        {{ confirmacion.length === 1 ? '¿Arrancar esta hoja del libro?' : `¿Arrancar ${confirmacion.length} hojas del libro?` }}
                    </h2>

                    <p v-if="confirmacion.length === 1" class="mt-2 font-serif text-sm italic text-white/40">
                        «{{ confirmacion[0].titulo }}»
                    </p>

                    <div class="mt-7 flex items-center justify-center gap-3">
                        <button
                            type="button"
                            class="rounded-xl px-5 py-2.5 text-[10px] uppercase tracking-[0.3em] text-white/50 transition-colors hover:text-white"
                            :disabled="borrando"
                            @click="confirmacion = null"
                        >
                            Cancelar
                        </button>
                        <button
                            type="button"
                            class="rounded-xl border border-rojo/50 bg-rojo/20 px-5 py-2.5 text-[10px] uppercase tracking-[0.3em] text-white transition-all hover:bg-rojo disabled:opacity-40"
                            :disabled="borrando"
                            @click="confirmarBorrado"
                        >
                            {{ borrando ? 'Borrando…' : 'Borrar' }}
                        </button>
                    </div>
                </div>
            </div>
        </Teleport>

        <EscribirHistoria v-model:visible="escribiendo" :nombre="nombre" @guardada="alGuardar" />
    </main>
</template>

<style scoped>
.portada {
    background:
        radial-gradient(120% 80% at 30% 0%, rgba(120, 162, 215, 0.38) 0%, transparent 55%),
        linear-gradient(120deg, #33536f 0%, #203a52 45%, #101f2e 100%);
    box-shadow:
        0 50px 90px -40px rgba(0, 0, 0, 0.95),
        inset 0 0 0 1px rgba(150, 178, 214, 0.22),
        inset -10px 0 22px -12px rgba(0, 0, 0, 0.85);
    transform: perspective(1200px) rotateY(-5deg);
    transition:
        transform 0.5s ease,
        box-shadow 0.5s ease;
}

.portada:hover {
    transform: perspective(1200px) rotateY(-1deg) translateY(-4px);
    box-shadow:
        0 60px 110px -45px rgba(0, 0, 0, 1),
        inset 0 0 0 1px rgba(150, 178, 214, 0.3),
        inset -10px 0 22px -12px rgba(0, 0, 0, 0.85);
}

.kanji {
    font-family:
        'Yu Mincho',
        'Hiragino Mincho ProN',
        'Noto Serif JP',
        'MS Mincho',
        serif;
}

.libro-enter-active,
.libro-leave-active {
    transition:
        opacity 0.45s ease,
        transform 0.45s ease;
}

.libro-enter-from {
    opacity: 0;
    transform: translateY(12px) scale(0.985);
}

.libro-leave-to {
    opacity: 0;
    transform: translateY(-8px) scale(0.99);
}

.libro-marco::before {
    content: '';
    position: absolute;
    inset: -10px;
    border-radius: 5px;
    background:
        linear-gradient(150deg, #33506e 0%, #1d3345 45%, #0d1a26 100%);
    box-shadow:
        0 50px 90px -40px rgba(0, 0, 0, 0.95),
        inset 0 0 0 1px rgba(150, 178, 214, 0.24);
}

@media (min-width: 768px) {
    .libro-marco::before {
        inset: -16px;
        border-radius: 8px;
    }
}

.libro {
    position: relative;
    display: block;
    border-radius: 2px;
    background: linear-gradient(180deg, #fbf5e7 0%, #f5ebd6 55%, #eddfc4 100%);
    box-shadow:
        inset 0 0 70px rgba(90, 112, 145, 0.12),
        0 2px 0 rgba(255, 255, 255, 0.6) inset;
}

@media (min-width: 768px) {
    .libro {
        display: grid;
        grid-template-columns: 1fr 1fr;
        min-height: 540px;
    }

    .libro::after {
        content: '';
        position: absolute;
        top: 0;
        bottom: 0;
        left: 50%;
        width: 56px;
        transform: translateX(-50%);
        background: linear-gradient(
            90deg,
            rgba(90, 112, 145, 0) 0%,
            rgba(90, 112, 145, 0.16) 32%,
            rgba(60, 80, 105, 0.30) 50%,
            rgba(90, 112, 145, 0.16) 68%,
            rgba(90, 112, 145, 0) 100%
        );
        pointer-events: none;
    }
}

.libro__hoja {
    padding: 2rem 1.5rem;
}

@media (min-width: 640px) {
    .libro__hoja {
        padding: 2.75rem 2.5rem;
    }
}

@media (min-width: 1024px) {
    .libro__hoja {
        padding: 3rem;
    }
}

.libro__hoja--izq {
    box-shadow: inset -30px 0 34px -30px rgba(60, 80, 105, 0.5);
}

.libro__hoja--der {
    box-shadow: inset 30px 0 34px -30px rgba(60, 80, 105, 0.5);
}

.texto {
    font-family: 'Cormorant Garamond', serif;
    font-size: 1.0625rem;
    line-height: 1.85;
    color: #4a4133;
}

@media (min-width: 640px) {
    .texto {
        font-size: 1.125rem;
    }
}

.texto::first-letter {
    float: left;
    padding-right: 0.5rem;
    font-family: 'Cormorant Garamond', serif;
    font-size: 3.4rem;
    line-height: 0.82;
    color: #2f2a22;
}

.firma {
    font-family: 'Cormorant Garamond', serif;
    font-size: 1.25rem;
    font-style: italic;
    color: #3a3226;
}

.hoja-enter-active,
.hoja-leave-active {
    transition:
        opacity 0.35s ease,
        transform 0.35s ease;
    transform-origin: left center;
}

.hoja-enter-from {
    opacity: 0;
    transform: rotateY(-12deg) translateX(-12px);
}

.hoja-leave-to {
    opacity: 0;
    transform: rotateY(10deg) translateX(12px);
}
</style>
