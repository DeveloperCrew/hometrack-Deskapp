"use client";

import { useEffect, useMemo, useState } from "react";
import { Download, Printer } from "lucide-react";
import { TextField } from "@/components/ui/Field";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { CardTabs, MetricsCard, type Metric } from "@/components/ui/MetricsCard";
import { PageHeading } from "@/components/layout/PageHeading";
import { useToast } from "@/components/ui/Toast";
import { ChoiceGroup } from "@/features/billing/components/ChoiceGroup";
import { formatCurrency } from "@/lib/format";
import { todayIso } from "@/lib/invoice-calc";
import { invoiceService } from "@/services/invoice.service";
import { quotationService } from "@/services/quotation.service";
import type { Invoice } from "@/types/invoice";
import type { Quotation } from "@/types/quotation";
import { buildReport, invoicesToCsv } from "../compute";
import { monthStart, resolveRange, PERIODS, type CustomRange, type PeriodId } from "../range";
import { reportToCsv, type DetailTab } from "../tables";
import { useDetailReport } from "./DetailReports";
import { downloadCsv, ReportTable } from "./ReportTable";
import { ReportPrint } from "./ReportPrint";
import { MonthlyChart } from "./MonthlyChart";
import { AgeingCard, CustomersCard, ModesCard, QuotesCard } from "./ReportCards";
import styles from "./ReportsView.module.css";

type TabId = "overview" | DetailTab;
const TABS: { id: TabId; label: string }[] = [
  { id: "overview", label: "Overview" }, { id: "quotation", label: "Quotations" }, { id: "billing", label: "Billing" },
  { id: "collection", label: "Collection" }, { id: "outstanding", label: "Outstanding" },
];

export function ReportsView() {
  const toast = useToast();
  const [data, setData] = useState<{ invoices: Invoice[]; quotes: Quotation[] } | null>(null);
  const [period, setPeriod] = useState<PeriodId>("3m");
  const [custom, setCustom] = useState<CustomRange>(() => ({ from: monthStart(todayIso(), 0), to: todayIso() }));
  const [tab, setTab] = useState<TabId>("overview");
  const today = todayIso();
  const range = useMemo(() => resolveRange(period, today, custom), [period, today, custom]);

  useEffect(() => {
    Promise.all([invoiceService.list(), quotationService.list()]).then(([invoices, quotes]) => setData({ invoices, quotes }));
  }, []);

  const report = useMemo(() => (data ? buildReport(data.invoices, data.quotes, range, today) : null), [data, range, today]);
  const detailTab: DetailTab = tab === "overview" ? "quotation" : tab;
  const detail = useDetailReport(detailTab, data?.invoices, data?.quotes, range, today);

  const exportInvoices = () => {
    if (!report) return;
    downloadCsv(`hometrack-invoices-${report.from ?? "all"}-to-${report.to}.csv`, invoicesToCsv(report.raised, today));
    toast(`${report.raised.length} ${report.raised.length === 1 ? "invoice" : "invoices"} exported`);
  };
  const exportDetail = () => {
    if (!detail.report) return;
    downloadCsv(`hometrack-${detail.report.id}-${range.from ?? "start"}-to-${range.to}.csv`, reportToCsv(detail.report));
    toast(`${detail.report.rows.length} ${detail.report.rows.length === 1 ? "row" : "rows"} exported`);
  };

  const overviewStats: Metric[] | null = report && [
    { label: "Invoiced", value: formatCurrency(report.invoiced), note: `${report.raised.length} ${report.raised.length === 1 ? "invoice" : "invoices"} raised` },
    { label: "Received", value: formatCurrency(report.received), note: `${report.paymentCount} ${report.paymentCount === 1 ? "payment" : "payments"} recorded` },
    { label: "To collect today", value: formatCurrency(report.toCollect), note: report.overdue > 0 ? `${formatCurrency(report.overdue)} is overdue` : "Nothing is overdue", late: report.overdue > 0 },
    { label: "Quotations won", value: report.winRate === null ? "None yet" : `${report.winRate}%`, note: report.winRate === null ? "No accepted or rejected quotations" : `${report.won} of ${report.decided} decided` },
  ];
  const stats = tab === "overview" ? overviewStats : detail.report?.stats ?? null;
  const rows = tab === "overview" ? report?.raised.length ?? 0 : detail.report?.rows.length ?? 0;

  return (
    <>
      {/* The screen. Hidden when printing: the printed report is its own document below. */}
      <div className={styles.screen} data-print-hide>
      <PageHeading
        title="Reports"
        description="Invoicing, collections and quotations for the period you pick."
        action={(
          <>
            <Button variant="ghost" onClick={() => window.print()} disabled={tab === "overview" ? !report : rows === 0}><Printer size={16} /> Print / Save as PDF</Button>
            <Button variant="ghost" onClick={tab === "overview" ? exportInvoices : exportDetail} disabled={rows === 0}>
              <Download size={16} /> {tab === "overview" ? "Export invoices" : "Export CSV"}
            </Button>
          </>
        )}
      />

      {stats && (
        <MetricsCard
          metrics={stats}
          tabs={<CardTabs label="Reports" value={tab} onChange={setTab} items={TABS} />}
          filters={<ChoiceGroup label="Report period" value={period} onChange={setPeriod} options={PERIODS} />}
          below={(tab !== "overview" || period === "custom") ? (
            <>
              {tab !== "overview" && detail.filter}
              {period === "custom" && (
                <div className={styles.custom}>
                  <TextField label="From" type="date" value={custom.from} max={custom.to || undefined} onChange={(e) => setCustom((c) => ({ ...c, from: e.target.value }))} />
                  <TextField label="To" type="date" value={custom.to} min={custom.from || undefined} onChange={(e) => setCustom((c) => ({ ...c, to: e.target.value }))} />
                </div>
              )}
            </>
          ) : undefined}
        />
      )}

      {detail.report && tab !== "overview" && <ReportTable key={detail.report.id} report={detail.report} range={range} />}

      {report && tab === "overview" && (
        <>
          <div className={styles.split}>
            <Card
              className={styles.chartCard}
              title="Invoiced and received by month"
              action={<span className={styles.legend}><i className={styles.inv} />Invoiced<i className={styles.rec} />Received</span>}
            >
              <MonthlyChart months={report.months} />
            </Card>
            <AgeingCard report={report} today={today} />
          </div>

          <div className={styles.trio}>
            <CustomersCard report={report} />
            <QuotesCard report={report} />
            <ModesCard report={report} />
          </div>
          <p className={styles.fine}>The chart always shows at least six months. “To collect today” and “Who still owes you” look at every open invoice, whatever period is chosen.</p>
        </>
      )}
      </div>

      {stats && <ReportPrint tab={tab} stats={stats} overview={tab === "overview" ? report : null} detail={tab === "overview" ? null : detail.report} range={range} today={today} />}
    </>
  );
}
