function toSvgDataUri(svg: string): string {
  return `data:image/svg+xml;charset=UTF-8,${encodeURIComponent(svg.trim())}`;
}

export const LOCAL_AVATAR_WANG = toSvgDataUri(`
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 128 128">
  <defs>
    <radialGradient id="bgW" cx="50%" cy="35%" r="70%">
      <stop offset="0%" stop-color="#6A3F2B"/>
      <stop offset="100%" stop-color="#28160E"/>
    </radialGradient>
    <linearGradient id="goldW" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#F6D48A"/>
      <stop offset="100%" stop-color="#B58234"/>
    </linearGradient>
  </defs>
  <rect width="128" height="128" fill="url(#bgW)"/>
  <circle cx="64" cy="64" r="54" fill="none" stroke="url(#goldW)" stroke-width="2.5" stroke-opacity="0.7"/>
  <circle cx="64" cy="46" r="19" fill="#E8C29E"/>
  <path d="M44 45c2-15 11-22 20-22s18 7 20 22c-6-6-13-9-20-9s-14 3-20 9z" fill="#1F1612"/>
  <path d="M26 116c4-22 18-34 38-34s34 12 38 34z" fill="#8C2A24"/>
  <path d="M52 83l12 16 12-16" fill="none" stroke="#F2D089" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>
  <circle cx="57" cy="47" r="2" fill="#231812"/>
  <circle cx="71" cy="47" r="2" fill="#231812"/>
  <path d="M58 55c3 2.5 9 2.5 12 0" fill="none" stroke="#8C593F" stroke-width="2" stroke-linecap="round"/>
</svg>
`);

export const LOCAL_AVATAR_ZHANG = toSvgDataUri(`
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 128 128">
  <defs>
    <radialGradient id="bgZ" cx="50%" cy="35%" r="70%">
      <stop offset="0%" stop-color="#2A4A43"/>
      <stop offset="100%" stop-color="#11211E"/>
    </radialGradient>
    <linearGradient id="goldZ" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#F2D28B"/>
      <stop offset="100%" stop-color="#A87A31"/>
    </linearGradient>
  </defs>
  <rect width="128" height="128" fill="url(#bgZ)"/>
  <circle cx="64" cy="64" r="54" fill="none" stroke="url(#goldZ)" stroke-width="2.5" stroke-opacity="0.7"/>
  <circle cx="64" cy="47" r="19" fill="#E3BC98"/>
  <path d="M44 44c1-16 10-23 20-23 11 0 19 7 20 23-5-7-11-11-20-11-8 0-15 4-20 11z" fill="#181A1B"/>
  <path d="M25 116c5-23 19-35 39-35s34 12 39 35z" fill="#1E3631"/>
  <path d="M55 82v26M73 82v26M55 92h18" stroke="#E5C07B" stroke-width="2.2" stroke-opacity="0.8"/>
  <circle cx="57" cy="48" r="2" fill="#1B1917"/>
  <circle cx="71" cy="48" r="2" fill="#1B1917"/>
  <path d="M59 56c3 1.5 7 1.5 10 0" fill="none" stroke="#855841" stroke-width="2" stroke-linecap="round"/>
</svg>
`);

export const LOCAL_AVATAR_DAVID = toSvgDataUri(`
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 128 128">
  <defs>
    <radialGradient id="bgD" cx="50%" cy="35%" r="70%">
      <stop offset="0%" stop-color="#39445C"/>
      <stop offset="100%" stop-color="#171C28"/>
    </radialGradient>
    <linearGradient id="goldD" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#F5D793"/>
      <stop offset="100%" stop-color="#B08135"/>
    </linearGradient>
  </defs>
  <rect width="128" height="128" fill="url(#bgD)"/>
  <circle cx="64" cy="64" r="54" fill="none" stroke="url(#goldD)" stroke-width="2.5" stroke-opacity="0.7"/>
  <circle cx="64" cy="47" r="19" fill="#EDCCB0"/>
  <path d="M44 45c2-16 11-23 21-23 11 0 18 7 19 22-4-5-11-9-20-9-9 0-15 4-20 10z" fill="#5A3C26"/>
  <path d="M26 116c5-22 18-34 38-34s33 12 38 34z" fill="#2A3347"/>
  <path d="M51 83l13 18 13-18" fill="#F2E7D5"/>
  <path d="M64 89l-4 12 4 9 4-9z" fill="#A62520"/>
  <circle cx="57" cy="47" r="2" fill="#212633"/>
  <circle cx="71" cy="47" r="2" fill="#212633"/>
  <path d="M58 56c3.5 2 8.5 2 12 0" fill="none" stroke="#9A6C52" stroke-width="2" stroke-linecap="round"/>
</svg>
`);
