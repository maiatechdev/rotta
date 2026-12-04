export const caminhoProjeto = (projetoId: string) => `/projetos/${projetoId}`

export const caminhoEntrega = (entrega: { projetoId: string; id: string }) => `/projetos/${entrega.projetoId}/entregas/${entrega.id}`
