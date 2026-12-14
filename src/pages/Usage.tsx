import React, { useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import Table from '../components/ui/Table';
import { companiesApi, telemetryApi, UsageFormRow, UsagePageRow } from '../services/api';
import { Company, Product } from '../types';

const WINDOW_DAYS = [7, 30, 60];
const DAY_MS = 86_400_000;

const formatSeconds = (ms: number): string => {
  const seconds = Math.round(ms / 1000);
  return seconds < 60 ? `${seconds} s` : `${Math.floor(seconds / 60)} min ${seconds % 60} s`;
};

const selectClass =
  'border border-secondary-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent';

const Usage: React.FC = () => {
  const { t } = useTranslation();
  const [companies, setCompanies] = useState<Company[]>([]);
  const [product, setProduct] = useState<Product>('full');
  const [companyUuid, setCompanyUuid] = useState('');
  const [days, setDays] = useState(30);
  const [forms, setForms] = useState<UsageFormRow[]>([]);
  const [pages, setPages] = useState<UsagePageRow[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    // The API caps limit at 100, so walk every page.
    const loadAll = async (): Promise<Company[]> => {
      const all: Company[] = [];
      for (let page = 1; ; page++) {
        const response = await companiesApi.getCompanies({ page, limit: 100 });
        all.push(...response.data);
        if (page >= (response.totalPages || 1)) return all;
      }
    };
    loadAll()
      .then(setCompanies)
      .catch(() => setError(t('usage.loadFailed')));
  }, [t]);

  const productCompanies = useMemo(
    () => companies.filter((company) => company.product === product),
    [companies, product]
  );

  useEffect(() => {
    if (!companyUuid) {
      setForms([]);
      setPages([]);
      return;
    }
    let cancelled = false;
    const to = new Date();
    const from = new Date(to.getTime() - days * DAY_MS);
    setLoading(true);
    setError('');
    telemetryApi
      .getReport(companyUuid, product, from.toISOString(), to.toISOString())
      .then((report) => {
        if (cancelled) return;
        setForms(report.forms);
        setPages(report.pages);
      })
      .catch(() => {
        if (cancelled) return;
        setForms([]);
        setPages([]);
        setError(t('usage.loadFailed'));
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [companyUuid, product, days, t]);

  const formColumns = [
    { header: t('usage.form'), accessor: (row: UsageFormRow) => row.formKey },
    { header: t('usage.sessions'), accessor: (row: UsageFormRow) => row.sessions },
    { header: t('usage.submitted'), accessor: (row: UsageFormRow) => row.submitted },
    { header: t('usage.cancelled'), accessor: (row: UsageFormRow) => row.cancelled },
    { header: t('usage.abandoned'), accessor: (row: UsageFormRow) => row.abandoned },
    { header: t('usage.users'), accessor: (row: UsageFormRow) => row.users },
    { header: t('usage.medianActive'), accessor: (row: UsageFormRow) => formatSeconds(row.medianActiveMs) },
    { header: t('usage.totalHours'), accessor: (row: UsageFormRow) => row.totalActiveHours.toFixed(2) },
    {
      header: t('usage.slowFields'),
      accessor: (row: UsageFormRow) =>
        row.slowFields.map((field) => `${field.k} (${formatSeconds(field.totalFocusMs)})`).join(', '),
    },
  ];

  const pageColumns = [
    { header: t('usage.route'), accessor: (row: UsagePageRow) => row.formKey },
    { header: t('usage.visits'), accessor: (row: UsagePageRow) => row.visits },
    { header: t('usage.users'), accessor: (row: UsagePageRow) => row.users },
    { header: t('usage.medianActive'), accessor: (row: UsagePageRow) => formatSeconds(row.medianActiveMs) },
    { header: t('usage.totalHours'), accessor: (row: UsagePageRow) => row.totalActiveHours.toFixed(2) },
  ];

  return (
    <div className="space-y-8">
      <div className="gd-page-head">
        <div>
          <h1 className="gd-page-title">{t('usage.title')}</h1>
          <p className="gd-page-sub">{t('usage.subtitle')}</p>
        </div>
      </div>

      <div className="flex flex-wrap items-end gap-4">
        <label className="space-y-1 text-sm">
          <span className="block text-secondary-700">{t('usage.product')}</span>
          <select
            className={selectClass}
            value={product}
            data-testid="usage-product"
            onChange={(e) => {
              setProduct(e.target.value as Product);
              setCompanyUuid('');
            }}
          >
            <option value="full">{t('companies.productFull')}</option>
            <option value="lite">{t('companies.productLite')}</option>
          </select>
        </label>
        <label className="space-y-1 text-sm">
          <span className="block text-secondary-700">{t('usage.company')}</span>
          <select
            className={selectClass}
            value={companyUuid}
            data-testid="usage-company"
            onChange={(e) => setCompanyUuid(e.target.value)}
          >
            <option value="">{t('usage.selectCompany')}</option>
            {productCompanies.map((company) => (
              <option key={company.uuid} value={company.uuid}>
                {company.name}
              </option>
            ))}
          </select>
        </label>
        <label className="space-y-1 text-sm">
          <span className="block text-secondary-700">{t('usage.window')}</span>
          <select
            className={selectClass}
            value={days}
            data-testid="usage-window"
            onChange={(e) => setDays(Number(e.target.value))}
          >
            {WINDOW_DAYS.map((value) => (
              <option key={value} value={value}>
                {t('usage.days', { count: value })}
              </option>
            ))}
          </select>
        </label>
      </div>

      {error && (
        <div className="gd-alert gd-alert-danger">
          <p className="text-sm text-red-800">{error}</p>
        </div>
      )}

      <div className="gd-surface overflow-hidden">
        <div className="gd-surface-head">
          <h2 className="font-semibold">{t('usage.forms')}</h2>
        </div>
        <Table data={forms} columns={formColumns} loading={loading} emptyMessage={t('usage.noForms')} />
      </div>

      <div className="gd-surface overflow-hidden">
        <div className="gd-surface-head">
          <h2 className="font-semibold">{t('usage.pages')}</h2>
        </div>
        <Table data={pages} columns={pageColumns} loading={loading} emptyMessage={t('usage.noPages')} />
      </div>
    </div>
  );
};

export default Usage;
