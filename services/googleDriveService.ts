
// @ts-ignore
const CLIENT_ID = '679236767955-o15a4iscukm1j5jsa0gc9fnooh9dbbnr.apps.googleusercontent.com'; // TODO: Replace with your actual Client ID from Google Cloud Console
// @ts-ignore
const API_KEY = 'AIzaSyCm8urxONytxMRxf2kfMDkmerPdbFZYqy4';     // TODO: Replace with your actual API Key
const DISCOVERY_DOC = 'https://www.googleapis.com/discovery/v1/apis/drive/v3/rest';
const SCOPES = 'https://www.googleapis.com/auth/drive.file';

let tokenClient: any;
let gapiInited = false;
let gisInited = false;

export const initGoogleDrive = async () => {
  if (gapiInited && gisInited) return;

  return new Promise<void>((resolve) => {
    // @ts-ignore
    if (typeof gapi !== 'undefined') {
      // @ts-ignore
      gapi.load('client', async () => {
        // @ts-ignore
        await gapi.client.init({
          apiKey: API_KEY,
          discoveryDocs: [DISCOVERY_DOC],
        });
        gapiInited = true;
        if (gisInited) resolve();
      });
    }

    // @ts-ignore
    if (typeof google !== 'undefined') {
      // @ts-ignore
      tokenClient = google.accounts.oauth2.initTokenClient({
        client_id: CLIENT_ID,
        scope: SCOPES,
        callback: '', // defined later
      });
      gisInited = true;
      if (gapiInited) resolve();
    }
  });
};

export const uploadToDrive = async (content: string, filename: string, mimeType: string = 'text/csv'): Promise<string> => {
  // Mock fallback if keys are not configured
  if (CLIENT_ID === 'YOUR_CLIENT_ID_HERE') {
    console.warn("Google Drive Client ID is not configured.");
    await new Promise(resolve => setTimeout(resolve, 1500)); // Simulate network delay
    return "mock_success_id";
  }

  // Ensure libs are loaded
  await initGoogleDrive();

  return new Promise((resolve, reject) => {
    tokenClient.callback = async (resp: any) => {
      if (resp.error) {
        reject(resp);
        return;
      }
      try {
        const fileContent = content;
        const file = new Blob([fileContent], { type: mimeType });
        const metadata = {
          name: filename,
          mimeType: mimeType,
        };

        const accessToken = resp.access_token;
        const form = new FormData();
        form.append('metadata', new Blob([JSON.stringify(metadata)], { type: 'application/json' }));
        form.append('file', file);

        const response = await fetch('https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart&fields=id', {
          method: 'POST',
          headers: new Headers({ 'Authorization': 'Bearer ' + accessToken }),
          body: form,
        });

        const data = await response.json();
        if (data.error) throw data.error;
        resolve(data.id);
      } catch (error) {
        reject(error);
      }
    };

    // Request access token
    // @ts-ignore
    if (gapi.client.getToken() === null) {
      tokenClient.requestAccessToken({ prompt: 'consent' });
    } else {
      tokenClient.requestAccessToken({ prompt: '' });
    }
  });
};
