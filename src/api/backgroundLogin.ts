import CookieManager from '@preeternal/react-native-cookie-manager';
import { Platform } from 'react-native';

const DAL_ENTITY_ID = 'https://sts.windows.net/60b81999-0b7f-412d-92a3-e17d8ae9e3e0/';
const MS_LOGIN_URL = 'https://microsoftonline.com';

function decodeHtmlEntities(str: string): string {
  return str
    .replace(/&amp;/g, '&')
    .replace(/&quot;/g, '"')
    .replace(/&#x2B;/gi, '+')
    .replace(/&#x2F;/gi, '/')
    .replace(/&#x3D;/gi, '=');
}

async function getMicrosoftCookieHeader(): Promise<string> {
  const options = Platform.OS === 'ios' ? { iosCookieStore: 'webKit' as const } : undefined;
  const cookies = await CookieManager.get(MS_LOGIN_URL, options);
  console.log(`Fetched ${Object.keys(cookies).length} Microsoft Entra ID cookies from WebView.`);
  console.log(`Microsoft Entra ID cookies: ${JSON.stringify(cookies)}`);

  return Object.values(cookies)
    .map((c) => `${c.name}=${c.value}`)
    .join('; ');
}

export async function silentBackgroundSamlRefresh(brightspaceBaseUrl: string): Promise<boolean> {
  try {
    console.log('Attempting silent SAML refresh...');

    console.log('Fetching Microsoft Entra ID cookies from WebView...');
    const msCookieHeader = await getMicrosoftCookieHeader();
    if (!msCookieHeader) {
      console.warn('Failed to fetch Microsoft Entra ID cookies.');
      return false;
    }

    const initiateUrl = `${brightspaceBaseUrl}/d2l/lp/auth/saml/initiate-login?entityId=${encodeURIComponent(
      DAL_ENTITY_ID
    )}`;

    // Hop 1: Start SAML flow on Brightspace (native fetch stores any temporary D2L SAML state cookies)
    console.log('Initiating hop1 SAML flow on Brightspace...');
    const hop1 = await fetch(initiateUrl, {
      redirect: 'manual',
      credentials: 'include',
    });

    console.log(`Hop1 response status: ${hop1.status}`);
    const msRedirectUrl = hop1.headers.get('location');
    console.log(`Hop1 redirect URL: ${msRedirectUrl}`);
    if (!msRedirectUrl) {
      console.warn('Failed to get Microsoft Entra ID redirect URL.');
      return false;
    }
    console.log('Hop1 redirect URL is valid.');

    // Hop 2: Hit Microsoft Entra ID with the WebView's saved ESTSAUTH cookies
    console.log('Hitting Microsoft Entra ID with saved cookies...');
    const hop2 = await fetch(msRedirectUrl, {
      redirect: 'manual',
      headers: {
        Cookie: msCookieHeader,
        'User-Agent':
          Platform.OS === 'ios'
            ? 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15'
            : 'Mozilla/5.0 (Linux; Android 15) AppleWebKit/537.36 Chrome/131.0.0.0 Mobile Safari/537.36',
      },
    });

    const html = await hop2.text();
    console.log(`Hop2 response status: ${hop2.status}`);

    // Extract form action URL, SAMLResponse, and RelayState
    const actionMatch = html.match(/<form[^>]+action="([^"]+)"/i);
    const samlMatch = html.match(/name="SAMLResponse"[^>]+value="([^"]+)"/i);
    const relayMatch = html.match(/name="RelayState"[^>]+value="([^"]+)"/i);
    console.log(`Action match: ${actionMatch ? actionMatch[1] : 'null'}`);
    console.log(`SAML match: ${samlMatch ? samlMatch[1] : 'null'}`);
    console.log(`Relay match: ${relayMatch ? relayMatch[1] : 'null'}`);

    // No SAMLResponse means Microsoft returned a login/MFA prompt instead of auto-submitting
    if (!actionMatch || !samlMatch) {
      console.warn('Failed to extract SAML data from Microsoft response.');
      return false;
    }

    const acsUrl = decodeHtmlEntities(actionMatch[1]);
    const params = new URLSearchParams();
    params.append('SAMLResponse', decodeHtmlEntities(samlMatch[1]));
    if (relayMatch) {
      params.append('RelayState', decodeHtmlEntities(relayMatch[1]));
    }
    
    // Hop 3: POST SAMLResponse to Brightspace's ACS endpoint
    console.log('Posting SAMLResponse to Brightspace ACS endpoint... hop3');
    await fetch(acsUrl, {
      method: 'POST',
      redirect: 'manual',
      credentials: 'include',
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
      },
      body: params.toString(),
    });

    // Verify the new session works
    console.log('Verifying new session...');
    const whoAmI = await fetch(`${brightspaceBaseUrl}/d2l/api/lp/1.0/users/whoami`, {
      credentials: 'include',
    });

    console.log(`WhoAmI response status: ${whoAmI.status}`);

    const contentType = whoAmI.headers.get('content-type');
    if (contentType !== null) {
      return contentType.includes('application/json');
    }
    console.warn('WhoAmI response content-type is null.');
    return false;
  } catch {
    return false;
  }
}
