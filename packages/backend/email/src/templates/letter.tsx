import {
  Body,
  Button,
  Container,
  Head,
  Heading,
  Html,
  Img,
  Link,
  Preview,
  Section,
  Text,
} from '@react-email/components';
import type { CSSProperties } from 'react';
import type { EmailContent } from '../email.service';

/**
 * Every email is Dopaminita saying one thing: a picture, a bubble and, at most,
 * one button. The colours are those of the design system, written out because a
 * mail program reads no custom property.
 */
export function Letter(email: EmailContent) {
  const { link } = email;
  return (
    <Html lang={email.locale}>
      <Head>
        <title>{email.subject}</title>
        <meta name="color-scheme" content="light dark" />
        <meta name="supported-color-schemes" content="light dark" />
        <style>{darkColours}</style>
      </Head>
      <Preview>{email.preview}</Preview>
      <Body className="page" style={page}>
        <Container style={column}>
          <Section style={header}>
            <Img src={email.pictureUrl} width="88" height="88" alt="" style={picture} />
            <Text className="ink" style={sender}>
              {email.sender}
            </Text>
          </Section>

          <Section className="bubble" style={bubble}>
            <Heading className="ink" style={heading}>
              {email.heading}
            </Heading>
            <Text className="soft" style={body}>
              {email.body}
            </Text>
            {link ? (
              <Button className="button" style={button} href={link.url}>
                {link.label}
              </Button>
            ) : null}
            {link?.helper ? (
              <Text className="soft" style={helper}>
                {link.helper}
              </Text>
            ) : null}
          </Section>

          <Section style={small}>
            {email.closing ? (
              <Text className="soft" style={smallText}>
                {email.closing}
              </Text>
            ) : null}
            {link ? (
              <Text className="soft" style={smallText}>
                {link.fallback}
                <br />
                <Link className="link" href={link.url} style={address}>
                  {link.url}
                </Link>
              </Text>
            ) : null}
            <Text className="soft" style={smallText}>
              {email.footer}
            </Text>
          </Section>
        </Container>
      </Body>
    </Html>
  );
}

// The second selector is the cell `Body` paints for the programs that drop
// `<body>` itself.
const darkColours = `
  @media (prefers-color-scheme: dark) {
    .page, .page > table > tbody > tr > td { background-color: #181819 !important; }
    .bubble { background-color: #232325 !important; }
    .ink { color: #f7f7f8 !important; }
    .soft { color: #a5a8ad !important; }
    .button { background-color: #ffffff !important; color: #111214 !important; }
    .link { color: #4a95fa !important; }
  }
`;

const fontFamily =
  '-apple-system, BlinkMacSystemFont, "Segoe UI", "Helvetica Neue", Helvetica, Arial, sans-serif';

const page: CSSProperties = {
  margin: 0,
  padding: '32px 16px 40px',
  backgroundColor: '#ffffff',
  fontFamily,
};

const column: CSSProperties = { width: '100%', maxWidth: '480px', margin: '0 auto' };

const header: CSSProperties = { textAlign: 'center' };

const picture: CSSProperties = {
  display: 'block',
  margin: '0 auto',
  backgroundColor: '#000000',
  borderRadius: '44px',
};

const sender: CSSProperties = {
  margin: '8px 0 20px',
  color: '#111214',
  fontFamily,
  fontSize: '15px',
  fontWeight: 600,
  lineHeight: '20px',
};

const bubble: CSSProperties = {
  padding: '24px',
  backgroundColor: '#f3f3f5',
  borderRadius: '24px',
};

const heading: CSSProperties = {
  margin: '0 0 8px',
  color: '#111214',
  fontFamily,
  fontSize: '22px',
  fontWeight: 600,
  letterSpacing: '-0.2px',
  lineHeight: '28px',
};

const body: CSSProperties = {
  margin: 0,
  color: '#5e6167',
  fontFamily,
  fontSize: '16px',
  lineHeight: '24px',
};

const button: CSSProperties = {
  marginTop: '20px',
  padding: '14px 24px',
  backgroundColor: '#111214',
  borderRadius: '999px',
  color: '#ffffff',
  fontFamily,
  fontSize: '16px',
  fontWeight: 600,
  lineHeight: '20px',
  textAlign: 'center',
  textDecoration: 'none',
};

const helper: CSSProperties = {
  margin: '16px 0 0',
  color: '#5e6167',
  fontFamily,
  fontSize: '14px',
  lineHeight: '20px',
};

const small: CSSProperties = { padding: '20px 24px 0' };

const smallText: CSSProperties = {
  margin: '0 0 12px',
  color: '#5e6167',
  fontFamily,
  fontSize: '13px',
  lineHeight: '19px',
};

const address: CSSProperties = {
  color: '#1669e3',
  textDecoration: 'none',
  wordBreak: 'break-all',
};
