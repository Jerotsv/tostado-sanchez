import crypto from 'node:crypto'

function responder(codigo, cuerpo) {
    return {
        statusCode: codigo,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(cuerpo),
    }
}

export async function handler(evento) {
    if (evento.httpMethod !== 'POST') {
        return responder(405, { error: 'Método no permitido.' })
    }

    const cloud = process.env.CLOUDINARY_CLOUD_NAME ?? process.env.VITE_CLOUDINARY_CLOUD_NAME
    const apiKey = process.env.CLOUDINARY_API_KEY
    const apiSecret = process.env.CLOUDINARY_API_SECRET
    const supabaseUrl = process.env.SUPABASE_URL ?? process.env.VITE_SUPABASE_URL
    const supabaseAnonKey = process.env.SUPABASE_ANON_KEY ?? process.env.VITE_SUPABASE_ANON_KEY

    const cabecera = evento.headers.authorization ?? evento.headers.Authorization ?? ''
    const token = cabecera.replace(/^Bearer /i, '')

    if (!token) {
        return responder(401, { error: 'Falta la sesión.' })
    }

    let id = null
    try {
        id = JSON.parse(evento.body || '{}').id
    } catch {
        id = null
    }

    if (!id) {
        return responder(400, { error: 'Falta el recuerdo.' })
    }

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
        return responder(403, { error: 'No se pudo borrar el recuerdo.' })
    }

    const filas = await borrado.json()

    if (!Array.isArray(filas) || !filas.length) {
        return responder(403, { error: 'No tienes permiso para borrar este recuerdo.' })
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

    return responder(200, { ok: true, archivo: resultado.result ?? 'desconocido' })
}
