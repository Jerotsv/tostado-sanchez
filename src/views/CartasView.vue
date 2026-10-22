<script setup>
import { computed, onMounted, ref, watch } from 'vue'
import { supabase } from '../lib/supabase'
import { coincide, terminosDe } from '../lib/buscar'
import EscribirCarta from '../components/EscribirCarta.vue'
import Cabecera from '../components/Cabecera.vue'
import Buscador from '../components/Buscador.vue'

defineProps({
    nombre: { type: String, default: '' },
    email: { type: String, default: '' },
})

const emit = defineEmits(['navegar'])

const cartas = ref([])
const cargando = ref(true)
const error = ref('')
const escribiendo = ref(false)
const leyendo = ref(null)
const esAdmin = ref(false)
const usuarioId = ref(null)
const confirmacion = ref(null)
const borrando = ref(false)
const busqueda = ref('')
const cantidad = ref(12)
const modoSeleccion = ref(false)
const seleccionados = ref([])
const cantidadSeleccionada = computed(() => seleccionados.value.length)

const mostradas = computed(() => filtradas.value.slice(0, cantidad.value))
const hayMas = computed(() => filtradas.value.length > mostradas.value.length)

watch(busqueda, () => {
    cantidad.value = 12
})

const filtradas = computed(() => {
    const terminos = terminosDe(busqueda.value)
    if (!terminos.length) return cartas.value

    return cartas.value.filter((carta) =>
        coincide(terminos, [carta.titulo, carta.autor, carta.destinatario].join(' ')),
    )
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

    const tamano = 1000
    let desde = 0
    const todo = []

    while (true) {
        const { data, error: fallo } = await supabase
            .from('cartas')
            .select('*')
            .eq('tipo', 'carta')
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

    cartas.value = todo
    cargando.value = false
}

const vacia = computed(() => !cargando.value && !cartas.value.length)

function formatearFecha(valor, corto = false) {
    if (!valor) return ''
    const [anio, mes, dia] = valor.split('-')
    const meses = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre']
    const nombre = meses[Number(mes) - 1]
    return corto
        ? `${Number(dia)} ${nombre.slice(0, 3)} ${anio}`
        : `${Number(dia)} de ${nombre} de ${anio}`
}

function abrir(carta) {
    if (modoSeleccion.value) {
        alternarSeleccion(carta.id)
        return
    }
    leyendo.value = carta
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

function puedeBorrar(carta) {
    return esAdmin.value || (!!usuarioId.value && carta.escrito_por === usuarioId.value)
}

function pedirBorrado(cartasSeleccionadas) {
    if (borrando.value || !cartasSeleccionadas?.length) return
    confirmacion.value = cartasSeleccionadas
}

async function confirmarBorrado() {
    if (!confirmacion.value?.length || borrando.value) return

    borrando.value = true

    const ids = confirmacion.value.map((carta) => carta.id)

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

    if (leyendo.value && ids.includes(leyendo.value.id)) {
        leyendo.value = null
    }

    await cargar()
}
</script>

<template>
    <main class="min-h-screen">
        <!-- Fondo de la página (public/cartas.jpg) -->
        <div
            class="pointer-events-none fixed inset-0 -z-20 bg-ink bg-cover bg-center bg-no-repeat"
            style="background-image: url('/cartas.jpg')"
        ></div>
        <div class="pointer-events-none fixed inset-0 -z-10 bg-gradient-to-b from-night/80 via-night/85 to-night"></div>

        <Cabecera
            :email="email"
            :nombre="nombre"
            vista="cartas"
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
                    @click="pedirBorrado(cartas.filter((carta) => seleccionados.includes(carta.id)))"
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

        <div class="px-5 py-10 sm:px-10 sm:py-14">
            <p v-if="error" class="mb-6 rounded-xl border border-rojo/30 bg-rojo/10 px-4 py-3 text-sm text-rojo/90">
                {{ error }}
            </p>

            <p v-if="cargando" class="py-20 text-center text-[10px] uppercase tracking-[0.4em] text-white/30">
                Cargando…
            </p>

            <div v-else-if="vacia" class="mx-auto max-w-md py-20 text-center">
                <p class="font-serif text-2xl font-light text-white/70">Todavía no hay cartas</p>
                <p class="mt-3 text-sm text-white/40">
                    Pulsa en “Escribir” para dejar la primera.
                </p>
            </div>

            <template v-else>
                <div class="mx-auto mb-8 flex max-w-6xl flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                    <Buscador v-model="busqueda" marcador="Buscar por título, autor o destinatario…" />

                    <p class="text-[10px] uppercase tracking-[0.3em] text-white/35">
                        {{ filtradas.length }} de {{ cartas.length }}
                    </p>
                </div>

                <div v-if="!filtradas.length" class="mx-auto max-w-md py-20 text-center">
                    <p class="font-serif text-2xl font-light text-white/70">
                        Nada coincide con “{{ busqueda }}”
                    </p>
                    <p class="mt-3 text-sm text-white/40">Prueba con otra palabra, un autor o un año.</p>
                </div>

                <div
                    v-else
                    class="mx-auto grid max-w-6xl gap-6 sm:grid-cols-2 sm:gap-7 lg:grid-cols-3 xl:grid-cols-4"
                >
                    <button
                        v-for="carta in mostradas"
                        :key="carta.id"
                        type="button"
                        class="group block w-full text-left"
                        @click="abrir(carta)"
                    >
                        <span
                            class="sobre relative block aspect-3/2 w-full rounded-md transition-shadow"
                            :class="seleccionados.includes(carta.id) ? 'ring-2 ring-white/70 ring-offset-2 ring-offset-night/40' : ''"
                        >
                            <span
                                v-if="esAdmin && (modoSeleccion || seleccionados.includes(carta.id))"
                                class="absolute top-2 left-2 z-10 flex h-6 w-6 items-center justify-center rounded-full border border-[#c9ae76]/70 transition-colors"
                                :class="seleccionados.includes(carta.id) ? 'bg-[#8b2f2f] text-white' : 'bg-night/50 text-transparent'"
                            >
                                <svg class="h-3.5 w-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5">
                                    <path d="M5 13l4 4L19 7" stroke-linecap="round" stroke-linejoin="round" />
                                </svg>
                            </span>

                            <span class="sobre__hoja absolute inset-x-4 top-4 bottom-4 rounded-sm"></span>

                            <span class="sobre__frente absolute inset-0 rounded-md"></span>

                            <span class="sobre__solapa"></span>

                            <span class="sobre__sello" aria-hidden="true">
                                <img
                                    src="/sello-arbol.svg"
                                    alt=""
                                    class="h-[86%] w-[86%] opacity-90"
                                />
                            </span>

                            <span class="absolute inset-x-0 bottom-0 flex items-end justify-between gap-4 p-4">
                                <span class="min-w-0">
                                    <span class="block text-[8px] uppercase tracking-[0.28em] text-[#8a7a5f]">
                                        De
                                    </span>
                                    <span class="mt-0.5 block truncate font-serif text-sm italic text-[#3a3226]">
                                        {{ carta.autor || 'Anónimo' }}
                                    </span>
                                </span>

                                <span class="min-w-0 text-right">
                                    <span class="block text-[8px] uppercase tracking-[0.28em] text-[#8a7a5f]">
                                        Para
                                    </span>
                                    <span class="mt-0.5 block truncate font-serif text-sm italic text-[#3a3226]">
                                        {{ carta.destinatario || 'la familia' }}
                                    </span>
                                </span>
                            </span>
                        </span>

                        <span class="mt-4 block font-serif text-lg font-light text-white/80 transition-colors group-hover:text-white">
                            {{ carta.titulo }}
                        </span>
                    </button>
                </div>

                <div v-if="hayMas" class="mt-10 flex flex-col items-center gap-2">
                    <button
                        type="button"
                        class="rounded-full border border-white/20 bg-white/5 px-7 py-2.5 text-[10px] uppercase tracking-[0.3em] text-white/70 transition-colors hover:bg-white hover:text-night"
                        @click="cantidad += 12"
                    >
                        Cargar más
                    </button>
                    <p class="text-[9px] uppercase tracking-[0.3em] text-white/25">
                        {{ filtradas.length - mostradas.length }} más
                    </p>
                </div>
            </template>
        </div>

        <!-- Lector -->
        <Teleport to="body">
            <div
                v-if="leyendo"
                class="fixed inset-0 z-50 overflow-y-auto bg-night/95 p-0 backdrop-blur-sm sm:p-8"
                @click.self="leyendo = null"
            >
                <div class="carta mx-auto w-full max-w-2xl sm:rounded-sm">
                    <div class="px-6 pt-6 sm:px-12 sm:pt-10">
                        <div class="flex items-start justify-between gap-4">
                            <p class="text-[9px] uppercase tracking-[0.3em] text-[#9a8a6d]">
                                {{ formatearFecha(leyendo.fecha) || 'Sin fecha' }}
                            </p>

                            <div class="flex shrink-0 items-center gap-5">
                                <button
                                    v-if="puedeBorrar(leyendo)"
                                    type="button"
                                    class="text-[#a08e6f] transition-colors hover:text-[#8b2f2f]"
                                    aria-label="Borrar"
                                    @click="pedirBorrado([leyendo])"
                                >
                                    <svg class="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5">
                                        <path d="M4 7h16M9 7V5h6v2M6 7l1 13h10l1-13" stroke-linecap="round" stroke-linejoin="round" />
                                    </svg>
                                </button>
                                <button
                                    type="button"
                                    class="text-[#8a7a5f] transition-colors hover:text-[#3a3226]"
                                    aria-label="Cerrar"
                                    @click="leyendo = null"
                                >
                                    <svg class="h-6 w-6" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5">
                                        <path d="M6 6l12 12M18 6L6 18" stroke-linecap="round" />
                                    </svg>
                                </button>
                            </div>
                        </div>

                    </div>

                    <div class="px-6 pt-10 pb-14 sm:px-12 sm:pt-14 sm:pb-20">
                        <h2 class="font-serif text-3xl font-light text-[#2f2a22] sm:text-4xl">
                            {{ leyendo.titulo }}
                        </h2>

                        <div class="mt-8 border-t border-[#d8c9ad] pt-8">
                            <p class="whitespace-pre-line font-serif text-lg leading-[1.9] text-[#4a4133] sm:text-xl">
                                {{ leyendo.contenido }}
                            </p>
                        </div>

                        <p v-if="leyendo.autor" class="mt-12 text-right font-serif text-xl italic text-[#3a3226]">
                            {{ leyendo.autor }}
                        </p>
                    </div>
                </div>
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
                        {{ confirmacion.length === 1 ? '¿Borrar esta carta?' : `¿Borrar ${confirmacion.length} cartas?` }}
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

        <EscribirCarta v-model:visible="escribiendo" :nombre="nombre" @guardada="cargar" />
    </main>
</template>

<style scoped>
.sobre {
    perspective: 800px;
}

.sobre__frente {
    background: linear-gradient(160deg, #e8dcc4 0%, #ddcfb3 55%, #d3c3a3 100%);
    box-shadow:
        inset 0 0 0 1px rgba(120, 100, 70, 0.25),
        0 18px 40px -24px rgba(0, 0, 0, 0.9);
}

.sobre__frente::before,
.sobre__frente::after {
    content: '';
    position: absolute;
    inset: 0;
    border-radius: inherit;
}

.sobre__frente::before {
    background: linear-gradient(150deg, #e2d4b8 0%, #d9c8a8 100%);
    clip-path: polygon(0 0, 50% 46%, 0 100%);
}

.sobre__frente::after {
    background: linear-gradient(210deg, #e2d4b8 0%, #d9c8a8 100%);
    clip-path: polygon(100% 0, 50% 46%, 100% 100%);
}

.sobre__hoja {
    background: #fffdf6;
    box-shadow: 0 2px 10px rgba(0, 0, 0, 0.25);
    transform: translateY(6px);
    transition: transform 0.45s ease;
}

.group:hover .sobre__hoja {
    transform: translateY(-10px);
}

.sobre__solapa {
    position: absolute;
    inset-inline: 0;
    top: 0;
    height: 58%;
    background: linear-gradient(175deg, #efe5d1 0%, #e3d5bb 100%);
    clip-path: polygon(0 0, 100% 0, 50% 100%);
    transform-origin: top center;
    transition: transform 0.45s ease;
    box-shadow: 0 6px 10px -8px rgba(0, 0, 0, 0.5);
}

.group:hover .sobre__solapa {
    transform: rotateX(35deg);
}

.sobre__sello {
    position: absolute;
    left: 50%;
    top: 46%;
    display: flex;
    height: 2.9rem;
    width: 2.9rem;
    transform: translate(-50%, -50%);
    align-items: center;
    justify-content: center;
    border-radius: 9999px;
    background: radial-gradient(circle at 35% 30%, #a64a45 0%, #8b2f2f 55%, #6d2222 100%);
    box-shadow:
        0 4px 10px -4px rgba(0, 0, 0, 0.7),
        inset 0 0 0 2px rgba(247, 230, 196, 0.18),
        inset 0 0 10px rgba(60, 15, 15, 0.45);
    color: #f6e6c8;
}

.carta {
    background:
        radial-gradient(120% 90% at 50% 0%, #fdf7ea 0%, #f6edda 55%, #efe2c9 100%);
    box-shadow: 0 30px 80px -30px rgba(0, 0, 0, 0.85);
    min-height: 100vh;
}

@media (min-width: 640px) {
    .carta {
        min-height: 0;
    }
}
</style>
