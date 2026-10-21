<script setup>
import { ref, watch } from 'vue'
import { supabase } from '../lib/supabase'

const props = defineProps({
    visible: { type: Boolean, default: false },
})

const emit = defineEmits(['update:visible', 'subido'])

const archivos = ref([])
const fecha = ref('')
const titulo = ref('')
const subiendo = ref(false)
const progreso = ref(0)
const error = ref('')
const inputArchivos = ref(null)

watch(
    () => props.visible,
    (abierto) => {
        if (!abierto) {
            archivos.value = []
            fecha.value = ''
            titulo.value = ''
            progreso.value = 0
            error.value = ''
        }
    },
)

function abrirSelector() {
    inputArchivos.value?.click()
}

function seleccionar(evento) {
    const lista = Array.from(evento.target.files ?? [])
    if (lista.length) archivos.value = [...archivos.value, ...lista]
    evento.target.value = ''
}

function quitar(indice) {
    archivos.value = archivos.value.filter((_, i) => i !== indice)
}

function cerrar() {
    if (!subiendo.value) emit('update:visible', false)
}

async function subir() {
    if (!archivos.value.length || subiendo.value) return

    error.value = ''
    subiendo.value = true
    progreso.value = 0

    const { data: usuario } = await supabase.auth.getUser()

    if (!usuario?.user) {
        error.value = 'La sesión ha caducado. Vuelve a entrar.'
        subiendo.value = false
        return
    }

    let subidos = 0

    for (const [indice, archivo] of archivos.value.entries()) {
        const extension = archivo.name.split('.').pop()?.toLowerCase() ?? 'bin'
        const ruta = `${crypto.randomUUID()}.${extension}`
        const tipo = archivo.type.startsWith('video') ? 'video' : 'foto'

        const { error: errorSubida } = await supabase.storage
            .from('recuerdos')
            .upload(ruta, archivo, { contentType: archivo.type, upsert: false })

        if (errorSubida) {
            error.value = `No se pudo subir "${archivo.name}": ${errorSubida.message}`
            continue
        }

        const { error: errorFila } = await supabase.from('recuerdos').insert({
            tipo,
            titulo: titulo.value.trim() || archivo.name.replace(/\.[^.]+$/, ''),
            fecha: fecha.value || null,
            archivo: ruta,
            subido_por: usuario.user.id,
        })

        if (errorFila) {
            error.value = `No se pudo guardar "${archivo.name}": ${errorFila.message}`
            await supabase.storage.from('recuerdos').remove([ruta])
            continue
        }

        subidos++
        progreso.value = Math.round(((indice + 1) / archivos.value.length) * 100)
    }

    subiendo.value = false

    if (subidos > 0) {
        archivos.value = []
        progreso.value = 0
        emit('subido')
        emit('update:visible', false)
    }
}
</script>

<template>
    <Teleport to="body">
        <div
            v-if="visible"
            class="fixed inset-0 z-50 flex items-end justify-center bg-night/80 p-0 backdrop-blur-sm sm:items-center sm:p-6"
            @click.self="cerrar"
        >
            <div
                class="max-h-[92vh] w-full max-w-lg overflow-y-auto rounded-t-3xl border border-white/15 bg-[#0d141d] p-6 sm:rounded-3xl sm:p-8"
            >
                <div class="flex items-start justify-between gap-4">
                    <div>
                        <h2 class="font-serif text-2xl font-light">Añadir recuerdos</h2>
                        <p class="mt-1 text-xs text-white/40">
                            Fotos y vídeos de hasta 120 s.
                        </p>
                    </div>
                    <button
                        type="button"
                        class="text-white/40 transition-colors hover:text-white"
                        aria-label="Cerrar"
                        @click="cerrar"
                    >
                        <svg class="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5">
                            <path d="M6 6l12 12M18 6L6 18" stroke-linecap="round" />
                        </svg>
                    </button>
                </div>

                <input
                    ref="inputArchivos"
                    type="file"
                    accept="image/*,video/*"
                    multiple
                    class="hidden"
                    @change="seleccionar"
                />

                <button
                    type="button"
                    class="mt-6 flex w-full flex-col items-center gap-2 rounded-2xl border border-dashed border-white/25 px-6 py-8 text-white/50 transition-colors hover:border-white/50 hover:text-white"
                    @click="abrirSelector"
                >
                    <svg class="h-7 w-7" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.2">
                        <path d="M12 16V4m0 0L7 9m5-5l5 5" stroke-linecap="round" stroke-linejoin="round" />
                        <path d="M4 16v2a2 2 0 002 2h12a2 2 0 002-2v-2" stroke-linecap="round" />
                    </svg>
                    <span class="text-[10px] uppercase tracking-[0.3em]">Elegir archivos</span>
                </button>

                <ul v-if="archivos.length" class="mt-4 space-y-2">
                    <li
                        v-for="(archivo, indice) in archivos"
                        :key="`${archivo.name}-${indice}`"
                        class="flex items-center gap-3 rounded-xl border border-white/10 bg-white/5 px-3 py-2"
                    >
                        <span class="min-w-0 flex-1 truncate text-xs text-white/70">
                            {{ archivo.name }}
                        </span>
                        <span class="shrink-0 text-[10px] text-white/35">
                            {{ (archivo.size / 1024 / 1024).toFixed(1) }} MB
                        </span>
                        <button
                            type="button"
                            class="shrink-0 text-white/30 transition-colors hover:text-rojo"
                            aria-label="Quitar"
                            @click="quitar(indice)"
                        >
                            <svg class="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5">
                                <path d="M6 6l12 12M18 6L6 18" stroke-linecap="round" />
                            </svg>
                        </button>
                    </li>
                </ul>

                <div class="mt-6 grid gap-4 sm:grid-cols-2">
                    <label class="block">
                        <span class="text-[10px] uppercase tracking-[0.3em] text-white/50">Fecha</span>
                        <input
                            v-model="fecha"
                            type="date"
                            class="mt-2 w-full rounded-xl border border-white/15 bg-night/60 px-4 py-3 text-sm text-white outline-none focus:border-white/40"
                        />
                    </label>

                    <label class="block">
                        <span class="text-[10px] uppercase tracking-[0.3em] text-white/50">
                            Título (opcional)
                        </span>
                        <input
                            v-model="titulo"
                            type="text"
                            placeholder="Se usa el nombre del archivo"
                            class="mt-2 w-full rounded-xl border border-white/15 bg-night/60 px-4 py-3 text-sm text-white outline-none placeholder:text-white/25 focus:border-white/40"
                        />
                    </label>
                </div>

                <p v-if="error" class="mt-4 text-sm text-rojo/90">{{ error }}</p>

                <div v-if="subiendo" class="mt-5">
                    <div class="h-1 w-full overflow-hidden rounded-full bg-white/10">
                        <div class="h-full bg-white/70 transition-all" :style="{ width: `${progreso}%` }"></div>
                    </div>
                    <p class="mt-2 text-[10px] uppercase tracking-[0.3em] text-white/40">
                        Subiendo… {{ progreso }}%
                    </p>
                </div>

                <div class="mt-7 flex items-center justify-end gap-3">
                    <button
                        type="button"
                        class="px-4 py-2 text-[10px] uppercase tracking-[0.3em] text-white/50 transition-colors hover:text-white"
                        @click="cerrar"
                    >
                        Cancelar
                    </button>
                    <button
                        type="button"
                        :disabled="!archivos.length || subiendo"
                        class="rounded-xl border border-white/25 bg-white/10 px-6 py-2.5 text-[10px] uppercase tracking-[0.3em] transition-all hover:bg-white hover:text-night disabled:cursor-not-allowed disabled:opacity-40"
                        @click="subir"
                    >
                        {{ subiendo ? 'Subiendo…' : 'Subir' }}
                    </button>
                </div>
            </div>
        </div>
    </Teleport>
</template>
