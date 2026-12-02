'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { exactUi } from '@/lib/i18n/exact-ui';
import styles from '../admin.module.css';

type GeoRow = {
  countryCode: string;
  estado: string;
  cidade: string;
  count: number;
  pct: number;
  published?: number;
  closed?: number;
  draft?: number;
  unpublished?: number;
  originAdmin?: number;
  originCompany?: number;
};

type GeoPayload = {
  generatedAt: string;
  filters: Record<string, string | null>;
  totals: {
    professionals: number;
    companies: number;
    jobs: number;
    paidCompanies: number;
  };
  professionals: GeoRow[];
  professionalsByStatus: Record<string, number>;
  companies: GeoRow[];
  companiesByVerification: Record<string, number>;
  paidCompaniesByLocality: GeoRow[];
  jobs: GeoRow[];
  rankings: {
    professionals: GeoRow[];
    companies: GeoRow[];
    jobs: GeoRow[];
    supplyDemand: Array<{
      countryCode: string;
      estado: string;
      cidade: string;
      professionals: number;
      jobs: number;
      ratio: number | null;
    }>;
  };
  monthly: Array<{ month: string; professionals: number; companies: number; jobs: number }>;
  quality: {
    professionalsMissingEstado: number;
    professionalsMissingCidade: number;
    companiesMissingEstado: number;
    companiesMissingCidade: number;
    jobsMissingWorkplace: number;
    jobsUnparsedState: number;
    note: string;
  };
};

type Level = 'country' | 'state' | 'city';

function localityLabel(row: { countryCode: string; estado: string; cidade: string }, level: Level) {
  if (level === 'city') return `${row.cidade} · ${row.estado} · ${row.countryCode}`;
  if (level === 'state') return `${row.estado} · ${row.countryCode}`;
  return row.countryCode;
}

export default function AdminRelatoriosPage() {
  const [level, setLevel] = useState<Level>('country');
  const [scope, setScope] = useState('all');
  const [country, setCountry] = useState('');
  const [estado, setEstado] = useState('');
  const [cidade, setCidade] = useState('');
  const [plan, setPlan] = useState('');
  const [companyStatus, setCompanyStatus] = useState('');
  const [profileStatus, setProfileStatus] = useState('');
  const [jobStatus, setJobStatus] = useState('');
  const [jobOrigin, setJobOrigin] = useState('');
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [data, setData] = useState<GeoPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const queryString = useMemo(() => {
    const params = new URLSearchParams();
    params.set('level', level);
    params.set('scope', scope);
    if (country.trim()) params.set('country', country.trim().toUpperCase());
    if (estado.trim()) params.set('estado', estado.trim());
    if (cidade.trim()) params.set('cidade', cidade.trim());
    if (plan) params.set('plan', plan);
    if (companyStatus) params.set('companyStatus', companyStatus);
    if (profileStatus) params.set('profileStatus', profileStatus);
    if (jobStatus) params.set('jobStatus', jobStatus);
    if (jobOrigin) params.set('jobOrigin', jobOrigin);
    if (from) params.set('from', from);
    if (to) params.set('to', to);
    return params.toString();
  }, [level, scope, country, estado, cidade, plan, companyStatus, profileStatus, jobStatus, jobOrigin, from, to]);

  const load = useCallback(() => {
    setLoading(true);
    setError('');
    void fetch(`/api/admin/stats/geo?${queryString}`, { credentials: 'include' })
      .then(async (res) => {
        const json = await res.json().catch(() => ({}));
        if (!res.ok) {
          throw new Error(json.error || exactUi('Erro ao carregar indicadores.'));
        }
        setData(json as GeoPayload);
      })
      .catch((err: Error) => {
        setData(null);
        setError(err.message || exactUi('Erro ao carregar indicadores.'));
      })
      .finally(() => setLoading(false));
  }, [queryString]);

  useEffect(() => {
    load();
  }, [load]);

  const csvHref = `/api/admin/stats/geo?${queryString}&format=csv`;

  return (
    <div className={styles.main}>
      <div className={styles.hero}>
        <div>
          <h1 className={styles.heroTitle}>{exactUi('Relatórios geográficos')}</h1>
          <p className={styles.heroMeta}>
            {exactUi(
              'Indicadores reais por país, estado/província e cidade — profissionais, empresas e vagas. Sem números simulados.',
            )}
          </p>
        </div>
        <div className={styles.actions}>
          <a className={styles.btnGold} href={csvHref}>
            {exactUi('Exportar CSV')}
          </a>
          <button type="button" className={styles.btnGhost} onClick={load}>
            {exactUi('Atualizar')}
          </button>
        </div>
      </div>

      <section className={styles.dataCard} style={{ background: '#D5D8DD', border: '2px solid #4A5560', borderRadius: 14 }}>
        <p className={styles.sectionTag}>{exactUi('Filtros')}</p>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))', gap: 10 }}>
          <label style={{ display: 'flex', flexDirection: 'column', gap: 4, fontSize: 12, fontWeight: 700, color: '#414141' }}>
            {exactUi('Nível')}
            <select value={level} onChange={(e) => setLevel(e.target.value as Level)}>
              <option value="country">{exactUi('País')}</option>
              <option value="state">{exactUi('Estado / província')}</option>
              <option value="city">{exactUi('Cidade')}</option>
            </select>
          </label>
          <label style={{ display: 'flex', flexDirection: 'column', gap: 4, fontSize: 12, fontWeight: 700, color: '#414141' }}>
            {exactUi('Escopo')}
            <select value={scope} onChange={(e) => setScope(e.target.value)}>
              <option value="all">{exactUi('Tudo')}</option>
              <option value="professionals">{exactUi('Profissionais')}</option>
              <option value="companies">{exactUi('Empresas')}</option>
              <option value="jobs">{exactUi('Vagas')}</option>
            </select>
          </label>
          <label style={{ display: 'flex', flexDirection: 'column', gap: 4, fontSize: 12, fontWeight: 700, color: '#414141' }}>
            {exactUi('País (ISO)')}
            <input value={country} onChange={(e) => setCountry(e.target.value)} placeholder="BR" />
          </label>
          <label style={{ display: 'flex', flexDirection: 'column', gap: 4, fontSize: 12, fontWeight: 700, color: '#414141' }}>
            {exactUi('Estado')}
            <input value={estado} onChange={(e) => setEstado(e.target.value)} placeholder="SP" />
          </label>
          <label style={{ display: 'flex', flexDirection: 'column', gap: 4, fontSize: 12, fontWeight: 700, color: '#414141' }}>
            {exactUi('Cidade')}
            <input value={cidade} onChange={(e) => setCidade(e.target.value)} placeholder="Campinas" />
          </label>
          <label style={{ display: 'flex', flexDirection: 'column', gap: 4, fontSize: 12, fontWeight: 700, color: '#414141' }}>
            {exactUi('De')}
            <input type="date" value={from} onChange={(e) => setFrom(e.target.value)} />
          </label>
          <label style={{ display: 'flex', flexDirection: 'column', gap: 4, fontSize: 12, fontWeight: 700, color: '#414141' }}>
            {exactUi('Até')}
            <input type="date" value={to} onChange={(e) => setTo(e.target.value)} />
          </label>
          <label style={{ display: 'flex', flexDirection: 'column', gap: 4, fontSize: 12, fontWeight: 700, color: '#414141' }}>
            {exactUi('Plano empresa')}
            <select value={plan} onChange={(e) => setPlan(e.target.value)}>
              <option value="">{exactUi('Todos')}</option>
              <option value="FREE">FREE</option>
              <option value="BASIC">BASIC</option>
              <option value="PREMIUM">PREMIUM</option>
              <option value="EMPRESARIAL">EMPRESARIAL</option>
            </select>
          </label>
          <label style={{ display: 'flex', flexDirection: 'column', gap: 4, fontSize: 12, fontWeight: 700, color: '#414141' }}>
            {exactUi('Status empresa')}
            <select value={companyStatus} onChange={(e) => setCompanyStatus(e.target.value)}>
              <option value="">{exactUi('Todos')}</option>
              <option value="PENDING">{exactUi('Em análise')}</option>
              <option value="VERIFIED">{exactUi('Aprovado')}</option>
              <option value="REJECTED">{exactUi('Negado')}</option>
            </select>
          </label>
          <label style={{ display: 'flex', flexDirection: 'column', gap: 4, fontSize: 12, fontWeight: 700, color: '#414141' }}>
            {exactUi('Status profissional')}
            <select value={profileStatus} onChange={(e) => setProfileStatus(e.target.value)}>
              <option value="">{exactUi('Todos')}</option>
              <option value="ACTIVE">{exactUi('Ativo')}</option>
              <option value="INACTIVE">{exactUi('Inativo')}</option>
              <option value="BLOCKED">{exactUi('Bloqueado')}</option>
            </select>
          </label>
          <label style={{ display: 'flex', flexDirection: 'column', gap: 4, fontSize: 12, fontWeight: 700, color: '#414141' }}>
            {exactUi('Status vaga')}
            <select value={jobStatus} onChange={(e) => setJobStatus(e.target.value)}>
              <option value="">{exactUi('Todos')}</option>
              <option value="PUBLISHED">{exactUi('Publicada')}</option>
              <option value="CLOSED">{exactUi('Encerrada')}</option>
              <option value="UNPUBLISHED">{exactUi('Despublicada')}</option>
              <option value="DRAFT">{exactUi('Rascunho')}</option>
            </select>
          </label>
          <label style={{ display: 'flex', flexDirection: 'column', gap: 4, fontSize: 12, fontWeight: 700, color: '#414141' }}>
            {exactUi('Origem vaga')}
            <select value={jobOrigin} onChange={(e) => setJobOrigin(e.target.value)}>
              <option value="">{exactUi('Todas')}</option>
              <option value="ADMIN">{exactUi('Administração')}</option>
              <option value="COMPANY">{exactUi('Empresa')}</option>
            </select>
          </label>
        </div>
      </section>

      {loading && <p style={{ marginTop: 16 }}>{exactUi('Carregando…')}</p>}
      {error && <p style={{ marginTop: 16, color: '#7f1d1d' }}>{error}</p>}

      {data && !loading && (
        <>
          <div className={styles.gridStats} style={{ marginTop: 16 }}>
            {[
              [exactUi('Profissionais'), data.totals.professionals],
              [exactUi('Empresas'), data.totals.companies],
              [exactUi('Vagas'), data.totals.jobs],
              [exactUi('Empresas pagas'), data.totals.paidCompanies],
            ].map(([label, value]) => (
              <div
                key={String(label)}
                style={{
                  background: '#D5D8DD',
                  border: '2px solid #4A5560',
                  borderRadius: 12,
                  padding: '12px 14px',
                }}
              >
                <div style={{ fontSize: 11, fontWeight: 700, color: '#6E7884', textTransform: 'uppercase' }}>{label}</div>
                <div className={styles.dataValue}>{value}</div>
              </div>
            ))}
          </div>

          <section className={styles.dataCard} style={{ background: '#E8EAED', border: '2px solid #4A5560', borderRadius: 14, marginTop: 8 }}>
            <p className={styles.sectionTag}>{exactUi('Profissionais por localidade')}</p>
            <div className={styles.tableWrap}>
              <table className={styles.dataTable}>
                <thead>
                  <tr>
                    <th>{exactUi('Localidade')}</th>
                    <th>{exactUi('Quantidade')}</th>
                    <th>%</th>
                  </tr>
                </thead>
                <tbody>
                  {data.professionals.length === 0 ? (
                    <tr>
                      <td colSpan={3}>{exactUi('Nenhum registro no filtro.')}</td>
                    </tr>
                  ) : (
                    data.professionals.map((row) => (
                      <tr key={`pro-${localityLabel(row, level)}`}>
                        <td>{localityLabel(row, level)}</td>
                        <td className={styles.dataValue}>{row.count}</td>
                        <td>{row.pct}%</td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
            <p style={{ marginTop: 10, fontSize: 12, color: '#414141' }}>
              {exactUi('Situação das contas')}:{' '}
              {Object.entries(data.professionalsByStatus)
                .map(([k, v]) => `${k}: ${v}`)
                .join(' · ') || '—'}
            </p>
          </section>

          <section className={styles.dataCard} style={{ background: '#E8EAED', border: '2px solid #4A5560', borderRadius: 14 }}>
            <p className={styles.sectionTag}>{exactUi('Empresas por localidade')}</p>
            <div className={styles.tableWrap}>
              <table className={styles.dataTable}>
                <thead>
                  <tr>
                    <th>{exactUi('Localidade')}</th>
                    <th>{exactUi('Quantidade')}</th>
                    <th>%</th>
                  </tr>
                </thead>
                <tbody>
                  {data.companies.length === 0 ? (
                    <tr>
                      <td colSpan={3}>{exactUi('Nenhum registro no filtro.')}</td>
                    </tr>
                  ) : (
                    data.companies.map((row) => (
                      <tr key={`co-${localityLabel(row, level)}`}>
                        <td>{localityLabel(row, level)}</td>
                        <td className={styles.dataValue}>{row.count}</td>
                        <td>{row.pct}%</td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
            <p style={{ marginTop: 10, fontSize: 12, color: '#414141' }}>
              {exactUi('Verificação')}:{' '}
              {Object.entries(data.companiesByVerification)
                .map(([k, v]) => `${k}: ${v}`)
                .join(' · ') || '—'}
            </p>
            <p className={styles.sectionTag} style={{ marginTop: 16 }}>
              {exactUi('Planos pagos por localidade')}
            </p>
            <div className={styles.tableWrap}>
              <table className={styles.dataTable}>
                <thead>
                  <tr>
                    <th>{exactUi('Localidade')}</th>
                    <th>{exactUi('Assinaturas ativas')}</th>
                    <th>%</th>
                  </tr>
                </thead>
                <tbody>
                  {data.paidCompaniesByLocality.length === 0 ? (
                    <tr>
                      <td colSpan={3}>{exactUi('Nenhuma assinatura paga no filtro.')}</td>
                    </tr>
                  ) : (
                    data.paidCompaniesByLocality.map((row) => (
                      <tr key={`paid-${localityLabel(row, level)}`}>
                        <td>{localityLabel(row, level)}</td>
                        <td className={styles.dataValue}>{row.count}</td>
                        <td>{row.pct}%</td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </section>

          <section className={styles.dataCard} style={{ background: '#E8EAED', border: '2px solid #4A5560', borderRadius: 14 }}>
            <p className={styles.sectionTag}>{exactUi('Vagas por localidade')}</p>
            <div className={styles.tableWrap}>
              <table className={styles.dataTable}>
                <thead>
                  <tr>
                    <th>{exactUi('Localidade')}</th>
                    <th>{exactUi('Total')}</th>
                    <th>%</th>
                    <th>{exactUi('Publicadas')}</th>
                    <th>{exactUi('Encerradas')}</th>
                    <th>{exactUi('Admin')}</th>
                    <th>{exactUi('Empresa')}</th>
                  </tr>
                </thead>
                <tbody>
                  {data.jobs.length === 0 ? (
                    <tr>
                      <td colSpan={7}>{exactUi('Nenhum registro no filtro.')}</td>
                    </tr>
                  ) : (
                    data.jobs.map((row) => (
                      <tr key={`job-${localityLabel(row, level)}`}>
                        <td>{localityLabel(row, level)}</td>
                        <td className={styles.dataValue}>{row.count}</td>
                        <td>{row.pct}%</td>
                        <td>{row.published ?? 0}</td>
                        <td>{row.closed ?? 0}</td>
                        <td>{row.originAdmin ?? 0}</td>
                        <td>{row.originCompany ?? 0}</td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </section>

          <section className={styles.dataCard} style={{ background: '#E8EAED', border: '2px solid #4A5560', borderRadius: 14 }}>
            <p className={styles.sectionTag}>{exactUi('Profissionais × vagas')}</p>
            <div className={styles.tableWrap}>
              <table className={styles.dataTable}>
                <thead>
                  <tr>
                    <th>{exactUi('Localidade')}</th>
                    <th>{exactUi('Profissionais')}</th>
                    <th>{exactUi('Vagas')}</th>
                    <th>{exactUi('Razão pro/vaga')}</th>
                  </tr>
                </thead>
                <tbody>
                  {data.rankings.supplyDemand.length === 0 ? (
                    <tr>
                      <td colSpan={4}>{exactUi('Sem dados para cruzar.')}</td>
                    </tr>
                  ) : (
                    data.rankings.supplyDemand.map((row) => (
                      <tr key={`sd-${localityLabel(row, level)}`}>
                        <td>{localityLabel(row, level)}</td>
                        <td className={styles.dataValue}>{row.professionals}</td>
                        <td className={styles.dataValue}>{row.jobs}</td>
                        <td>{row.ratio == null ? '—' : row.ratio}</td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </section>

          <section className={styles.dataCard} style={{ background: '#E8EAED', border: '2px solid #4A5560', borderRadius: 14 }}>
            <p className={styles.sectionTag}>{exactUi('Evolução mensal')}</p>
            <div className={styles.tableWrap}>
              <table className={styles.dataTable}>
                <thead>
                  <tr>
                    <th>{exactUi('Mês')}</th>
                    <th>{exactUi('Profissionais')}</th>
                    <th>{exactUi('Empresas')}</th>
                    <th>{exactUi('Vagas')}</th>
                  </tr>
                </thead>
                <tbody>
                  {data.monthly.length === 0 ? (
                    <tr>
                      <td colSpan={4}>{exactUi('Sem movimentação no período.')}</td>
                    </tr>
                  ) : (
                    data.monthly.map((row) => (
                      <tr key={row.month}>
                        <td>{row.month}</td>
                        <td className={styles.dataValue}>{row.professionals}</td>
                        <td className={styles.dataValue}>{row.companies}</td>
                        <td className={styles.dataValue}>{row.jobs}</td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </section>

          <section className={styles.dataCard} style={{ background: '#E8EAED', border: '2px solid #4A5560', borderRadius: 14 }}>
            <p className={styles.sectionTag}>{exactUi('Qualidade dos cadastros')}</p>
            <div className={styles.tableWrap}>
              <table className={styles.dataTable}>
                <tbody>
                  <tr>
                    <td>{exactUi('Profissionais sem estado')}</td>
                    <td className={styles.dataValue}>{data.quality.professionalsMissingEstado}</td>
                  </tr>
                  <tr>
                    <td>{exactUi('Profissionais sem cidade')}</td>
                    <td className={styles.dataValue}>{data.quality.professionalsMissingCidade}</td>
                  </tr>
                  <tr>
                    <td>{exactUi('Empresas sem estado')}</td>
                    <td className={styles.dataValue}>{data.quality.companiesMissingEstado}</td>
                  </tr>
                  <tr>
                    <td>{exactUi('Empresas sem cidade')}</td>
                    <td className={styles.dataValue}>{data.quality.companiesMissingCidade}</td>
                  </tr>
                  <tr>
                    <td>{exactUi('Vagas sem workplace')}</td>
                    <td className={styles.dataValue}>{data.quality.jobsMissingWorkplace}</td>
                  </tr>
                  <tr>
                    <td>{exactUi('Vagas sem estado parseável')}</td>
                    <td className={styles.dataValue}>{data.quality.jobsUnparsedState}</td>
                  </tr>
                </tbody>
              </table>
            </div>
            <p style={{ marginTop: 12, fontSize: 12, color: '#414141' }}>{data.quality.note}</p>
            <p style={{ marginTop: 6, fontSize: 11, color: '#6E7884' }}>
              {exactUi('Gerado em')} {new Date(data.generatedAt).toLocaleString('pt-BR')}
            </p>
          </section>
        </>
      )}
    </div>
  );
}
