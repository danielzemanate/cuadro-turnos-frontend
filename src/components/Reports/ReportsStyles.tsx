import styled, { css } from "styled-components";

// ===== Design tokens =====
const theme = {
  colors: {
    primary: "#6fb830",
    primaryHover: "#5da028",
    brandBlue: "#011e62",
    brandBlueHover: "#0F2167",
    white: "#ffffff",
    textPrimary: "#0b1324",
    textSecondary: "#4b5563",
    border: "#d1d5db",
    borderLight: "#e5e7eb",
    bg: "#f8fafc",
    card: "#ffffff",
  },
  spacing: {
    xs: "0.25rem",
    sm: "0.5rem",
    md: "0.75rem",
    lg: "1rem",
    xl: "1.5rem",
    "2xl": "2rem",
    "3xl": "2.5rem",
  },
  fontSizes: {
    xs: "0.75rem",
    sm: "0.875rem",
    base: "1rem",
    lg: "1.125rem",
    xl: "1.25rem",
    "2xl": "1.5rem",
    "3xl": "1.875rem",
  },
  fontWeights: {
    medium: 500,
    semibold: 600,
    bold: 700,
    extrabold: 800,
  },
  radius: {
    md: "10px",
    lg: "14px",
  },
  shadow: {
    md: "0 6px 18px rgba(0,0,0,0.06)",
  },
  breakpoints: {
    md: "768px",
  },
};

const media = {
  md: `@media (max-width: ${theme.breakpoints.md})`,
};

const focusGreen = css`
  &:focus {
    outline: none;
    box-shadow: 0 0 0 2px rgba(111, 184, 48, 0.3);
  }
`;

const focusBlue = css`
  &:focus {
    outline: none;
    box-shadow: 0 0 0 2px rgba(1, 30, 98, 0.28);
  }
`;

// ===== Layout =====
export const Page = styled.div`
  width: 100%;
  max-width: 100%;
  min-width: 0;
  box-sizing: border-box;
  padding: 0;
  background: transparent;
  display: flex;
  justify-content: stretch;
`;

export const Wrap = styled.div`
  width: 100%;
  max-width: 100%;
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: ${theme.spacing.xl};
`;

export const Card = styled.div`
  width: 100%;
  max-width: 100%;
  min-width: 0;
  box-sizing: border-box;
  background: ${theme.colors.card};
  border: 1px solid ${theme.colors.borderLight};
  border-radius: 1rem;
  padding: ${theme.spacing["2xl"]};
  box-shadow: 0 8px 20px rgba(0, 0, 0, 0.08);
  scroll-margin-top: 1rem;

  ${media.md} {
    padding: ${theme.spacing.lg};
    border-radius: 0.75rem;
  }
`;

// ===== Typography =====
export const Title = styled.h1`
  margin: 0 0 ${theme.spacing.sm} 0;
  font-size: ${theme.fontSizes["2xl"]};
  font-weight: ${theme.fontWeights.extrabold};
  color: ${theme.colors.brandBlue};

  ${media.md} {
    font-size: ${theme.fontSizes.xl};
  }
`;

export const Subtitle = styled.p`
  margin: 0 0 ${theme.spacing["2xl"]} 0;
  color: ${theme.colors.textSecondary};
  font-size: ${theme.fontSizes.base};
`;

// ===== Form Sections =====
export const Section = styled.section`
  margin-top: ${theme.spacing.xl};
`;

export const SectionTitle = styled.h2`
  font-size: ${theme.fontSizes.lg};
  font-weight: ${theme.fontWeights.semibold};
  color: ${theme.colors.textPrimary};
  margin: 0 0 ${theme.spacing.lg} 0;
`;

export const Spacer = styled.div<{ $size?: "sm" | "md" | "lg" }>`
  height: ${(p) => {
    switch (p.$size) {
      case "sm":
        return theme.spacing.sm;
      case "md":
        return theme.spacing.lg;
      case "lg":
        return theme.spacing.xl;
      default:
        return theme.spacing.lg;
    }
  }};
`;

// ===== Form Layout =====
export const Grid = styled.div<{ $cols?: number }>`
  display: grid;
  gap: ${theme.spacing.xl};
  grid-template-columns: repeat(${(p) => p.$cols ?? 2}, minmax(0, 1fr));

  ${media.md} {
    grid-template-columns: 1fr;
  }
`;

export const FormGroup = styled.div`
  display: flex;
  flex-direction: column;
`;

// ===== Form Controls =====
export const Label = styled.label`
  font-size: ${theme.fontSizes.sm};
  font-weight: ${theme.fontWeights.medium};
  color: ${theme.colors.textPrimary};
  margin-bottom: ${theme.spacing.sm};
  display: block;
`;

export const Select = styled.select<{ disabled?: boolean }>`
  width: 100%;
  height: 48px;
  border: 1px solid ${theme.colors.border};
  border-radius: ${theme.radius.md};
  background: ${theme.colors.white};
  padding: 0 ${theme.spacing.lg};
  color: ${theme.colors.textPrimary};
  font-size: ${theme.fontSizes.base};
  ${focusBlue}

  &:hover {
    border-color: #9ca3af;
  }

  &:focus {
    border-color: ${theme.colors.brandBlue};
  }

  ${(p) =>
    p.disabled &&
    css`
      background: #f3f4f6;
      cursor: not-allowed;
      color: #9ca3af;
    `}
`;

export const Button = styled.button`
  min-width: 180px;
  height: 52px;
  border: none;
  border-radius: ${theme.radius.md};
  background: ${theme.colors.primary};
  color: ${theme.colors.white};
  font-weight: ${theme.fontWeights.bold};
  font-size: ${theme.fontSizes.lg};
  padding: 0 ${theme.spacing["2xl"]};
  cursor: pointer;
  transition:
    transform 0.1s ease,
    background 0.2s ease,
    filter 0.2s ease;
  ${focusGreen}

  &:hover {
    background: ${theme.colors.primaryHover};
  }
  &:active {
    transform: translateY(1px);
  }
  &:disabled {
    opacity: 0.55;
    cursor: not-allowed;
    transform: none;
  }
`;

export const Actions = styled.div`
  display: flex;
  justify-content: flex-end;
  align-items: center;
  flex-wrap: wrap;
  gap: ${theme.spacing.lg};
  margin-top: ${theme.spacing["2xl"]};

  ${media.md} {
    flex-direction: column;
    align-items: stretch;

    & > button {
      width: 100%;
      min-width: 0;
    }
  }
`;

export const ActionsHint = styled.p`
  flex: 1 1 220px;
  margin: 0;
  color: ${theme.colors.textSecondary};
  font-size: ${theme.fontSizes.sm};
  line-height: 1.4;

  ${media.md} {
    order: -1;
  }
`;

/** Consultar: azul del logo / header (#011e62). */
export const SecondaryButton = styled(Button)`
  background: ${theme.colors.brandBlue};
  color: ${theme.colors.white};
  ${focusBlue}

  &:hover {
    background: ${theme.colors.brandBlueHover};
    filter: none;
  }
`;

export const Hint = styled.p`
  margin: ${theme.spacing.sm} 0 0;
  color: ${theme.colors.textSecondary};
  font-size: ${theme.fontSizes.sm};
`;

export const PreviewCard = styled(Card)<{ $highlight?: boolean }>`
  margin-top: ${theme.spacing.xl};
  scroll-margin-top: 1.25rem;
  outline: none;
  transition:
    box-shadow 0.35s ease,
    border-color 0.35s ease;

  ${({ $highlight }) =>
    $highlight &&
    css`
      border-color: rgba(1, 30, 98, 0.35);
      box-shadow:
        0 0 0 3px rgba(1, 30, 98, 0.18),
        0 8px 20px rgba(0, 0, 0, 0.08);
    `}
`;

export const PreviewTitle = styled.h2`
  margin: 0 0 ${theme.spacing.sm} 0;
  font-size: ${theme.fontSizes.xl};
  font-weight: ${theme.fontWeights.bold};
  color: ${theme.colors.brandBlue};
`;

export const PreviewMeta = styled.p`
  margin: 0 0 ${theme.spacing.xl} 0;
  color: ${theme.colors.textSecondary};
  font-size: ${theme.fontSizes.sm};
`;

export const KpiGrid = styled.div`
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(160px, 1fr));
  gap: ${theme.spacing.lg};
  margin-bottom: ${theme.spacing.xl};
`;

export const KpiCard = styled.div`
  background: rgba(1, 30, 98, 0.05);
  border: 1px solid rgba(1, 30, 98, 0.12);
  border-left: 4px solid ${theme.colors.primary};
  border-radius: ${theme.radius.md};
  padding: ${theme.spacing.lg};
`;

export const KpiLabel = styled.div`
  font-size: ${theme.fontSizes.xs};
  color: ${theme.colors.brandBlueHover};
  margin-bottom: ${theme.spacing.sm};
  font-weight: ${theme.fontWeights.semibold};
`;

export const KpiValue = styled.div`
  font-size: ${theme.fontSizes.xl};
  font-weight: ${theme.fontWeights.bold};
  color: ${theme.colors.brandBlue};
`;

export const SectionBlock = styled.section`
  margin-top: ${theme.spacing["2xl"]};
`;

export const SectionHeading = styled.h3`
  margin: 0 0 ${theme.spacing.md} 0;
  font-size: ${theme.fontSizes.lg};
  font-weight: ${theme.fontWeights.semibold};
  color: ${theme.colors.brandBlue};
`;

export const SectionNote = styled.p`
  margin: ${theme.spacing.sm} 0 ${theme.spacing.md};
  color: ${theme.colors.textSecondary};
  font-size: ${theme.fontSizes.sm};
`;

export const PreviewTableWrap = styled.div`
  width: 100%;
  overflow-x: auto;
  border: 1px solid ${theme.colors.borderLight};
  border-radius: ${theme.radius.md};
`;

export const PreviewTable = styled.table`
  width: 100%;
  border-collapse: collapse;
  font-size: ${theme.fontSizes.sm};
`;

export const PreviewTh = styled.th`
  text-align: left;
  padding: ${theme.spacing.md};
  background: rgba(1, 30, 98, 0.06);
  color: ${theme.colors.brandBlue};
  border-bottom: 1px solid ${theme.colors.borderLight};
  white-space: nowrap;
`;

export const PreviewTd = styled.td`
  padding: ${theme.spacing.md};
  border-bottom: 1px solid ${theme.colors.borderLight};
  vertical-align: top;
`;

export const ChartWrap = styled.div`
  margin-top: ${theme.spacing.lg};
  width: 100%;
  min-height: 320px;
`;

export const ChartUnit = styled.div`
  font-size: ${theme.fontSizes.xs};
  color: ${theme.colors.textSecondary};
  margin-bottom: ${theme.spacing.sm};
`;

export const AlertList = styled.ul`
  margin: 0 0 ${theme.spacing.xl};
  padding: ${theme.spacing.lg};
  list-style: disc;
  list-style-position: inside;
  background: #fff7ed;
  border: 1px solid #fed7aa;
  border-radius: ${theme.radius.md};
  color: #9a3412;
  font-size: ${theme.fontSizes.sm};
`;

export const MethodologyDetails = styled.details`
  margin-top: ${theme.spacing.xl};
  border: 1px solid ${theme.colors.borderLight};
  border-radius: ${theme.radius.md};
  padding: ${theme.spacing.lg};
  background: #f8fafc;

  summary {
    cursor: pointer;
    font-weight: ${theme.fontWeights.semibold};
    color: ${theme.colors.textPrimary};
  }

  ul {
    margin: ${theme.spacing.md} 0 0;
    padding-left: ${theme.spacing.xl};
    color: ${theme.colors.textSecondary};
    font-size: ${theme.fontSizes.sm};
  }
`;

export const BackToFiltersButton = styled.button<{ $visible?: boolean }>`
  position: fixed;
  right: 1.25rem;
  bottom: 1.5rem;
  z-index: 40;
  display: inline-flex;
  align-items: center;
  gap: 0.4rem;
  padding: 0.7rem 0.95rem;
  border: none;
  border-radius: 999px;
  background: ${theme.colors.brandBlue};
  color: ${theme.colors.white};
  font-size: ${theme.fontSizes.sm};
  font-weight: ${theme.fontWeights.semibold};
  box-shadow: 0 10px 24px rgba(1, 30, 98, 0.28);
  cursor: pointer;
  opacity: ${({ $visible }) => ($visible ? 1 : 0)};
  transform: translateY(${({ $visible }) => ($visible ? "0" : "12px")});
  pointer-events: ${({ $visible }) => ($visible ? "auto" : "none")};
  transition:
    opacity 0.2s ease,
    transform 0.2s ease,
    background 0.15s ease;

  &:hover {
    background: ${theme.colors.brandBlueHover};
  }

  ${focusBlue}

  ${media.md} {
    right: 1rem;
    bottom: 1rem;
    padding: 0.75rem;
  }
`;

export const BackToFiltersLabel = styled.span`
  ${media.md} {
    display: none;
  }
`;

export const EmptyPreview = styled.div`
  padding: ${theme.spacing["2xl"]};
  text-align: center;
  color: ${theme.colors.textSecondary};
  border: 1px dashed ${theme.colors.border};
  border-radius: ${theme.radius.md};
`;
