<script setup>
import { computed, onMounted, onUnmounted, ref } from 'vue'
import { supabase } from '../lib/supabase'
import { urlCompleta, urlMiniatura } from '../lib/cloudinary'
import { coincide, normalizar, terminosDe } from '../lib/buscar'
import SubirRecuerdos from '../components/SubirRecuerdos.vue'
import Cabecera from '../components/Cabecera.vue'
import Buscador from '../components/Buscador.vue'

const props = defineProps({
    tipo: { type: String, default: 'foto' },
    nombre: { type: String, default: '' },
    email: { type: String, default: '' },
})

const emit = defineEmits(['navegar'])

const recuerdos = ref([])
const cargando = ref(true)
const error = ref('')
const modalAbierto = ref(false)
const seleccionado = ref(null)
const esAdmin = ref(false)
const borrando = ref(false)
const modoSeleccion = ref(false)
const seleccionados = ref([])
const confirmacion = ref(null)
const busqueda = ref('')
const toqueInicio = ref(null)
const mesesVisibles = ref(1)

const MESES = ['Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio', 'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre']

const fondo = computed(() => (props.tipo === 'video' ? '/videos.jpg' : '/fotos.jpg'))
const cantidadSeleccionada = computed(() => seleccionados.value.length)

function fechaDe(recuerdo) {
    return recuerdo.fecha || (recuerdo.created_at ? recuerdo.created_at.slice(0, 10) : '')
}

function textoBuscable(recuerdo) {
    const fecha = fechaDe(recuerdo)
    const [anio, mes] = fecha.split('-')
    const nombreMes = mes ? MESES[Number(mes) - 1] : ''

    return [recuerdo.titulo, recuerdo.descripcion, nombreMes, anio, fecha].join(' ')
}

const ordenados = computed(() =>
    [...recuerdos.value].sort((a, b) => fechaDe(b).localeCompare(fechaDe(a))),
)

const filtrados = computed(() => {
    const terminos = terminosDe(busqueda.value)
    if (!terminos.length) return ordenados.value
    return ordenados.value.filter((recuerdo) => coincide(terminos, textoBuscable(recuerdo)))
})

const grupos = computed(() => {
    const mapa = new Map()

    for (const recuerdo of filtrados.value) {
        const fecha = fechaDe(recuerdo)
        const clave = fecha ? fecha.slice(0, 7) : 'sin-fecha'

        if (!mapa.has(clave)) {
            mapa.set(clave, { clave, etiqueta: etiquetaMes(clave), items: [] })
        }

        mapa.get(clave).items.push(recuerdo)
    }

    return [...mapa.values()]
})

const gruposVisibles = computed(() =>
    busqueda.value.trim() ? grupos.value : grupos.value.slice(0, mesesVisibles.value),
)

const mesesRestantes = computed(() => Math.max(0, grupos.value.length - mesesVisibles.value))

const indiceVisor = computed(() => {
    if (!seleccionado.value) return -1
    return filtrados.value.findIndex((recuerdo) => recuerdo.id === seleccionado.value.id)
})

function etiquetaMes(clave) {
    if (clave === 'sin-fecha') return 'Sin fecha'
    const [anio, mes] = clave.split('-')
    return `${MESES[Number(mes) - 1]} ${anio}`
}

onMounted(preparar)

async function preparar() {
    const { data } = await supabase.auth.getSession()
    const id = data.session?.user?.id

    if (id) {
        const { data: perfil } = await supabase
            .from('profiles')
            .select('rol')
            .eq('id', id)
            .maybeSingle()

        esAdmin.value = perfil?.rol === 'admin'
    }

    await cargar()
}

function abrir(recuerdo) {
    if (modoSeleccion.value) {
        alternarSeleccion(recuerdo.id)
        return
    }
    seleccionado.value = recuerdo
    precargar(indiceVisor.value + 1)
}

function moverVisor(paso) {
    const lista = filtrados.value
    if (!lista.length || !seleccionado.value) return

    const actual = lista.findIndex((recuerdo) => recuerdo.id === seleccionado.value.id)
    const siguiente = (actual + paso + lista.length) % lista.length

    seleccionado.value = lista[siguiente]
    precargar(siguiente + paso)
}

function precargar(indice) {
    const lista = filtrados.value
    if (!lista.length) return

    const siguiente = lista[(indice + lista.length) % lista.length]
    if (siguiente?.tipo === 'foto') {
        const imagen = new Image()
        imagen.src = urlCompleta(siguiente.archivo, 'foto')
    }
}

function alPulsar(evento) {
    if (!seleccionado.value) return
    const etiqueta = evento.target?.tagName
    if (etiqueta === 'INPUT' || etiqueta === 'TEXTAREA') return

    if (evento.key === 'Escape') {
        seleccionado.value = null
    } else if (evento.key === 'ArrowRight') {
        evento.preventDefault()
        moverVisor(1)
    } else if (evento.key === 'ArrowLeft') {
        evento.preventDefault()
        moverVisor(-1)
    }
}

function alTocar(evento) {
    toqueInicio.value = evento.changedTouches[0]?.clientX ?? null
}

function alSoltar(evento) {
    if (toqueInicio.value === null) return

    const fin = evento.changedTouches[0]?.clientX ?? toqueInicio.value
    const distancia = fin - toqueInicio.value
    toqueInicio.value = null

    if (Math.abs(distancia) < 50) return
    moverVisor(distancia < 0 ? 1 : -1)
}

onMounted(() => window.addEventListener('keydown', alPulsar))
onUnmounted(() => window.removeEventListener('keydown', alPulsar))

function alternarSeleccion(id) {
    seleccionados.value = seleccionados.value.includes(id)
        ? seleccionados.value.filter((valor) => valor !== id)
        : [...seleccionados.value, id]
}

function alternarModo() {
    modoSeleccion.value = !modoSeleccion.value
    seleccionados.value = []
}

function pedirBorrado(ids) {
    if (!ids.length || borrando.value) return
    confirmacion.value = ids
}

async function confirmarBorrado() {
    if (!confirmacion.value?.length || borrando.value) return

    borrando.value = true
    error.value = ''

    const { data: sesion } = await supabase.auth.getSession()
    const token = sesion.session?.access_token

    if (!token) {
        error.value = 'La sesión ha caducado. Vuelve a entrar.'
        borrando.value = false
        return
    }

    try {
        const respuesta = await fetch('/api/borrar', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                Authorization: `Bearer ${token}`,
            },
            body: JSON.stringify({ ids: confirmacion.value }),
        })

        const resultado = await respuesta.json()

        if (!respuesta.ok && !resultado.borrados) {
            throw new Error(resultado.error ?? resultado.errores?.[0] ?? 'No se pudo borrar.')
        }

        if (resultado.errores?.length) {
            error.value = resultado.errores[0]
        }

        confirmacion.value = null
        seleccionado.value = null
        seleccionados.value = []
        modoSeleccion.value = false
        await cargar()
    } catch (fallo) {
        error.value = fallo.message
    } finally {
        borrando.value = false
    }
}

async function cargar() {
    cargando.value = true
    error.value = ''

    const tamano = 1000
    let desde = 0
    const todo = []

    while (true) {
        const { data, error: fallo } = await supabase
            .from('recuerdos')
            .select('*')
            .eq('tipo', props.tipo)
            .order('fecha', { ascending: false, nullsFirst: false })
            .order('created_at', { ascending: false })
            .range(desde, desde + tamano - 1)

        if (fallo) {
            error.value = fallo.message
            cargando.value = false
            return
        }

        todo.push(...(data ?? []))

        if (!data || data.length < tamano) break
        desde += tamano
    }

    recuerdos.value = todo
    cargando.value = false
}

function formatearFecha(valor) {
    if (!valor) return ''
    const [anio, mes, dia] = valor.split('-')
    const meses = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic']
    return `${Number(dia)} ${meses[Number(mes) - 1]} ${anio}`
}
</script>

<template>
    <main class="min-h-screen">
        <!-- Fondo de la página (public/fotos.jpg o public/videos.jpg) -->
        <div
            class="pointer-events-none fixed inset-0 -z-20 bg-ink bg-cover bg-center bg-no-repeat"
            :style="{ backgroundImage: `url('${fondo}')` }"
        ></div>
        <div class="pointer-events-none fixed inset-0 -z-10 bg-gradient-to-b from-night/80 via-night/85 to-night"></div>

        <Cabecera
            :email="email"
            :nombre="nombre"
            :vista="tipo === 'video' ? 'videos' : 'fotos'"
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
                    @click="pedirBorrado([...seleccionados])"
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
                    aria-label="Añadir recuerdos"
                    title="Añadir recuerdos"
                    @click="modalAbierto = true"
                >
                    <svg class="h-3.5 w-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                        <path d="M12 5v14M5 12h14" stroke-linecap="round" />
                    </svg>
                    <span class="hidden sm:inline">Añadir</span>
                </button>
            </template>
        </Cabecera>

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

            <div v-else class="mx-auto max-w-7xl">
                <div class="mb-7 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                    <Buscador v-model="busqueda" marcador="Buscar por título, mes o año…" />

                    <p class="text-[10px] uppercase tracking-[0.3em] text-white/35">
                        {{ filtrados.length }} de {{ recuerdos.length }}
                    </p>
                </div>

                <div v-if="!filtrados.length" class="py-24 text-center">
                    <p class="font-serif text-2xl font-light text-white/70">
                        Nada coincide con “{{ busqueda }}”
                    </p>
                    <p class="mt-3 text-sm text-white/40">Prueba con otra palabra, un mes o un año.</p>
                </div>

                <section v-for="grupo in gruposVisibles" :key="grupo.clave" class="mb-9 last:mb-0">
                    <div class="mb-3 flex items-center gap-3">
                        <h2 class="font-serif text-lg font-light tracking-wide text-white/70">
                            {{ grupo.etiqueta }}
                        </h2>
                        <span class="h-px flex-1 bg-white/10"></span>
                        <span class="text-[10px] tracking-[0.25em] text-white/30">
                            {{ grupo.items.length }}
                        </span>
                    </div>

                    <div class="grid grid-cols-3 gap-2 sm:grid-cols-4 sm:gap-3 lg:grid-cols-6 xl:grid-cols-7">
                        <div
                            v-for="recuerdo in grupo.items"
                            :key="recuerdo.id"
                            role="button"
                            tabindex="0"
                            class="group relative aspect-square cursor-pointer overflow-hidden rounded-xl border bg-white/5 transition-colors"
                            :class="seleccionados.includes(recuerdo.id)
                                ? 'border-white/70'
                                : 'border-white/10'"
                            @click="abrir(recuerdo)"
                            @keydown.enter.prevent="abrir(recuerdo)"
                        >
                            <img
                                v-if="recuerdo.tipo === 'foto'"
                                :src="urlMiniatura(recuerdo.archivo, 'foto')"
                                :alt="recuerdo.titulo"
                                loading="lazy"
                                class="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                            />

                            <img
                                v-else
                                :src="urlMiniatura(recuerdo.archivo, 'video')"
                                :alt="recuerdo.titulo"
                                loading="lazy"
                                class="h-full w-full object-cover"
                            />

                            <span
                                v-if="recuerdo.tipo === 'video'"
                                class="absolute inset-0 flex items-center justify-center"
                            >
                                <span class="flex h-9 w-9 items-center justify-center rounded-full bg-night/60 backdrop-blur-sm sm:h-11 sm:w-11">
                                    <svg class="h-3.5 w-3.5 translate-x-px sm:h-4 sm:w-4" viewBox="0 0 24 24" fill="currentColor">
                                        <path d="M8 5v14l11-7z" />
                                    </svg>
                                </span>
                            </span>

                            <span
                                v-if="esAdmin && (modoSeleccion || seleccionados.includes(recuerdo.id))"
                                class="absolute top-1.5 left-1.5 flex h-5 w-5 items-center justify-center rounded-full border border-white/50 transition-colors sm:top-2 sm:left-2 sm:h-6 sm:w-6"
                                :class="seleccionados.includes(recuerdo.id) ? 'bg-white text-night' : 'bg-night/60 text-transparent'"
                            >
                                <svg class="h-3 w-3 sm:h-3.5 sm:w-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5">
                                    <path d="M5 13l4 4L19 7" stroke-linecap="round" stroke-linejoin="round" />
                                </svg>
                            </span>

                            <button
                                v-if="esAdmin && !modoSeleccion"
                                type="button"
                                class="absolute top-1.5 right-1.5 flex h-7 w-7 items-center justify-center rounded-full border border-white/20 bg-night/70 text-white/70 opacity-100 backdrop-blur-sm transition-all hover:border-rojo/60 hover:bg-rojo hover:text-white sm:top-2 sm:right-2 sm:h-8 sm:w-8 sm:opacity-0 sm:group-hover:opacity-100"
                                aria-label="Borrar"
                                @click.stop="pedirBorrado([recuerdo.id])"
                            >
                                <svg class="h-3.5 w-3.5 sm:h-4 sm:w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5">
                                    <path d="M4 7h16M9 7V5h6v2M6 7l1 13h10l1-13" stroke-linecap="round" stroke-linejoin="round" />
                                </svg>
                            </button>

                            <span
                                class="pointer-events-none absolute inset-x-0 bottom-0 hidden bg-gradient-to-t from-night/95 to-transparent px-3 pt-6 pb-2 text-left opacity-0 transition-opacity duration-300 group-hover:opacity-100 sm:block"
                            >
                                <span class="block truncate text-[11px] text-white/90">{{ recuerdo.titulo }}</span>
                                <span class="block text-[9px] uppercase tracking-[0.2em] text-white/40">
                                    {{ formatearFecha(recuerdo.fecha) || 'Sin fecha' }}
                                </span>
                            </span>
                        </div>
                    </div>
                </section>

                <div v-if="mesesRestantes && !busqueda.trim()" class="mt-10 flex flex-col items-center gap-2">
                    <button
                        type="button"
                        class="rounded-full border border-white/20 bg-white/5 px-7 py-2.5 text-[10px] uppercase tracking-[0.3em] text-white/70 transition-colors hover:bg-white hover:text-night"
                        @click="mesesVisibles++"
                    >
                        Cargar más
                    </button>
                    <p class="text-[9px] uppercase tracking-[0.3em] text-white/25">
                        {{ mesesRestantes }} {{ mesesRestantes === 1 ? 'mes más' : 'meses más' }}
                    </p>
                </div>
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
                    <div class="flex shrink-0 items-center gap-5">
                        <button
                            v-if="esAdmin"
                            type="button"
                            class="text-white/50 transition-colors hover:text-rojo disabled:opacity-40"
                            aria-label="Borrar"
                            :disabled="borrando"
                            @click="pedirBorrado([seleccionado.id])"
                        >
                            <svg class="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5">
                                <path d="M4 7h16M9 7V5h6v2M6 7l1 13h10l1-13" stroke-linecap="round" stroke-linejoin="round" />
                            </svg>
                        </button>
                        <button
                            type="button"
                            class="text-white/50 transition-colors hover:text-white"
                            aria-label="Cerrar"
                            @click="seleccionado = null"
                        >
                            <svg class="h-6 w-6" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5">
                                <path d="M6 6l12 12M18 6L6 18" stroke-linecap="round" />
                            </svg>
                        </button>
                    </div>
                </div>

                <div
                    class="relative flex flex-1 items-center justify-center overflow-hidden px-4 pb-2"
                    @touchstart.passive="alTocar"
                    @touchend.passive="alSoltar"
                >
                    <button
                        v-if="filtrados.length > 1"
                        type="button"
                        class="absolute left-2 z-10 flex h-10 w-10 items-center justify-center rounded-full border border-white/15 bg-night/60 text-white/70 backdrop-blur-sm transition-colors hover:bg-night hover:text-white sm:left-6"
                        aria-label="Anterior"
                        @click="moverVisor(-1)"
                    >
                        <svg class="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6">
                            <path d="M15 5l-7 7 7 7" stroke-linecap="round" stroke-linejoin="round" />
                        </svg>
                    </button>

                    <img
                        v-if="seleccionado.tipo === 'foto'"
                        :key="seleccionado.id"
                        :src="urlCompleta(seleccionado.archivo, 'foto')"
                        :alt="seleccionado.titulo"
                        class="max-h-full max-w-full rounded-lg object-contain"
                    />
                    <video
                        v-else
                        :key="seleccionado.id"
                        :src="urlCompleta(seleccionado.archivo, 'video')"
                        :poster="urlMiniatura(seleccionado.archivo, 'video')"
                        controls
                        autoplay
                        playsinline
                        class="max-h-full max-w-full rounded-lg"
                    ></video>

                    <button
                        v-if="filtrados.length > 1"
                        type="button"
                        class="absolute right-2 z-10 flex h-10 w-10 items-center justify-center rounded-full border border-white/15 bg-night/60 text-white/70 backdrop-blur-sm transition-colors hover:bg-night hover:text-white sm:right-6"
                        aria-label="Siguiente"
                        @click="moverVisor(1)"
                    >
                        <svg class="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6">
                            <path d="M9 5l7 7-7 7" stroke-linecap="round" stroke-linejoin="round" />
                        </svg>
                    </button>
                </div>

                <p
                    v-if="filtrados.length > 1"
                    class="pb-4 text-center text-[10px] uppercase tracking-[0.3em] text-white/35"
                >
                    {{ indiceVisor + 1 }} / {{ filtrados.length }}
                </p>
            </div>
        </Teleport>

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
                        {{ confirmacion.length === 1 ? '¿Borrar este recuerdo?' : `¿Borrar ${confirmacion.length} recuerdos?` }}
                    </h2>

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

        <SubirRecuerdos v-model:visible="modalAbierto" @subido="cargar" />
    </main>
</template>
