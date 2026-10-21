import crypto from 'node:crypto'

function responder(codigo, cuerpo) {
    return {
        statusCode: codigo,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(cuerpo),
    }
}

async function borrarUno(id, entorno) {
    const { supabaseUrl, supabaseAnonKey, cloud, apiKey, apiSecret, token } = entorno

    const borrado = await fetch(
        `${supabaseUrl}/rest/v1/recuerdos?id=eq.${encodeURIComponent(id)}`,
        {
            method: 'DELETE',
            headers: {
                apikey: supabaseAnonKey,
                Authorization: `Bearer ${token}`,
                Prefer: 'return=representation',
            },
        },
    )

    if (!borrado.ok) {
        return { id, ok: false, error: 'No se pudo borrar el recuerdo.' }
    }

    const filas = await borrado.json()

    if (!Array.isArray(filas) || !filas.length) {
        return { id, ok: false, error: 'Sin permiso para borrar este recuerdo.' }
    }

    const recuerdo = filas[0]
    const recurso = recuerdo.tipo === 'video' ? 'video' : 'image'
    const timestamp = Math.floor(Date.now() / 1000)
    const firma = crypto
        .createHash('sha1')
        .update(`public_id=${recuerdo.archivo}&timestamp=${timestamp}${apiSecret}`)
        .digest('hex')

    const parametros = new URLSearchParams({
        public_id: recuerdo.archivo,
        timestamp: String(timestamp),
        api_key: apiKey,
        signature: firma,
    })

    const respuesta = await fetch(
        `https://api.cloudinary.com/v1_1/${cloud}/${recurso}/destroy`,
        { method: 'POST', body: parametros },
    )

    const resultado = await respuesta.json().catch(() => ({}))

    return { id, ok: true, archivo: resultado.result ?? 'desconocido' }
}

export async function handler(evento) {
    if (evento.httpMethod !== 'POST') {
        return responder(405, { error: 'Método no permitido.' })
    }

    const entorno = {
        cloud: process.env.CLOUDINARY_CLOUD_NAME ?? process.env.VITE_CLOUDINARY_CLOUD_NAME,
        apiKey: process.env.CLOUDINARY_API_KEY,
        apiSecret: process.env.CLOUDINARY_API_SECRET,
        supabaseUrl: process.env.SUPABASE_URL ?? process.env.VITE_SUPABASE_URL,
        supabaseAnonKey: process.env.SUPABASE_ANON_KEY ?? process.env.VITE_SUPABASE_ANON_KEY,
    }

    const cabecera = evento.headers.authorization ?? evento.headers.Authorization ?? ''
    const token = cabecera.replace(/^Bearer /i, '')

    if (!token) {
        return responder(401, { error: 'Falta la sesión.' })
    }

    let ids = []
    try {
        const cuerpo = JSON.parse(evento.body || '{}')
        if (Array.isArray(cuerpo.ids)) ids = cuerpo.ids
        else if (cuerpo.id) ids = [cuerpo.id]
    } catch {
        ids = []
    }

    ids = ids.filter((valor) => typeof valor === 'string' && valor.length > 0)

    if (!ids.length) {
        return responder(400, { error: 'Falta el recuerdo.' })
    }

    const resultados = []

    for (const id of ids) {
        resultados.push(await borrarUno(id, { ...entorno, token }))
    }

    const errores = resultados.filter((resultado) => !resultado.ok)

    return responder(errores.length ? 207 : 200, {
        ok: errores.length === 0,
        borrados: resultados.length - errores.length,
        errores: errores.map((resultado) => resultado.error),
    })
}
