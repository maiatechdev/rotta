import { Botao } from '@/components/Botao'
import { Campo } from '@/components/Campo'
import { CabecalhoPagina } from '@/components/CabecalhoPagina'
import { Cartao } from '@/components/Cartao'
import { RotaDeMarcos } from '@/components/RotaDeMarcos'
import { Erro } from '@/components/EstadoTela'
import type { NovoProjeto as DadosNovoProjeto } from '@/domain/tipos'
import { cn } from '@/lib/cn'
import { formatarData, HOJE_DEMO } from '@/lib/datas'
import { EMPRESAS } from '@/mocks/dados'
import { zodResolver } from '@hookform/resolvers/zod'
import { Check, Plus, Trash2 } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { useFieldArray, useForm, type FieldPath } from 'react-hook-form'
import { Link, useNavigate } from 'react-router-dom'
import { z } from 'zod'
import { useCriarProjeto } from './consultas'
import { MODELOS, padroesDoModelo, type Modelo } from './modelos'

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

const FORMA_CHEVRON = 'polygon(0 0, calc(100% - 12px) 0, 100% 50%, calc(100% - 12px) 100%, 0 100%, 12px 50%)'
const FORMA_PRIMEIRO = 'polygon(0 0, calc(100% - 12px) 0, 100% 50%, calc(100% - 12px) 100%, 0 100%)'

/** Passos em chevron: o atual em azul, os concluídos com marca de verificação, os próximos em contorno. */
function Passos({ atual }: { atual: number }) {
  return (
    <ol aria-label="Passos do assistente" className="m-0 mb-6 flex max-w-[920px] list-none gap-1 p-0 text-[14px]">
      {PASSOS.map((nome, i) => {
        const feito = i < atual
        const agora = i === atual
        return (
          <li key={nome} aria-current={agora ? 'step' : undefined} className="min-w-0 flex-1">
            <span
              style={{ clipPath: i === 0 ? FORMA_PRIMEIRO : FORMA_CHEVRON }}
              className={cn(
                'flex h-11 items-center gap-2 pr-5 font-semibold',
                i === 0 ? 'pl-4' : 'pl-7',
                agora ? 'bg-apoio text-on-apoio' : feito ? 'bg-raised text-ink' : 'bg-line text-muted',
              )}
            >
              {feito ? <Check aria-hidden size={16} strokeWidth={2.5} className="shrink-0 text-aprovado" /> : <span className="numeros shrink-0">{i + 1}</span>}
              <span className="truncate">
                <span className="sr-only">Passo {i + 1} de 3: </span>
                {nome}
                {feito && <span className="sr-only"> (concluído)</span>}
              </span>
            </span>
          </li>
        )
      })}
    </ol>
  )
}

/** Rota sugerida pelo modelo: um chevron por marco, largura proporcional ao prazo. */
function RotaSugerida({ modelo }: { modelo: Modelo }) {
  const marcos = MODELOS[modelo].marcos
  return (
    <span aria-hidden className="flex gap-0.5">
      {marcos.map(([titulo, mes], i) => (
        <span
          key={titulo}
          style={{ flex: `${mes - (marcos[i - 1]?.[1] ?? 0)} 1 0`, clipPath: i === 0 ? 'polygon(0 0, calc(100% - 6px) 0, 100% 50%, calc(100% - 6px) 100%, 0 100%)' : 'polygon(0 0, calc(100% - 6px) 0, 100% 50%, calc(100% - 6px) 100%, 0 100%, 6px 50%)' }}
          className="h-3 bg-apoio"
        />
      ))}
    </span>
  )
}

/** Pré-visualização da rota enquanto os marcos são editados. Só aparece com datas válidas e em ordem. */
function RotaPrevia({ marcos, inicio, prestacao }: { marcos: Array<{ titulo: string; prazo: string }>; inicio: string; prestacao: string }) {
  if (!inicio || marcos.length === 0) return null
  const emOrdem = marcos.every((m, i) => m.prazo > inicio && (i === 0 || m.prazo >= (marcos[i - 1]?.prazo ?? '')))
  if (!emOrdem) {
    return (
      <p role="status" className="m-0 text-[13px] text-muted">
        A rota aparece quando todos os marcos tiverem prazo, depois do início do projeto e em ordem.
      </p>
    )
  }
  const lista = marcos.map((m, i) => ({ id: String(i), projetoId: '', ordem: i + 1, titulo: m.titulo || `Marco ${i + 1}`, prazo: m.prazo, estado: 'Planejado' as const, entregas: [] }))
  return (
    <div>
      <h3 className="mb-2 text-[15px] font-semibold">Rota do projeto</h3>
      <RotaDeMarcos marcos={lista} inicio={inicio} hoje={HOJE_DEMO} prestacao={prestacao || undefined} compacta />
    </div>
  )
}

export function NovoProjeto() {
  const navegar = useNavigate()
  const criar = useCriarProjeto()
  const [passo, setPasso] = useState(0)
  const [modeloAplicado, setModeloAplicado] = useState<Modelo | null>(null)
  const titulo = useRef<HTMLHeadingElement>(null)
  const primeiraRenderizacao = useRef(true)

  const { register, handleSubmit, trigger, control, setValue, watch, clearErrors, formState } = useForm<Dados>({
    resolver: zodResolver(esquema),
    mode: 'onTouched',
    defaultValues: { modelo: 'EMBRAPII', inicio: HOJE_DEMO, marcos: [], nome: '', empresaNome: '', emailConvite: '' },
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
      <nav aria-label="Onde você está" className="mb-2 text-[13px] text-muted">
        <Link to="/projetos" className="hover:underline">
          Projetos
        </Link>
        {' / Novo projeto'}
      </nav>
      <CabecalhoPagina titulo="Novo projeto" descricao="Três passos: modelo do financiador, dados e marcos, empresa parceira." />
      <Passos atual={passo} />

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
            <h2 id="passo-titulo" ref={titulo} tabIndex={-1} className="mb-1 text-xl font-medium">
              Modelo do financiador
            </h2>
            <p className="mb-4 text-muted">O modelo preenche marcos e prazos sugeridos. Você pode editar tudo no passo seguinte.</p>
            <fieldset className="m-0 grid grid-cols-2 gap-4 border-0 p-0 max-md:grid-cols-1">
              <legend className="sr-only">Modelo do financiador</legend>
              {(Object.keys(MODELOS) as Modelo[]).map((chave) => (
                <label
                  key={chave}
                  className="flex cursor-pointer flex-col gap-2 rounded-md border border-line-strong bg-raised p-4 has-[:checked]:border-apoio has-[:checked]:outline has-[:checked]:outline-2 has-[:checked]:outline-apoio has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2"
                >
                  <span className="flex items-center gap-2 text-[17px] font-semibold">
                    <input type="radio" value={chave} className="size-4 accent-[var(--azul-apoio)]" {...register('modelo')} />
                    {MODELOS[chave].titulo}
                  </span>
                  <span className="text-muted">{MODELOS[chave].descricao}</span>
                  <RotaSugerida modelo={chave} />
                  <span className="numeros text-xs font-normal text-muted">
                    {MODELOS[chave].marcos.length} marcos sugeridos em 12 meses
                  </span>
                </label>
              ))}
            </fieldset>
          </section>
        )}

        {passo === 1 && (
          <section aria-labelledby="passo-titulo" className="grid gap-6">
            <div>
              <h2 id="passo-titulo" ref={titulo} tabIndex={-1} className="mb-1 text-xl font-medium">
                Dados e marcos
              </h2>
              <p className="text-muted">Modelo {MODELOS[modelo].titulo}. Ajuste os valores sugeridos.</p>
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

            <fieldset className="m-0 grid gap-3 border-0 p-0">
              <legend className="mb-1 text-[15px] font-semibold">Marcos</legend>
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
              {typeof errors.marcos?.message === 'string' && <p className="text-[13px] text-atrasado">{errors.marcos.message}</p>}
              {errors.marcos?.root?.message && <p className="text-[13px] text-atrasado">{errors.marcos.root.message}</p>}
              <div>
                <Botao disabled={fields.length >= MAX_MARCOS} onClick={adicionarMarco}>
                  <Plus aria-hidden size={16} strokeWidth={1.75} />
                  Adicionar marco
                </Botao>
                {fields.length >= MAX_MARCOS && <span className="ml-3 text-[13px] text-muted">Limite de {MAX_MARCOS} marcos.</span>}
              </div>
            </fieldset>
          </section>
        )}

        {passo === 2 && (
          <section aria-labelledby="passo-titulo" className="grid gap-6">
            <div>
              <h2 id="passo-titulo" ref={titulo} tabIndex={-1} className="mb-1 text-xl font-medium">
                Empresa parceira
              </h2>
              <p className="text-muted">A empresa recebe um convite por e-mail e passa a acompanhar o projeto e aprovar entregas.</p>
            </div>
            <div className="grid grid-cols-2 gap-4 max-md:grid-cols-1">
              <div>
                <Campo rotulo="Empresa parceira" list="empresas-conhecidas" erro={errors.empresaNome?.message} autoComplete="off" {...register('empresaNome')} />
                <datalist id="empresas-conhecidas">
                  {EMPRESAS.map((e) => (
                    <option key={e.id} value={e.nome} />
                  ))}
                </datalist>
              </div>
              <Campo rotulo="E-mail do representante" type="email" erro={errors.emailConvite?.message} autoComplete="off" {...register('emailConvite')} />
            </div>

            <Cartao className="p-4">
              <h3 className="mb-2 text-[17px] font-semibold">Resumo</h3>
              <dl className="m-0 grid grid-cols-[160px_minmax(0,1fr)] gap-x-4 gap-y-1 text-[14px] max-md:grid-cols-1">
                <dt className="text-muted">Projeto</dt>
                <dd className="m-0">{resumo.nome || 'Sem nome'}</dd>
                <dt className="text-muted">Financiador</dt>
                <dd className="m-0">{MODELOS[modelo].titulo}</dd>
                <dt className="text-muted">Período</dt>
                <dd className="numeros m-0 font-normal">
                  {resumo.inicio && resumo.fim ? `${formatarData(resumo.inicio)} a ${formatarData(resumo.fim)}` : ''}
                </dd>
                <dt className="text-muted">TRL</dt>
                <dd className="numeros m-0 font-normal">
                  {resumo.trlAtual} para {resumo.trlMeta}
                </dd>
                <dt className="text-muted">Marcos</dt>
                <dd className="m-0">{resumo.marcos.length}</dd>
              </dl>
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
          <Link to="/projetos" className="px-2 font-semibold">
            Cancelar
          </Link>
        </div>
      </form>
    </>
  )
}
