const CLOUD = import.meta.env.VITE_CLOUDINARY_CLOUD_NAME
const PRESET = import.meta.env.VITE_CLOUDINARY_UPLOAD_PRESET
const BASE = `https://res.cloudinary.com/${CLOUD}`

const MAX_IMAGEN = 25 * 1024 * 1024
const MAX_VIDEO = 150 * 1024 * 1024

function esVideo(archivo) {
    return archivo.type?.startsWith('video/') ?? false
}

export function subirACloudinary(archivo, alProgresar) {
    const limite = esVideo(archivo) ? MAX_VIDEO : MAX_IMAGEN
    const maxMb = Math.round(limite / (1024 * 1024))

    if (archivo.size > limite) {
        const pesaMb = (archivo.size / (1024 * 1024)).toFixed(1)
        return Promise.reject(
            new Error(`"${archivo.name}" pesa ${pesaMb} MB y el máximo es ${maxMb} MB.`),
        )
    }

    return new Promise((resolve, reject) => {
        const datos = new FormData()
        datos.append('file', archivo)
        datos.append('upload_preset', PRESET)

        const peticion = new XMLHttpRequest()
        peticion.open('POST', `https://api.cloudinary.com/v1_1/${CLOUD}/auto/upload`)

        peticion.upload.onprogress = (evento) => {
            if (evento.lengthComputable && alProgresar) {
                alProgresar(Math.round((evento.loaded / evento.total) * 100))
            }
        }

        peticion.onload = () => {
            let respuesta = null
            try {
                respuesta = JSON.parse(peticion.responseText)
            } catch {
                respuesta = null
            }

            if (peticion.status >= 200 && peticion.status < 300 && respuesta?.public_id) {
                resolve(respuesta)
                return
            }

            reject(new Error(respuesta?.error?.message ?? 'No se pudo subir el archivo.'))
        }

        peticion.onerror = () => reject(new Error('Fallo de red al subir el archivo.'))
        peticion.send(datos)
    })
}

export function urlMiniatura(publicId, tipo) {
    if (tipo === 'video') {
        return `${BASE}/video/upload/w_500,c_fill,q_auto,f_jpg/${publicId}.jpg`
    }
    return `${BASE}/image/upload/f_auto,q_auto,w_500,c_fill/${publicId}`
}

export function urlCompleta(publicId, tipo) {
    if (tipo === 'video') {
        return `${BASE}/video/upload/q_auto/${publicId}.mp4`
    }
    return `${BASE}/image/upload/f_auto,q_auto,w_1800/${publicId}`
}
