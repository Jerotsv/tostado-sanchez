<script setup>
import { ref } from 'vue'
import { supabase } from '../lib/supabase'

defineProps({
    nombre: { type: String, default: '' },
    email: { type: String, default: '' },
    vista: { type: String, default: 'inicio' },
})

const emit = defineEmits(['navegar'])

const enlaces = [
    { texto: 'Inicio', vista: 'inicio' },
    { texto: 'Fotos', vista: 'fotos' },
    { texto: 'Videos', vista: 'videos' },
    { texto: 'Cartas', vista: 'cartas' },
    { texto: 'Historias', vista: 'historias' },
]

const abierto = ref(false)

function ir(vista) {
    abierto.value = false
    emit('navegar', vista)
}

async function salir() {
    await supabase.auth.signOut()
}
</script>

<template>
    <header class="sticky top-0 z-40 bg-gradient-to-b from-night/90 via-night/60 to-transparent">
        <div class="relative flex h-20 items-center gap-4 px-6 sm:px-12">
            <button
                type="button"
                class="flex h-8 w-8 items-center justify-center text-white/70 transition-colors hover:text-white md:hidden"
                :aria-label="abierto ? 'Cerrar menú' : 'Abrir menú'"
                :aria-expanded="abierto"
                @click="abierto = !abierto"
            >
                <svg
                    v-if="!abierto"
                    class="h-4 w-6"
                    viewBox="0 0 24 20"
                    fill="none"
                    stroke="currentColor"
                    stroke-width="1.5"
                >
                    <path d="M1 5h22M1 15h22" stroke-linecap="round" />
                </svg>
                <svg
                    v-else
                    class="h-4 w-6"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    stroke-width="1.5"
                >
                    <path d="M4 4l16 16M20 4L4 20" stroke-linecap="round" />
                </svg>
            </button>

            <nav class="absolute top-1/2 left-1/2 hidden -translate-x-1/2 -translate-y-1/2 items-center gap-9 md:flex">
                <button
                    v-for="enlace in enlaces"
                    :key="enlace.vista"
                    type="button"
                    class="text-[10px] uppercase tracking-[0.3em] transition-colors duration-300"
                    :class="vista === enlace.vista ? 'text-white' : 'text-white/60 hover:text-white'"
                    @click="ir(enlace.vista)"
                >
                    {{ enlace.texto }}
                </button>
            </nav>

            <div class="ml-auto flex items-center gap-3 sm:gap-4">
                <slot name="acciones" />

                <span
                    class="hidden max-w-40 truncate text-[10px] uppercase tracking-[0.3em] text-white/70 sm:block"
                    :title="email"
                >
                    {{ nombre }}
                </span>

                <span class="hidden h-3 w-px bg-white/20 sm:block"></span>

                <button
                    type="button"
                    class="text-[10px] uppercase tracking-[0.3em] text-white/45 transition-colors hover:text-white"
                    @click="salir"
                >
                    Salir
                </button>
            </div>
        </div>

        <div v-if="abierto" class="border-t border-white/10 bg-night/95 px-6 py-3 md:hidden">
            <button
                v-for="enlace in enlaces"
                :key="enlace.vista"
                type="button"
                class="block w-full py-3 text-left text-[11px] uppercase tracking-[0.3em] transition-colors"
                :class="vista === enlace.vista ? 'text-white' : 'text-white/55'"
                @click="ir(enlace.vista)"
            >
                {{ enlace.texto }}
            </button>
        </div>
    </header>
</template>
