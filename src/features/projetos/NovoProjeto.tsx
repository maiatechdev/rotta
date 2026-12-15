import { Botao, classesBotao } from '@/components/Botao'
import { Campo } from '@/components/Campo'
import { CabecalhoPagina } from '@/components/CabecalhoPagina'
import { Cartao } from '@/components/Cartao'
import { CartaoOpcao } from '@/components/CartaoOpcao'
import { GrupoCampos } from '@/components/GrupoCampos'
import { ListaDefinicao } from '@/components/ListaDefinicao'
import { MensagemErro } from '@/components/MensagemErro'
import { Passos } from '@/components/Passos'
import { SegmentosChevron } from '@/components/SegmentosChevron'
import { TextoSecundario } from '@/components/TextoSecundario'
import { TituloSecao } from '@/components/TituloSecao'
import { Trilha } from '@/components/Trilha'
import { RotaDeMarcos } from '@/components/RotaDeMarcos'
import { Erro } from '@/components/EstadoTela'
import type { NovoProjeto as DadosNovoProjeto } from '@/domain/tipos'
import { formatarData } from '@/lib/datas'
import { useEmpresas } from '@/lib/pessoas'
import { zodResolver } from '@hookform/resolvers/zod'
import { Plus, Trash2 } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { useFieldArray, useForm, type FieldPath } from 'react-hook-form'
import { Link, useNavigate } from 'react-router-dom'
import { z } from 'zod'
import { useCriarProjeto } from './consultas'
import { MODELOS, padroesDoModelo, type Modelo } from './modelos'
import { useHoje } from '@/features/sessao/sessao'
import { useTituloAba } from '@/lib/useTituloAba'

const MAX_MARCOS = 8
const data = z.string().min(1, 'Informe a data.')
const trl = z
  .number({ error: 'Informe um número de 1 a 9.' })
  .int('Informe um número inteiro.')
  .min(1, 'O TRL vai de 1 a 9.')
  .max(9, 'O TRL vai de 1 a 9.')

const esquema = z
  .object({
    modelo: z.enum(['EMBRAPII', 'Genérico']),
    nome: z.string().trim().min(3, 'Dê um nome com pelo menos 3 letras.'),
    inicio: data,
    fim: data,
    trlAtual: trl,
    trlMeta: trl,
    proximaPrestacaoContas: data,
    marcos: z
      .array(z.object({ titulo: z.string().trim().min(3, 'Descreva o marco em poucas palavras.'), prazo: data }))
      .min(1, 'Inclua ao menos um marco.')
      .max(MAX_MARCOS, `Use no máximo ${MAX_MARCOS} marcos.`),
    empresaNome: z.string().trim().min(2, 'Informe a empresa parceira.'),
    emailConvite: z.string().min(1, 'Informe o e-mail do representante.').pipe(z.email('Informe um e-mail válido, como nome@empresa.com.br.')),
  })
  .superRefine((d, ctx) => {
    if (d.inicio && d.fim && d.fim <= d.inicio) {
      ctx.addIssue({ code: 'custom', path: ['fim'], message: 'O fim precisa ser depois do início.' })
    }
    if (Number.isFinite(d.trlAtual) && Number.isFinite(d.trlMeta) && d.trlMeta < d.trlAtual) {
      ctx.addIssue({ code: 'custom', path: ['trlMeta'], message: 'A meta não pode ser menor que o TRL atual.' })
    }
    if (d.inicio && d.proximaPrestacaoContas && d.proximaPrestacaoContas < d.inicio) {
      ctx.addIssue({ code: 'custom', path: ['proximaPrestacaoContas'], message: 'A prestação de contas não pode ser antes do início.' })
    }
    d.marcos.forEach((m, i) => {
      if (m.prazo && d.inicio && d.fim && (m.prazo < d.inicio || m.prazo > d.fim)) {
        ctx.addIssue({ code: 'custom', path: ['marcos', i, 'prazo'], message: 'O prazo precisa estar dentro do período do projeto.' })
        return
      }
      const anterior = d.marcos[i - 1]?.prazo
      if (m.prazo && anterior && m.prazo < anterior) {
        ctx.addIssue({ code: 'custom', path: ['marcos', i, 'prazo'], message: `O prazo não pode ser antes do marco ${i}.` })
      }
    })
  })

type Dados = z.infer<typeof esquema>

const PASSOS = ['Modelo', 'Dados e marcos', 'Empresa parceira'] as const
const CAMPOS_DO_PASSO_2: FieldPath<Dados>[] = ['nome', 'inicio', 'fim', 'trlAtual', 'trlMeta', 'proximaPrestacaoContas', 'marcos']

/** Pré-visualização da rota enquanto os marcos são editados. Só aparece com datas válidas e em ordem. */
function RotaPrevia({ marcos, inicio, prestacao }: { marcos: Array<{ titulo: string; prazo: string }>; inicio: string; prestacao: string }) {
  const hoje = useHoje()
  if (!inicio || marcos.length === 0) return null
  const emOrdem = marcos.every((m, i) => m.prazo > inicio && (i === 0 || m.prazo >= (marcos[i - 1]?.prazo ?? '')))
  if (!emOrdem) {
    return (
      <TextoSecundario as="p" tamanho="pequeno">
        <span role="status">A rota aparece quando todos os marcos tiverem prazo, depois do início do projeto e em ordem.</span>
      </TextoSecundario>
    )
  }
  const lista = marcos.map((m, i) => ({ id: String(i), projetoId: '', ordem: i + 1, titulo: m.titulo || `Marco ${i + 1}`, prazo: m.prazo, estado: 'Planejado' as const, entregas: [] }))
  return (
    <div>
      <TituloSecao nivel={3} tamanho="subsecao" espaco="medio">
        Rota do projeto
      </TituloSecao>
      <RotaDeMarcos marcos={lista} inicio={inicio} hoje={hoje} prestacao={prestacao || undefined} compacta />
    </div>
  )
}

export function NovoProjeto() {
  useTituloAba('Novo projeto')
  const empresas = useEmpresas()
  const hoje = useHoje()
  const navegar = useNavigate()
  const criar = useCriarProjeto()
  const [passo, setPasso] = useState(0)
  const [modeloAplicado, setModeloAplicado] = useState<Modelo | null>(null)
  const titulo = useRef<HTMLHeadingElement>(null)
  const primeiraRenderizacao = useRef(true)

  const { register, handleSubmit, trigger, control, setValue, watch, clearErrors, formState } = useForm<Dados>({
    resolver: zodResolver(esquema),
    mode: 'onTouched',
    defaultValues: { modelo: 'EMBRAPII', inicio: hoje, marcos: [], nome: '', empresaNome: '', emailConvite: '' },
  })
  const { fields, append, remove, replace } = useFieldArray({ control, name: 'marcos' })
  const { errors } = formState
  const modelo = watch('modelo')

  // A cada passo novo, o foco vai para o título dele (leitor de tela e teclado).
  useEffect(() => {
    if (primeiraRenderizacao.current) {
      primeiraRenderizacao.current = false
      return
    }
    titulo.current?.focus()
  }, [passo])

  async function avancar() {
    if (passo === 0) {
      if (modeloAplicado !== modelo) {
        const padroes = padroesDoModelo(modelo, watch('inicio'))
        setValue('fim', padroes.fim)
        setValue('proximaPrestacaoContas', padroes.proximaPrestacaoContas)
        replace(padroes.marcos)
        setModeloAplicado(modelo)
      }
      setPasso(1)
    } else if (passo === 1 && (await trigger(CAMPOS_DO_PASSO_2))) {
      setPasso(2)
    }
  }

  /** O novo marco nasce em branco; o erro de "título vazio" só vale depois que a pessoa tentar avançar. */
  function adicionarMarco() {
    append({ titulo: '', prazo: watch('fim') })
    setTimeout(() => clearErrors('marcos'), 0)
  }

  const enviar = handleSubmit((dados) => {
    const { modelo: m, ...resto } = dados
    const corpo: DadosNovoProjeto = { modelo: m, ...resto }
    criar.mutate(corpo, {
      onSuccess: (projeto) => navegar('/projetos', { state: { criado: projeto.nome } }),
    })
  })

  const resumo = watch()

  return (
    <>
      <Trilha itens={[{ rotulo: 'Projetos', para: '/projetos' }, { rotulo: 'Novo projeto' }]} />
      <CabecalhoPagina titulo="Novo projeto" descricao="Três passos: modelo do financiador, dados e marcos, empresa parceira." />
      <div className="mb-6 max-w-[920px]">
        <Passos
          orientacao="horizontal"
          rotulo="Passos do assistente"
          passos={PASSOS.map((rotulo, i) => ({ rotulo, estado: i < passo ? 'feito' : i === passo ? 'atual' : 'futuro' }))}
        />
      </div>

      <form
        noValidate
        onSubmit={(e) => {
          e.preventDefault()
          if (passo < 2) void avancar()
          else void enviar()
        }}
        className="grid max-w-[920px] gap-6"
      >
        {passo === 0 && (
          <section aria-labelledby="passo-titulo">
            <TituloSecao id="passo-titulo" ref={titulo} tabIndex={-1} espaco="curto">
              Modelo do financiador
            </TituloSecao>
            <TextoSecundario as="p" tamanho="corpo" className="mb-4">
              O modelo preenche marcos e prazos sugeridos. Você pode editar tudo no passo seguinte.
            </TextoSecundario>
            <GrupoCampos legenda="Modelo do financiador" className="grid grid-cols-2 gap-4 max-md:grid-cols-1">
              {(Object.keys(MODELOS) as Modelo[]).map((chave) => {
                const marcos = MODELOS[chave].marcos
                return (
                  <CartaoOpcao key={chave} titulo={MODELOS[chave].titulo} descricao={MODELOS[chave].descricao} value={chave} {...register('modelo')}>
                    <SegmentosChevron
                      decorativo
                      valor={marcos.length}
                      total={marcos.length}
                      rotulo="Rota sugerida"
                      pesos={marcos.map(([, mes], i) => mes - (marcos[i - 1]?.[1] ?? 0))}
                    />
                    <TextoSecundario numeros>{marcos.length} marcos sugeridos em 12 meses</TextoSecundario>
                  </CartaoOpcao>
                )
              })}
            </GrupoCampos>
          </section>
        )}

        {passo === 1 && (
          <section aria-labelledby="passo-titulo" className="grid gap-6">
            <div>
              <TituloSecao id="passo-titulo" ref={titulo} tabIndex={-1} espaco="curto">
                Dados e marcos
              </TituloSecao>
              <TextoSecundario as="p" tamanho="corpo">Modelo {MODELOS[modelo].titulo}. Ajuste os valores sugeridos.</TextoSecundario>
            </div>
            <Campo rotulo="Nome do projeto" erro={errors.nome?.message} autoComplete="off" {...register('nome')} />
            <div className="grid grid-cols-3 gap-4 max-md:grid-cols-1">
              <Campo rotulo="Início" type="date" erro={errors.inicio?.message} {...register('inicio')} />
              <Campo rotulo="Fim" type="date" erro={errors.fim?.message} {...register('fim')} />
              <Campo rotulo="Próxima prestação de contas" type="date" erro={errors.proximaPrestacaoContas?.message} {...register('proximaPrestacaoContas')} />
            </div>
            <div className="grid grid-cols-3 gap-4 max-md:grid-cols-1">
              <Campo rotulo="TRL atual (1 a 9)" type="number" inputMode="numeric" min={1} max={9} erro={errors.trlAtual?.message} {...register('trlAtual', { valueAsNumber: true })} />
              <Campo rotulo="TRL meta (1 a 9)" type="number" inputMode="numeric" min={1} max={9} erro={errors.trlMeta?.message} {...register('trlMeta', { valueAsNumber: true })} />
            </div>

            <RotaPrevia marcos={resumo.marcos} inicio={resumo.inicio} prestacao={resumo.proximaPrestacaoContas} />

            <GrupoCampos legenda="Marcos" legendaVisivel className="grid gap-3">
              {fields.map((campo, i) => (
                <div key={campo.id} className="grid grid-cols-[minmax(0,1fr)_180px_auto] items-start gap-3 max-md:grid-cols-1">
                  <Campo rotulo={`Título do marco ${i + 1}`} erro={errors.marcos?.[i]?.titulo?.message} autoComplete="off" {...register(`marcos.${i}.titulo`)} />
                  <Campo rotulo={`Prazo do marco ${i + 1}`} type="date" erro={errors.marcos?.[i]?.prazo?.message} {...register(`marcos.${i}.prazo`)} />
                  <Botao variante="texto" className="mt-6 max-md:mt-0 max-md:justify-self-start" onClick={() => remove(i)} disabled={fields.length === 1} aria-label={`Remover marco ${i + 1}`}>
                    <Trash2 aria-hidden size={16} strokeWidth={1.75} />
                    Remover
                  </Botao>
                </div>
              ))}
              {typeof errors.marcos?.message === 'string' && <MensagemErro>{errors.marcos.message}</MensagemErro>}
              {errors.marcos?.root?.message && <MensagemErro>{errors.marcos.root.message}</MensagemErro>}
              <div>
                <Botao disabled={fields.length >= MAX_MARCOS} onClick={adicionarMarco}>
                  <Plus aria-hidden size={16} strokeWidth={1.75} />
                  Adicionar marco
                </Botao>
                {fields.length >= MAX_MARCOS && (
                  <TextoSecundario as="span" tamanho="pequeno" className="ml-3">
                    Limite de {MAX_MARCOS} marcos.
                  </TextoSecundario>
                )}
              </div>
            </GrupoCampos>
          </section>
        )}

        {passo === 2 && (
          <section aria-labelledby="passo-titulo" className="grid gap-6">
            <div>
              <TituloSecao id="passo-titulo" ref={titulo} tabIndex={-1} espaco="curto">
                Empresa parceira
              </TituloSecao>
              <TextoSecundario as="p" tamanho="corpo">O representante recebe um convite e passa a acompanhar o projeto e aprovar entregas. Se o e-mail já tem conta, não precisa de convite.</TextoSecundario>
            </div>
            <div className="grid grid-cols-2 gap-4 max-md:grid-cols-1">
              <div>
                <Campo rotulo="Empresa parceira" list="empresas-conhecidas" erro={errors.empresaNome?.message} autoComplete="off" {...register('empresaNome')} />
                <datalist id="empresas-conhecidas">
                  {empresas.map((e) => (
                    <option key={e.id} value={e.nome} />
                  ))}
                </datalist>
              </div>
              <Campo rotulo="E-mail do representante" type="email" erro={errors.emailConvite?.message} autoComplete="off" {...register('emailConvite')} />
            </div>

            <Cartao preenchimento="medio">
              <TituloSecao nivel={3} tamanho="subsecao" espaco="medio">
                Resumo
              </TituloSecao>
              <ListaDefinicao
                itens={[
                  { termo: 'Projeto', valor: resumo.nome || 'Sem nome' },
                  { termo: 'Financiador', valor: MODELOS[modelo].titulo },
                  { termo: 'Período', valor: resumo.inicio && resumo.fim ? `${formatarData(resumo.inicio)} a ${formatarData(resumo.fim)}` : '', numerico: true },
                  { termo: 'TRL', valor: `${resumo.trlAtual}, meta ${resumo.trlMeta}`, numerico: true },
                  { termo: 'Marcos', valor: resumo.marcos.length },
                ]}
              />
            </Cartao>

            {criar.isError && <Erro mensagem={criar.error.message} />}
          </section>
        )}

        <div className="flex items-center gap-3">
          {passo > 0 && (
            <Botao onClick={() => setPasso(passo - 1)} disabled={criar.isPending}>
              Voltar
            </Botao>
          )}
          {passo < 2 ? (
            <Botao type="submit" variante="primario">
              Continuar
            </Botao>
          ) : (
            <Botao type="submit" variante="primario" disabled={criar.isPending}>
              {criar.isPending ? 'Criando projeto' : 'Criar projeto'}
            </Botao>
          )}
          <Link to="/projetos" className={classesBotao('texto')}>
            Cancelar
          </Link>
        </div>
      </form>
    </>
  )
}
