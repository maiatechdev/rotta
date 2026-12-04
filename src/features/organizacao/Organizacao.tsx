import { IdentidadePessoa } from '@/components/IdentidadePessoa'
import { Aviso } from '@/components/Aviso'
import { Botao } from '@/components/Botao'
import { TextoSecundario } from '@/components/TextoSecundario'
import { TituloSecao } from '@/components/TituloSecao'
import { CabecalhoPagina } from '@/components/CabecalhoPagina'
import { PorConsulta, VazioSecao } from '@/components/EstadoTela'
import { Cabeca, Linha, Tabela, Td, Th } from '@/components/Tabela'
import type { Convite, Membro } from '@/domain/tipos'
import { useSessao } from '@/features/sessao/sessao'
import { formatarData } from '@/lib/datas'
import { ROTULO_PAPEL } from '@/lib/papeis'
import { UserPlus } from 'lucide-react'
import { useRef, useState } from 'react'
import { ConvidarPessoa } from './ConvidarPessoa'
import { useOrganizacao } from './consultas'

function Membros({ membros, idUsuario }: { membros: Membro[]; idUsuario?: string }) {
  const organizacoes = [...new Set(membros.map((m) => m.organizacao))]
  return (
    <section aria-labelledby="membros">
      <TituloSecao id="membros" espaco="longo" contagem={membros.length}>
        Membros
      </TituloSecao>
      <div className="flex flex-col gap-6">
        {organizacoes.map((org) => {
          const doGrupo = membros.filter((m) => m.organizacao === org)
          return (
            <div key={org}>
              <TituloSecao nivel={3} tamanho="subsecao" espaco="medio" contagem={doGrupo.length}>
                {org}
              </TituloSecao>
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
                        <IdentidadePessoa
                          nome={m.nome}
                          organizacao={m.papel === 'RepresentanteEmpresa' ? 'empresa' : 'instituto'}
                          detalhe={`${m.cargo} · ${m.email}`}
                          voce={m.id === idUsuario}
                        />
                      </Td>
                      <Td semQuebra>{ROTULO_PAPEL[m.papel]}</Td>
                      <Td numerico>{m.projetos}</Td>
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
      <TituloSecao id="convites" espaco="medio" contagem={convites.length}>
        Convites pendentes
      </TituloSecao>
      {convites.length === 0 ? (
        <VazioSecao>Nenhum convite pendente. Use "Convidar pessoa" para chamar alguém por e-mail.</VazioSecao>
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
                <Td forte>{c.email}</Td>
                <Td>
                  {ROTULO_PAPEL[c.papel]}
                  {c.empresaNome && <TextoSecundario>{c.empresaNome}</TextoSecundario>}
                </Td>
                <Td numerico semQuebra>
                  {formatarData(c.enviadoEm)}
                </Td>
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

      {aviso && <Aviso>Convite enviado para {aviso}.</Aviso>}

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
