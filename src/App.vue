<script setup>
import { onMounted, onUnmounted, ref } from 'vue'
import { supabase } from './lib/supabase'
import HomeView from './views/HomeView.vue'
import LoginView from './views/LoginView.vue'
import FotosView from './views/FotosView.vue'
import CartasView from './views/CartasView.vue'
import HistoriasView from './views/HistoriasView.vue'

const session = ref(null)
const cargando = ref(true)
const vista = ref('inicio')
const nombre = ref('')

let suscripcion = null

async function cargarNombre(usuario) {
    if (!usuario) {
        nombre.value = ''
        return
    }

    const { data } = await supabase
        .from('profiles')
        .select('nombre')
        .eq('id', usuario.id)
        .maybeSingle()

    nombre.value = data?.nombre || usuario.email?.split('@')[0] || ''
}

onMounted(async () => {
    const { data } = await supabase.auth.getSession()
    session.value = data.session
    await cargarNombre(data.session?.user)
    cargando.value = false

    suscripcion = supabase.auth.onAuthStateChange((_evento, nuevaSesion) => {
        session.value = nuevaSesion
        cargarNombre(nuevaSesion?.user)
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
            :nombre="nombre"
            @navegar="vista = $event"
        />

        <FotosView
            v-else-if="vista === 'fotos'"
            tipo="foto"
            :email="session.user.email"
            :nombre="nombre"
            @navegar="vista = $event"
        />

        <FotosView
            v-else-if="vista === 'videos'"
            tipo="video"
            :email="session.user.email"
            :nombre="nombre"
            @navegar="vista = $event"
        />

        <CartasView
            v-else-if="vista === 'cartas'"
            :email="session.user.email"
            :nombre="nombre"
            @navegar="vista = $event"
        />

        <HistoriasView
            v-else
            :email="session.user.email"
            :nombre="nombre"
            @navegar="vista = $event"
        />
    </template>

    <LoginView v-else />
</template>
