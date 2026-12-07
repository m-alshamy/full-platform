export async function onRequest(context) {
  const { request, env, params } = context;
  
  const pathArray = params.path; 
  if (!pathArray || pathArray.length === 0) {
    return new Response("المسار غير صالح", { status: 400 });
  }
  
  const fileName = pathArray.join('/');
  const prefix = fileName.substring(0, fileName.lastIndexOf('/') + 1);
  
  const credentials = btoa(`${env.B2_KEY_ID}:${env.B2_APP_KEY}`);
  const authReq = await fetch("https://api.backblazeb2.com/b2api/v2/b2_authorize_account", {
    headers: { "Authorization": `Basic ${credentials}` }
  });
  const authData = await authReq.json();

  const tokenReq = await fetch(`${authData.apiUrl}/b2api/v2/b2_get_download_authorization`, {
    method: "POST",
    headers: { "Authorization": authData.authorizationToken },
    body: JSON.stringify({
      bucketId: env.BUCKET_ID,
      fileNamePrefix: prefix,
      validDurationInSeconds: 3600
    })
  });
  const tokenData = await tokenReq.json();
  const downloadToken = tokenData.authorizationToken;

  const b2FileUrl = `${authData.downloadUrl}/file/${env.BUCKET_NAME}/${fileName}?Authorization=${downloadToken}`;
  
  if (!fileName.endsWith('.m3u8')) {
      return fetch(b2FileUrl);
  }

  const m3u8Response = await fetch(b2FileUrl);
  let m3u8Text = await m3u8Response.text();

  const baseUrl = `/api/stream/${prefix}`;
  const lines = m3u8Text.split('\n');
  const modifiedLines = lines.map(line => {
    if (line && line.startsWith('#EXT-X-KEY')) {
      return line.replace(/URI="(.*?)"/, `URI="${baseUrl}$1"`);
    }
    if (line && !line.startsWith('#')) {
      return `${baseUrl}${line}`;
    }
    return line;
  });

  return new Response(modifiedLines.join('\n'), {
    headers: {
      "Content-Type": "application/vnd.apple.mpegurl"
    }
  });
}/*  */