<script setup>
import { ref } from 'vue'
import { supabase } from '../lib/supabase'

const email = ref('')
const password = ref('')
const error = ref('')
const cargando = ref(false)

const fondo = '/japon.jpg'

async function entrar() {
    error.value = ''
    cargando.value = true

    const { error: fallo } = await supabase.auth.signInWithPassword({
        email: email.value.trim(),
        password: password.value,
    })

    if (fallo) {
        error.value = traducir(fallo.message)
    }

    cargando.value = false
}

function traducir(mensaje) {
    if (mensaje.includes('Invalid login credentials')) {
        return 'Correo o contraseña incorrectos.'
    }
    if (mensaje.includes('Email not confirmed')) {
        return 'Todavía no has confirmado el correo.'
    }
    if (mensaje.includes('rate limit')) {
        return 'Demasiados intentos. Espera un momento.'
    }
    return mensaje
}
</script>

<template>
    <main class="relative flex min-h-screen items-center justify-center overflow-hidden bg-night px-6 py-16">
        <div
            class="absolute inset-0 bg-ink bg-cover bg-center"
            style="background-image: url('/japon-placeholder.svg')"
        ></div>
        <div
            class="absolute inset-0 scale-110 bg-cover bg-center opacity-80 blur-2xl"
            :style="{ backgroundImage: `url('${fondo}')` }"
        ></div>
        <div
            class="absolute inset-0 scale-105 bg-cover bg-center"
            :style="{ backgroundImage: `url('${fondo}')` }"
        ></div>
        <div class="absolute inset-0 bg-gradient-to-b from-night/85 via-night/70 to-night"></div>

        <section class="animate-rise relative z-10 w-full max-w-sm">
            <div class="mb-9 text-center">
                <div
                    class="mx-auto flex h-20 w-20 flex-col items-center justify-center rounded-full border border-white/25 bg-white/5 backdrop-blur-md"
                >
                    <span class="font-serif text-2xl leading-none text-white/90">TS</span>
                </div>
                <h1 class="mt-6 font-serif text-3xl font-light">Bienvenida a casa</h1>
                <p class="mt-2 text-[10px] uppercase tracking-[0.4em] text-white/45">
                    Tostado Sánchez
                </p>
            </div>

            <form
                class="rounded-3xl border border-white/15 bg-white/5 p-7 backdrop-blur-md"
                @submit.prevent="entrar"
            >
                <label class="block">
                    <span class="text-[10px] uppercase tracking-[0.3em] text-white/50">
                        Correo
                    </span>
                    <input
                        v-model="email"
                        type="email"
                        required
                        autocomplete="email"
                        class="mt-2 w-full rounded-xl border border-white/15 bg-night/50 px-4 py-3 text-sm text-white outline-none transition-colors placeholder:text-white/25 focus:border-white/40"
                        placeholder="tu@correo.com"
                    />
                </label>

                <label class="mt-5 block">
                    <span class="text-[10px] uppercase tracking-[0.3em] text-white/50">
                        Contraseña
                    </span>
                    <input
                        v-model="password"
                        type="password"
                        required
                        autocomplete="current-password"
                        class="mt-2 w-full rounded-xl border border-white/15 bg-night/50 px-4 py-3 text-sm text-white outline-none transition-colors placeholder:text-white/25 focus:border-white/40"
                        placeholder="••••••••"
                    />
                </label>

                <p v-if="error" class="mt-5 text-sm text-rojo/90">
                    {{ error }}
                </p>

                <button
                    type="submit"
                    :disabled="cargando"
                    class="mt-7 w-full rounded-xl border border-white/25 bg-white/10 px-6 py-3 text-[10px] uppercase tracking-[0.3em] text-white transition-all duration-300 hover:bg-white hover:text-night disabled:cursor-not-allowed disabled:opacity-50"
                >
                    {{ cargando ? 'Entrando…' : 'Entrar' }}
                </button>
            </form>

            <p class="mt-7 text-center text-xs text-white/35">
                Solo para la familia. Pide tu acceso a papá o mamá.
            </p>
        </section>
    </main>
</template>
