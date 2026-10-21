import { defineConfig, loadEnv } from 'vite'
import vue from '@vitejs/plugin-vue'
import tailwindcss from '@tailwindcss/vite'
import { handler as borrarRecuerdo } from './netlify/functions/borrar.mjs'

export default defineConfig(({ mode }) => {
    const entorno = loadEnv(mode, process.cwd(), '')
    Object.assign(process.env, entorno)

    return {
        plugins: [
            vue(),
            tailwindcss(),
            {
                name: 'funciones-locales',
                configureServer(servidor) {
                    servidor.middlewares.use('/api/borrar', async (peticion, respuesta) => {
                        let cuerpo = ''
                        for await (const trozo of peticion) cuerpo += trozo

                        const resultado = await borrarRecuerdo({
                            httpMethod: peticion.method,
                            headers: peticion.headers,
                            body: cuerpo,
                        })

                        respuesta.statusCode = resultado.statusCode
                        respuesta.setHeader('Content-Type', 'application/json')
                        respuesta.end(resultado.body)
                    })
                },
            },
        ],
        server: {
            host: true,
            port: 5173,
        },
    }
})
