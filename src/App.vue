<script setup>
const fondo = '/japon.jpg'

const enlaces = [
    { texto: 'Inicio', href: '#' },
    { texto: 'Fotos', href: '#fotos' },
    { texto: 'Cartas', href: '#cartas' },
    { texto: 'Historias', href: '#historias' },
    { texto: 'Línea de tiempo', href: '#linea-de-tiempo' },
]
</script>

<template>
    <main class="relative flex min-h-screen w-full flex-col overflow-hidden bg-night">
        <!-- Fondo provisional (se ve si no existe public/japon.jpg) -->
        <div
            class="absolute inset-0 bg-ink bg-cover bg-center bg-no-repeat"
            style="background-image: url('/japon-placeholder.svg')"
        ></div>

        <!-- Relleno lateral: la misma foto, ampliada y desenfocada -->
        <div
            class="absolute inset-0 scale-125 bg-ink bg-cover bg-center opacity-70 blur-3xl"
            :style="{ backgroundImage: `url('${fondo}')` }"
        ></div>

        <!-- Tu foto de Japón: public/japon.jpg -->
        <div
            class="absolute inset-0 scale-105 bg-cover bg-center bg-no-repeat"
            :style="{ backgroundImage: `url('${fondo}')` }"
        ></div>

        <!-- Capas de oscurecido para el look cinematográfico -->
        <div
            class="absolute inset-0 bg-gradient-to-b from-black/75 via-black/35 to-night"
        ></div>
        <div
            class="absolute inset-0 bg-[radial-gradient(ellipse_at_center,transparent_15%,#070b10_88%)]"
        ></div>

        <!-- Barra superior -->
        <header
            class="animate-rise relative z-20 flex items-center justify-between gap-6 px-6 pt-8 sm:px-12"
        >
            <span class="text-[10px] tracking-[0.45em] text-white/35">TS</span>

            <nav class="hidden items-center gap-10 md:flex">
                <a
                    v-for="enlace in enlaces"
                    :key="enlace.texto"
                    :href="enlace.href"
                    class="text-[10px] uppercase tracking-[0.3em] text-white/65 transition-colors duration-300 hover:text-white"
                >
                    {{ enlace.texto }}
                </a>
            </nav>

            <button
                type="button"
                class="flex flex-col gap-1.5 md:hidden"
                aria-label="Abrir menú"
            >
                <span class="h-px w-6 bg-white/70"></span>
                <span class="h-px w-6 bg-white/70"></span>
            </button>

            <span class="hidden text-[10px] tracking-[0.45em] text-white/35 md:block">
                MMXXVI
            </span>
        </header>

        <!-- Emblema central -->
        <div class="pointer-events-none absolute inset-0 z-10 flex items-center justify-center">
            <div
                class="animate-bloom relative flex h-[280px] w-[280px] items-center justify-center sm:h-[360px] sm:w-[360px]"
            >
                <!-- Rombo de fondo -->
                <div class="absolute inset-0 rotate-45 rounded-[26%] border border-white/12"></div>
                <div class="absolute inset-6 rotate-45 rounded-[26%] bg-white/5 backdrop-blur-[2px]"></div>

                <!-- Aro con el monograma -->
                <div
                    class="relative flex h-40 w-40 flex-col items-center justify-center rounded-full border border-white/25 bg-white/5 backdrop-blur-md sm:h-48 sm:w-48"
                >
                    <span class="font-serif text-5xl leading-none text-white/90 sm:text-6xl">
                        TS
                    </span>
                    <span class="mt-2 text-[8px] uppercase tracking-[0.4em] text-white/45">
                        Familia
                    </span>
                </div>
            </div>
        </div>

        <!-- Flechas laterales -->
        <button
            type="button"
            aria-label="Recuerdo anterior"
            class="absolute top-1/2 left-3 z-20 hidden -translate-y-1/2 text-white/35 transition-colors duration-300 hover:text-white sm:block"
        >
            <svg class="h-8 w-8" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1">
                <path d="M15 5l-7 7 7 7" stroke-linecap="round" stroke-linejoin="round" />
            </svg>
        </button>
        <button
            type="button"
            aria-label="Recuerdo siguiente"
            class="absolute top-1/2 right-3 z-20 hidden -translate-y-1/2 text-white/35 transition-colors duration-300 hover:text-white sm:block"
        >
            <svg class="h-8 w-8" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1">
                <path d="M9 5l7 7-7 7" stroke-linecap="round" stroke-linejoin="round" />
            </svg>
        </button>

        <!-- Texto inferior -->
        <div class="relative z-20 mt-auto px-6 pb-16 sm:px-12 sm:pb-20">
            <div class="mx-auto max-w-3xl text-center">
                <p
                    class="animate-rise mb-5 text-[10px] uppercase tracking-[0.5em] text-white/50"
                    style="animation-delay: 0.25s"
                >
                    Tostado Sánchez
                </p>

                <h1
                    class="animate-rise font-serif text-4xl leading-[1.05] font-light sm:text-6xl lg:text-7xl"
                    style="animation-delay: 0.4s"
                >
                    Nuestra historia,
                    <br />
                    <span class="italic text-white/80">contada en familia.</span>
                </h1>

                <div
                    class="animate-rise mx-auto my-7 h-px w-24 bg-gradient-to-r from-azul via-verde to-rojo opacity-80"
                    style="animation-delay: 0.55s"
                ></div>

                <p
                    class="animate-rise mx-auto max-w-xl text-sm leading-relaxed font-light text-white/60 sm:text-base"
                    style="animation-delay: 0.7s"
                >
                    Un lugar tranquilo donde guardar las fotos, las cartas y los recuerdos
                    que nos hacen ser quienes somos.
                </p>

                <button
                    type="button"
                    class="animate-rise mt-9 inline-flex items-center gap-3 rounded-full border border-white/25 bg-white/5 px-7 py-3 text-[10px] uppercase tracking-[0.3em] text-white/80 backdrop-blur-sm transition-all duration-300 hover:border-white/60 hover:bg-white hover:text-night"
                    style="animation-delay: 0.85s"
                >
                    Entrar
                    <svg class="h-3 w-3" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                        <path d="M5 12h14M13 6l6 6-6 6" stroke-linecap="round" stroke-linejoin="round" />
                    </svg>
                </button>
            </div>
        </div>

        <!-- Indicador de scroll -->
        <div
            class="animate-sway pointer-events-none absolute bottom-4 left-1/2 z-20 hidden -translate-x-1/2 flex-col items-center gap-2 sm:flex"
        >
            <span class="h-8 w-px bg-gradient-to-b from-white/50 to-transparent"></span>
        </div>
    </main>
</template>
