import React from "react";
import { IReportColumn } from "../../interfaces/reports";
import { formatReportValue } from "../../helpers/ReportFormatHelper";
import {
  PreviewTableWrap,
  PreviewTable,
  PreviewTh,
  PreviewTd,
} from "./ReportsStyles";

interface ReportSectionTableProps {
  columns: IReportColumn[];
  rows: Array<Record<string, unknown>>;
}

const ReportSectionTable: React.FC<ReportSectionTableProps> = ({
  columns,
  rows,
}) => {
  if (!columns?.length) return null;

  return (
    <PreviewTableWrap>
      <PreviewTable>
        <thead>
          <tr>
            {columns.map((col) => (
              <PreviewTh key={col.key}>{col.label}</PreviewTh>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.length === 0 ? (
            <tr>
              <PreviewTd colSpan={columns.length}>—</PreviewTd>
            </tr>
          ) : (
            rows.map((row, idx) => (
              <tr key={idx}>
                {columns.map((col) => (
                  <PreviewTd key={col.key}>
                    {formatReportValue(row[col.key], col.formato)}
                  </PreviewTd>
                ))}
              </tr>
            ))
          )}
        </tbody>
      </PreviewTable>
    </PreviewTableWrap>
  );
};

export default ReportSectionTable;
