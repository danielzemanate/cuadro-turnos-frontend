import styled from "styled-components";
import { Link } from "react-router-dom";
import { BreakpointsUx } from "../../constants/breakpoints";

export const PrivacyPolicyPage = styled.div`
  min-height: 100vh;
  background-color: #f9fafb;
  box-sizing: border-box;
`;

export const PrivacyPolicyBar = styled.header`
  background-color: #ffffff;
  padding: 0.75rem 1.5rem;
  box-shadow:
    0 4px 6px -1px rgba(0, 0, 0, 0.1),
    0 2px 4px -2px rgba(0, 0, 0, 0.1);
  display: flex;
  align-items: center;
  position: sticky;
  top: 0;
  z-index: 50;
  width: 100%;
  box-sizing: border-box;

  @media screen and (max-width: ${BreakpointsUx.tabletMedium}) {
    padding: 0.5rem 0.75rem;
  }
`;

export const PrivacyPolicyLogoLink = styled(Link)`
  display: flex;
  align-items: center;
  flex-shrink: 0;
  text-decoration: none;

  img {
    height: 72px;
    max-width: 160px;
    width: auto;
    object-fit: contain;
    display: block;
  }

  @media screen and (max-width: ${BreakpointsUx.tabletMedium}) {
    img {
      height: 48px;
      max-width: 110px;
    }
  }

  @media screen and (max-width: ${BreakpointsUx.mobileLarge}) {
    img {
      height: 40px;
      max-width: 90px;
    }
  }
`;

export const PrivacyPolicyContainer = styled.div`
  padding: 2rem 1.25rem 3rem;
  box-sizing: border-box;
`;

export const PrivacyPolicyDocument = styled.article`
  max-width: 720px;
  margin: 0 auto;
  background-color: ${(props) => props.theme.colors.white};
  border-radius: 1rem;
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.08);
  padding: 2rem 1.75rem 2.5rem;
  box-sizing: border-box;

  @media (min-width: 640px) {
    padding: 2.5rem 2.5rem 3rem;
  }
`;

export const PrivacyPolicyTitle = styled.h1`
  margin: 0 0 0.5rem;
  color: ${(props) => props.theme.colors.blueDark100};
  font-family: ${(props) => props.theme.fonts.poppinsBold};
  font-size: 1.75rem;
  font-weight: 700;
  line-height: 1.3;
`;

export const PrivacyPolicyUpdated = styled.p`
  margin: 0 0 1.25rem;
  padding-bottom: 1.25rem;
  border-bottom: 1px solid #e5e7eb;
  color: #6b7280;
  font-family: ${(props) => props.theme.fonts.poppinsRegular};
  font-size: 0.875rem;
  line-height: 1.4;
`;

export const PrivacyPolicySection = styled.section`
  margin-bottom: 1.5rem;

  &:last-of-type {
    margin-bottom: 2rem;
  }
`;

export const PrivacyPolicyHeading = styled.h2`
  margin: 0 0 0.5rem;
  color: ${(props) => props.theme.colors.blueDark80};
  font-family: ${(props) => props.theme.fonts.poppinsSemiBold};
  font-size: 1.125rem;
  font-weight: 600;
  line-height: 1.4;
`;

export const PrivacyPolicyParagraph = styled.p`
  margin: 0 0 0.75rem;
  color: #374151;
  font-family: ${(props) => props.theme.fonts.poppinsRegular};
  font-size: 0.95rem;
  line-height: 1.65;

  &:last-child {
    margin-bottom: 0;
  }
`;

export const PrivacyPolicyList = styled.ul`
  margin: 0 0 0.75rem;
  padding-left: 1.25rem;
  color: #374151;
  font-family: ${(props) => props.theme.fonts.poppinsRegular};
  font-size: 0.95rem;
  line-height: 1.65;

  li {
    margin-bottom: 0.35rem;
  }

  &:last-child {
    margin-bottom: 0;
  }
`;

export const PrivacyPolicyBackLink = styled(Link)`
  display: inline-block;
  color: ${(props) => props.theme.colors.blueLight100};
  font-family: ${(props) => props.theme.fonts.poppinsMedium};
  font-size: 0.95rem;
  text-decoration: none;

  &:hover {
    text-decoration: none;
    color: ${(props) => props.theme.colors.blueDark00};
  }
`;
