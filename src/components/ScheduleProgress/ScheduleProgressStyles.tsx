import styled from "styled-components";
import { BreakpointsUx } from "../../constants/breakpoints";

const brand = {
  blue: "#011e62",
  blueSoft: "#0F2167",
  green: "#6fb830",
  greenSoft: "#5da028",
  greenBg: "rgba(111, 184, 48, 0.12)",
  blueBg: "rgba(1, 30, 98, 0.06)",
};

export const Page = styled.div`
  width: 100%;
  max-width: 100%;
  min-width: 0;
  margin: 0;
  box-sizing: border-box;
`;

export const Card = styled.section`
  width: 100%;
  max-width: 100%;
  min-width: 0;
  box-sizing: border-box;
  background: #ffffff;
  border: 1px solid #e5e7eb;
  border-radius: 1rem;
  padding: 1.75rem;
  box-shadow: 0 8px 20px rgba(0, 0, 0, 0.08);

  @media screen and (max-width: ${BreakpointsUx.tabletMedium}) {
    padding: 1rem;
    border-radius: 0.75rem;
  }
`;

export const Title = styled.h1`
  margin: 0 0 0.35rem;
  font-size: 1.5rem;
  font-weight: 800;
  color: ${brand.blue};

  @media screen and (max-width: ${BreakpointsUx.mobileLarge}) {
    font-size: 1.25rem;
  }
`;

export const Subtitle = styled.p`
  margin: 0 0 1.5rem;
  color: #4b5563;
  font-size: 0.95rem;
`;

export const ProgressHeader = styled.div`
  display: flex;
  flex-wrap: wrap;
  justify-content: flex-end;
  gap: 1rem;
  margin-bottom: 1.25rem;
`;

export const ProgressFilters = styled.div`
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 0.75rem;
  width: 100%;
  max-width: 640px;

  @media screen and (max-width: ${BreakpointsUx.tabletMedium}) {
    grid-template-columns: 1fr;
    max-width: 100%;
  }
`;

export const ProgressFilterGroup = styled.label`
  display: flex;
  flex-direction: column;
  gap: 0.35rem;
  font-size: 0.75rem;
  font-weight: 600;
  color: ${brand.blue};
`;

export const ProgressSelect = styled.select`
  height: 44px;
  border: 1px solid #d1d5db;
  border-radius: 0.5rem;
  padding: 0 0.75rem;
  background: #fff;
  color: #111827;
  font-size: 0.875rem;

  &:focus {
    outline: none;
    border-color: ${brand.blue};
    box-shadow: 0 0 0 2px rgba(1, 30, 98, 0.18);
  }

  &:disabled {
    background: #f3f4f6;
    color: #9ca3af;
  }
`;

export const ProgressKpi = styled.div`
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 1rem;
  margin-bottom: 1.25rem;

  @media screen and (max-width: ${BreakpointsUx.tabletMedium}) {
    grid-template-columns: 1fr;
  }
`;

export const ProgressKpiItem = styled.div`
  background: ${brand.blueBg};
  border: 1px solid rgba(1, 30, 98, 0.12);
  border-left: 4px solid ${brand.green};
  border-radius: 0.75rem;
  padding: 0.9rem 1rem;
`;

export const ProgressKpiLabel = styled.div`
  font-size: 0.75rem;
  color: ${brand.blueSoft};
  margin-bottom: 0.35rem;
  font-weight: 600;
`;

export const ProgressKpiValue = styled.div`
  font-size: 1.35rem;
  font-weight: 700;
  color: ${brand.blue};
`;

export const ProgressList = styled.div`
  display: flex;
  flex-direction: column;
  gap: 0.75rem;
`;

export const ProgressRow = styled.div`
  border: 1px solid #e5e7eb;
  border-radius: 0.75rem;
  overflow: hidden;
  background: #fff;
`;

export const ProgressRowHeader = styled.button`
  width: 100%;
  border: none;
  background: transparent;
  text-align: left;
  padding: 0.9rem 1rem;
  cursor: pointer;
  display: grid;
  grid-template-columns: minmax(0, 1fr) auto;
  gap: 0.75rem;
  align-items: center;

  &:hover {
    background: ${brand.greenBg};
  }
`;

export const ProgressMunicipio = styled.div`
  min-width: 0;
`;

export const ProgressMunicipioName = styled.div`
  font-weight: 600;
  color: ${brand.blue};
  margin-bottom: 0.45rem;
`;

export const ProgressBarTrack = styled.div`
  height: 12px;
  border-radius: 999px;
  background: #e5e7eb;
  overflow: hidden;
`;

export const ProgressBarFill = styled.div<{
  $pct: number;
  $traffic: "red" | "yellow" | "green" | "empty";
}>`
  height: 100%;
  width: ${({ $pct }) => `${Math.max(0, Math.min(100, $pct))}%`};
  background: ${({ $traffic }) => {
    switch ($traffic) {
      case "red":
        return "#ef4444";
      case "yellow":
        return "#f59e0b";
      case "green":
        return brand.green;
      default:
        return "#9ca3af";
    }
  }};
  transition: width 0.2s ease;
`;

export const ProgressPct = styled.div`
  font-weight: 700;
  color: ${brand.blue};
  white-space: nowrap;
`;

export const ProgressDetails = styled.div`
  border-top: 1px solid #e5e7eb;
  padding: 0.75rem 1rem 1rem;
  display: flex;
  flex-direction: column;
  gap: 0.55rem;
  background: ${brand.blueBg};
`;

export const ProgressDetailRow = styled.div`
  display: grid;
  grid-template-columns: minmax(0, 1fr) auto;
  gap: 0.75rem;
  align-items: center;
  font-size: 0.875rem;
  color: #374151;
`;

export const ProgressEmpty = styled.div`
  padding: 1.25rem;
  text-align: center;
  color: #6b7280;
  border: 1px dashed rgba(1, 30, 98, 0.25);
  border-radius: 0.75rem;
  background: ${brand.blueBg};
`;
