<script setup>
import { onMounted, onUnmounted, ref } from 'vue'
import Cabecera from '../components/Cabecera.vue'

defineProps({
    email: { type: String, default: '' },
    nombre: { type: String, default: '' },
})

const emit = defineEmits(['navegar'])

const fondo = '/japon.jpg'

const frases = [
    'Incluso la persona más pequeña puede cambiar el curso del futuro.',
    'Veo en vuestros ojos el mismo miedo que encogería mi propio corazón. Pudiera llegar el día en que el valor de los Hombres decayera, en que olvidáramos a nuestros compañeros y se rompieran los lazos de nuestra comunidad, pero hoy no es ese día…',
    'Prefiero vivir toda una vida mortal a tu lado, que enfrentarme a todas las edades de este mundo solo.',
    'No os diré no lloréis, pues no todas las lágrimas del mundo son amargas.',
    'Te habría acompañado hasta el final, hasta los mismos fuegos de Mordor.',
    'Lo único que podemos decidir es qué hacer con el tiempo que se nos ha dado.',
    'Amigos míos, no debéis inclinaros ante nadie.',
]

const indiceFrase = ref(0)
let temporizador = null

onMounted(() => {
    temporizador = setInterval(() => {
        indiceFrase.value = (indiceFrase.value + 1) % frases.length
    }, 8000)
})

onUnmounted(() => {
    if (temporizador) clearInterval(temporizador)
})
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
        <Cabecera
            :email="email"
            :nombre="nombre"
            vista="inicio"
            @navegar="emit('navegar', $event)"
        />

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
                    <span class="kanji text-3xl leading-none text-white/90 sm:text-4xl">
                        家族
                    </span>
                </div>
            </div>
        </div>

        <!-- Texto inferior -->
        <div class="relative z-20 mt-auto px-6 pb-16 sm:px-12 sm:pb-20">
            <div class="mx-auto max-w-3xl text-center">
                <h1
                    class="animate-rise font-serif text-4xl leading-[1.05] font-light sm:text-6xl lg:text-7xl"
                    style="animation-delay: 0.4s"
                >
                    Nuestra historia,
                    <br />
                    <span class="italic text-white/80">contada en familia.</span>
                </h1>

                <div
                    class="animate-rise mx-auto mt-7 flex min-h-28 max-w-xl flex-col justify-center"
                    style="animation-delay: 0.7s"
                >
                    <Transition name="frase" mode="out-in">
                        <p
                            :key="indiceFrase"
                            class="text-sm leading-relaxed font-light text-white/60 sm:text-base"
                        >
                            {{ frases[indiceFrase] }}
                        </p>
                    </Transition>
                </div>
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

<style scoped>
.kanji {
    font-family:
        'Yu Mincho',
        'Hiragino Mincho ProN',
        'Noto Serif JP',
        'MS Mincho',
        serif;
    letter-spacing: 0.12em;
}

.frase-enter-active,
.frase-leave-active {
    transition:
        opacity 0.6s ease,
        transform 0.6s ease;
}

.frase-enter-from {
    opacity: 0;
    transform: translateY(6px);
}

.frase-leave-to {
    opacity: 0;
    transform: translateY(-6px);
}
</style>
