// A página usa zoom (--escala-ui em index.css): mouse, innerWidth e getBoundingClientRect vêm em
// pixels de tela, mas o que escrevemos no style é reduzido pelo zoom outra vez. Dividir desfaz isso.
export const zoomDe = (el: Element) => (el as Element & { currentCSSZoom?: number }).currentCSSZoom ?? 1;
