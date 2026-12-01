import React from "react";
import { IReportIndicator } from "../../interfaces/reports";
import { formatReportValue } from "../../helpers/ReportFormatHelper";
import { KpiGrid, KpiCard, KpiLabel, KpiValue } from "./ReportsStyles";

interface ReportKpisProps {
  indicators: IReportIndicator[];
}

const ReportKpis: React.FC<ReportKpisProps> = ({ indicators }) => {
  if (!indicators?.length) return null;

  return (
    <KpiGrid>
      {indicators.map((kpi) => (
        <KpiCard key={kpi.label}>
          <KpiLabel>{kpi.label}</KpiLabel>
          <KpiValue>{formatReportValue(kpi.valor, kpi.formato)}</KpiValue>
        </KpiCard>
      ))}
    </KpiGrid>
  );
};

export default ReportKpis;
