import { IdentidadePessoa } from '@/components/IdentidadePessoa'
import { Aviso } from '@/components/Aviso'
import { Botao } from '@/components/Botao'
import { MensagemErro } from '@/components/MensagemErro'
import { TextoSecundario } from '@/components/TextoSecundario'
import { TituloSecao } from '@/components/TituloSecao'
import { CabecalhoPagina } from '@/components/CabecalhoPagina'
import { PorConsulta, VazioSecao } from '@/components/EstadoTela'
import { Cabeca, Linha, LinhaGrupo, Tabela, Td, Th } from '@/components/Tabela'
import type { Convite, Membro } from '@/domain/tipos'
import { useSessao } from '@/features/sessao/sessao'
import { formatarData } from '@/lib/datas'
import { ROTULO_PAPEL } from '@/lib/papeis'
import { UserPlus } from 'lucide-react'
import { useRef, useState } from 'react'
import { ConvidarPessoa } from './ConvidarPessoa'
import { copiar, linkDoConvite, useGerarLink, useOrganizacao } from './consultas'
import { useTituloAba } from '@/lib/useTituloAba'

function Membros({ membros, idUsuario }: { membros: Membro[]; idUsuario?: string }) {
  const organizacoes = [...new Set(membros.map((m) => m.organizacao))]
  return (
    <section aria-labelledby="membros">
      <TituloSecao id="membros" espaco="longo" contagem={membros.length}>
        Membros
      </TituloSecao>
      <Tabela legenda="Membros da organização, por instituição">
        <Cabeca>
          <Th>Pessoa</Th>
          <Th className="w-52">Papel</Th>
          <Th className="w-28">Projetos</Th>
        </Cabeca>
        {organizacoes.map((org) => {
          const doGrupo = membros.filter((m) => m.organizacao === org)
          return (
            <tbody key={org}>
              <LinhaGrupo colunas={3}>
                {org} ({doGrupo.length})
              </LinhaGrupo>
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
          )
        })}
      </Tabela>
    </section>
  )
}

function Convites({ convites, aoGerarLink }: { convites: Convite[]; aoGerarLink: (aviso: string) => void }) {
  const gerar = useGerarLink()
  const gerarLink = (convite: Convite) =>
    gerar.mutate(convite.id, {
      onSuccess: async (link) => {
        const url = linkDoConvite(link.token)
        const copiou = await copiar(url)
        aoGerarLink(
          copiou
            ? `Link novo do convite de ${convite.email} copiado. O link anterior deixou de valer.`
            : `Link novo do convite de ${convite.email}: ${url}. O link anterior deixou de valer.`,
        )
      },
    })

  return (
    <section aria-labelledby="convites">
      <TituloSecao id="convites" espaco="medio" contagem={convites.length}>
        Convites pendentes
      </TituloSecao>
      {gerar.isError && <MensagemErro anunciar>{gerar.error.message}</MensagemErro>}
      {convites.length === 0 ? (
        <VazioSecao>Nenhum convite pendente. Use "Convidar pessoa" para chamar alguém.</VazioSecao>
      ) : (
        <Tabela legenda="Lista de convites pendentes">
          <Cabeca>
            <Th>E-mail</Th>
            <Th>Papel</Th>
            <Th>Enviado em</Th>
            <Th>Vale até</Th>
            <Th>
              <span className="sr-only">Ações</span>
            </Th>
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
                <Td numerico semQuebra>
                  {formatarData(c.expiraEm)}
                </Td>
                <Td semQuebra>
                  <Botao variante="texto" disabled={gerar.isPending} onClick={() => gerarLink(c)} aria-label={`Copiar link novo do convite de ${c.email}`}>
                    Copiar link novo
                  </Botao>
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
  useTituloAba('Organização')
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

      {aviso && <Aviso>{aviso}</Aviso>}

      <PorConsulta
        recurso="as pessoas e os convites"
        formatoCarregando="tabela"
        consulta={consulta}
        vazio={(o) => o.membros.length === 0}
        estadoVazio={{
          titulo: 'Nenhuma pessoa na organização',
          orientacao: 'Convide a primeira pessoa e escolha o papel dela.',
        }}
      >
        {(organizacao) => (
          <div className="flex flex-col gap-8">
            <Membros membros={organizacao.membros} idUsuario={usuario?.id} />
            <Convites convites={organizacao.convites} aoGerarLink={setAviso} />
          </div>
        )}
      </PorConsulta>

      <ConvidarPessoa
        aberto={aberto}
        onFechar={() => setAberto(false)}
        aoEnviar={(email) => setAviso(`Convite criado para ${email}.`)}
        devolverFoco={() => gatilho.current?.focus()}
      />
    </>
  )
}
