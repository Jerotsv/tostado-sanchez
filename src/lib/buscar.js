export function normalizar(valor) {
    return String(valor ?? '')
        .toLowerCase()
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
}

export function coincide(terminos, texto) {
    if (!terminos.length) return true
    const buscable = normalizar(texto)
    return terminos.every((termino) => buscable.includes(termino))
}

export function terminosDe(busqueda) {
    return normalizar(busqueda).split(/\s+/).filter(Boolean)
}
