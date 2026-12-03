import { useId, useMemo, useState } from 'react'
import { Globe2 } from 'lucide-react'
import type { Customer } from '../lib/types'
import { customerPhoneStatistics } from '../lib/phoneStatistics'
import type { OriginRank } from '../lib/phoneStatistics'
import { Button, Empty, SectionHeading } from './ui'

const percent = new Intl.NumberFormat('es-AR', { maximumFractionDigits: 1 })

function Ranking({ rows, empty }: { rows: OriginRank[]; empty: string }) {
  const [expanded, setExpanded] = useState(false)
  const listId = useId()
  if (!rows.length) return <Empty compact title={empty} icon={<Globe2 size={24} />} />
  return (
    <>
      <ol id={listId} className="origin-ranking">
        {(expanded ? rows : rows.slice(0, 10)).map((row, index) => (
          <li key={row.name}>
            <span className="rank" aria-hidden="true">
              {index + 1}
            </span>
            <div className="origin-ranking-detail">
              <div className="origin-ranking-label">
                <strong>{row.name}</strong>
                <span>
                  {row.count} <span className="muted">· {percent.format(row.percent)}%</span>
                </span>
              </div>
              <small className="muted">{row.codes.join(' · ')}</small>
              <div className="rank-track" aria-hidden="true">
                <i style={{ width: `${(row.count / rows[0].count) * 100}%` }} />
              </div>
            </div>
          </li>
        ))}
      </ol>
      {rows.length > 10 && (
        <div className="origin-ranking-rest">
          <Button
            variant="secondary"
            aria-expanded={expanded}
            aria-controls={listId}
            onClick={() => setExpanded(!expanded)}
          >
            {expanded ? 'Ver menos' : `Ver más (${rows.length - 10} países)`}
          </Button>
        </div>
      )}
    </>
  )
}

export function CustomerOriginStats({ customers }: { customers: Customer[] }) {
  const stats = useMemo(() => customerPhoneStatistics(customers), [customers])
  return (
    <section className="customer-origin" aria-labelledby="customer-origin-title">
      <div className="report-chart-heading">
        <h2 id="customer-origin-title">Origen de los clientes</h2>
        <Globe2 size={20} className="muted" />
      </div>
      <p className="muted small">
        Todos los clientes del negocio · no depende de los filtros de fecha o servicio. Se actualiza
        al agregar o editar clientes.
      </p>
      <dl className="panel origin-summary">
        {[
          ['Clientes', stats.total],
          ['Con teléfono', stats.total - stats.withoutPhone],
          ['País identificado', stats.identified],
          ['Sin teléfono', stats.withoutPhone],
          ['No identificable', stats.unidentified],
        ].map(([label, value]) => (
          <div key={label}>
            <dt>{label}</dt>
            <dd>{value}</dd>
          </div>
        ))}
      </dl>
      <section className="panel">
        <SectionHeading
          title="Top países"
          subtitle={`Cantidad y % sobre ${stats.identified} clientes con país identificado`}
        />
        <Ranking rows={stats.countries} empty="Todavía no hay teléfonos con país identificable" />
      </section>
      <p className="muted small">
        Origen estimado según el prefijo telefónico, no la ubicación actual. Usá números completos
        con código de país (por ejemplo, +52 o +56). Los números locales ambiguos, inválidos o no
        geográficos quedan como no identificables.
      </p>
    </section>
  )
}
