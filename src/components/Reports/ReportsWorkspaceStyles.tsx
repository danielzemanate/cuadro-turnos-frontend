import styled from "styled-components";

export const Page = styled.main`
  padding: 32px 24px 56px;
  background: #f3f6f8;
  color: #17323f;
  min-height: calc(100vh - 130px);
  * {
    box-sizing: border-box;
  }
  button,
  select {
    font: inherit;
  }
  button:focus-visible,
  select:focus-visible,
  a:focus-visible {
    outline: 3px solid #73b7ab;
    outline-offset: 3px;
  }
  @media (max-width: 700px) {
    padding: 20px 12px;
  }
`;
export const Wrap = styled.div`
  max-width: 1360px;
  margin: auto;
`;
export const Header = styled.header`
  display: flex;
  justify-content: space-between;
  gap: 20px;
  align-items: center;
  margin-bottom: 28px;
  h1 {
    font-size: clamp(25px, 3vw, 34px);
    margin: 6px 0 8px;
    letter-spacing: -1px;
  }
  p {
    color: #60717c;
    margin: 0;
    font-size: 14px;
    max-width: 730px;
    line-height: 1.7;
  }
  .eyebrow {
    font-size: 11px;
    font-weight: 700;
    text-transform: uppercase;
    letter-spacing: 1.8px;
    color: #187c70;
  }
`;
export const Shell = styled.div`
  display: grid;
  grid-template-columns: 290px minmax(0, 1fr);
  gap: 24px;
  align-items: start;
  @media (max-width: 1000px) {
    grid-template-columns: 1fr;
  }
`;
export const Panel = styled.aside`
  background: white;
  border: 1px solid #dce5ea;
  border-radius: 14px;
  padding: 22px;
  position: sticky;
  top: 20px;
  h2 {
    display: flex;
    gap: 8px;
    align-items: center;
    font-size: 16px;
    margin: 0 0 22px;
  }
  label {
    display: block;
    font-size: 12px;
    font-weight: 600;
    margin: 18px 0 7px;
    color: #455e6b;
  }
  select {
    width: 100%;
    min-height: 44px;
    background: #fff;
    border: 1px solid #ccd9df;
    border-radius: 7px;
    padding: 8px;
    color: #17323f;
    font-size: 13px;
  }
  select:disabled {
    background: #f3f6f8;
    color: #778a96;
  }
  p {
    font-size: 12px;
    line-height: 1.6;
    color: #60717c;
  }
  @media (max-width: 1000px) {
    position: static;
  }
`;
export const Button = styled.button<{ $secondary?: boolean }>`
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  min-height: 42px;
  border: 1px solid ${(p) => (p.$secondary ? "#cbd8df" : "#177c70")};
  background: ${(p) => (p.$secondary ? "white" : "#177c70")};
  color: ${(p) => (p.$secondary ? "#244550" : "white")};
  border-radius: 8px;
  padding: 10px 16px;
  font-size: 12px;
  font-weight: 600;
  cursor: pointer;
  &:hover:enabled {
    filter: brightness(0.94);
  }
  &:disabled {
    opacity: 0.5;
    cursor: not-allowed;
  }
`;
export const Content = styled.div`
  min-width: 0;
  display: grid;
  gap: 20px;
`;
export const Card = styled.section`
  min-width: 0;
  background: white;
  border: 1px solid #dce5ea;
  border-radius: 14px;
  padding: 24px;
  h2 {
    font-size: 17px;
    margin: 0 0 10px;
    letter-spacing: -0.3px;
  }
  p {
    color: #60717c;
    font-size: 13px;
    line-height: 1.7;
  }
  @media (max-width: 700px) {
    padding: 18px;
  }
`;
export const Toolbar = styled.div`
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
  flex-wrap: wrap;
  .buttons {
    display: flex;
    gap: 8px;
  }
  .meta {
    font-size: 12px;
    color: #60717c;
    margin: 7px 0 0;
  }
`;
export const KPIs = styled.div`
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 12px;
  @media (max-width: 1100px) {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
  @media (max-width: 400px) {
    grid-template-columns: 1fr;
  }
`;
export const KPI = styled.div`
  border: 1px solid #dce5ea;
  border-top: 3px solid #208c7f;
  background: white;
  border-radius: 10px;
  padding: 18px 16px;
  span {
    font-size: 11px;
    color: #60717c;
    display: block;
    min-height: 32px;
  }
  strong {
    display: block;
    font-size: clamp(17px, 2vw, 25px);
    letter-spacing: -0.7px;
    font-variant-numeric: tabular-nums;
    overflow-wrap: anywhere;
  }
`;
export const Notice = styled.div<{ $error?: boolean }>`
  background: ${(p) => (p.$error ? "#fff1ee" : "#fff9eb")};
  border: 1px solid ${(p) => (p.$error ? "#efc2b7" : "#ead7a9")};
  color: #765326;
  padding: 14px 18px;
  border-radius: 9px;
  font-size: 12px;
  line-height: 1.7;
  display: flex;
  align-items: flex-start;
  gap: 9px;
  svg {
    flex-shrink: 0;
    margin-top: 2px;
  }
  ul {
    margin: 0;
    padding-left: 17px;
  }
`;
export const Empty = styled.div`
  min-height: 380px;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  text-align: center;
  svg {
    color: #298c80;
    margin-bottom: 20px;
  }
  h2 {
    font-size: 23px;
    margin-bottom: 12px;
  }
  p {
    max-width: 430px;
    margin: 0;
  }
`;
export const ChartBox = styled.div`
  background: #f7fafb;
  border: 1px solid #e6edf1;
  border-radius: 9px;
  padding: 10px;
  margin: 20px 0;
  overflow-x: auto;
  svg {
    display: block;
    width: 100%;
    min-width: 520px;
    height: auto;
  }
  text {
    font-family: Poppins, sans-serif;
  }
`;
export const TableWrap = styled.div`
  overflow-x: auto;
  margin-top: 18px;
  table {
    width: 100%;
    border-collapse: collapse;
    font-size: 12px;
  }
  th {
    background: #edf3f5;
    text-align: left;
    color: #45606e;
    font-size: 11px;
    padding: 12px;
    white-space: nowrap;
  }
  td {
    padding: 12px;
    border-bottom: 1px solid #e5edf1;
    color: #284551;
  }
  tbody tr:nth-child(even) {
    background: #fafcfd;
  }
  td.numeric {
    text-align: right;
    white-space: nowrap;
    font-variant-numeric: tabular-nums;
  }
  th.numeric {
    text-align: right;
  }
`;
export const Pager = styled.div`
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 12px;
  margin-top: 16px;
  font-size: 11px;
  color: #60717c;
  div {
    display: flex;
    gap: 6px;
  }
`;
export const Method = styled.details`
  summary {
    cursor: pointer;
    font-size: 14px;
    font-weight: 600;
  }
  p {
    margin-bottom: 0;
  }
`;
