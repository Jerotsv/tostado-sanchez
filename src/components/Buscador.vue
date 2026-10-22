<script setup>
const texto = defineModel({ type: String, default: '' })

defineProps({
    marcador: { type: String, default: 'Buscar…' },
})
</script>

<template>
    <label class="relative block w-full sm:max-w-sm">
        <span class="pointer-events-none absolute inset-y-0 left-4 flex items-center text-white/35">
            <svg class="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7">
                <circle cx="11" cy="11" r="6.5" />
                <path d="m16 16 4.5 4.5" stroke-linecap="round" />
            </svg>
        </span>

        <input
            v-model="texto"
            type="text"
            :placeholder="marcador"
            class="w-full rounded-full border border-white/15 bg-night/70 py-2.5 pr-10 pl-11 text-sm text-white outline-none placeholder:text-white/30 focus:border-white/40"
        />

        <button
            v-if="texto"
            type="button"
            class="absolute inset-y-0 right-3 flex items-center text-white/40 transition-colors hover:text-white"
            aria-label="Limpiar búsqueda"
            @click="texto = ''"
        >
            <svg class="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8">
                <path d="M6 6l12 12M18 6L6 18" stroke-linecap="round" />
            </svg>
        </button>
    </label>
</template>
