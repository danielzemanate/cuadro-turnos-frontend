import styled from "styled-components";

const brand = {
  blue: "#011e62",
  blueSoft: "#0F2167",
  green: "#6fb830",
  greenHover: "#5da028",
  border: "#e5e7eb",
  muted: "#4b5563",
};

export const Wrapper = styled.div`
  width: 100%;
  max-width: 100%;
  min-width: 0;
  box-sizing: border-box;
  padding: 0;
  display: flex;
  align-items: flex-start;
  justify-content: stretch;
`;

export const Card = styled.div<{ $slim?: boolean }>`
  width: 100%;
  max-width: 100%;
  min-width: 0;
  box-sizing: border-box;
  background: #fff;
  border: 1px solid ${brand.border};
  border-radius: 1rem;
  padding: 1.75rem;
  text-align: left;
  box-shadow: 0 8px 20px rgba(0, 0, 0, 0.08);

  @media (max-width: 768px) {
    padding: 1rem;
    border-radius: 0.75rem;
  }
`;

export const Title = styled.h2<{
  $small?: boolean;
  $upper?: boolean;
  $left?: boolean;
}>`
  margin: 0 0 0.5rem 0;
  font-size: ${(p) => (p.$small ? "1.35rem" : "1.5rem")};
  font-weight: 800;
  color: ${brand.blue};
  text-transform: ${(p) => (p.$upper ? "none" : "none")};
  text-align: left;

  @media (max-width: 768px) {
    font-size: 1.25rem;
  }
`;

export const Subtitle = styled.p<{ $small?: boolean; $left?: boolean }>`
  margin: 0 0 1.5rem 0;
  font-size: 0.95rem;
  color: ${brand.muted};
  text-align: left;
`;

export const ControlsRow = styled.div`
  display: grid;
  gap: 0.75rem;
  grid-template-columns: 1fr auto;
  align-items: end;

  @media (max-width: 520px) {
    grid-template-columns: 1fr;
  }
`;

export const Select = styled.select`
  width: 100%;
  min-width: 0;
  height: 48px;
  padding: 0 0.75rem;
  border: 1px solid #d1d5db;
  border-radius: 10px;
  background: #fff;
  font-size: 1rem;
  color: #111827;
  outline: none;
  box-sizing: border-box;

  &:focus {
    border-color: ${brand.blue};
    box-shadow: 0 0 0 2px rgba(1, 30, 98, 0.18);
  }

  &:disabled {
    background-color: #f8fafc;
    color: #9ca3af;
    cursor: not-allowed;
  }
`;

export const Button = styled.button`
  height: 48px;
  min-width: 160px;
  padding: 0 1.25rem;
  border: none;
  border-radius: 10px;
  background: ${brand.blue};
  color: #fff;
  font-weight: 700;
  font-size: 1rem;
  text-transform: uppercase;
  letter-spacing: 0.02em;
  cursor: pointer;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 0.5rem;
  box-sizing: border-box;
  transition:
    transform 0.06s ease,
    background 0.2s ease,
    opacity 0.2s ease;

  &:hover:not(:disabled) {
    background: ${brand.blueSoft};
  }
  &:active:not(:disabled) {
    transform: translateY(1px);
  }
  &:disabled {
    opacity: 0.55;
    cursor: not-allowed;
  }

  @media (max-width: 520px) {
    width: 100%;
    min-width: 0;
  }
`;

export const FormCard = styled(Card)`
  text-align: left;
`;

export const FormHeader = styled.div`
  display: grid;
  grid-template-columns: 44px 1fr 44px;
  align-items: center;
  gap: 0.5rem;
  margin-bottom: 1rem;
`;

export const BackIconBtn = styled.button`
  width: 44px;
  height: 44px;
  border: 1px solid ${brand.border};
  border-radius: 10px;
  background: rgba(1, 30, 98, 0.04);
  color: ${brand.blue};
  display: inline-flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  transition: background 0.2s ease;

  &:hover {
    background: rgba(1, 30, 98, 0.08);
  }
`;

export const HeaderTitle = styled.h2`
  margin: 0;
  text-align: center;
  font-size: 1.35rem;
  font-weight: 800;
  color: ${brand.blue};

  @media (max-width: 768px) {
    font-size: 1.15rem;
  }
`;

export const FormGrid = styled.div`
  display: grid;
  gap: 1.5rem;
  grid-template-columns: 1fr 1fr;
  margin-bottom: 1.5rem;

  @media (max-width: 960px) {
    grid-template-columns: 1fr;
  }
`;

export const FormField = styled.div`
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
  width: 100%;
`;

export const Label = styled.label`
  display: block;
  font-weight: 700;
  color: ${brand.blue};
  font-size: 0.875rem;
  margin: 0;
`;

export const Input = styled.input`
  width: 100%;
  height: 48px;
  padding: 0 0.75rem;
  border: 1px solid #d1d5db;
  border-radius: 10px;
  background: #fff;
  font-size: 1rem;
  color: #111827;
  outline: none;
  box-sizing: border-box;

  &:focus {
    border-color: ${brand.blue};
    box-shadow: 0 0 0 2px rgba(1, 30, 98, 0.18);
  }

  &:disabled {
    background-color: #f8fafc;
    color: #9ca3af;
    cursor: not-allowed;
  }

  &[type="date"] {
    font-family: inherit;

    &::-webkit-calendar-picker-indicator {
      cursor: pointer;
      opacity: 0.7;

      &:hover {
        opacity: 1;
      }
    }
  }
`;

export const CheckboxContainer = styled.div`
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
`;

export const CheckboxRow = styled.div`
  display: inline-flex;
  align-items: center;
  gap: 0.5rem;
  margin-top: 0.25rem;

  input[type="checkbox"] {
    width: 18px;
    height: 18px;
    accent-color: ${brand.blue};
    cursor: pointer;
  }

  label {
    font-weight: 600;
    color: ${brand.blueSoft};
    user-select: none;
    cursor: pointer;
    font-size: 0.95rem;
    margin: 0;
  }
`;

export const ActionsRow = styled.div`
  display: flex;
  gap: 0.75rem;
  justify-content: flex-end;
  padding-top: 1rem;
  border-top: 1px solid ${brand.border};

  @media (max-width: 720px) {
    justify-content: stretch;

    button {
      flex: 1;
    }
  }
`;
