<script setup>
import { onMounted, onUnmounted, ref } from 'vue'
import { supabase } from './lib/supabase'
import HomeView from './views/HomeView.vue'
import LoginView from './views/LoginView.vue'
import FotosView from './views/FotosView.vue'

const session = ref(null)
const cargando = ref(true)
const vista = ref('inicio')

let suscripcion = null

onMounted(async () => {
    const { data } = await supabase.auth.getSession()
    session.value = data.session
    cargando.value = false

    suscripcion = supabase.auth.onAuthStateChange((_evento, nuevaSesion) => {
        session.value = nuevaSesion
        vista.value = 'inicio'
    }).data.subscription
})

onUnmounted(() => {
    if (suscripcion) suscripcion.unsubscribe()
})
</script>

<template>
    <div
        v-if="cargando"
        class="flex min-h-screen items-center justify-center bg-night text-white/40"
    >
        <span class="text-[10px] uppercase tracking-[0.4em]">Cargando…</span>
    </div>

    <template v-else-if="session">
        <HomeView
            v-if="vista === 'inicio'"
            :email="session.user.email"
            @navegar="vista = $event"
        />

        <FotosView
            v-else-if="vista === 'fotos'"
            tipo="foto"
            @volver="vista = 'inicio'"
        />

        <FotosView
            v-else-if="vista === 'videos'"
            tipo="video"
            @volver="vista = 'inicio'"
        />

        <main
            v-else
            class="flex min-h-screen flex-col items-center justify-center bg-night px-6 text-center"
        >
            <p class="font-serif text-3xl font-light text-white/70">Próximamente</p>
            <p class="mt-3 text-sm text-white/40">
                Estamos preparando esta sección.
            </p>
            <button
                type="button"
                class="mt-8 rounded-full border border-white/25 px-6 py-2.5 text-[10px] uppercase tracking-[0.3em] text-white/70 transition-all hover:bg-white hover:text-night"
                @click="vista = 'inicio'"
            >
                Volver al inicio
            </button>
        </main>
    </template>

    <LoginView v-else />
</template>
