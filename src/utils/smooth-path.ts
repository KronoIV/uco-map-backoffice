// Suavizado de líneas para pintar rutas y senderos (solo presentación: el ruteo sigue usando los nodos).
// Copia idéntica en uco-map-app/src/navigation/smooth-path.ts y uco-map-admin/src/utils/smooth-path.ts:
// cualquier cambio va en las dos (`npm run check:routing` en el admin lo verifica).

import { haversineDistance, type LatLng, type RoutingNode } from './campus-routing';

/** Tipos de nodo que no se redondean aunque tengan dos aristas: la línea debe pasar justo por ellos. */
const FIXED_NODE_TYPES = new Set(['DOOR', 'BUILDING', 'ENTRANCE']);

/**
 * Redondea las esquinas de una polilínea (Chaikin) sin mover el primer ni el último punto.
 * `maxCutM` limita cuánto se recorta cada esquina, para que dos nodos muy separados no hagan que la curva
 * se coma el giro (y pase por pasto o por un edificio).
 */
export function smoothPath(path: LatLng[], iterations = 3, maxCutM = 4): LatLng[] {
    let pts = path;
    for (let it = 0; it < iterations && pts.length >= 3; it++) {
        const out: LatLng[] = [pts[0]];
        for (let i = 0; i < pts.length - 1; i++) {
            const a = pts[i], b = pts[i + 1];
            const len = haversineDistance(a.lat, a.lng, b.lat, b.lng);
            const t = len > 0 ? Math.min(0.25, maxCutM / len) : 0.25;
            const at = (k: number): LatLng => ({ lat: a.lat + (b.lat - a.lat) * k, lng: a.lng + (b.lng - a.lng) * k });
            if (i > 0) out.push(at(t));
            if (i < pts.length - 2) out.push(at(1 - t));
        }
        out.push(pts[pts.length - 1]);
        pts = out;
    }
    return pts;
}

export interface SmoothChain {
    /** Nodos de la cadena en orden: empieza y termina en un cruce, un extremo o un nodo fijo. */
    nodeIds: string[];
    /** Línea suavizada de la cadena. */
    path: LatLng[];
}

/**
 * Agrupa las aristas en cadenas que van de un cruce o extremo al siguiente y devuelve cada una suavizada.
 * Los cruces (grado ≠ 2) y los nodos DOOR, BUILDING o ENTRANCE quedan fijos. Suavizar arista por arista no sirve:
 * cada arista sola es una recta. Cada arista válida aparece en exactamente una cadena.
 */
export function smoothNetwork(
    nodes: RoutingNode[],
    edges: Array<[string, string]>,
    iterations = 3,
    maxCutM = 4,
): SmoothChain[] {
    const byId = new Map(nodes.map(n => [n.id, n]));
    const adj = new Map<string, string[]>();
    const seen = new Set<string>();
    const key = (a: string, b: string) => (a < b ? a + '|' + b : b + '|' + a);
    for (const [a, b] of edges) {
        if (a === b || !byId.has(a) || !byId.has(b)) continue;
        const k = key(a, b);
        if (seen.has(k)) continue;
        seen.add(k);
        if (!adj.has(a)) adj.set(a, []);
        if (!adj.has(b)) adj.set(b, []);
        adj.get(a)!.push(b);
        adj.get(b)!.push(a);
    }

    const isAnchor = (id: string) =>
        adj.get(id)!.length !== 2 || FIXED_NODE_TYPES.has((byId.get(id)!.nodeType || 'WAYPOINT').toUpperCase());

    const used = new Set<string>();
    const chains: SmoothChain[] = [];
    const walk = (start: string, next: string): string[] => {
        const ids = [start, next];
        used.add(key(start, next));
        let prev = start, cur = next;
        while (cur !== start && !isAnchor(cur)) {
            const step = adj.get(cur)!.find(n => n !== prev && !used.has(key(cur, n)));
            if (step === undefined) break;
            used.add(key(cur, step));
            ids.push(step);
            prev = cur;
            cur = step;
        }
        return ids;
    };
    const emit = (ids: string[]) => {
        const path = smoothPath(ids.map(id => byId.get(id)!.gps), iterations, maxCutM);
        chains.push({ nodeIds: ids, path });
    };

    // Primero desde los cruces y extremos; lo que sobra son anillos sin ningún cruce
    for (const id of adj.keys()) {
        if (!isAnchor(id)) continue;
        for (const n of adj.get(id)!) if (!used.has(key(id, n))) emit(walk(id, n));
    }
    for (const id of adj.keys()) {
        for (const n of adj.get(id)!) if (!used.has(key(id, n))) emit(walk(id, n));
    }
    return chains;
}
