<script setup>
import { ref, watch } from 'vue'
import { supabase } from '../lib/supabase'

const props = defineProps({
    visible: { type: Boolean, default: false },
    nombre: { type: String, default: '' },
})

const emit = defineEmits(['update:visible', 'guardada'])

const titulo = ref('')
const autor = ref('')
const destinatario = ref('')
const fecha = ref('')
const contenido = ref('')
const guardando = ref(false)
const error = ref('')

watch(
    () => props.visible,
    (abierto) => {
        if (!abierto) {
            titulo.value = ''
            autor.value = ''
            destinatario.value = ''
            fecha.value = ''
            contenido.value = ''
            error.value = ''
        } else {
            autor.value = props.nombre
        }
    },
)

function cerrar() {
    if (!guardando.value) emit('update:visible', false)
}

async function guardar() {
    if (guardando.value) return

    if (!titulo.value.trim() || !contenido.value.trim()) {
        error.value = 'Pon al menos un título y el texto de la carta.'
        return
    }

    guardando.value = true
    error.value = ''

    const { data: sesion } = await supabase.auth.getSession()
    const usuario = sesion.session?.user

    if (!usuario) {
        error.value = 'La sesión ha caducado. Vuelve a entrar.'
        guardando.value = false
        return
    }

    const { error: fallo } = await supabase.from('cartas').insert({
        tipo: 'carta',
        titulo: titulo.value.trim(),
        autor: autor.value.trim(),
        destinatario: destinatario.value.trim(),
        fecha: fecha.value || null,
        contenido: contenido.value.trim(),
        escrito_por: usuario.id,
    })

    guardando.value = false

    if (fallo) {
        error.value = fallo.message
        return
    }

    emit('guardada')
    emit('update:visible', false)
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
                class="max-h-[92vh] w-full max-w-xl overflow-y-auto rounded-t-3xl border border-white/15 bg-[#0d141d] p-6 sm:rounded-3xl sm:p-8"
            >
                <div class="flex items-start justify-between gap-4">
                    <div>
                        <h2 class="font-serif text-2xl font-light">Escribir una carta</h2>
                        <p class="mt-1 text-xs text-white/40">Quedará guardada para siempre.</p>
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

                <label class="mt-6 block">
                    <span class="text-[10px] uppercase tracking-[0.3em] text-white/50">Título</span>
                    <input
                        v-model="titulo"
                        type="text"
                        placeholder="Para ti, el día que llegaste"
                        class="mt-2 w-full rounded-xl border border-white/15 bg-night/60 px-4 py-3 text-sm text-white outline-none placeholder:text-white/25 focus:border-white/40"
                    />
                </label>

                <div class="mt-4 grid gap-4 sm:grid-cols-3">
                    <label class="block">
                        <span class="text-[10px] uppercase tracking-[0.3em] text-white/50">Quién la escribe</span>
                        <input
                            v-model="autor"
                            type="text"
                            placeholder="Mamá"
                            class="mt-2 w-full rounded-xl border border-white/15 bg-night/60 px-4 py-3 text-sm text-white outline-none placeholder:text-white/25 focus:border-white/40"
                        />
                    </label>

                    <label class="block">
                        <span class="text-[10px] uppercase tracking-[0.3em] text-white/50">Para</span>
                        <input
                            v-model="destinatario"
                            type="text"
                            placeholder="Toda la familia"
                            class="mt-2 w-full rounded-xl border border-white/15 bg-night/60 px-4 py-3 text-sm text-white outline-none placeholder:text-white/25 focus:border-white/40"
                        />
                    </label>

                    <label class="block">
                        <span class="text-[10px] uppercase tracking-[0.3em] text-white/50">Fecha</span>
                        <input
                            v-model="fecha"
                            type="date"
                            class="mt-2 w-full rounded-xl border border-white/15 bg-night/60 px-4 py-3 text-sm text-white outline-none focus:border-white/40"
                        />
                    </label>
                </div>

                <label class="mt-4 block">
                    <span class="text-[10px] uppercase tracking-[0.3em] text-white/50">La carta</span>
                    <textarea
                        v-model="contenido"
                        rows="10"
                        placeholder="Escribe aquí…"
                        class="mt-2 w-full resize-y rounded-xl border border-white/15 bg-night/60 px-4 py-3 font-serif text-base leading-relaxed text-white outline-none placeholder:text-white/25 focus:border-white/40"
                    ></textarea>
                </label>

                <p v-if="error" class="mt-4 text-sm text-rojo/90">{{ error }}</p>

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
                        :disabled="guardando"
                        class="rounded-xl border border-white/25 bg-white/10 px-6 py-2.5 text-[10px] uppercase tracking-[0.3em] transition-all hover:bg-white hover:text-night disabled:cursor-not-allowed disabled:opacity-40"
                        @click="guardar"
                    >
                        {{ guardando ? 'Guardando…' : 'Guardar' }}
                    </button>
                </div>
            </div>
        </div>
    </Teleport>
</template>
