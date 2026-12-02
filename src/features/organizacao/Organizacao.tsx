import { Botao } from '@/components/Botao'
import { CabecalhoPagina } from '@/components/CabecalhoPagina'
import { PorConsulta } from '@/components/EstadoTela'
import { Cabeca, Linha, Tabela, Td, Th } from '@/components/Tabela'
import type { Convite, Membro } from '@/domain/tipos'
import { useSessao } from '@/features/sessao/sessao'
import { formatarData } from '@/lib/datas'
import { ROTULO_PAPEL } from '@/lib/papeis'
import { UserPlus } from 'lucide-react'
import { useRef, useState } from 'react'
import { ConvidarPessoa } from './ConvidarPessoa'
import { useOrganizacao } from './consultas'

/** Monograma quadrado: azul de marca para o instituto, contorno para as empresas parceiras. */
function Monograma({ nome, doInstituto }: { nome: string; doInstituto: boolean }) {
  const iniciais = nome
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0])
    .join('')
  return (
    <span
      aria-hidden
      className={
        doInstituto
          ? 'flex size-9 shrink-0 items-center justify-center rounded-md bg-azul-principal text-[13px] font-semibold text-on-azul-principal'
          : 'flex size-9 shrink-0 items-center justify-center rounded-md border border-line-strong bg-raised text-[13px] font-semibold text-ink'
      }
    >
      {iniciais}
    </span>
  )
}

function Membros({ membros, idUsuario }: { membros: Membro[]; idUsuario?: string }) {
  const organizacoes = [...new Set(membros.map((m) => m.organizacao))]
  return (
    <section aria-labelledby="membros">
      <h2 id="membros" className="mb-3 text-xl font-medium">
        Membros <span className="numeros text-muted">({membros.length})</span>
      </h2>
      <div className="flex flex-col gap-6">
        {organizacoes.map((org) => {
          const doGrupo = membros.filter((m) => m.organizacao === org)
          return (
            <div key={org}>
              <h3 className="mb-2 text-[15px] font-semibold">
                {org} <span className="numeros font-normal text-muted">({doGrupo.length})</span>
              </h3>
              <Tabela legenda={`Membros de ${org}`}>
                <Cabeca>
                  <Th>Pessoa</Th>
                  <Th className="w-52">Papel</Th>
                  <Th className="w-28">Projetos</Th>
                </Cabeca>
                <tbody>
                  {doGrupo.map((m) => (
                    <Linha key={m.id}>
                      <Td>
                        <div className="flex items-center gap-3">
                          <Monograma nome={m.nome} doInstituto={m.papel !== 'RepresentanteEmpresa'} />
                          <div>
                            <span className="font-semibold">{m.nome}</span>
                            {m.id === idUsuario && <span className="text-muted"> (você)</span>}
                            <div className="text-xs text-muted">
                              {m.cargo} · {m.email}
                            </div>
                          </div>
                        </div>
                      </Td>
                      <Td className="whitespace-nowrap">{ROTULO_PAPEL[m.papel]}</Td>
                      <Td className="numeros">{m.projetos}</Td>
                    </Linha>
                  ))}
                </tbody>
              </Tabela>
            </div>
          )
        })}
      </div>
    </section>
  )
}

function Convites({ convites }: { convites: Convite[] }) {
  return (
    <section aria-labelledby="convites">
      <h2 id="convites" className="mb-2 text-xl font-medium">
        Convites pendentes <span className="numeros text-muted">({convites.length})</span>
      </h2>
      {convites.length === 0 ? (
        <p className="m-0 text-muted">Nenhum convite pendente. Use "Convidar pessoa" para chamar alguém por e-mail.</p>
      ) : (
        <Tabela legenda="Lista de convites pendentes">
          <Cabeca>
            <Th>E-mail</Th>
            <Th>Papel</Th>
            <Th>Enviado em</Th>
          </Cabeca>
          <tbody>
            {convites.map((c) => (
              <Linha key={c.id}>
                <Td className="font-semibold">{c.email}</Td>
                <Td>
                  {ROTULO_PAPEL[c.papel]}
                  {c.empresaNome && <div className="text-xs text-muted">{c.empresaNome}</div>}
                </Td>
                <Td className="numeros whitespace-nowrap font-normal">{formatarData(c.enviadoEm)}</Td>
              </Linha>
            ))}
          </tbody>
        </Tabela>
      )}
    </section>
  )
}

export function Organizacao() {
  const { usuario } = useSessao()
  const consulta = useOrganizacao()
  const [aberto, setAberto] = useState(false)
  const [aviso, setAviso] = useState<string | null>(null)
  const gatilho = useRef<HTMLButtonElement>(null)

  return (
    <>
      <CabecalhoPagina
        titulo="Organização e pessoas"
        descricao="Quem participa da Rotta no instituto e nas empresas parceiras."
        acoes={
          <Botao ref={gatilho} variante="primario" onClick={() => setAberto(true)}>
            <UserPlus aria-hidden size={18} strokeWidth={1.75} />
            Convidar pessoa
          </Botao>
        }
      />

      {aviso && (
        <p role="status" className="mb-4 rounded-md border border-aprovado px-4 py-2 text-aprovado">
          Convite enviado para {aviso}.
        </p>
      )}

      <PorConsulta
        recurso="as pessoas e os convites"
        formatoCarregando="tabela"
        consulta={consulta}
        vazio={(o) => o.membros.length === 0}
        estadoVazio={{
          titulo: 'Nenhuma pessoa na organização',
          orientacao: 'Convide a primeira pessoa por e-mail e escolha o papel dela.',
        }}
      >
        {(organizacao) => (
          <div className="flex flex-col gap-8">
            <Membros membros={organizacao.membros} idUsuario={usuario?.id} />
            <Convites convites={organizacao.convites} />
          </div>
        )}
      </PorConsulta>

      <ConvidarPessoa
        aberto={aberto}
        onFechar={() => setAberto(false)}
        aoEnviar={setAviso}
        devolverFoco={() => gatilho.current?.focus()}
      />
    </>
  )
}
