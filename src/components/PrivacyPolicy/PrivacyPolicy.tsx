import { FC } from "react";
import { useTranslation } from "react-i18next";
import loginLogo from "../../assets/images/loginLogo.png";
import {
  PrivacyPolicyBackLink,
  PrivacyPolicyBar,
  PrivacyPolicyContainer,
  PrivacyPolicyDocument,
  PrivacyPolicyHeading,
  PrivacyPolicyList,
  PrivacyPolicyLogoLink,
  PrivacyPolicyPage,
  PrivacyPolicyParagraph,
  PrivacyPolicySection,
  PrivacyPolicyTitle,
  PrivacyPolicyUpdated,
} from "./PrivacyPolicyStyles";

const PrivacyPolicy: FC = () => {
  const { t } = useTranslation();

  const dataItems = t("privacyPolicy.dataCollected.items", {
    returnObjects: true,
  }) as string[];
  const purposeItems = t("privacyPolicy.purpose.items", {
    returnObjects: true,
  }) as string[];
  const rightsItems = t("privacyPolicy.rights.items", {
    returnObjects: true,
  }) as string[];

  return (
    <PrivacyPolicyPage>
      <PrivacyPolicyBar>
        <PrivacyPolicyLogoLink
          to="/"
          aria-label={t("privacyPolicy.backToLogin")}
        >
          <img src={loginLogo} alt="Logo E.S.E Suroccidente" />
        </PrivacyPolicyLogoLink>
      </PrivacyPolicyBar>

      <PrivacyPolicyContainer>
        <PrivacyPolicyDocument>
          <PrivacyPolicyTitle>{t("privacyPolicy.title")}</PrivacyPolicyTitle>
          <PrivacyPolicyUpdated>
            {t("privacyPolicy.lastUpdated")}
          </PrivacyPolicyUpdated>

          <PrivacyPolicySection>
            <PrivacyPolicyParagraph>
              {t("privacyPolicy.intro")}
            </PrivacyPolicyParagraph>
          </PrivacyPolicySection>

          <PrivacyPolicySection>
            <PrivacyPolicyHeading>
              {t("privacyPolicy.controller.title")}
            </PrivacyPolicyHeading>
            <PrivacyPolicyParagraph>
              {t("privacyPolicy.controller.body")}
            </PrivacyPolicyParagraph>
          </PrivacyPolicySection>

          <PrivacyPolicySection>
            <PrivacyPolicyHeading>
              {t("privacyPolicy.dataCollected.title")}
            </PrivacyPolicyHeading>
            <PrivacyPolicyParagraph>
              {t("privacyPolicy.dataCollected.intro")}
            </PrivacyPolicyParagraph>
            <PrivacyPolicyList>
              {Array.isArray(dataItems) &&
                dataItems.map((item) => <li key={item}>{item}</li>)}
            </PrivacyPolicyList>
          </PrivacyPolicySection>

          <PrivacyPolicySection>
            <PrivacyPolicyHeading>
              {t("privacyPolicy.purpose.title")}
            </PrivacyPolicyHeading>
            <PrivacyPolicyParagraph>
              {t("privacyPolicy.purpose.intro")}
            </PrivacyPolicyParagraph>
            <PrivacyPolicyList>
              {Array.isArray(purposeItems) &&
                purposeItems.map((item) => <li key={item}>{item}</li>)}
            </PrivacyPolicyList>
          </PrivacyPolicySection>

          <PrivacyPolicySection>
            <PrivacyPolicyHeading>
              {t("privacyPolicy.sharing.title")}
            </PrivacyPolicyHeading>
            <PrivacyPolicyParagraph>
              {t("privacyPolicy.sharing.body")}
            </PrivacyPolicyParagraph>
          </PrivacyPolicySection>

          <PrivacyPolicySection>
            <PrivacyPolicyHeading>
              {t("privacyPolicy.retention.title")}
            </PrivacyPolicyHeading>
            <PrivacyPolicyParagraph>
              {t("privacyPolicy.retention.body")}
            </PrivacyPolicyParagraph>
          </PrivacyPolicySection>

          <PrivacyPolicySection>
            <PrivacyPolicyHeading>
              {t("privacyPolicy.rights.title")}
            </PrivacyPolicyHeading>
            <PrivacyPolicyParagraph>
              {t("privacyPolicy.rights.intro")}
            </PrivacyPolicyParagraph>
            <PrivacyPolicyList>
              {Array.isArray(rightsItems) &&
                rightsItems.map((item) => <li key={item}>{item}</li>)}
            </PrivacyPolicyList>
          </PrivacyPolicySection>

          <PrivacyPolicySection>
            <PrivacyPolicyHeading>
              {t("privacyPolicy.contact.title")}
            </PrivacyPolicyHeading>
            <PrivacyPolicyParagraph>
              {t("privacyPolicy.contact.body")}
            </PrivacyPolicyParagraph>
          </PrivacyPolicySection>

          <PrivacyPolicySection>
            <PrivacyPolicyHeading>
              {t("privacyPolicy.changes.title")}
            </PrivacyPolicyHeading>
            <PrivacyPolicyParagraph>
              {t("privacyPolicy.changes.body")}
            </PrivacyPolicyParagraph>
          </PrivacyPolicySection>

          <PrivacyPolicyBackLink to="/">
            {t("privacyPolicy.backToLogin")}
          </PrivacyPolicyBackLink>
        </PrivacyPolicyDocument>
      </PrivacyPolicyContainer>
    </PrivacyPolicyPage>
  );
};

export default PrivacyPolicy;
